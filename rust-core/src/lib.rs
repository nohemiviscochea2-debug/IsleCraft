//! Isla Cuervo — Núcleo de rendimiento en Rust (compilado a WebAssembly por GitHub Actions solo para el APK).
//! Sin dependencias externas para compilación rápida y determinista en `wasm32-unknown-unknown`.

const WORLD_W: f32 = 6400.0;
const WORLD_H: f32 = 4800.0;
const CENTER_X: f32 = 3200.0;
const CENTER_Y: f32 = 2440.0;
const CAMP_X: f32 = 2960.0;
const CAMP_Y: f32 = 3160.0;

// Búfer estático para operaciones en lote (terreno y visibilidad) sin asignaciones dinámicas.
const SCRATCH_LEN: usize = 2048;
static mut SCRATCH_F32: [f32; SCRATCH_LEN] = [0.0; SCRATCH_LEN];
static mut SCRATCH_U8: [u8; SCRATCH_LEN] = [0; SCRATCH_LEN];

#[no_mangle]
pub extern "C" fn get_scratch_f32_ptr() -> *mut f32 {
    core::ptr::addr_of_mut!(SCRATCH_F32) as *mut f32
}

#[no_mangle]
pub extern "C" fn get_scratch_u8_ptr() -> *mut u8 {
    core::ptr::addr_of_mut!(SCRATCH_U8) as *mut u8
}

#[no_mangle]
pub extern "C" fn get_scratch_len() -> usize {
    SCRATCH_LEN
}

#[inline]
fn sinf(x: f32) -> f32 {
    // Usar libm/std sin/cos cuando está disponible en wasm32-unknown-unknown
    x.sin()
}

#[inline]
fn cosf(x: f32) -> f32 {
    x.cos()
}

#[inline]
fn hypotf(dx: f32, dy: f32) -> f32 {
    (dx * dx + dy * dy).sqrt()
}

/// Elevación exacta de Isla Cuervo (equivalente a `islandElevation` en TypeScript).
#[no_mangle]
pub extern "C" fn island_elevation(x: f32, y: f32) -> f32 {
    let dx = (x - CENTER_X) / 2420.0;
    let dy = (y - CENTER_Y) / 1760.0;
    let dist_sq = dx * dx + dy * dy;
    let angle = dy.atan2(dx);

    let lobe = 0.16 * sinf(angle * 3.0 + 0.45)
        + 0.11 * cosf(angle * 5.0 - 0.75)
        + 0.065 * sinf(angle * 7.0 + 1.3)
        + 0.045 * cosf(angle * 11.0 + x * 0.0012)
        + 0.03 * sinf(y * 0.0019 - x * 0.001);

    let bay_dx = (x - 2960.0) / 720.0;
    let bay_dy = (y - 4180.0) / 420.0;
    let bay_raw = 1.0 - (bay_dx * bay_dx + bay_dy * bay_dy);
    let bay_cut = (if bay_raw > 0.0 { bay_raw } else { 0.0 }) * 0.22;

    let north_lift = if y < 2200.0 {
        ((2200.0 - y) / 2200.0) * 0.17
    } else {
        0.0
    };

    let elev = 1.0 - dist_sq + lobe - bay_cut + north_lift;
    if elev > 0.0 { elev } else { 0.0 }
}

/// Comprobación rápida de terreno caminable.
#[no_mangle]
pub extern "C" fn is_walkable(x: f32, y: f32, high_tide: i32) -> i32 {
    if x < 140.0 || y < 140.0 || x > WORLD_W - 140.0 || y > WORLD_H - 140.0 {
        return 0;
    }
    let threshold = if high_tide != 0 { 0.155 } else { 0.11 };
    if island_elevation(x, y) >= threshold { 1 } else { 0 }
}

/// Distancia euclidiana rápida.
#[no_mangle]
pub extern "C" fn fast_hypot(dx: f32, dy: f32) -> f32 {
    hypotf(dx, dy)
}

/// Código numérico de bioma:
/// 0=Campamento, 1=Ruinas, 2=Volcán, 3=Playa, 4=Acantilado, 5=Cueva, 6=Manglar, 7=Selva interior
#[no_mangle]
pub extern "C" fn zone_code(x: f32, y: f32) -> i32 {
    if hypotf(x - CAMP_X, y - CAMP_Y) < 340.0 {
        return 0;
    }
    if hypotf(x - 1820.0, y - 2380.0) < 420.0 {
        return 1;
    }
    if hypotf(x - 4360.0, y - 1220.0) < 580.0 {
        return 2;
    }
    let elev = island_elevation(x, y);
    if elev < 0.32 && y > 2900.0 && x < 3950.0 {
        return 3;
    }
    if elev < 0.28 && x < 1750.0 {
        return 3;
    }
    if y < 1820.0 {
        return if x >= 3480.0 { 5 } else { 4 };
    }
    if x > 3720.0 && y >= 2320.0 {
        return 6;
    }
    if elev < 0.26 {
        return 3;
    }
    7
}

/// Calcula en lote una fila completa de elevaciones para acelerar el horneado del mapa en Android TV.
#[no_mangle]
pub extern "C" fn bake_elevation_row(x0: f32, y: f32, step_x: f32, count: usize) -> usize {
    let n = if count > SCRATCH_LEN { SCRATCH_LEN } else { count };
    unsafe {
        let ptr = core::ptr::addr_of_mut!(SCRATCH_F32) as *mut f32;
        for i in 0..n {
            *ptr.add(i) = island_elevation(x0 + (i as f32) * step_x, y);
        }
    }
    n
}

/// Paso físico ligero en lote para partículas (actualiza x, y, vx, vy guardadas en SCRATCH_F32 de 4 en 4).
#[no_mangle]
pub extern "C" fn step_particles_batch(count: usize, dt: f32, gravity: f32) -> usize {
    let max_items = SCRATCH_LEN / 4;
    let n = if count > max_items { max_items } else { count };
    unsafe {
        let ptr = core::ptr::addr_of_mut!(SCRATCH_F32) as *mut f32;
        for i in 0..n {
            let base = i * 4;
            let x = *ptr.add(base);
            let y = *ptr.add(base + 1);
            let vx = *ptr.add(base + 2);
            let vy = *ptr.add(base + 3) + gravity * dt;
            *ptr.add(base) = x + vx * dt;
            *ptr.add(base + 1) = y + vy * dt;
            *ptr.add(base + 3) = vy;
        }
    }
    n
}

/// Marca visibilidad de entidades en lote usando posiciones (x, y) dentro de SCRATCH_F32 y máscara en SCRATCH_U8.
#[no_mangle]
pub extern "C" fn cull_visible_batch(
    count: usize,
    min_x: f32,
    min_y: f32,
    max_x: f32,
    max_y: f32,
) -> usize {
    let max_items = SCRATCH_LEN / 2;
    let n = if count > max_items { max_items } else { count };
    unsafe {
        let coords = core::ptr::addr_of!(SCRATCH_F32) as *const f32;
        let mask = core::ptr::addr_of_mut!(SCRATCH_U8) as *mut u8;
        for i in 0..n {
            let x = *coords.add(i * 2);
            let y = *coords.add(i * 2 + 1);
            *mask.add(i) = if x >= min_x && x <= max_x && y >= min_y && y <= max_y {
                1
            } else {
                0
            };
        }
    }
    n
}
