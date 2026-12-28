import { drawFloorDropIcon, getDropRarity, getRarityGlowColor } from './dropArt.ts';
import type { GameSettings } from './settings.ts';
import { CHUNK_SIZE, chunkKey, type MicroProp, type TerrainAssets } from './textures.ts';
import type {
  ActiveBuff,
  Creature,
  DeathBag,
  EquippedTool,
  EscapeSite,
  FlareEffect,
  FloatingText,
  GroundDrop,
  Particle,
  Projectile,
  RainSplash,
  ResourceNode,
  SmokeCloud,
  TideType,
  UpgradeTrackId,
  VfxRing,
  Villager,
  WeatherType,
  WorldStructure,
} from './types.ts';
import { CAMP_X, CAMP_Y, WORLD_H, WORLD_W } from './worldGen.ts';

export interface RenderContextState {
  w: number;
  h: number;
  elapsed: number;
  minutes: number;
  weather: WeatherType;
  tide: TideType;
  camX: number;
  camY: number;
  shakeX: number;
  shakeY: number;
  px: number;
  py: number;
  pFacing: number;
  pWalkCycle: number;
  pSpeedCur: number;
  backpackLevel: number;
  armorTier: number;
  hasHelmet: boolean;
  hasShield: boolean;
  hasLantern: boolean;
  hasCompass: boolean;
  hasSpyglass: boolean;
  activeBuffs: ActiveBuff[];
  equipped: EquippedTool;
  gearLevels: Record<UpgradeTrackId, number>;
  swingTimer: number;
  swingDuration: number;
  swingAngle: number;
  hurtFlash: number;
  dashTimer: number;
  dashDuration: number;
  playerPosture: 'stand' | 'sit' | 'lie';
  eatTimer: number;
  eatColor: string;
  health: number;
  temperature: string;
  lightningAlpha: number;
  scarfTrail: { x: number; y: number }[];
  footprints: { x: number; y: number; angle: number; life: number }[];
  resources: ResourceNode[];
  structures: WorldStructure[];
  escapeSites: EscapeSite[];
  groundDrops: GroundDrop[];
  deathBags: DeathBag[];
  creatures: Creature[];
  villagers: Villager[];
  projectiles: Projectile[];
  particles: Particle[];
  vfxRings: VfxRing[];
  smokeClouds: SmokeCloud[];
  flares: FlareEffect[];
  rainSplashes: RainSplash[];
  floatingTexts: FloatingText[];
  activeTarget: { label: string; x: number; y: number } | null;
  status: string;
  rainDrops: { x: number; y: number; len: number; speed: number }[];
  settings: GameSettings;
}

export class RealisticRenderer {
  private assets: TerrainAssets;
  private lightCanvas: HTMLCanvasElement;
  private lightCtx: CanvasRenderingContext2D;
  private vigCanvas: HTMLCanvasElement;
  private vigW = 0;
  private vigH = 0;
  private grainPattern: CanvasPattern | null = null;
  private birds: { x: number; y: number; vx: number; phase: number; scale: number }[] = [];
  private fireflies: { x: number; y: number; phase: number; speed: number }[] = [];
  private clouds: { x: number; y: number; rx: number; ry: number; speed: number; alpha: number }[] = [];

  constructor(assets: TerrainAssets) {
    this.assets = assets;
    this.lightCanvas = document.createElement('canvas');
    this.lightCanvas.width = 320;
    this.lightCanvas.height = 180;
    const lctx = this.lightCanvas.getContext('2d');
    if (!lctx) throw new Error('Lightmap no disponible');
    this.lightCtx = lctx;

    this.vigCanvas = document.createElement('canvas');

    for (let i = 0; i < 8; i++) {
      this.birds.push({
        x: Math.random() * WORLD_W,
        y: Math.random() * WORLD_H,
        vx: 28 + Math.random() * 24,
        phase: Math.random() * Math.PI * 2,
        scale: 0.75 + Math.random() * 0.55,
      });
    }
    for (let i = 0; i < 40; i++) {
      this.fireflies.push({
        x: 1200 + Math.random() * 3900,
        y: 900 + Math.random() * 2800,
        phase: Math.random() * Math.PI * 2,
        speed: 0.6 + Math.random() * 0.9,
      });
    }
    for (let i = 0; i < 9; i++) {
      this.clouds.push({
        x: Math.random() * WORLD_W,
        y: Math.random() * WORLD_H,
        rx: 280 + Math.random() * 240,
        ry: 160 + Math.random() * 120,
        speed: 14 + Math.random() * 14,
        alpha: 0.08 + Math.random() * 0.05,
      });
    }
  }

  public setTerrainAssets(assets: TerrainAssets) {
    this.assets = assets;
  }

