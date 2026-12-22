/**
 * Puente opcional hacia el módulo Rust/WebAssembly (`isla_cuervo_core.wasm`).
 * El binario WASM se compila automáticamente en GitHub Actions solo para el APK Android.
 * En la web o si el archivo no existe, todas las funciones usan automáticamente TypeScript.
 */
import { islandElevation as tsIslandElevation } from './worldGen.ts';

interface RustWasmExports {
  memory: WebAssembly.Memory;
  get_scratch_f32_ptr(): number;
  get_scratch_u8_ptr(): number;
  get_scratch_len(): number;
  island_elevation(x: number, y: number): number;
  is_walkable(x: number, y: number, highTide: number): number;
  fast_hypot(dx: number, dy: number): number;
  zone_code(x: number, y: number): number;
  bake_elevation_row(x0: number, y: number, stepX: number, count: number): number;
  step_particles_batch(count: number, dt: number, gravity: number): number;
  cull_visible_batch(count: number, minX: number, minY: number, maxX: number, maxY: number): number;
}

let wasmExports: RustWasmExports | null = null;
let loadAttempted = false;

export function rustWarmup(): void {
  if (loadAttempted) return;
  loadAttempted = true;
  if (typeof WebAssembly === 'undefined' || typeof fetch === 'undefined') return;

  void (async () => {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? window.setTimeout(() => controller.abort(), 1500) : null;
    try {
      const res = await fetch('./wasm/isla_cuervo_core.wasm', controller ? { signal: controller.signal } : undefined);
      if (!res.ok) return;
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('text/html')) return;
      const bytes = await res.arrayBuffer();
      if (bytes.byteLength < 8) return;
      // Comprobar cabecera mágica WASM (\0asm)
      const head = new Uint8Array(bytes, 0, 4);
      if (head[0] !== 0x00 || head[1] !== 0x61 || head[2] !== 0x73 || head[3] !== 0x6d) return;
      const result = await WebAssembly.instantiate(bytes, {});
      wasmExports = result.instance.exports as unknown as RustWasmExports;
    } catch {
      // Silencioso: en desarrollo web o sin archivo WASM usamos el motor TypeScript.
      wasmExports = null;
    } finally {
      if (timer !== null) window.clearTimeout(timer);
    }
  })();
}

export function isRustActive(): boolean {
  return wasmExports !== null;
}

export function rustIslandElevation(x: number, y: number): number {
  if (wasmExports) {
    return wasmExports.island_elevation(x, y);
  }
  return tsIslandElevation(x, y);
}

export function rustFastHypot(dx: number, dy: number): number {
  if (wasmExports) {
    return wasmExports.fast_hypot(dx, dy);
  }
  return Math.hypot(dx, dy);
}

/**
 * Calcula una fila completa de elevaciones (usa el lote Rust cuando está disponible).
 */
export function rustBakeElevationRow(x0: number, y: number, stepX: number, count: number, out: Float32Array): void {
  if (wasmExports && count <= wasmExports.get_scratch_len()) {
    const n = wasmExports.bake_elevation_row(x0, y, stepX, count);
    const ptr = wasmExports.get_scratch_f32_ptr();
    const view = new Float32Array(wasmExports.memory.buffer, ptr, n);
    out.set(view.subarray(0, Math.min(n, out.length)));
    return;
  }
  const n = Math.min(count, out.length);
  for (let i = 0; i < n; i++) {
    out[i] = tsIslandElevation(x0 + i * stepX, y);
  }
}
