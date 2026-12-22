import { rustBakeElevationRow } from './rustBridge.ts';
import {
  CAMP_X,
  CAMP_Y,
  WORLD_H,
  WORLD_W,
  islandElevation,
  zoneAt,
} from './worldGen.ts';

function hash2(ix: number, iy: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

export function noise2D(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = smooth(x - ix);
  const fy = smooth(y - iy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

export function fbm(x: number, y: number, octaves = 3): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    value += amp * noise2D(x * freq, y * freq);
    norm += amp;
    freq *= 2.04;
    amp *= 0.5;
  }
  return value / norm;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function mixRGB(
  c1: [number, number, number],
  c2: [number, number, number],
  t: number,
): [number, number, number] {
  const k = clamp(t, 0, 1);
  return [lerp(c1[0], c2[0], k), lerp(c1[1], c2[1], k), lerp(c1[2], c2[2], k)];
}

export const CHUNK_SIZE = 512;

export interface MicroProp {
  kind: 'grass' | 'fern' | 'shell' | 'pebble' | 'flower' | 'reed' | 'lily' | 'leaf_pile' | 'lava_crack';
  x: number;
  y: number;
  scale: number;
  rot: number;
  seed: number;
}

export interface FoamPoint {
  x: number;
  y: number;
  nx: number;
  ny: number;
  phase: number;
}

export interface TerrainAssets {
  terrainCanvas: HTMLCanvasElement;
  terrainScale: number;
  foamChunks: Map<number, FoamPoint[]>;
  microPropChunks: Map<number, MicroProp[]>;
  glowAmberSprite: HTMLCanvasElement;
  glowDeathSprite: HTMLCanvasElement;
  glowCrystalSprite: HTMLCanvasElement;
  oceanTileCanvas: HTMLCanvasElement;
  detailGrainCanvas: HTMLCanvasElement;
}

export function chunkKey(cx: number, cy: number): number {
  return cy * 64 + cx;
}

function makeGlowSprite(size: number, inner: string, mid: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    const r = size / 2;
    const g = ctx.createRadialGradient(r, r, r * 0.04, r, r, r);
    g.addColorStop(0, inner);
    g.addColorStop(0.45, mid);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  return c;
}

function makeDetailGrainTile(): HTMLCanvasElement {
  // Subtle crisp ground texture overlay so zoomed-in 6400x4800 terrain stays ultra sharp
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  const img = ctx.createImageData(size, size);
  const d = img.data;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = hash2(x * 3, y * 5);
      const v = n > 0.5 ? 255 : 0;
      const a = Math.abs(n - 0.5) * 20;
      const i = (y * size + x) * 4;
      d[i] = v;
      d[i + 1] = v;
      d[i + 2] = v;
      d[i + 3] = Math.round(a);
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function makeOceanTile(): HTMLCanvasElement {
  const size = 160;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  ctx.strokeStyle = 'rgba(182, 228, 236, 0.14)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const x = 18 + (i * 27) % (size - 32);
    const y = 20 + ((i * 53) % (size - 28));
    ctx.beginPath();
    ctx.moveTo(x - 16, y);
    ctx.quadraticCurveTo(x, y - 5, x + 16, y);
    ctx.stroke();
  }
  return c;
}

export function bakeRealisticTerrain(): TerrainAssets {
  // scale = 4 gives 1600x1200 baked island for the huge 6400x4800 world — ultra-fast boot on TV!
  const scale = 4;
  const tw = WORLD_W / scale;
  const th = WORLD_H / scale;
  const canvas = document.createElement('canvas');
  canvas.width = tw;
  canvas.height = th;
  const ctx = canvas.getContext('2d');
  const foamChunks = new Map<number, FoamPoint[]>();
  const microPropChunks = new Map<number, MicroProp[]>();
  const glowAmberSprite = makeGlowSprite(192, 'rgba(255, 190, 92, 0.42)', 'rgba(240, 130, 42, 0.14)');
  const glowDeathSprite = makeGlowSprite(160, 'rgba(255, 222, 118, 0.55)', 'rgba(235, 108, 65, 0.18)');
  const glowCrystalSprite = makeGlowSprite(128, 'rgba(110, 228, 255, 0.45)', 'rgba(62, 148, 212, 0.12)');
  const oceanTileCanvas = makeOceanTile();
  const detailGrainCanvas = makeDetailGrainTile();

  if (!ctx) {
    return {
      terrainCanvas: canvas,
      terrainScale: scale,
      foamChunks,
      microPropChunks,
      glowAmberSprite,
      glowDeathSprite,
      glowCrystalSprite,
      oceanTileCanvas,
      detailGrainCanvas,
    };
  }

  const img = ctx.createImageData(tw, th);
  const data = img.data;

  // Rich tropical palette
  const abyssSea: [number, number, number] = [9, 28, 39];
  const deepSea: [number, number, number] = [14, 52, 68];
  const midSea: [number, number, number] = [20, 88, 102];
  const reefSea: [number, number, number] = [40, 134, 132];
  const shallowFoam: [number, number, number] = [108, 178, 170];

  const wetSand: [number, number, number] = [126, 110, 80];
  const drySand: [number, number, number] = [194, 170, 122];
  const duneSand: [number, number, number] = [210, 188, 140];

  const campEarth: [number, number, number] = [110, 96, 68];
  const campMoss: [number, number, number] = [74, 96, 56];

  const jungleDark: [number, number, number] = [32, 62, 34];
  const jungleMid: [number, number, number] = [54, 92, 46];
  const jungleBright: [number, number, number] = [80, 116, 56];

  const cliffDark: [number, number, number] = [62, 67, 68];
  const cliffMid: [number, number, number] = [98, 102, 98];
  const cliffMoss: [number, number, number] = [74, 92, 64];

  const caveDark: [number, number, number] = [42, 46, 52];
  const caveStone: [number, number, number] = [70, 76, 80];

  const volcanoDark: [number, number, number] = [36, 30, 30];
  const volcanoAsh: [number, number, number] = [66, 56, 52];
  const volcanoMagma: [number, number, number] = [178, 68, 32];

  const ruinStone: [number, number, number] = [126, 124, 108];
  const ruinMoss: [number, number, number] = [76, 98, 66];

  const mangroveWater: [number, number, number] = [34, 58, 46];
  const mangroveMud: [number, number, number] = [62, 70, 48];
  const mangroveMoss: [number, number, number] = [52, 82, 46];

  const lx = -0.68;
  const ly = -0.62;
  const lz = 0.39;

  const elevRow = new Float32Array(tw);
  for (let ty = 0; ty < th; ty++) {
    const wy = ty * scale;
    rustBakeElevationRow(0, wy, scale, tw, elevRow);
    for (let tx = 0; tx < tw; tx++) {
      const wx = tx * scale;
      const baseElev = elevRow[tx];
      const micro = fbm(wx * 0.015, wy * 0.015, 2);
      const grain = noise2D(wx * 0.075, wy * 0.075);
      const warp = (micro - 0.5) * 0.035;
      const elev = baseElev + warp * 0.65;

      let rgb: [number, number, number];

      if (elev < 0.045) {
        const t = elev / 0.045;
        rgb = mixRGB(abyssSea, deepSea, t);
        const swell = Math.sin(wx * 0.014 + wy * 0.009 + micro * 3.5) * 4;
        rgb = [rgb[0] + swell * 0.5, rgb[1] + swell * 0.9, rgb[2] + swell];
      } else if (elev < 0.095) {
        const t = (elev - 0.045) / 0.05;
        rgb = mixRGB(deepSea, midSea, t);
        const caustic = grain * grain * 18 * t;
        rgb = [rgb[0] + caustic * 0.5, rgb[1] + caustic, rgb[2] + caustic * 0.95];
      } else if (elev < 0.132) {
        const t = (elev - 0.095) / 0.037;
        rgb = mixRGB(midSea, reefSea, t);
        rgb = mixRGB(rgb, shallowFoam, t * t * 0.55);
        const caustic = grain * grain * 24;
        rgb = [rgb[0] + caustic * 0.6, rgb[1] + caustic, rgb[2] + caustic * 0.9];
      } else if (elev < 0.172) {
        const t = (elev - 0.132) / 0.04;
        rgb = mixRGB(wetSand, drySand, Math.pow(t, 0.8));
        if (t < 0.32) rgb = mixRGB(shallowFoam, wetSand, (t / 0.32) * 0.82 + 0.18);
        const sp = (grain - 0.5) * 14;
        rgb = [rgb[0] + sp, rgb[1] + sp * 0.9, rgb[2] + sp * 0.72];
      } else {
        // Bump-mapped directional terrain relief shading
        const eR = islandElevation(wx + 16, wy);
        const eD = islandElevation(wx, wy + 16);
        const nx = (baseElev - eR) * 20 + (micro - 0.5) * 0.28;
        const ny = (baseElev - eD) * 20 + (grain - 0.5) * 0.16;
        const nLen = Math.hypot(nx, ny, 1);
        const dot = clamp((nx * lx + ny * ly + lz) / nLen, 0, 1);
        const shade = 0.74 + dot * 0.52;

        const zone = zoneAt(wx, wy);

        let sandCol = mixRGB(drySand, duneSand, micro);
        const ripple = Math.sin(wy * 0.07 + micro * 4.5 + wx * 0.02) * 5;
        sandCol = [sandCol[0] + ripple + (grain - 0.5) * 12, sandCol[1] + ripple * 0.9 + (grain - 0.5) * 11, sandCol[2] + ripple * 0.7 + (grain - 0.5) * 9];

        let jngCol = mixRGB(jungleDark, jungleMid, micro);
        jngCol = mixRGB(jngCol, jungleBright, clamp((grain - 0.36) * 1.4, 0, 1) * 0.48);

        if (zone === 'Campamento') {
          const distCamp = Math.hypot(wx - CAMP_X, wy - CAMP_Y);
          const campT = clamp(1 - distCamp / 340, 0, 1);
          const earthCol = mixRGB(campMoss, campEarth, micro * 0.55 + campT * 0.45);
          rgb = mixRGB(jngCol, earthCol, smooth(campT));
        } else if (zone === 'Volcán') {
          let volCol = mixRGB(volcanoDark, volcanoAsh, micro * 0.75 + grain * 0.25);
          const crack = Math.abs(Math.sin(wx * 0.024 + wy * 0.018 + micro * 5.2));
          if (crack > 0.965) {
            volCol = mixRGB(volCol, volcanoMagma, clamp((crack - 0.965) / 0.035, 0, 1));
          }
          rgb = volCol;
        } else if (zone === 'Ruinas') {
          const tileX = Math.abs(((wx % 64) / 64) - 0.5);
          const tileY = Math.abs(((wy % 64) / 64) - 0.5);
          const mortar = tileX > 0.44 || tileY > 0.44;
          let rCol = mixRGB(ruinMoss, ruinStone, mortar ? 0.22 : 0.62 + micro * 0.3);
          rCol = mixRGB(rCol, jngCol, clamp((Math.hypot(wx - 1820, wy - 2380) - 240) / 180, 0, 1));
          rgb = rCol;
        } else if (zone === 'Acantilado') {
          const strata = Math.abs(Math.sin(elev * 44 + micro * 2.8));
          let clfCol = mixRGB(cliffDark, cliffMid, strata * 0.72 + micro * 0.28);
          if (grain > 0.62) clfCol = mixRGB(clfCol, cliffMoss, (grain - 0.62) * 1.8);
          const yBlend = clamp((1950 - wy) / 380, 0, 1);
          rgb = mixRGB(jngCol, clfCol, smooth(yBlend * 0.85 + 0.15));
        } else if (zone === 'Cueva') {
          let cavCol = mixRGB(caveDark, caveStone, micro * 0.7 + grain * 0.3);
          const vein = Math.abs(Math.sin(wx * 0.025 + wy * 0.018 + micro * 5));
          if (vein > 0.95) cavCol = mixRGB(cavCol, [104, 148, 178], 0.48);
          const yBlend = clamp((1950 - wy) / 380, 0, 1);
          rgb = mixRGB(jngCol, cavCol, smooth(yBlend * 0.86 + 0.14));
        } else if (zone === 'Manglar') {
          const puddle = micro < 0.43
            ? mixRGB(mangroveWater, [50, 86, 70], micro / 0.43)
            : mixRGB(mangroveMud, mangroveMoss, grain);
          const xBlend = clamp((wx - 3600) / 420, 0, 1);
          rgb = mixRGB(jngCol, puddle, smooth(xBlend));
        } else if (zone === 'Playa') {
          const beachMix = clamp((elev - 0.24) / 0.12, 0, 1);
          rgb = mixRGB(sandCol, jngCol, beachMix * 0.3);
        } else {
          const inlandT = clamp((elev - 0.172) / 0.14, 0, 1);
          rgb = mixRGB(sandCol, jngCol, smooth(inlandT));
        }

        rgb = [rgb[0] * shade, rgb[1] * shade, rgb[2] * shade];
      }

      const idx = (ty * tw + tx) * 4;
      data[idx] = clamp(rgb[0], 0, 255);
      data[idx + 1] = clamp(rgb[1], 0, 255);
      data[idx + 2] = clamp(rgb[2], 0, 255);
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Paint weathered trails connecting Campamento -> major landmarks
  ctx.save();
  ctx.scale(1 / scale, 1 / scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const trails: [number, number][][] = [
    [[CAMP_X, CAMP_Y], [2820, 3520], [2620, 3780]], // Balsa
    [[CAMP_X, CAMP_Y], [2720, 2660], [2380, 2020], [2040, 1280]], // Baliza
    [[2720, 2660], [2920, 1980], [3020, 1120]], // Radio
    [[2920, 1980], [3580, 1660], [3960, 1480]], // Cueva spring
    [[3960, 1480], [4280, 1300]], // Volcán
    [[CAMP_X, CAMP_Y], [3540, 3040], [4320, 2940]], // Manglar
    [[CAMP_X, CAMP_Y], [2360, 2720], [1820, 2380]], // Ruinas
  ];

  ctx.strokeStyle = 'rgba(54, 48, 34, 0.28)';
  ctx.lineWidth = 68;
  for (const path of trails) {
    ctx.beginPath();
    path.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(148, 122, 84, 0.36)';
  ctx.lineWidth = 36;
  for (const path of trails) {
    ctx.beginPath();
    path.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
  }
  ctx.restore();

  // Chunked shoreline foam points (fast viewport culling!)
  for (let y = 220; y < WORLD_H - 220; y += 84) {
    for (let x = 220; x < WORLD_W - 220; x += 84) {
      const e = islandElevation(x, y);
      if (e > 0.112 && e < 0.152) {
        const dx = islandElevation(x + 18, y) - islandElevation(x - 18, y);
        const dy = islandElevation(x, y + 18) - islandElevation(x, y - 18);
        const len = Math.max(0.0001, Math.hypot(dx, dy));
        const key = chunkKey(Math.floor(x / CHUNK_SIZE), Math.floor(y / CHUNK_SIZE));
        let arr = foamChunks.get(key);
        if (!arr) {
          arr = [];
          foamChunks.set(key, arr);
        }
        arr.push({ x, y, nx: -dx / len, ny: -dy / len, phase: hash2(x, y) * Math.PI * 2 });
      }
    }
  }

  // Chunked lush micro-props
  for (let i = 0; i < 1200; i++) {
    const px = 260 + hash2(i, 101) * (WORLD_W - 520);
    const py = 260 + hash2(i, 211) * (WORLD_H - 520);
    const e = islandElevation(px, py);
    if (e < 0.175) continue;
    const z = zoneAt(px, py);
    const roll = hash2(i, 307);
    let kind: MicroProp['kind'] = 'grass';
    if (z === 'Playa') kind = roll < 0.48 ? 'shell' : roll < 0.8 ? 'pebble' : 'grass';
    else if (z === 'Volcán') kind = roll < 0.45 ? 'lava_crack' : 'pebble';
    else if (z === 'Ruinas') kind = roll < 0.55 ? 'pebble' : roll < 0.85 ? 'grass' : 'flower';
    else if (z === 'Selva interior') kind = roll < 0.36 ? 'fern' : roll < 0.65 ? 'grass' : roll < 0.84 ? 'leaf_pile' : 'flower';
    else if (z === 'Acantilado' || z === 'Cueva') kind = roll < 0.68 ? 'pebble' : 'grass';
    else if (z === 'Manglar') kind = roll < 0.4 ? 'reed' : roll < 0.72 ? 'lily' : 'fern';
    else kind = roll < 0.6 ? 'grass' : 'pebble';

    const key = chunkKey(Math.floor(px / CHUNK_SIZE), Math.floor(py / CHUNK_SIZE));
    let arr = microPropChunks.get(key);
    if (!arr) {
      arr = [];
      microPropChunks.set(key, arr);
    }
    arr.push({
      kind,
      x: px,
      y: py,
      scale: 0.75 + hash2(i, 409) * 0.6,
      rot: hash2(i, 503) * Math.PI * 2,
      seed: i,
    });
  }

  return {
    terrainCanvas: canvas,
    terrainScale: scale,
    foamChunks,
    microPropChunks,
    glowAmberSprite,
    glowDeathSprite,
    glowCrystalSprite,
    oceanTileCanvas,
    detailGrainCanvas,
  };
}