  private ensureVignette(w: number, h: number) {
    if (this.vigW === w && this.vigH === h) return;
    this.vigW = w;
    this.vigH = h;
    this.vigCanvas.width = Math.max(1, Math.floor(w / 2));
    this.vigCanvas.height = Math.max(1, Math.floor(h / 2));
    const vctx = this.vigCanvas.getContext('2d');
    if (!vctx) return;
    const vw = this.vigCanvas.width;
    const vh = this.vigCanvas.height;
    const g = vctx.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.34, vw / 2, vh / 2, Math.hypot(vw, vh) * 0.56);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(6,10,9,0.42)');
    vctx.fillStyle = g;
    vctx.fillRect(0, 0, vw, vh);
  }

  private getSunVector(minutes: number): { sx: number; sy: number; golden: number; night: number } {
    const hour = minutes / 60;
    const dayProg = Math.max(0, Math.min(1, (hour - 5.5) / 14));
    const sx = (dayProg - 0.5) * 1.9;
    const sy = 0.45 + Math.sin(dayProg * Math.PI) * 0.25;

    let golden = 0;
    if (hour >= 5.5 && hour <= 8.5) golden = 1 - Math.abs(hour - 7.0) / 1.5;
    else if (hour >= 16.5 && hour <= 20.0) golden = 1 - Math.abs(hour - 18.2) / 1.8;
    golden = Math.max(0, Math.min(1, golden));

    let night = 0;
    if (hour >= 19.5 || hour < 5.5) night = 1;
    else if (hour >= 17.5) night = (hour - 17.5) / 2;
    else if (hour < 7.5) night = (7.5 - hour) / 2;

    return { sx, sy, golden, night: Math.max(0, Math.min(1, night)) };
  }

  public render(ctx: CanvasRenderingContext2D, s: RenderContextState) {
    const { w, h, elapsed, settings } = s;
    const isLow = settings.quality === 'tv_low';
    const drawShadows = settings.showShadows;
    const viewLeft = s.camX - w / 2 + s.shakeX;
    const viewTop = s.camY - h / 2 + s.shakeY;
    const viewRight = viewLeft + w;
    const viewBottom = viewTop + h;
    const sun = this.getSunVector(s.minutes);

    // 1. Source-cropped terrain blit (MASSIVE TV fillrate win!)
    ctx.fillStyle = '#091c27';
    ctx.fillRect(0, 0, w, h);

    const ts = this.assets.terrainScale;
    const tc = this.assets.terrainCanvas;
    const sx = Math.max(0, viewLeft / ts);
    const sy = Math.max(0, viewTop / ts);
    const sx2 = Math.min(tc.width, viewRight / ts);
    const sy2 = Math.min(tc.height, viewBottom / ts);
    if (sx2 > sx && sy2 > sy) {
      const dx = sx * ts - viewLeft;
      const dy = sy * ts - viewTop;
      ctx.drawImage(tc, sx, sy, sx2 - sx, sy2 - sy, dx, dy, (sx2 - sx) * ts, (sy2 - sy) * ts);
    }

    // Crisp micro-grain overlay on Balanced/High for sharp ground texture at 6400x4800
    if (!isLow) {
      if (!this.grainPattern) {
        this.grainPattern = ctx.createPattern(this.assets.detailGrainCanvas, 'repeat');
      }
      if (this.grainPattern) {
        ctx.save();
        ctx.translate(-(viewLeft % 128), -(viewTop % 128));
        ctx.fillStyle = this.grainPattern;
        ctx.fillRect(0, 0, w + 256, h + 256);
        ctx.restore();
      }
    }

    ctx.save();
    ctx.translate(-viewLeft, -viewTop);

    const cMinX = Math.max(0, Math.floor((viewLeft - 120) / CHUNK_SIZE));
    const cMaxX = Math.floor((viewRight + 120) / CHUNK_SIZE);
    const cMinY = Math.max(0, Math.floor((viewTop - 120) / CHUNK_SIZE));
    const cMaxY = Math.floor((viewBottom + 120) / CHUNK_SIZE);

    // 2. Chunked shoreline foam waves
    if (!isLow) {
      this.renderFoamChunks(ctx, cMinX, cMaxX, cMinY, cMaxY, viewLeft, viewTop, w, h, elapsed, sun.night, s.tide);
    } else {
      // Static subtle shoreline highlight every other point in TV low mode
      this.renderFoamChunks(ctx, cMinX, cMaxX, cMinY, cMaxY, viewLeft, viewTop, w, h, elapsed, sun.night, s.tide, true);
    }

    // 3. Footprints
    if (!isLow && s.footprints.length > 0) {
      for (const p of s.footprints) {
        ctx.fillStyle = `rgba(42, 34, 24, ${Math.min(0.24, p.life * 0.06)})`;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, 4, 2.2, p.angle, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 4. Chunked micro-props
    if (!isLow) {
      for (let cy = cMinY; cy <= cMaxY; cy++) {
        for (let cx = cMinX; cx <= cMaxX; cx++) {
          const arr = this.assets.microPropChunks.get(chunkKey(cx, cy));
          if (!arr) continue;
          for (const p of arr) {
            if (p.x < viewLeft - 24 || p.x > viewRight + 24 || p.y < viewTop - 24 || p.y > viewBottom + 24) continue;
            this.drawMicroProp(ctx, p, elapsed);
          }
        }
      }
    }

    // 5. Village clearing border
    ctx.strokeStyle = 'rgba(217, 168, 92, 0.14)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 14]);
    ctx.beginPath();
    ctx.arc(CAMP_X, CAMP_Y, 270, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 6. Escape sites
    for (const site of s.escapeSites) {
      if (site.x < viewLeft - 140 || site.x > viewRight + 140 || site.y < viewTop - 140 || site.y > viewBottom + 140) continue;
      this.renderEscapeSite(ctx, site, elapsed, sun.sx, sun.sy, drawShadows);
    }

    // 6b. Rain splash ripples on ground (non-low quality)
    if (!isLow && s.rainSplashes.length > 0) {
      ctx.strokeStyle = 'rgba(204, 232, 246, 0.42)';
      ctx.lineWidth = 1.1;
      for (const sp of s.rainSplashes) {
        const prog = 1 - sp.life / sp.maxLife;
        ctx.globalAlpha = Math.max(0, (1 - prog) * 0.65);
        ctx.beginPath();
        ctx.ellipse(sp.x, sp.y, 2 + prog * 12, 1 + prog * 5.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // 6c. Active buff aura ring beneath player
    if (s.activeBuffs.length > 0 && s.status === 'playing') {
      for (let bi = 0; bi < Math.min(2, s.activeBuffs.length); bi++) {
        const b = s.activeBuffs[bi];
        const pulse = 20 + bi * 7 + Math.sin(elapsed * 5 + bi * 2) * 3;
        ctx.save();
        ctx.strokeStyle = b.color;
        ctx.globalAlpha = 0.42;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(s.px, s.py + 8, pulse, pulse * 0.56, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 7. Depth-sorted world entities
    const drawList: { y: number; fn: () => void }[] = [];

    for (const r of s.resources) {
      if (r.respawnTimer > 0) continue;
      if (r.x < viewLeft - 110 || r.x > viewRight + 110 || r.y < viewTop - 110 || r.y > viewBottom + 110) continue;
      drawList.push({ y: r.y, fn: () => this.renderResource(ctx, r, elapsed, sun.sx, sun.sy, drawShadows) });
    }

    for (const st of s.structures) {
      if (st.x < viewLeft - 120 || st.x > viewRight + 120 || st.y < viewTop - 120 || st.y > viewBottom + 120) continue;
      // Rugs always lie flat underneath players, chairs, tables, and beds
      const sortY = st.kind === 'rug' ? st.y - 500 : st.kind === 'bed' ? st.y - 10 : st.y;
      drawList.push({ y: sortY, fn: () => this.renderStructure(ctx, st, elapsed, sun.sx, sun.sy, drawShadows, sun.night) });
    }

    for (const d of s.groundDrops) {
      if (d.x < viewLeft - 50 || d.x > viewRight + 50 || d.y < viewTop - 50 || d.y > viewBottom + 50) continue;
      drawList.push({ y: d.y - 6, fn: () => this.renderDrop(ctx, d, elapsed, s.px, s.py, isLow) });
    }

    for (const bag of s.deathBags) {
      if (bag.x < viewLeft - 80 || bag.x > viewRight + 80 || bag.y < viewTop - 160 || bag.y > viewBottom + 80) continue;
      drawList.push({ y: bag.y, fn: () => this.renderDeathBag(ctx, bag, elapsed) });
    }

    for (const v of s.villagers) {
      if (v.x < viewLeft - 80 || v.x > viewRight + 80 || v.y < viewTop - 80 || v.y > viewBottom + 80) continue;
      drawList.push({ y: v.y, fn: () => this.renderVillager(ctx, v, elapsed, sun.sx, sun.sy, drawShadows) });
    }

    for (const c of s.creatures) {
      if (c.x < viewLeft - 90 || c.x > viewRight + 90 || c.y < viewTop - 90 || c.y > viewBottom + 90) continue;
      drawList.push({ y: c.y, fn: () => this.renderCreature(ctx, c, elapsed, sun.sx, sun.sy, drawShadows) });
    }

    const playerSortY = s.playerPosture === 'lie' || s.playerPosture === 'sit' ? s.py + 8 : s.py;
    drawList.push({ y: playerSortY, fn: () => this.renderPlayer(ctx, s, sun.sx, sun.sy, drawShadows, sun.night) });
    drawList.sort((a, b) => a.y - b.y);
    for (let i = 0; i < drawList.length; i++) drawList[i].fn();

    // 8. Projectiles (arrows!)
    for (const pr of s.projectiles) {
      const ang = Math.atan2(pr.vy, pr.vx);
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(ang);
      ctx.strokeStyle = '#6c492a';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.lineTo(10, 0);
      ctx.stroke();
      ctx.fillStyle = '#e6eef2';
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(7, -3.5);
      ctx.lineTo(7, 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = pr.color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.lineTo(-14, -3);
      ctx.moveTo(-10, 0);
      ctx.lineTo(-14, 3);
      ctx.stroke();
      ctx.restore();
    }

    // 9. Particles & rich VFX (rings, smoke bomb clouds, flares)
    if (s.vfxRings.length > 0) {
      for (const ring of s.vfxRings) {
        const a = Math.max(0, ring.life / ring.maxLife);
        ctx.save();
        ctx.globalAlpha = a * 0.85;
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = ring.lineWidth * (0.5 + a * 0.5);
        ctx.beginPath();
        ctx.ellipse(ring.x, ring.y, ring.r, ring.r * 0.65, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    if (s.smokeClouds.length > 0) {
      for (const sm of s.smokeClouds) {
        const ratio = sm.life / sm.maxLife;
        const alpha = Math.min(0.68, ratio * 0.85);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#5c666e';
        const swirl = elapsed * 0.9;
        for (let k = 0; k < 5; k++) {
          const ang = swirl + (k * Math.PI * 2) / 5;
          const ox = Math.cos(ang) * sm.r * 0.32;
          const oy = Math.sin(ang) * sm.r * 0.22;
          ctx.beginPath();
          ctx.arc(sm.x + ox, sm.y + oy, sm.r * (0.48 + (k % 2) * 0.14), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#8b969e';
        ctx.globalAlpha = alpha * 0.5;
        ctx.beginPath();
        ctx.arc(sm.x, sm.y - 6, sm.r * 0.42, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    if (s.flares.length > 0) {
      for (const fl of s.flares) {
        const pulse = 1 + Math.sin(elapsed * 18) * 0.22;
        ctx.save();
        ctx.fillStyle = '#c9382b';
        ctx.fillRect(fl.x - 3, fl.y - 10, 6, 12);
        ctx.fillStyle = '#ff6b3d';
        ctx.beginPath();
        ctx.arc(fl.x, fl.y - 12, 9 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff5c2';
        ctx.beginPath();
        ctx.arc(fl.x, fl.y - 12, 4.5 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    if (settings.showParticles && s.particles.length > 0) {
      for (const p of s.particles) {
        const a = Math.max(0, p.life / p.maxLife);
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        if (p.size >= 4.5) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.55, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
        }
      }
      ctx.globalAlpha = 1;
    }

    // 10. Birds & fireflies
    if (!isLow) {
      this.renderSeabirds(ctx, viewLeft, viewTop, w, h, elapsed);
    }
    if (settings.showFireflies) {
      this.renderAtmosphereMotes(ctx, viewLeft, viewTop, w, h, elapsed, sun.night);
    }
    if (settings.showClouds) {
      this.renderCloudShadows(ctx, viewLeft, viewTop, w, h, elapsed, s.weather);
    }

    // 11. Cached additive glow sprites (zero per-frame gradient allocations!)
    this.renderGlowSprites(ctx, s, viewLeft, viewTop, w, h);

    // 12. World interaction prompt
    if (s.status === 'playing' && s.activeTarget) {
      this.renderWorldPrompt(ctx, s.activeTarget, settings.keyBindings.action);
    }

    // 13. Floating text feedback
    ctx.textAlign = 'center';
    ctx.font = '600 13px "DM Sans", sans-serif';
    for (const f of s.floatingTexts) {
      ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
      ctx.fillStyle = 'rgba(10, 14, 13, 0.85)';
      ctx.fillText(f.text, f.x + 1, f.y + 1.5);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;

    ctx.restore();

    // 14. Day/Night lighting
    this.renderDayNightLighting(ctx, s, viewLeft, viewTop, sun.night, sun.golden);

    // 15. Weather FX
    if (settings.showWeatherFx || s.lightningAlpha > 0) {
      this.renderWeatherOverlay(ctx, s);
    }

    // 16. Cached vignette (no radial gradient allocated per frame!)
    if (!isLow) {
      this.ensureVignette(w, h);
      ctx.drawImage(this.vigCanvas, 0, 0, w, h);
    }

    // Low-health pulse & hurt flash
    if (s.status === 'playing' && s.health < 32 && s.health > 0) {
      const pulse = Math.pow(Math.max(0, Math.sin(s.elapsed * 4.2)), 4);
      ctx.fillStyle = `rgba(176, 36, 28, ${(0.08 + pulse * 0.14) * (1 - s.health / 34)})`;
      ctx.fillRect(0, 0, w, h);
    }
    if (s.hurtFlash > 0) {
      ctx.fillStyle = `rgba(196, 65, 50, ${s.hurtFlash * 0.65})`;
      ctx.fillRect(0, 0, w, h);
    }

    // 17. Compasses & minimap
    if (s.status === 'playing') {
      this.renderCompasses(ctx, s, viewLeft, viewTop);
      if (settings.showMinimap) {
        this.renderMinimap(ctx, s);
      }
    }
  }

  private renderFoamChunks(
    ctx: CanvasRenderingContext2D,
    cMinX: number,
    cMaxX: number,
    cMinY: number,
    cMaxY: number,
    left: number,
    top: number,
    w: number,
    h: number,
    elapsed: number,
    night: number,
    tide: TideType,
    simplified = false,
  ) {
    const tidePush = tide === 'Marea alta' ? -10 : 4;
    ctx.lineCap = 'round';
    ctx.lineWidth = simplified ? 3 : 4;
    for (let cy = cMinY; cy <= cMaxY; cy++) {
      for (let cx = cMinX; cx <= cMaxX; cx++) {
        const arr = this.assets.foamChunks.get(chunkKey(cx, cy));
        if (!arr) continue;
        for (let i = 0; i < arr.length; i += simplified ? 2 : 1) {
          const fp = arr[i];
          if (fp.x < left - 60 || fp.x > left + w + 60 || fp.y < top - 60 || fp.y > top + h + 60) continue;
          const wave = simplified ? 0.5 : (elapsed * 0.52 + fp.phase * 0.16) % 1;
          const dist = tidePush + Math.sin(wave * Math.PI) * 14;
          const fx = fp.x + fp.nx * dist;
          const fy = fp.y + fp.ny * dist;
          const alpha = Math.sin(wave * Math.PI) * (0.42 - night * 0.2);
          if (alpha <= 0.04) continue;
          const tx = -fp.ny;
          const ty = fp.nx;
          ctx.strokeStyle = `rgba(232, 246, 244, ${alpha})`;
          ctx.beginPath();
          ctx.moveTo(fx - tx * 24, fy - ty * 24);
          ctx.lineTo(fx + tx * 24, fy + ty * 24);
          ctx.stroke();
        }
      }
    }
  }

  private drawMicroProp(ctx: CanvasRenderingContext2D, p: MicroProp, elapsed: number) {
    const sway = Math.sin(elapsed * 2 + p.seed * 0.7) * 1.4;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.scale, p.scale);
    if (p.kind === 'grass') {
      ctx.strokeStyle = '#3e6e38';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-4, 2);
      ctx.lineTo(-6 + sway, -8);
      ctx.moveTo(0, 2);
      ctx.lineTo(sway, -10);
      ctx.moveTo(4, 2);
      ctx.lineTo(6 + sway, -7);
      ctx.stroke();
    } else if (p.kind === 'fern') {
      ctx.fillStyle = '#326636';
      for (let i = 0; i < 4; i++) {
        const a = p.rot + (i / 4) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * 7, Math.sin(a) * 4, 8, 2.8, a, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (p.kind === 'shell') {
      ctx.fillStyle = '#e8dfd0';
      ctx.beginPath();
      ctx.arc(0, 0, 3.4, 0, Math.PI, true);
      ctx.closePath();
      ctx.fill();
    } else if (p.kind === 'pebble') {
      ctx.fillStyle = 'rgba(136, 134, 126, 0.72)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.2, 2.6, p.rot, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'flower') {
      ctx.fillStyle = '#3a6b38';
      ctx.beginPath();
      ctx.arc(0, 0, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f0cc60';
      ctx.beginPath();
      ctx.arc(-1.8, -1, 1.9, 0, Math.PI * 2);
      ctx.arc(2, 1.2, 1.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'leaf_pile') {
      ctx.fillStyle = 'rgba(116, 80, 42, 0.65)';
      ctx.beginPath();
      ctx.ellipse(-2, 0, 5, 2.4, 0.4, 0, Math.PI * 2);
      ctx.ellipse(3, 1, 4.2, 2.2, -0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'reed') {
      ctx.strokeStyle = '#5a7242';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-2, 3);
      ctx.lineTo(-1 + sway, -13);
      ctx.moveTo(2, 3);
      ctx.lineTo(3 + sway, -11);
      ctx.stroke();
    } else if (p.kind === 'lily') {
      ctx.fillStyle = '#3b6b42';
      ctx.beginPath();
      ctx.arc(0, 0, 6.5, 0.25, Math.PI * 2 - 0.25);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
    } else if (p.kind === 'lava_crack') {
      ctx.strokeStyle = `rgba(240, 108, 42, ${0.4 + Math.sin(elapsed * 3 + p.seed) * 0.2})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-7, -2);
      ctx.lineTo(0, 2);
      ctx.lineTo(8, -3);
      ctx.stroke();
    }
    ctx.restore();
  }

  private castShadow(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    rx: number,
    ry: number,
    sx: number,
    sy: number,
    enabled: boolean,
    alpha = 0.3,
  ) {
    if (!enabled) return;
    ctx.fillStyle = `rgba(8, 12, 10, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(x + sx * rx * 0.38, y + sy * ry * 0.3, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  private renderResource(
    ctx: CanvasRenderingContext2D,
    r: ResourceNode,
    elapsed: number,
    sxSun: number,
    sySun: number,
    shadows: boolean,
  ) {
    const sx = r.x + (r.shake > 0 ? Math.sin(elapsed * 75) * 4 : 0);
    const sy = r.y;
    const sway = Math.sin(elapsed * 1.4 + r.variant * 1.8 + r.x * 0.006) * 2.8;
    const flash = r.hitFlash > 0;

    if (r.kind === 'tree' || r.kind === 'mangrove_tree' || r.kind === 'apple_tree' || r.kind === 'ash_tree') {
      const isAsh = r.kind === 'ash_tree';
      this.castShadow(ctx, sx, sy + 8, r.radius + 16, r.radius * 0.56, sxSun, sySun, shadows, 0.34);
      if (r.kind === 'mangrove_tree') {
        ctx.fillStyle = 'rgba(24, 48, 40, 0.5)';
        ctx.beginPath();
        ctx.ellipse(sx, sy + 6, 30, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#3e3022';
        ctx.lineWidth = 4;
        for (const ox of [-18, -9, 9, 18]) {
          ctx.beginPath();
          ctx.moveTo(sx + ox * 0.2, sy - 16);
          ctx.lineTo(sx + ox, sy + 9);
          ctx.stroke();
        }
      }
      ctx.fillStyle = flash ? '#fff' : isAsh ? '#312b29' : r.kind === 'mangrove_tree' ? '#483b2c' : '#5e4128';
      ctx.fillRect(sx - 7, sy - 28, 14, 34);
      ctx.fillStyle = flash ? '#fff' : isAsh ? '#4d413e' : r.kind === 'mangrove_tree' ? '#63533d' : '#855c39';
      ctx.fillRect(sx - 6, sy - 28, 6, 34);

      const cx = sx + sway * 0.65;
      const cy = sy - 38;
      ctx.fillStyle = flash ? '#f5efe2' : isAsh ? '#2e2625' : r.kind === 'mangrove_tree' ? '#1c3a25' : '#1b3e24';
      ctx.beginPath();
      ctx.arc(cx - 14, cy + 5, 17, 0, Math.PI * 2);
      ctx.arc(cx + 14, cy + 6, 16, 0, Math.PI * 2);
      ctx.arc(cx, cy - 2, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = flash ? '#fff' : isAsh ? '#593326' : r.kind === 'apple_tree' ? '#367538' : r.kind === 'mangrove_tree' ? '#2c5938' : '#316932';
      ctx.beginPath();
      ctx.arc(cx - 12, cy - 4, 14, 0, Math.PI * 2);
      ctx.arc(cx + 11, cy - 4, 13, 0, Math.PI * 2);
      ctx.arc(cx, cy - 12, 17, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = flash ? '#fff' : isAsh ? '#a64d2c' : '#5b9647';
      ctx.beginPath();
      ctx.arc(cx - 8, cy - 14, 9, 0, Math.PI * 2);
      ctx.arc(cx + 4, cy - 16, 8, 0, Math.PI * 2);
      ctx.fill();

      if (r.kind === 'apple_tree' && !flash) {
        ctx.fillStyle = '#d94534';
        for (const [ax, ay] of [[-12, -2], [9, -6], [-2, -14], [12, 4], [-7, 5]]) {
          ctx.beginPath();
          ctx.arc(cx + ax, cy + ay, 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (isAsh && !flash) {
        ctx.fillStyle = '#f0893e';
        for (const [ex, ey] of [[-10, -8], [7, -11], [2, -2]]) {
          ctx.beginPath();
          ctx.arc(cx + ex, cy + ey, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (r.kind === 'palm' || r.kind === 'banana_tree') {
      this.castShadow(ctx, sx + 10, sy + 6, 28, 12, sxSun, sySun, shadows, 0.28);
      const lean = (r.variant % 2 === 0 ? 1 : -1) * 12;
      const tx = sx + lean + sway * 0.5;
      const ty = sy - 44;
      ctx.strokeStyle = '#6e5032';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, sy + 4);
      ctx.quadraticCurveTo(sx + lean * 0.5, sy - 20, tx, ty);
      ctx.stroke();

      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + r.variant * 0.4;
        ctx.strokeStyle = flash ? '#fff' : i % 2 === 0 ? '#326a30' : '#4f8c42';
        ctx.lineWidth = 8.5;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.quadraticCurveTo(tx + Math.cos(a) * 16, ty + Math.sin(a) * 8 - 8, tx + Math.cos(a) * 32, ty + Math.sin(a) * 17 + 6);
        ctx.stroke();
      }
      if (r.kind === 'palm') {
        ctx.fillStyle = '#5c3c22';
        ctx.beginPath();
        ctx.arc(tx - 4, ty + 4, 4.5, 0, Math.PI * 2);
        ctx.arc(tx + 4, ty + 5, 4.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Golden banana bunch
        ctx.fillStyle = '#e8c448';
        for (const [bx, by] of [[-4, 5], [0, 8], [4, 5]]) {
          ctx.beginPath();
          ctx.ellipse(tx + bx, ty + by, 2.8, 6.2, bx * 0.08, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (r.kind === 'rock' || r.kind === 'flint_rock' || r.kind === 'iron_ore') {
      this.castShadow(ctx, sx, sy + 6, r.radius + 6, r.radius * 0.52, sxSun, sySun, shadows, 0.34);
      const isFlint = r.kind === 'flint_rock';
      const isIron = r.kind === 'iron_ore';
      ctx.fillStyle = flash ? '#fff' : isFlint ? '#364047' : isIron ? '#4a4a48' : '#555956';
      ctx.beginPath();
      ctx.moveTo(sx - 25, sy + 8);
      ctx.lineTo(sx - 20, sy - 11);
      ctx.lineTo(sx - 5, sy - 23);
      ctx.lineTo(sx + 16, sy - 17);
      ctx.lineTo(sx + 25, sy - 1);
      ctx.lineTo(sx + 22, sy + 10);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = flash ? '#fff' : isFlint ? '#5d6e7b' : isIron ? '#78736c' : '#858a85';
      ctx.beginPath();
      ctx.moveTo(sx - 20, sy - 11);
      ctx.lineTo(sx - 5, sy - 23);
      ctx.lineTo(sx + 8, sy - 10);
      ctx.lineTo(sx - 10, sy + 2);
      ctx.closePath();
      ctx.fill();

      if (isFlint && !flash) {
        ctx.strokeStyle = '#a5d2ea';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(sx - 10, sy - 12);
        ctx.lineTo(sx + 3, sy - 6);
        ctx.lineTo(sx + 11, sy - 14);
        ctx.stroke();
      } else if (isIron && !flash) {
        ctx.fillStyle = '#d48d59';
        for (const [ox, oy] of [[-8, -9], [4, -5], [9, -12], [-2, 1]]) {
          ctx.beginPath();
          ctx.arc(sx + ox, sy + oy, 3.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (r.kind === 'salt_rock') {
      this.castShadow(ctx, sx, sy + 5, 19, 8, sxSun, sySun, shadows, 0.28);
      ctx.fillStyle = flash ? '#fff' : '#ccd4d8';
      ctx.beginPath();
      ctx.moveTo(sx - 16, sy + 6);
      ctx.lineTo(sx - 8, sy - 11);
      ctx.lineTo(sx + 5, sy - 14);
      ctx.lineTo(sx + 16, sy + 2);
      ctx.lineTo(sx + 12, sy + 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f5f8fa';
      ctx.beginPath();
      ctx.moveTo(sx - 8, sy - 11);
      ctx.lineTo(sx + 5, sy - 14);
      ctx.lineTo(sx + 4, sy + 2);
      ctx.lineTo(sx - 10, sy + 3);
      ctx.closePath();
      ctx.fill();
      // Subtle sparkle glint
      if (!flash && Math.sin(elapsed * 3.5 + r.x) > 0.4) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(sx - 1, sy - 9, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (r.kind === 'crystal_node') {
      this.castShadow(ctx, sx, sy + 7, 26, 11, sxSun, sySun, shadows, 0.34);
      ctx.fillStyle = '#383d45';
      ctx.beginPath();
      ctx.ellipse(sx, sy + 4, 22, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      const shards: [number, number, number][] = [[-11, -24, -0.35], [1, -34, 0.05], [12, -22, 0.4]];
      for (const [ox, h, rot] of shards) {
        ctx.save();
        ctx.translate(sx + ox * 0.6, sy + 2);
        ctx.rotate(rot);
        ctx.fillStyle = flash ? '#fff' : '#4ec3e8';
        ctx.beginPath();
        ctx.moveTo(-6, 0);
        ctx.lineTo(0, h);
        ctx.lineTo(6, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#b9f2ff';
        ctx.beginPath();
        ctx.moveTo(-2, -2);
        ctx.lineTo(0, h + 2);
        ctx.lineTo(2, -4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    } else if (r.kind === 'ruin_pillar') {
      this.castShadow(ctx, sx, sy + 10, 28, 13, sxSun, sySun, shadows, 0.38);
      ctx.fillStyle = '#7e7d6c';
      ctx.fillRect(sx - 18, sy - 42, 36, 48);
      ctx.fillStyle = '#a8a692';
      ctx.fillRect(sx - 18, sy - 42, 14, 48);
      ctx.fillStyle = '#626152';
      ctx.fillRect(sx - 22, sy - 48, 44, 10);
      ctx.fillRect(sx - 22, sy + 2, 44, 10);
      // Moss vine
      ctx.fillStyle = '#4c7a44';
      ctx.fillRect(sx + 6, sy - 38, 6, 22);
    } else if (r.kind === 'driftwood') {
      ctx.strokeStyle = flash ? '#fff' : '#856a4e';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx - 18, sy + 2);
      ctx.lineTo(sx + 18, sy - 4);
      ctx.stroke();
    } else if (r.kind === 'bush_red' || r.kind === 'bush_black') {
      this.castShadow(ctx, sx, sy + 6, 20, 10, sxSun, sySun, shadows, 0.28);
      ctx.fillStyle = flash ? '#fff' : '#244a2a';
      ctx.beginPath();
      ctx.arc(sx - 7, sy - 2, 12, 0, Math.PI * 2);
      ctx.arc(sx + 7, sy - 2, 12, 0, Math.PI * 2);
      ctx.arc(sx, sy - 9, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = r.kind === 'bush_red' ? '#cf3f30' : '#3a2247';
      for (const [bx, by] of [[-7, -6], [4, -9], [-1, 1], [7, -2]]) {
        ctx.beginPath();
        ctx.arc(sx + bx, sy + by, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (r.kind === 'herb') {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        ctx.fillStyle = flash ? '#fff' : i % 2 === 0 ? '#408f54' : '#65b878';
        ctx.beginPath();
        ctx.ellipse(sx + Math.cos(a) * 8, sy + Math.sin(a) * 5, 8.5, 3.4, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#f2e098';
      ctx.beginPath();
      ctx.arc(sx, sy - 2, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (r.kind === 'carrot_patch') {
      ctx.fillStyle = 'rgba(72, 54, 34, 0.6)';
      ctx.beginPath();
      ctx.ellipse(sx, sy + 2, 18, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      for (const ox of [-8, 0, 8]) {
        ctx.fillStyle = '#eb8428';
        ctx.beginPath();
        ctx.arc(sx + ox, sy + 1, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#4e9c46';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(sx + ox, sy - 2);
        ctx.lineTo(sx + ox - 3, sy - 11);
        ctx.moveTo(sx + ox, sy - 2);
        ctx.lineTo(sx + ox + 3, sy - 10);
        ctx.stroke();
      }
    } else if (r.kind === 'crate') {
      this.castShadow(ctx, sx, sy + 10, 22, 10, sxSun, sySun, shadows, 0.34);
      ctx.fillStyle = flash ? '#fff' : '#8c633b';
      ctx.fillRect(sx - 18, sy - 17, 36, 27);
      ctx.strokeStyle = '#472f19';
      ctx.lineWidth = 3;
      ctx.strokeRect(sx - 18, sy - 17, 36, 27);
      ctx.beginPath();
      ctx.moveTo(sx - 16, sy - 15);
      ctx.lineTo(sx + 16, sy + 8);
      ctx.stroke();
    } else if (r.kind === 'barrel') {
      this.castShadow(ctx, sx, sy + 10, 19, 8, sxSun, sySun, shadows, 0.32);
      ctx.fillStyle = flash ? '#fff' : '#7d5530';
      ctx.beginPath();
      ctx.roundRect(sx - 14, sy - 15, 28, 26, 7);
      ctx.fill();
      ctx.strokeStyle = '#383430';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sx - 14, sy - 5);
      ctx.lineTo(sx + 14, sy - 5);
      ctx.moveTo(sx - 14, sy + 4);
      ctx.lineTo(sx + 14, sy + 4);
      ctx.stroke();
    } else if (r.kind === 'radio_wreck') {
      this.castShadow(ctx, sx, sy + 8, 26, 11, sxSun, sySun, shadows, 0.34);
      ctx.fillStyle = flash ? '#fff' : '#4a5458';
      ctx.fillRect(sx - 21, sy - 17, 42, 26);
      ctx.fillStyle = '#d98a36';
      ctx.fillRect(sx - 13, sy - 10, 10, 5);
      ctx.strokeStyle = '#9aa8ad';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(sx + 12, sy - 17);
      ctx.lineTo(sx + 22, sy - 44);
      ctx.stroke();
    } else if (r.kind === 'spring') {
      ctx.fillStyle = '#40504e';
      ctx.beginPath();
      ctx.ellipse(sx, sy, 62, 44, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2d8ba3';
      ctx.beginPath();
      ctx.ellipse(sx, sy, 48, 33, 0, 0, Math.PI * 2);
      ctx.fill();
      const rad = 10 + ((elapsed * 16) % 32);
      ctx.strokeStyle = `rgba(218, 250, 252, ${Math.max(0, 0.5 - rad / 64)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(sx, sy, rad, rad * 0.66, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (r.kind === 'ship_wreck') {
      this.castShadow(ctx, sx, sy + 14, 72, 28, sxSun, sySun, shadows, 0.36);
      ctx.fillStyle = '#5c3f26';
      ctx.beginPath();
      ctx.ellipse(sx, sy, 68, 28, -0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8b6848';
      ctx.lineWidth = 4;
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.moveTo(sx + i * 16, sy - 18);
        ctx.lineTo(sx + i * 14, sy + 17);
        ctx.stroke();
      }
      ctx.strokeStyle = '#4e341e';
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(sx - 12, sy - 6);
      ctx.lineTo(sx - 22, sy - 54);
      ctx.stroke();
      ctx.fillStyle = '#ddd0b7';
      ctx.beginPath();
      ctx.moveTo(sx - 22, sy - 52);
      ctx.quadraticCurveTo(sx + 10, sy - 38, sx + 22, sy - 26);
      ctx.lineTo(sx - 10, sy - 10);
      ctx.closePath();
      ctx.fill();
    } else if (r.kind === 'fishing_spot') {
      const rad = 10 + ((elapsed * 18) % 24);
      ctx.fillStyle = 'rgba(72, 182, 204, 0.28)';
      ctx.beginPath();
      ctx.ellipse(sx, sy, 34, 23, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(220, 250, 255, ${Math.max(0, 0.6 - rad / 42)})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(sx, sy, rad, rad * 0.66, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (r.kind === 'shell_pile') {
      ctx.fillStyle = flash ? '#fff' : '#e8dec8';
      ctx.beginPath();
      ctx.arc(sx - 6, sy, 5.5, Math.PI, 0);
      ctx.arc(sx + 6, sy + 2, 5.2, Math.PI, 0);
      ctx.arc(sx, sy - 4, 6, Math.PI, 0);
      ctx.fill();
    } else if (r.kind === 'mushroom_patch') {
      for (const [ox, oy, rad, col] of [[-8, 2, 7, '#c95a3e'], [7, 3, 6, '#d97a38'], [0, -4, 9, '#b84830']] as [number, number, number, string][]) {
        ctx.fillStyle = '#e6dac2';
        ctx.fillRect(sx + ox - 2, sy + oy - 2, 4, 8);
        ctx.fillStyle = flash ? '#fff' : col;
        ctx.beginPath();
        ctx.arc(sx + ox, sy + oy - 2, rad, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
      }
    }

    if (r.hp < r.maxHp && r.maxHp < 500) {
      const bw = 38;
      ctx.fillStyle = 'rgba(10,14,13,0.85)';
      ctx.fillRect(sx - bw / 2, sy - 58, bw, 5);
      ctx.fillStyle = '#d98a36';
      ctx.fillRect(sx - bw / 2, sy - 58, bw * Math.max(0, r.hp / r.maxHp), 5);
    }
  }

  private renderStructure(
    ctx: CanvasRenderingContext2D,
    st: WorldStructure,
    elapsed: number,
    sxSun: number,
    sySun: number,
    shadows: boolean,
    night: number,
  ) {
    const pop = st.placePop ?? 0;
    if (pop > 0) {
      const sc = 1 + Math.sin(pop * Math.PI) * 0.22 - pop * 0.14;
      ctx.save();
      ctx.translate(st.x, st.y);
      ctx.scale(sc, sc);
      ctx.translate(-st.x, -st.y);
    }

    if (st.kind === 'campfire') {
      ctx.fillStyle = 'rgba(20, 16, 13, 0.55)';
      ctx.beginPath();
      ctx.ellipse(st.x, st.y + 1, 24, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#626664';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(st.x + Math.cos(a) * 16, st.y + Math.sin(a) * 10, 5.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#4e331e';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(st.x - 10, st.y - 4);
      ctx.lineTo(st.x + 10, st.y + 4);
      ctx.moveTo(st.x + 10, st.y - 4);
      ctx.lineTo(st.x - 10, st.y + 4);
      ctx.stroke();

      if (st.fuel > 0) {
        const f1 = Math.sin(elapsed * 18 + st.x) * 3.5;
        ctx.fillStyle = '#cf521e';
        ctx.beginPath();
        ctx.moveTo(st.x - 11, st.y + 2);
        ctx.quadraticCurveTo(st.x, st.y - 28 - f1, st.x + 11, st.y + 2);
        ctx.fill();
        ctx.fillStyle = '#f5b242';
        ctx.beginPath();
        ctx.moveTo(st.x - 6, st.y + 2);
        ctx.quadraticCurveTo(st.x, st.y - 18 - f1 * 0.7, st.x + 6, st.y + 2);
        ctx.fill();
      }
    } else if (st.kind === 'shelter') {
      this.castShadow(ctx, st.x, st.y + 18, 50, 20, sxSun, sySun, shadows, 0.38);
      ctx.fillStyle = '#6c4c2f';
      ctx.fillRect(st.x - 38, st.y - 12, 8, 28);
      ctx.fillRect(st.x + 30, st.y - 12, 8, 28);
      ctx.fillStyle = '#cbbba0';
      ctx.beginPath();
      ctx.moveTo(st.x - 45, st.y + 6);
      ctx.lineTo(st.x, st.y - 36);
      ctx.lineTo(st.x + 45, st.y + 6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#4e351e';
      ctx.lineWidth = 2.4;
      ctx.stroke();
    } else if (st.kind === 'house' || st.kind === 'big_house') {
      const big = st.kind === 'big_house';
      const hw = big ? 66 : 48;
      const hh = big ? 46 : 36;
      this.castShadow(ctx, st.x, st.y + 20, hw + 14, 24, sxSun, sySun, shadows, 0.42);

      // Stone foundation
      ctx.fillStyle = '#5a5c58';
      ctx.fillRect(st.x - hw - 3, st.y + 6, (hw + 3) * 2, 12);

      // Timber/stone walls
      ctx.fillStyle = big ? '#8d8b7d' : '#855f3c';
      ctx.fillRect(st.x - hw, st.y - hh + 12, hw * 2, hh);
      ctx.strokeStyle = '#382515';
      ctx.lineWidth = 2.4;
      ctx.strokeRect(st.x - hw, st.y - hh + 12, hw * 2, hh);

      // Plank seams
      if (!big) {
        ctx.strokeStyle = 'rgba(42, 26, 14, 0.45)';
        ctx.lineWidth = 1.4;
        for (let py = st.y - hh + 20; py < st.y + 10; py += 9) {
          ctx.beginPath();
          ctx.moveTo(st.x - hw, py);
          ctx.lineTo(st.x + hw, py);
          ctx.stroke();
        }
      }

      // Cozy wooden door
      ctx.fillStyle = '#4d321c';
      ctx.fillRect(st.x - 11, st.y - 16, 22, 28);
      ctx.fillStyle = '#e5bd6f';
      ctx.beginPath();
      ctx.arc(st.x + 6, st.y - 2, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Glowing windows at dusk/night!
      const winColor = night > 0.25 ? '#ffd478' : '#7ea8b8';
      for (const wx of big ? [-42, 24] : [-32, 16]) {
        ctx.fillStyle = '#3a2616';
        ctx.fillRect(st.x + wx - 2, st.y - 18, 18, 16);
        ctx.fillStyle = winColor;
        ctx.fillRect(st.x + wx, st.y - 16, 14, 12);
        ctx.strokeStyle = '#3a2616';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(st.x + wx + 7, st.y - 16);
        ctx.lineTo(st.x + wx + 7, st.y - 4);
        ctx.stroke();
      }

      // Stone chimney
      ctx.fillStyle = '#5f6360';
      ctx.fillRect(st.x + hw - 22, st.y - hh - 32, 14, 28);

      // Pitched shingle roof
      ctx.fillStyle = big ? '#3e5c52' : '#7d3f2b';
      ctx.beginPath();
      ctx.moveTo(st.x - hw - 10, st.y - hh + 14);
      ctx.lineTo(st.x, st.y - hh - (big ? 38 : 26));
      ctx.lineTo(st.x + hw + 10, st.y - hh + 14);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#241812';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Roof ridge highlight
      ctx.strokeStyle = big ? '#5e887a' : '#ad5c40';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(st.x - hw - 4, st.y - hh + 12);
      ctx.lineTo(st.x, st.y - hh - (big ? 36 : 24));
      ctx.stroke();
    } else if (st.kind === 'chest') {
      this.castShadow(ctx, st.x, st.y + 8, 22, 9, sxSun, sySun, shadows, 0.34);
      ctx.fillStyle = '#784f2a';
      ctx.fillRect(st.x - 18, st.y - 12, 36, 22);
      ctx.fillStyle = '#9c6c3e';
      ctx.fillRect(st.x - 18, st.y - 18, 36, 9);
      ctx.strokeStyle = '#332418';
      ctx.lineWidth = 2.2;
      ctx.strokeRect(st.x - 18, st.y - 18, 36, 28);
      // Iron straps
      ctx.fillStyle = '#4a4e50';
      ctx.fillRect(st.x - 12, st.y - 18, 4, 28);
      ctx.fillRect(st.x + 8, st.y - 18, 4, 28);
      // Brass latch
      ctx.fillStyle = '#f0c45f';
      ctx.fillRect(st.x - 3, st.y - 10, 6, 7);
    } else if (st.kind === 'garden') {
      ctx.fillStyle = '#6c4b2e';
      ctx.fillRect(st.x - 32, st.y - 20, 64, 40);
      ctx.fillStyle = '#3b2b1d';
      ctx.fillRect(st.x - 28, st.y - 16, 56, 32);
      const ready = Boolean(st.gardenReady);
      for (const gx of [-18, -6, 6, 18]) {
        for (const gy of [-8, 6]) {
          ctx.fillStyle = ready ? '#59b55d' : '#407542';
          ctx.beginPath();
          ctx.arc(st.x + gx, st.y + gy, ready ? 5.5 : 3, 0, Math.PI * 2);
          ctx.fill();
          if (ready) {
            ctx.fillStyle = gx % 12 === 0 ? '#eb8428' : '#e0503e';
            ctx.beginPath();
            ctx.arc(st.x + gx + 1, st.y + gy + 1, 2.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      if (ready) {
        ctx.font = '700 11px "DM Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#f2c779';
        ctx.fillText('¡Cosecha!', st.x, st.y - 25);
      }
    } else if (st.kind === 'trap') {
      const caught = Boolean(st.trapCaught);
      ctx.fillStyle = caught ? 'rgba(118, 84, 48, 0.72)' : 'rgba(62, 48, 32, 0.35)';
      ctx.strokeStyle = '#8b633c';
      ctx.lineWidth = 2.6;
      ctx.fillRect(st.x - 16, st.y - 10, 32, 20);
      ctx.strokeRect(st.x - 16, st.y - 10, 32, 20);
      ctx.fillStyle = caught ? '#f2c779' : '#c94c38';
      ctx.beginPath();
      ctx.arc(st.x, st.y, caught ? 4.5 : 3, 0, Math.PI * 2);
      ctx.fill();
      if (caught) {
        ctx.font = '700 11px "DM Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#f2c779';
        ctx.fillText('¡Presa!', st.x, st.y - 18);
      }
    } else if (st.kind === 'rug') {
      ctx.fillStyle = '#8f3a2e';
      ctx.strokeStyle = '#3d1912';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(st.x - 36, st.y - 22, 72, 44, 5);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#e0aa53';
      ctx.lineWidth = 2;
      ctx.strokeRect(st.x - 29, st.y - 15, 58, 30);
      ctx.fillStyle = '#3b6b6e';
      ctx.fillRect(st.x - 16, st.y - 8, 32, 16);
      ctx.fillStyle = '#e8c474';
      ctx.beginPath();
      ctx.moveTo(st.x, st.y - 6);
      ctx.lineTo(st.x + 8, st.y);
      ctx.lineTo(st.x, st.y + 6);
      ctx.lineTo(st.x - 8, st.y);
      ctx.closePath();
      ctx.fill();
    } else if (st.kind === 'chair') {
      this.castShadow(ctx, st.x, st.y + 6, 14, 7, sxSun, sySun, shadows, 0.3);
      // Legs
      ctx.strokeStyle = '#4f3218';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(st.x - 9, st.y + 2);
      ctx.lineTo(st.x - 9, st.y + 12);
      ctx.moveTo(st.x + 9, st.y + 2);
      ctx.lineTo(st.x + 9, st.y + 12);
      ctx.stroke();
      // Backrest
      ctx.fillStyle = '#8f5d32';
      ctx.strokeStyle = '#362110';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(st.x - 11, st.y - 18, 22, 14, 3);
      ctx.fill();
      ctx.stroke();
      // Seat cushion
      ctx.fillStyle = '#b57b45';
      ctx.beginPath();
      ctx.roundRect(st.x - 12, st.y - 6, 24, 10, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#a84739';
      ctx.fillRect(st.x - 9, st.y - 4, 18, 5);
    } else if (st.kind === 'bench') {
      this.castShadow(ctx, st.x, st.y + 7, 28, 8, sxSun, sySun, shadows, 0.32);
      ctx.strokeStyle = '#4f3218';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(st.x - 20, st.y + 3);
      ctx.lineTo(st.x - 20, st.y + 12);
      ctx.moveTo(st.x + 20, st.y + 3);
      ctx.lineTo(st.x + 20, st.y + 12);
      ctx.stroke();
      ctx.fillStyle = '#996a3b';
      ctx.strokeStyle = '#362110';
      ctx.lineWidth = 1.6;
      ctx.fillRect(st.x - 26, st.y - 13, 52, 6);
      ctx.strokeRect(st.x - 26, st.y - 13, 52, 6);
      ctx.fillStyle = '#bd8751';
      ctx.beginPath();
      ctx.roundRect(st.x - 28, st.y - 5, 56, 10, 3);
      ctx.fill();
      ctx.stroke();
    } else if (st.kind === 'table') {
      this.castShadow(ctx, st.x, st.y + 12, 34, 12, sxSun, sySun, shadows, 0.35);
      // Legs
      ctx.strokeStyle = '#4d3017';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(st.x - 24, st.y + 4);
      ctx.lineTo(st.x - 24, st.y + 17);
      ctx.moveTo(st.x + 24, st.y + 4);
      ctx.lineTo(st.x + 24, st.y + 17);
      ctx.stroke();
      // Wooden tabletop
      ctx.fillStyle = '#8d5b30';
      ctx.strokeStyle = '#2f1e0e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(st.x - 32, st.y - 14, 64, 24, 5);
      ctx.fill();
      ctx.stroke();
      // Plank grain
      ctx.strokeStyle = 'rgba(240, 200, 145, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(st.x - 28, st.y - 6);
      ctx.lineTo(st.x + 28, st.y - 6);
      ctx.moveTo(st.x - 28, st.y + 2);
      ctx.lineTo(st.x + 28, st.y + 2);
      ctx.stroke();
      // Table runner + cozy bowl & mug
      ctx.fillStyle = '#c4a87c';
      ctx.fillRect(st.x - 10, st.y - 13, 20, 22);
      ctx.fillStyle = '#e8dfd0';
      ctx.beginPath();
      ctx.ellipse(st.x - 2, st.y - 3, 7, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c46a35';
      ctx.beginPath();
      ctx.ellipse(st.x - 2, st.y - 3, 4.5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      // Subtle steam rising from warm meal
      const steam = (elapsed * 18) % 14;
      ctx.strokeStyle = `rgba(255, 248, 232, ${0.45 * (1 - steam / 14)})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(st.x - 3, st.y - 7 - steam * 0.6);
      ctx.lineTo(st.x - 1, st.y - 12 - steam * 0.6);
      ctx.stroke();
      // Small wooden mug
      ctx.fillStyle = '#735032';
      ctx.fillRect(st.x + 12, st.y - 7, 7, 8);
    } else if (st.kind === 'bed') {
      this.castShadow(ctx, st.x, st.y + 12, 38, 13, sxSun, sySun, shadows, 0.34);
      // Frame
      ctx.fillStyle = '#6e4522';
      ctx.strokeStyle = '#2c1a0c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(st.x - 34, st.y - 18, 68, 34, 4);
      ctx.fill();
      ctx.stroke();
      // Headboard
      ctx.fillStyle = '#523216';
      ctx.fillRect(st.x - 36, st.y - 23, 8, 42);
      // Mattress
      ctx.fillStyle = '#e5dac4';
      ctx.beginPath();
      ctx.roundRect(st.x - 28, st.y - 14, 58, 26, 3);
      ctx.fill();
      // Pillow
      ctx.fillStyle = '#f5f0e6';
      ctx.strokeStyle = '#a39782';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(st.x - 26, st.y - 12, 16, 22, 4);
      ctx.fill();
      ctx.stroke();
      // Cozy red/ochre quilt blanket
      ctx.fillStyle = '#9c4034';
      ctx.beginPath();
      ctx.roundRect(st.x - 7, st.y - 14, 38, 26, 3);
      ctx.fill();
      ctx.fillStyle = '#d99e4e';
      ctx.fillRect(st.x - 7, st.y - 14, 6, 26);
    } else if (st.kind === 'lamp') {
      this.castShadow(ctx, st.x, st.y + 5, 11, 5, sxSun, sySun, shadows, 0.3);
      // Base + iron post
      ctx.fillStyle = '#474744';
      ctx.beginPath();
      ctx.ellipse(st.x, st.y + 3, 9, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3b3733';
      ctx.fillRect(st.x - 2.5, st.y - 26, 5, 29);
      // Warm glowing lantern housing
      const flicker = 0.88 + Math.sin(elapsed * 12 + st.x) * 0.12;
      ctx.fillStyle = `rgba(255, 214, 102, ${flicker})`;
      ctx.strokeStyle = '#3b2e1e';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(st.x - 7, st.y - 36, 14, 14, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#36322e';
      ctx.beginPath();
      ctx.moveTo(st.x - 9, st.y - 36);
      ctx.lineTo(st.x, st.y - 43);
      ctx.lineTo(st.x + 9, st.y - 36);
      ctx.closePath();
      ctx.fill();
    }

    if (pop > 0) ctx.restore();
  }

  private renderDeathBag(ctx: CanvasRenderingContext2D, bag: DeathBag, elapsed: number) {
    const pulse = 0.55 + Math.sin(elapsed * 4.5) * 0.25;
    // Tall golden vertical light beam so player easily spots lost loot
    ctx.fillStyle = `rgba(255, 208, 102, ${0.18 * pulse})`;
    ctx.fillRect(bag.x - 12, bag.y - 140, 24, 144);
    ctx.fillStyle = `rgba(255, 232, 165, ${0.32 * pulse})`;
    ctx.fillRect(bag.x - 4, bag.y - 140, 8, 144);

    // Pulsing ring
    ctx.strokeStyle = `rgba(255, 212, 112, ${pulse})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(bag.x, bag.y + 4, 24 + Math.sin(elapsed * 4) * 3, 12, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Leather recovery pack
    ctx.fillStyle = '#6b4728';
    ctx.strokeStyle = '#ffd275';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bag.x - 12, bag.y - 14, 24, 20, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd275';
    ctx.fillRect(bag.x - 3, bag.y - 7, 6, 5);

    ctx.font = '700 11px "DM Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe59c';
    ctx.fillText(`Tus cosas (${bag.items.length})`, bag.x, bag.y - 24);
  }

  private renderVillager(
    ctx: CanvasRenderingContext2D,
    v: Villager,
    elapsed: number,
    sxSun: number,
    sySun: number,
    shadows: boolean,
  ) {
    const moving = Math.hypot(v.vx, v.vy) > 4;
    const bob = moving ? Math.abs(Math.sin(v.walkCycle)) * 3.4 : Math.sin(elapsed * 2.2 + v.x) * 0.7;
    const legSw = moving ? Math.sin(v.walkCycle) * 4.5 : 0;
    const armSw = moving ? Math.sin(v.walkCycle) * 4 : Math.sin(elapsed * 2.5 + v.y) * 0.8;
    const blink = (elapsed + v.x * 0.01) % 4.6 > 4.44;
    this.castShadow(ctx, v.x, v.y + 9, 15, 7.5, sxSun, sySun, shadows, 0.34);

    ctx.save();
    ctx.translate(v.x, v.y - bob);

    // Animated legs & boots
    ctx.fillStyle = '#2d332f';
    ctx.fillRect(-5, 3, 4.2, 6 + legSw * 0.35);
    ctx.fillRect(1, 3, 4.2, 6 - legSw * 0.35);
    ctx.fillStyle = '#3d281a';
    ctx.fillRect(-5.2, 7.5 + legSw * 0.4, 4.8, 3.8);
    ctx.fillRect(0.8, 7.5 - legSw * 0.4, 4.8, 3.8);

    // Swinging arms
    ctx.fillStyle = v.colorCoat;
    ctx.beginPath();
    ctx.roundRect(-13.5, -11 + armSw * 0.45, 4.5, 10, 2.2);
    ctx.roundRect(9, -11 - armSw * 0.45, 4.5, 10, 2.2);
    ctx.fill();

    // Role prop
    if (v.role === 'cazador') {
      ctx.strokeStyle = '#6c492a';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(12, -2 - armSw * 0.4);
      ctx.lineTo(15, -24 - armSw * 0.4);
      ctx.stroke();
      ctx.fillStyle = '#b9c4c9';
      ctx.beginPath();
      ctx.moveTo(15, -28 - armSw * 0.4);
      ctx.lineTo(12.5, -22 - armSw * 0.4);
      ctx.lineTo(17.5, -22 - armSw * 0.4);
      ctx.closePath();
      ctx.fill();
    } else if (v.role === 'recolector') {
      ctx.fillStyle = '#b58d52';
      ctx.beginPath();
      ctx.roundRect(-16, -5 + armSw * 0.35, 7, 6.5, 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#e8e0d2';
      ctx.fillRect(-15, -4 + armSw * 0.3, 6.5, 5.5);
      ctx.fillStyle = '#c4493b';
      ctx.fillRect(-12.5, -3 + armSw * 0.3, 1.5, 3.5);
    }

    // Role tunic with belt
    ctx.fillStyle = v.colorCoat;
    ctx.beginPath();
    ctx.roundRect(-10, -13, 20, 19, 5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(18, 20, 18, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#3d2817';
    ctx.fillRect(-9.5, 1.5, 19, 3);
    ctx.fillStyle = '#e0bc72';
    ctx.fillRect(-2, 1.5, 4, 3);

    // Head
    ctx.fillStyle = v.skinTone;
    ctx.beginPath();
    ctx.arc(0, -21, 9, 0, Math.PI * 2);
    ctx.fill();

    // Eyes with gentle blink
    if (!blink) {
      ctx.fillStyle = '#241a12';
      ctx.beginPath();
      ctx.arc(-3, -21, 1.35, 0, Math.PI * 2);
      ctx.arc(3, -21, 1.35, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#241a12';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-4.5, -21);
      ctx.lineTo(-1.5, -21);
      ctx.moveTo(1.5, -21);
      ctx.lineTo(4.5, -21);
      ctx.stroke();
    }

    // Role hat/hood accent
    if (v.role === 'cazador') {
      ctx.fillStyle = '#8c2d23';
      ctx.fillRect(-9, -28, 18, 4.5);
    } else if (v.role === 'medico') {
      ctx.fillStyle = '#f2ede2';
      ctx.fillRect(-7, -30, 14, 6);
      ctx.fillStyle = '#c4493b';
      ctx.fillRect(-1.5, -29, 3, 4);
      ctx.fillRect(-2.5, -28, 5, 2);
    } else {
      ctx.fillStyle = '#b89454';
      ctx.beginPath();
      ctx.ellipse(0, -27, 11, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#9c783d';
      ctx.beginPath();
      ctx.arc(0, -27.5, 6.2, Math.PI, 0);
      ctx.fill();
    }

    // Nameplate
    ctx.font = '600 10px "DM Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(10, 14, 13, 0.78)';
    const tag = v.rescued ? `${v.name}` : `¡Rescátame! (${v.name})`;
    ctx.fillText(tag, 0.5, -36.5);
    ctx.fillStyle = v.rescued ? '#e8dfce' : '#ffd275';
    ctx.fillText(tag, 0, -37);

    // Speech bubble
    if (v.speech && v.speechTimer > 0) {
      const tw = ctx.measureText(v.speech).width + 12;
      ctx.fillStyle = 'rgba(14, 18, 17, 0.9)';
      ctx.strokeStyle = 'rgba(217, 138, 54, 0.6)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(-tw / 2, -60, tw, 18, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f5ead6';
      ctx.fillText(v.speech, 0, -48);
    }
    ctx.restore();
  }

  private renderEscapeSite(
    ctx: CanvasRenderingContext2D,
    s: EscapeSite,
    elapsed: number,
    sxSun: number,
    sySun: number,
    shadows: boolean,
  ) {
    ctx.strokeStyle = 'rgba(242, 190, 92, 0.45)';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 8]);
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, s.radius, s.radius * 0.68, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    if (s.id === 'balsa') {
      if (s.stage >= 1) {
        this.castShadow(ctx, s.x, s.y + 12, 42, 18, sxSun, sySun, shadows, 0.32);
        for (let i = -2; i <= 2; i++) {
          ctx.fillStyle = i % 2 === 0 ? '#7d5938' : '#68482c';
          ctx.fillRect(s.x - 38, s.y + i * 10 - 4, 76, 8);
        }
      }
      if (s.stage >= 3) {
        const billow = Math.sin(elapsed * 2.5) * 6;
        ctx.strokeStyle = '#5c4028';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x, s.y - 62);
        ctx.stroke();
        ctx.fillStyle = '#ece2cc';
        ctx.beginPath();
        ctx.moveTo(s.x, s.y - 58);
        ctx.quadraticCurveTo(s.x + 36 + billow, s.y - 36, s.x + 28, s.y - 12);
        ctx.lineTo(s.x, s.y - 12);
        ctx.closePath();
        ctx.fill();
      }
    } else if (s.id === 'baliza') {
      ctx.fillStyle = '#4e5250';
      ctx.beginPath();
      ctx.ellipse(s.x, s.y, 38, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      if (s.stage >= 1) {
        ctx.fillStyle = '#6c492c';
        ctx.fillRect(s.x - 20, s.y - 14, 40, 20);
      }
      if (s.stage >= 2) {
        ctx.fillStyle = '#d8cbb3';
        ctx.beginPath();
        ctx.arc(s.x, s.y - 18, 11, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (s.id === 'radio') {
      ctx.strokeStyle = '#9aa6ab';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(s.x - 20, s.y + 12);
      ctx.lineTo(s.x, s.y - 76);
      ctx.lineTo(s.x + 20, s.y + 12);
      ctx.moveTo(s.x - 13, s.y - 22);
      ctx.lineTo(s.x + 13, s.y - 22);
      ctx.moveTo(s.x - 8, s.y - 46);
      ctx.lineTo(s.x + 8, s.y - 46);
      ctx.stroke();
      ctx.fillStyle = s.stage >= 3 ? '#69e891' : '#d98a36';
      ctx.beginPath();
      ctx.arc(s.x, s.y - 76, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.font = '600 11px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f2c779';
    ctx.fillText(`${s.label} · ${s.stage}/${s.maxStage}`, s.x, s.y + s.radius * 0.68 + 17);
  }

  private renderDrop(
    ctx: CanvasRenderingContext2D,
    d: GroundDrop,
    elapsed: number,
    px: number,
    py: number,
    isLow: boolean,
  ) {
    const bob = Math.sin(elapsed * 2.8 + d.bobPhase) * 2.2;
    const rarity = getDropRarity(d.name);
    const glowColor = getRarityGlowColor(rarity);
    const dist = Math.hypot(d.x - px, d.y - py);
    const near = dist < 115;

    // Ground contact shadow
    ctx.fillStyle = 'rgba(8, 12, 10, 0.36)';
    ctx.beginPath();
    ctx.ellipse(d.x, d.y + 8, 11.5 - bob * 0.25, 4.8 - bob * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle ground glow halo for uncommon/rare/epic items (or nearby focus)
    if (glowColor || near) {
      const pulse = isLow ? 0.55 : 0.45 + 0.22 * Math.sin(elapsed * 3.8 + d.bobPhase);
      ctx.save();
      ctx.globalAlpha = glowColor ? pulse : 0.24;
      ctx.strokeStyle = glowColor ?? '#f5ead2';
      ctx.lineWidth = rarity === 'epic' ? 2.2 : 1.6;
      ctx.beginPath();
      ctx.ellipse(d.x, d.y + 7.5, rarity === 'epic' ? 14.5 : 12.8, rarity === 'epic' ? 6.2 : 5.4, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Soft backlit aura disk behind icon so it pops clearly against dark grass/rock
    ctx.save();
    ctx.translate(d.x, d.y - 3 + bob);
    if (glowColor) {
      ctx.fillStyle = glowColor;
      ctx.globalAlpha = isLow ? 0.18 : rarity === 'epic' ? 0.24 + 0.08 * Math.sin(elapsed * 4 + d.bobPhase) : 0.16;
      ctx.beginPath();
      ctx.arc(0, 0, rarity === 'epic' ? 14.5 : 12.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = 'rgba(18, 16, 12, 0.26)';
      ctx.beginPath();
      ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Render crisp real item illustration
    ctx.scale(1.06, 1.06);
    drawFloorDropIcon(ctx, d.name, d.category);
    ctx.restore();

    // Twinkling star spark for rare/epic drops on balanced/high quality
    if (!isLow && (rarity === 'epic' || rarity === 'rare')) {
      const tw = Math.max(0, Math.sin(elapsed * 5.2 + d.bobPhase * 2));
      if (tw > 0.35) {
        const sr = (rarity === 'epic' ? 4.2 : 3.2) * tw;
        const sx = d.x + 9;
        const sy = d.y - 11 + bob;
        ctx.fillStyle = rarity === 'epic' ? '#fff4b8' : '#d6f7ff';
        ctx.beginPath();
        ctx.moveTo(sx, sy - sr);
        ctx.lineTo(sx + sr * 0.28, sy - sr * 0.28);
        ctx.lineTo(sx + sr, sy);
        ctx.lineTo(sx + sr * 0.28, sy + sr * 0.28);
        ctx.lineTo(sx, sy + sr);
        ctx.lineTo(sx - sr * 0.28, sy + sr * 0.28);
        ctx.lineTo(sx - sr, sy);
        ctx.lineTo(sx - sr * 0.28, sy - sr * 0.28);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Quantity stack badge (×2, ×3...)
    if (d.quantity > 1) {
      const qtyText = `×${d.quantity}`;
      ctx.font = '700 9px "IBM Plex Mono", ui-monospace, monospace';
      const tw = Math.ceil(ctx.measureText(qtyText).width);
      const bx = d.x + 7 - tw / 2;
      const by = d.y + 1 + bob;
      ctx.fillStyle = 'rgba(18, 22, 20, 0.88)';
      ctx.strokeStyle = glowColor ?? '#d9cbb0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(bx - 3, by - 7.5, tw + 6, 10.5, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff5dc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(qtyText, bx + tw / 2, by - 2);
      ctx.textBaseline = 'alphabetic';
    }

    // Nearby readable name pill
    if (near) {
      const alpha = dist < 85 ? 1 : Math.max(0, (115 - dist) / 30);
      const label = d.quantity > 1 ? `${d.name} ×${d.quantity}` : d.name;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '600 10px system-ui, -apple-system, sans-serif';
      const tw = Math.ceil(ctx.measureText(label).width);
      const lx = d.x;
      const ly = d.y - 21 + bob;
      ctx.fillStyle = 'rgba(14, 18, 16, 0.84)';
      ctx.strokeStyle = glowColor ?? 'rgba(232, 220, 194, 0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(lx - tw / 2 - 5, ly - 8, tw + 10, 13.5, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = glowColor ?? '#f5eedc';
      ctx.textAlign = 'center';
      ctx.fillText(label, lx, ly + 2);
      ctx.restore();
    }
  }

  private renderCreature(
    ctx: CanvasRenderingContext2D,
    c: Creature,
    elapsed: number,
    sxSun: number,
    sySun: number,
    shadows: boolean,
  ) {
    const flash = c.hitFlash > 0;
    const windup = c.state === 'windup';
    const wob = Math.sin(elapsed * 10 + c.x * 0.08) * 2;
    this.castShadow(ctx, c.x, c.y + c.radius * 0.55, c.radius + 3, c.radius * 0.48, sxSun, sySun, shadows, 0.32);

    ctx.save();
    ctx.translate(c.x, c.y);

    if (windup) {
      ctx.strokeStyle = 'rgba(224, 88, 68, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, c.radius + 10, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (c.kind === 'crab') {
      ctx.fillStyle = flash ? '#fff' : '#c94c38';
      ctx.beginPath();
      ctx.ellipse(0, 0, 11, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e87e5e';
      ctx.beginPath();
      ctx.arc(-10, -6, 4.4, 0, Math.PI * 2);
      ctx.arc(10, -6, 4.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (c.kind === 'rabbit') {
      ctx.fillStyle = flash ? '#fff' : '#cfc5b4';
      ctx.beginPath();
      ctx.ellipse(0, -wob * 0.5, 9, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-3, -10 - wob * 0.5, 2.5, 6, -0.2, 0, Math.PI * 2);
      ctx.ellipse(3, -10 - wob * 0.5, 2.5, 6, 0.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (c.kind === 'turtle') {
      ctx.fillStyle = '#536e42';
      ctx.beginPath();
      ctx.arc(15, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = flash ? '#fff' : '#3a5738';
      ctx.beginPath();
      ctx.ellipse(0, 0, 15, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#9aa876';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    } else if (c.kind === 'parrot') {
      const flap = Math.sin(elapsed * 16 + c.x) * 6;
      ctx.fillStyle = flash ? '#fff' : '#35a36c';
      ctx.beginPath();
      ctx.ellipse(0, -8 + wob, 9, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e05840';
      ctx.beginPath();
      ctx.moveTo(-2, -10 + wob);
      ctx.lineTo(-14, -14 + flap + wob);
      ctx.lineTo(-4, -4 + wob);
      ctx.fill();
      ctx.fillStyle = '#f2c44e';
      ctx.beginPath();
      ctx.arc(9, -9 + wob, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (c.kind === 'deer') {
      ctx.fillStyle = flash ? '#fff' : '#8c5e38';
      ctx.beginPath();
      ctx.ellipse(0, 0, 18, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(13, -11, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#dcd0b4';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(12, -16);
      ctx.lineTo(17, -25);
      ctx.moveTo(14, -16);
      ctx.lineTo(7, -24);
      ctx.stroke();
    } else if (c.kind === 'boar') {
      ctx.fillStyle = flash ? '#fff' : windup ? '#8f3a30' : '#4a3326';
      ctx.beginPath();
      ctx.ellipse(0, wob * 0.4, 21, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8dfd0';
      ctx.beginPath();
      ctx.moveTo(15, -4);
      ctx.lineTo(26, -10);
      ctx.lineTo(18, 3);
      ctx.fill();
    } else if (c.kind === 'wolf') {
      ctx.fillStyle = flash ? '#fff' : windup ? '#9e4740' : '#586066';
      ctx.beginPath();
      ctx.ellipse(0, wob * 0.3, 19, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(15, -7, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(12, -13);
      ctx.lineTo(14, -22);
      ctx.lineTo(18, -14);
      ctx.fill();
      ctx.fillStyle = '#f5d259';
      ctx.beginPath();
      ctx.arc(18, -8, 1.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (c.kind === 'spider') {
      ctx.strokeStyle = '#1b1a1e';
      ctx.lineWidth = 2.4;
      for (const s of [-1, 1]) {
        for (const ly of [-7, -2, 3, 8]) {
          ctx.beginPath();
          ctx.moveTo(s * 6, ly * 0.5);
          ctx.lineTo(s * 17, ly + wob * 0.5);
          ctx.stroke();
        }
      }
      ctx.fillStyle = flash ? '#fff' : '#26222c';
      ctx.beginPath();
      ctx.arc(-4, 0, 9, 0, Math.PI * 2);
      ctx.arc(7, -1, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e04f3e';
      ctx.beginPath();
      ctx.arc(10, -3, 1.5, 0, Math.PI * 2);
      ctx.arc(10, 1, 1.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (c.kind === 'snake') {
      ctx.strokeStyle = flash ? '#fff' : '#4f7d32';
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-14, 5);
      ctx.quadraticCurveTo(-2, -12 + wob, 13, 2);
      ctx.stroke();
      ctx.fillStyle = '#e05848';
      ctx.beginPath();
      ctx.arc(16, 2, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (c.kind === 'croc') {
      ctx.fillStyle = flash ? '#fff' : '#2d482d';
      ctx.beginPath();
      ctx.ellipse(0, 0, 32, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4f7048';
      for (let i = -20; i <= 16; i += 8) ctx.fillRect(i - 2, -5, 4.5, 4.5);
      ctx.fillStyle = '#e8c45e';
      ctx.beginPath();
      ctx.arc(20, -4, 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (c.kind === 'shadow' || c.kind === 'specter') {
      const isSpec = c.kind === 'specter';
      ctx.fillStyle = flash ? '#fff' : isSpec ? 'rgba(28, 16, 56, 0.88)' : 'rgba(14, 10, 22, 0.9)';
      ctx.beginPath();
      ctx.arc(0, -6 + wob, isSpec ? 22 : 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isSpec ? '#7be6ff' : '#eb634c';
      ctx.beginPath();
      ctx.arc(-6, -9 + wob, 3.4, 0, Math.PI * 2);
      ctx.arc(6, -9 + wob, 3.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (c.kind === 'golem') {
      // Mini-boss volcanic golem!
      ctx.fillStyle = flash ? '#fff' : '#332d2b';
      ctx.beginPath();
      ctx.roundRect(-24, -36 + wob * 0.5, 48, 42, 10);
      ctx.fill();
      ctx.strokeStyle = '#ff7236';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-14, -22);
      ctx.lineTo(-4, -12);
      ctx.lineTo(12, -20);
      ctx.moveTo(2, -12);
      ctx.lineTo(6, 0);
      ctx.stroke();
      // Glowing magma eyes
      ctx.fillStyle = '#ffd257';
      ctx.beginPath();
      ctx.arc(-8, -24 + wob * 0.5, 4, 0, Math.PI * 2);
      ctx.arc(8, -24 + wob * 0.5, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '700 10px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffaa66';
      ctx.fillText('JEFE · GÓLEM', 0, -48);
    }

    if (c.hp < c.maxHp || c.boss) {
      const bw = c.boss ? 56 : 34;
      ctx.fillStyle = 'rgba(10,14,13,0.85)';
      ctx.fillRect(-bw / 2, -c.radius - 18, bw, 5);
      ctx.fillStyle = c.boss ? '#ff7c3a' : '#c4493b';
      ctx.fillRect(-bw / 2, -c.radius - 18, bw * Math.max(0, c.hp / c.maxHp), 5);
    }
    ctx.restore();
  }

  private renderPlayer(
    ctx: CanvasRenderingContext2D,
    s: RenderContextState,
    sxSun: number,
    sySun: number,
    shadows: boolean,
    _night: number,
  ) {
    const moving = s.pSpeedCur > 5;
    const dashing = s.dashTimer > 0;
    const sitting = s.playerPosture === 'sit';
    const lying = s.playerPosture === 'lie';
    const eating = s.eatTimer > 0;
    const breath = Math.sin(s.elapsed * 2.8) * 1.1;
    const bob = dashing ? 6 : moving ? Math.abs(Math.sin(s.pWalkCycle)) * 4.4 : sitting || lying ? 0 : breath * 0.45;
    const legSwing = moving ? Math.sin(s.pWalkCycle) * 5.8 : 0;
    const armSwing = moving ? Math.sin(s.pWalkCycle) * 4.5 : 0;
    const dirX = Math.cos(s.pFacing);
    const dirY = Math.sin(s.pFacing);
    const facingBack = dirY < -0.35 && !lying;
    const blink = (s.elapsed % 4.4) > 4.24 || lying;

    if (s.status === 'playing' && s.activeTarget && !sitting && !lying) {
      ctx.strokeStyle = 'rgba(242, 194, 102, 0.72)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(s.activeTarget.x, s.activeTarget.y + 4, 24, 12, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Dash ghost afterimages for crisp dynamic feel
    if (dashing && s.settings.quality !== 'tv_low') {
      ctx.fillStyle = 'rgba(242, 200, 125, 0.28)';
      ctx.beginPath();
      ctx.arc(s.px - dirX * 16, s.py - 12 - dirY * 10, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(242, 200, 125, 0.14)';
      ctx.beginPath();
      ctx.arc(s.px - dirX * 30, s.py - 12 - dirY * 18, 10, 0, Math.PI * 2);
      ctx.fill();
    }

    if (!lying) {
      this.castShadow(ctx, s.px, s.py + 10, dashing ? 22 : sitting ? 15 : 17, 8, sxSun, sySun, shadows, 0.36);
    }

    // Scarf trail
    if (s.scarfTrail.length > 1 && !lying) {
      ctx.strokeStyle = '#cf5638';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      s.scarfTrail.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();
    }

    const coatCol =
      s.hurtFlash > 0
        ? '#d94d3d'
        : s.armorTier === 3
          ? '#7f8c94'
          : s.armorTier === 2
            ? '#dbd0b8'
            : s.armorTier === 1
              ? '#8c5a34'
              : '#4a6e59';

    // Cozy sleeping pose tucked neatly inside the bed!
    if (lying) {
      ctx.save();
      ctx.translate(s.px - 16, s.py - 2 + Math.sin(s.elapsed * 1.9) * 0.6);
      // Head on pillow
      ctx.fillStyle = '#e8c196';
      ctx.beginPath();
      ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
      ctx.fill();
      // Hair / helmet off slightly
      ctx.fillStyle = '#261a12';
      ctx.beginPath();
      ctx.arc(-2, -1, 9.6, Math.PI * 0.55, Math.PI * 1.65);
      ctx.fill();
      ctx.fillStyle = '#c44e32';
      ctx.fillRect(-7, -8, 4, 16);
      // Closed peaceful eyes
      ctx.strokeStyle = '#241a12';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(2, -4.5);
      ctx.lineTo(2, -1.5);
      ctx.moveTo(2, 1.5);
      ctx.lineTo(2, 4.5);
      ctx.stroke();
      // Blanket top fold pulled over shoulders
      ctx.fillStyle = '#9c4034';
      ctx.beginPath();
      ctx.roundRect(9, -12, 34, 24, 4);
      ctx.fill();
      ctx.fillStyle = '#d99e4e';
      ctx.fillRect(9, -12, 5.5, 24);
      ctx.restore();
      return;
    }

    ctx.save();
    ctx.translate(s.px, s.py - bob + (sitting ? 4 : 0));
    if (dashing) {
      const spin = (1 - s.dashTimer / Math.max(0.01, s.dashDuration)) * Math.PI * 2 * (dirX >= 0 ? 1 : -1);
      ctx.translate(0, -10);
      ctx.rotate(spin);
      ctx.translate(0, 10);
    } else if (moving) {
      // Subtle athletic forward squash/tilt
      const squash = 1 + Math.sin(s.pWalkCycle * 2) * 0.03;
      ctx.scale(1 / squash, squash);
    }

    const drawBackpack = () => {
      if (s.backpackLevel <= 0) return;
      const bw = 20 + s.backpackLevel * 3;
      const bh = 18 + s.backpackLevel * 2;
      const bx = -dirX * 5 - bw / 2;
      ctx.fillStyle = s.backpackLevel === 3 ? '#2c424c' : s.backpackLevel === 2 ? '#6b4226' : '#5c4b32';
      ctx.beginPath();
      ctx.roundRect(bx, -17 + (moving ? Math.sin(s.pWalkCycle * 2) * 0.8 : 0), bw, bh, 4);
      ctx.fill();
      ctx.strokeStyle = s.backpackLevel === 3 ? '#7be6ff' : '#d9b56c';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#4b6345';
      ctx.fillRect(bx + 2, -21, bw - 4, 5);
    };
    if (!facingBack) drawBackpack();

    // Boots & legs (bent forward nicely when sitting on a chair/bench!)
    if (sitting) {
      for (const ox of [-5.5, 5.5]) {
        ctx.fillStyle = '#2b302d';
        ctx.fillRect(ox - 3, 2, 6, 5);
        ctx.fillStyle = '#3b281a';
        ctx.beginPath();
        ctx.roundRect(ox - 3.6 + dirX * 2, 5.5, 7.2, 4.5, 2);
        ctx.fill();
      }
    } else {
      for (const [ox, sw] of [[-5.5, legSwing], [5.5, -legSwing]] as [number, number][]) {
        ctx.fillStyle = '#2b302d';
        ctx.fillRect(ox - 3, 2, 6, 7 + sw * 0.35);
        ctx.fillStyle = '#3b281a';
        ctx.fillRect(ox - 3.4, 6 + sw * 0.5, 6.8, 5.5);
      }
    }

    // Off-hand shield when owned
    if (s.hasShield) {
      const sl = s.gearLevels.escudo;
      ctx.fillStyle = sl >= 3 ? '#3b4a56' : sl >= 2 ? '#788085' : '#8a5d36';
      ctx.strokeStyle = sl >= 3 ? '#7be6ff' : '#e5bd6f';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-16, -12, 10, 16, 4);
      ctx.fill();
      ctx.stroke();
    }

    // Swinging sleeves / arms
    const eatLift = eating ? Math.abs(Math.sin(s.elapsed * 16)) * 5 : 0;
    ctx.fillStyle = coatCol;
    ctx.beginPath();
    ctx.roundRect(-15, -12 + armSwing * 0.45, 5, 11, 2.5);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(10, -12 - armSwing * 0.45 - (eating ? 6 + eatLift * 0.4 : 0), 5, 11, 2.5);
    ctx.fill();

    // Torso coat colored by armor tier!
    ctx.fillStyle = coatCol;
    ctx.beginPath();
    ctx.roundRect(-12, -15 + breath * 0.3, 24, 22 - breath * 0.3, 7);
    ctx.fill();
    ctx.strokeStyle = s.armorTier === 3 ? '#dcebf5' : '#243028';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Reinforced shoulder pauldrons & chest trim for upgraded armor feel
    ctx.fillStyle = s.armorTier >= 3 ? '#a6b8c4' : s.armorTier >= 2 ? '#c4b392' : '#734f30';
    ctx.beginPath();
    ctx.roundRect(-15.5, -15 + breath * 0.25, 7, 6.5, 3);
    ctx.roundRect(8.5, -15 + breath * 0.25, 7, 6.5, 3);
    ctx.fill();
    // Diagonal scarf chest strap
    ctx.strokeStyle = '#cf5638';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-8, -13);
    ctx.lineTo(8, 1);
    ctx.stroke();

    // Belt
    ctx.fillStyle = '#3d2817';
    ctx.fillRect(-11.5, 2, 23, 4);
    ctx.fillStyle = '#e5bd6f';
    ctx.fillRect(-3, 2, 6, 4);

    if (facingBack) drawBackpack();

    // Head with gentle chew bob when eating
    const headY = -23 + (eating ? Math.sin(s.elapsed * 22) * 1.3 : breath * 0.4);
    ctx.fillStyle = '#e8c196';
    ctx.beginPath();
    ctx.arc(0, headY, 10.2, 0, Math.PI * 2);
    ctx.fill();

    if (!facingBack) {
      const lookX = dirX * 3;
      const lookY = Math.max(-1.4, Math.min(2, dirY * 2));
      if (blink) {
        ctx.strokeStyle = '#241a12';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(lookX - 5, headY + lookY);
        ctx.lineTo(lookX - 1.5, headY + lookY);
        ctx.moveTo(lookX + 1.5, headY + lookY);
        ctx.lineTo(lookX + 5, headY + lookY);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#241a12';
        ctx.beginPath();
        ctx.arc(lookX - 3.3, headY + lookY, 1.5, 0, Math.PI * 2);
        ctx.arc(lookX + 3.3, headY + lookY, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle happy mouth / chewing bite when eating
      if (eating) {
        ctx.fillStyle = '#8f3d2e';
        ctx.beginPath();
        ctx.ellipse(lookX, headY + 4.8, 2.8, 1.2 + Math.abs(Math.sin(s.elapsed * 22)) * 1.6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Hair / Explorer Helmet
    if (s.hasHelmet) {
      ctx.fillStyle = '#6c7570';
      ctx.beginPath();
      ctx.arc(0, headY - 3, 11.2, Math.PI * 0.9, Math.PI * 2.1);
      ctx.fill();
      ctx.fillStyle = '#ffe588';
      ctx.beginPath();
      ctx.arc(dirX * 5, headY - 7, 3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#261a12';
      ctx.beginPath();
      ctx.arc(0, headY - 3, 10.5, Math.PI * 0.9, Math.PI * 2.1);
      ctx.fill();
      ctx.fillStyle = '#c44e32';
      ctx.fillRect(-10, headY - 6.5, 20, 3);
    }

    // Visible food morsel brought to mouth while eating!
    if (eating) {
      const fx = dirX * 4 + 4;
      const fy = headY + 5 - eatLift * 0.6;
      ctx.fillStyle = s.eatColor;
      ctx.strokeStyle = '#362210';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(fx, fy, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Swing smear swoosh arc for punchy combat/harvest feedback
    const swingProg = s.swingTimer > 0 ? 1 - s.swingTimer / s.swingDuration : 0;
    if (s.swingTimer > 0 && s.equipped !== 'arco') {
      ctx.save();
      ctx.translate(dirX * 4, -8);
      ctx.strokeStyle = `rgba(255, 244, 214, ${(1 - swingProg) * 0.62})`;
      ctx.lineWidth = 7 * (1 - swingProg * 0.5);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, 31, s.swingAngle - 1.15, s.swingAngle - 1.15 + swingProg * 2.3);
      ctx.stroke();
      ctx.restore();
    }

    // Equipped tool / weapon with tier glow color!
    const easedSwing = swingProg < 0.5 ? 2 * swingProg * swingProg : 1 - Math.pow(-2 * swingProg + 2, 2) / 2;
    const toolAngle =
      s.swingTimer > 0
        ? s.swingAngle - 1.15 + easedSwing * 2.3
        : s.pFacing + 0.4 + Math.sin(s.elapsed * 2.2) * 0.04;
    const tierCol = (lvl: number) =>
      lvl >= 3 ? '#6be8ff' : lvl === 2 ? '#e5bd6f' : '#cbd4d8';

    if (!eating && !sitting) {
      ctx.save();
      ctx.translate(dirX * 4, -8);
      ctx.rotate(toolAngle);
      if (s.equipped === 'hacha') {
        ctx.strokeStyle = '#6e4e2e';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(4, 0);
        ctx.lineTo(31, 0);
        ctx.stroke();
        ctx.fillStyle = tierCol(s.gearLevels.hacha);
        ctx.beginPath();
        ctx.moveTo(22, -9);
        ctx.lineTo(34, -7);
        ctx.lineTo(33, 7);
        ctx.lineTo(22, 5);
        ctx.closePath();
        ctx.fill();
      } else if (s.equipped === 'pico') {
        ctx.strokeStyle = '#6e4e2e';
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(4, 0);
        ctx.lineTo(31, 0);
        ctx.stroke();
        ctx.strokeStyle = tierCol(s.gearLevels.pico);
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(27, -12);
        ctx.quadraticCurveTo(34, 0, 27, 12);
        ctx.stroke();
      } else if (s.equipped === 'lanza') {
        ctx.strokeStyle = '#7d5938';
        ctx.lineWidth = 3.8;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(42, 0);
        ctx.stroke();
        ctx.fillStyle = tierCol(s.gearLevels.lanza);
        ctx.beginPath();
        ctx.moveTo(37, -5.5);
        ctx.lineTo(54, 0);
        ctx.lineTo(37, 5.5);
        ctx.closePath();
        ctx.fill();
      } else if (s.equipped === 'arco') {
        ctx.strokeStyle = tierCol(s.gearLevels.arco);
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(10, 0, 14, -Math.PI * 0.45, Math.PI * 0.45);
        ctx.stroke();
        const pull = s.swingTimer > 0 ? 8 : 0;
        ctx.strokeStyle = '#e8dfd0';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(12, -13.5);
        ctx.lineTo(12 - pull, 0);
        ctx.lineTo(12, 13.5);
        ctx.stroke();
      } else if (s.equipped === 'antorcha') {
        ctx.strokeStyle = '#6e4c2e';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(4, 0);
        ctx.lineTo(28, 0);
        ctx.stroke();
        ctx.fillStyle = '#e86f24';
        ctx.beginPath();
        ctx.arc(31, 0, 7 + Math.sin(s.elapsed * 20) * 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffd670';
        ctx.beginPath();
        ctx.arc(31, 0, 3.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  private renderSeabirds(ctx: CanvasRenderingContext2D, left: number, top: number, w: number, h: number, elapsed: number) {
    ctx.strokeStyle = 'rgba(242, 238, 228, 0.78)';
    ctx.lineWidth = 2.2;
    for (const b of this.birds) {
      const bx = (b.x + elapsed * b.vx) % WORLD_W;
      const by = (b.y + Math.sin(elapsed * 0.4 + b.phase) * 90 + WORLD_H) % WORLD_H;
      if (bx < left - 60 || bx > left + w + 60 || by < top - 60 || by > top + h + 60) continue;
      const flap = Math.sin(elapsed * 7 + b.phase) * 5 * b.scale;
      ctx.beginPath();
      ctx.moveTo(bx - 11 * b.scale, by + flap);
      ctx.quadraticCurveTo(bx, by - 4 * b.scale, bx + 11 * b.scale, by + flap);
      ctx.stroke();
    }
  }

  private renderAtmosphereMotes(
    ctx: CanvasRenderingContext2D,
    left: number,
    top: number,
    w: number,
    h: number,
    elapsed: number,
    night: number,
  ) {
    ctx.fillStyle = night > 0.35 ? 'rgba(245, 220, 125, 0.72)' : 'rgba(255, 246, 206, 0.25)';
    for (const m of this.fireflies) {
      const mx = m.x + Math.sin(elapsed * m.speed + m.phase) * 28;
      const my = m.y + Math.cos(elapsed * m.speed * 0.8 + m.phase) * 22;
      if (mx < left - 20 || mx > left + w + 20 || my < top - 20 || my > top + h + 20) continue;
      ctx.beginPath();
      ctx.arc(mx, my, night > 0.35 ? 2.6 : 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private renderCloudShadows(
    ctx: CanvasRenderingContext2D,
    left: number,
    top: number,
    w: number,
    h: number,
    elapsed: number,
    weather: WeatherType,
  ) {
    const mult = weather === 'Soleado' ? 1 : 1.5;
    for (const c of this.clouds) {
      const cx = ((c.x + elapsed * c.speed) % (WORLD_W + 700)) - 350;
      if (cx + c.rx < left || cx - c.rx > left + w || c.y + c.ry < top || c.y - c.ry > top + h) continue;
      ctx.fillStyle = `rgba(10, 18, 22, ${c.alpha * mult * 0.65})`;
      ctx.beginPath();
      ctx.ellipse(cx, c.y, c.rx, c.ry, -0.15, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private renderGlowSprites(
    ctx: CanvasRenderingContext2D,
    s: RenderContextState,
    left: number,
    top: number,
    w: number,
    h: number,
  ) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const stamp = (img: HTMLCanvasElement, x: number, y: number, r: number) => {
      if (x + r < left || x - r > left + w || y + r < top || y - r > top + h) return;
      ctx.drawImage(img, x - r, y - r, r * 2, r * 2);
    };

    if (s.equipped === 'antorcha' || s.hasLantern) {
      const bonus = s.gearLevels.antorcha * 36 + (s.hasLantern ? 55 : 0);
      stamp(this.assets.glowAmberSprite, s.px, s.py - 8, 125 + bonus);
    }
    for (const st of s.structures) {
      if (st.kind === 'campfire' && st.fuel > 0) {
        stamp(this.assets.glowAmberSprite, st.x, st.y - 6, 150);
      } else if (st.kind === 'lamp') {
        stamp(this.assets.glowAmberSprite, st.x, st.y - 28, 175);
      } else if (st.kind === 'house' || st.kind === 'big_house') {
        stamp(this.assets.glowAmberSprite, st.x, st.y - 8, 110);
      }
    }
    for (const b of s.deathBags) {
      stamp(this.assets.glowDeathSprite, b.x, b.y - 12, 90);
    }
    for (const r of s.resources) {
      if (r.respawnTimer <= 0 && r.kind === 'crystal_node') {
        stamp(this.assets.glowCrystalSprite, r.x, r.y - 12, 68);
      }
    }
    for (const fl of s.flares) {
      const pulse = 1 + Math.sin(s.elapsed * 16) * 0.14;
      stamp(this.assets.glowDeathSprite, fl.x, fl.y - 12, 230 * pulse);
    }
    ctx.restore();
  }

  private renderWorldPrompt(ctx: CanvasRenderingContext2D, target: { label: string; x: number; y: number }, keyCode: string) {
    const keyLabel = keyCode.startsWith('Key') ? keyCode.slice(3) : keyCode === 'Space' ? 'Espacio' : keyCode;
    const text = `[${keyLabel}] ${target.label}`;
    ctx.font = '600 12px "DM Sans", sans-serif';
    const tw = ctx.measureText(text).width + 20;
    const bx = target.x - tw / 2;
    const by = target.y - 72;
    ctx.fillStyle = 'rgba(12, 16, 15, 0.9)';
    ctx.strokeStyle = 'rgba(217, 138, 54, 0.8)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(bx, by, tw, 24, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f5ead6';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, target.x, by + 12.5);
    ctx.textBaseline = 'alphabetic';
  }

  private renderDayNightLighting(
    ctx: CanvasRenderingContext2D,
    s: RenderContextState,
    viewLeft: number,
    viewTop: number,
    night: number,
    golden: number,
  ) {
    if (golden > 0.04 && s.settings.quality !== 'tv_low') {
      ctx.fillStyle = `rgba(232, 148, 62, ${golden * 0.12})`;
      ctx.fillRect(0, 0, s.w, s.h);
    }

    let darkness = night * 0.68;
    if (s.weather === 'Tormenta') darkness = Math.max(darkness, 0.32);
    else if (s.weather === 'Lluvia tropical') darkness = Math.max(darkness, 0.14);
    if (darkness <= 0.02) return;

    const lw = this.lightCanvas.width;
    const lh = this.lightCanvas.height;
    const sx = lw / s.w;
    const sy = lh / s.h;
    const lctx = this.lightCtx;

    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, lw, lh);
    lctx.fillStyle = `rgba(8, 13, 22, ${darkness})`;
    lctx.fillRect(0, 0, lw, lh);

    lctx.globalCompositeOperation = 'destination-out';
    const cutLight = (wx: number, wy: number, radius: number) => {
      const lx = (wx - viewLeft) * sx;
      const ly = (wy - viewTop) * sy;
      const r = radius * sx;
      const g = lctx.createRadialGradient(lx, ly, r * 0.1, lx, ly, r);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g;
      lctx.beginPath();
      lctx.arc(lx, ly, r, 0, Math.PI * 2);
      lctx.fill();
    };

    const pLight =
      150 +
      (s.equipped === 'antorcha' ? 120 + s.gearLevels.antorcha * 40 : 0) +
      (s.hasLantern ? 90 : 0) +
      (s.hasHelmet ? 45 : 0);
    cutLight(s.px, s.py, pLight);
    for (const st of s.structures) {
      if ((st.kind === 'campfire' && st.fuel > 0) || st.kind === 'lamp' || st.kind === 'house' || st.kind === 'big_house') {
        cutLight(st.x, st.y, st.kind === 'lamp' ? 290 : 260);
      }
    }
    for (const fl of s.flares) {
      const pulse = 1 + Math.sin(s.elapsed * 15) * 0.12;
      cutLight(fl.x, fl.y - 8, 340 * pulse);
    }
    ctx.drawImage(this.lightCanvas, 0, 0, s.w, s.h);
  }

  private renderWeatherOverlay(ctx: CanvasRenderingContext2D, s: RenderContextState) {
    if (s.weather === 'Lluvia tropical' || s.weather === 'Tormenta') {
      const targetCount = s.weather === 'Tormenta' ? 80 : 44;
      const count = Math.min(s.rainDrops.length, targetCount);
      ctx.strokeStyle = 'rgba(182, 214, 232, 0.34)';
      ctx.lineWidth = s.weather === 'Tormenta' ? 1.6 : 1.1;
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const drop = s.rainDrops[i];
        const rx = ((drop.x + s.elapsed * 0.2 * drop.speed) % 1) * s.w;
        const ry = ((drop.y + s.elapsed * 1.2 * drop.speed) % 1) * s.h;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 7, ry + drop.len);
      }
      ctx.stroke();
    }
    if (s.weather === 'Niebla') {
      ctx.fillStyle = 'rgba(188, 206, 204, 0.14)';
      ctx.fillRect(0, 0, s.w, s.h);
    }
    if (s.lightningAlpha > 0) {
      ctx.fillStyle = `rgba(235, 244, 255, ${s.lightningAlpha})`;
      ctx.fillRect(0, 0, s.w, s.h);
    }
  }

  private renderCompasses(
    ctx: CanvasRenderingContext2D,
    s: RenderContextState,
    viewLeft: number,
    viewTop: number,
  ) {
    // 1. Always point clearly to Death Bag if any!
    const drawPointer = (tx: number, ty: number, color: string, label: string, orbit: number) => {
      const sx = tx - viewLeft;
      const sy = ty - viewTop;
      if (sx > 60 && sx < s.w - 60 && sy > 60 && sy < s.h - 60) return;
      const ang = Math.atan2(ty - s.py, tx - s.px);
      const cx = s.px - viewLeft + Math.cos(ang) * orbit;
      const cy = s.py - viewTop + Math.sin(ang) * orbit;
      const meters = Math.round(Math.hypot(tx - s.px, ty - s.py) / 16);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(9, 0);
      ctx.lineTo(-5, -5.5);
      ctx.lineTo(-2.5, 0);
      ctx.lineTo(-5, 5.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.font = '600 10px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(10, 14, 13, 0.85)';
      ctx.fillText(`${label} ${meters}m`, cx + 0.5, cy + 16);
      ctx.fillStyle = color;
      ctx.fillText(`${label} ${meters}m`, cx, cy + 15);
    };

    if (s.deathBags.length > 0) {
      let nearest = s.deathBags[0];
      let best = Infinity;
      for (const b of s.deathBags) {
        const d = Math.hypot(b.x - s.px, b.y - s.py);
        if (d < best) {
          best = d;
          nearest = b;
        }
      }
      drawPointer(nearest.x, nearest.y, '#ffd275', 'Botín', 64);
    }

    // 2. Nearest incomplete escape route
    let bestSite: EscapeSite | null = null;
    let bestDist = Infinity;
    for (const site of s.escapeSites) {
      if (site.stage >= site.maxStage) continue;
      const d = Math.hypot(site.x - s.px, site.y - s.py);
      if (d < bestDist) {
        bestDist = d;
        bestSite = site;
      }
    }
    if (bestSite && bestDist >= 260) {
      const color = bestSite.id === 'balsa' ? '#7db6db' : bestSite.id === 'baliza' ? '#e89b49' : '#7fd196';
      drawPointer(bestSite.x, bestSite.y, color, '', 54);
    }
  }

  private renderMinimap(ctx: CanvasRenderingContext2D, s: RenderContextState) {
    const mw = s.h < 460 ? 116 : 156;
    const mh = mw * (WORLD_H / WORLD_W);
    const mx = s.w - mw - 14;
    const my = s.h < 460 ? 54 : 62;

    ctx.save();
    ctx.fillStyle = 'rgba(12, 16, 15, 0.88)';
    ctx.strokeStyle = 'rgba(217, 138, 54, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(mx - 3, my - 3, mw + 6, mh + 6, 8);
    ctx.fill();
    ctx.stroke();

    ctx.drawImage(this.assets.terrainCanvas, mx, my, mw, mh);

    for (const st of s.structures) {
      if (st.kind === 'campfire' && st.fuel > 0) {
        ctx.fillStyle = '#f5a53d';
        ctx.fillRect(mx + (st.x / WORLD_W) * mw - 2, my + (st.y / WORLD_H) * mh - 2, 4, 4);
      } else if (st.kind === 'house' || st.kind === 'big_house') {
        ctx.fillStyle = '#e8c48d';
        ctx.fillRect(mx + (st.x / WORLD_W) * mw - 2.5, my + (st.y / WORLD_H) * mh - 2.5, 5, 5);
      } else if (st.kind === 'chest') {
        ctx.fillStyle = '#c49b4e';
        ctx.fillRect(mx + (st.x / WORLD_W) * mw - 1.5, my + (st.y / WORLD_H) * mh - 1.5, 3, 3);
      }
    }

    // Villagers (only visible close or with compass/spyglass)
    for (const v of s.villagers) {
      if (!s.hasCompass && !s.hasSpyglass && v.rescued && Math.hypot(v.x - s.px, v.y - s.py) > 1200) continue;
      ctx.fillStyle = v.rescued ? '#7fd196' : '#ffe078';
      ctx.beginPath();
      ctx.arc(mx + (v.x / WORLD_W) * mw, my + (v.y / WORLD_H) * mh, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // With Catalejo (spyglass), reveal nearby bosses/crystals/crates on minimap!
    if (s.hasSpyglass) {
      for (const c of s.creatures) {
        if (c.boss || Math.hypot(c.x - s.px, c.y - s.py) < 1500) {
          ctx.fillStyle = c.boss ? '#ff6438' : c.aggressive ? 'rgba(235, 110, 92, 0.8)' : 'rgba(215, 224, 210, 0.55)';
          ctx.fillRect(mx + (c.x / WORLD_W) * mw - (c.boss ? 2.5 : 1), my + (c.y / WORLD_H) * mh - (c.boss ? 2.5 : 1), c.boss ? 5 : 2, c.boss ? 5 : 2);
        }
      }
    }

    // Escape sites
    for (const site of s.escapeSites) {
      ctx.fillStyle = site.id === 'balsa' ? '#7db6db' : site.id === 'baliza' ? '#e89b49' : '#7fd196';
      ctx.beginPath();
      ctx.arc(mx + (site.x / WORLD_W) * mw, my + (site.y / WORLD_H) * mh, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Death recovery bags (bright pulsing gold diamond!)
    for (const b of s.deathBags) {
      const bx = mx + (b.x / WORLD_W) * mw;
      const by = my + (b.y / WORLD_H) * mh;
      ctx.fillStyle = '#ffd275';
      ctx.beginPath();
      ctx.arc(bx, by, 4 + Math.sin(s.elapsed * 7) * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Directional player arrow
    const px = mx + (s.px / WORLD_W) * mw;
    const py = my + (s.py / WORLD_H) * mh;
    ctx.translate(px, py);
    ctx.rotate(s.pFacing);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(5.5, 0);
    ctx.lineTo(-4, -3.5);
    ctx.lineTo(-2.2, 0);
    ctx.lineTo(-4, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
