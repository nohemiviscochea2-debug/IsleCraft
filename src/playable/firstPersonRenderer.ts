import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { GameSettings } from './settings.ts';
import type {
  Creature,
  DeathBag,
  EquippedTool,
  EscapeSite,
  GroundDrop,
  Projectile,
  ResourceNode,
  TideType,
  Villager,
  WeatherType,
  WorldStructure,
} from './types.ts';
import { WORLD_H, WORLD_W, getActiveMap, islandElevation, zoneAt } from './worldGen.ts';

export const WORLD_3D_SCALE = 1 / 18; // 18 2D world px = 1 3D meter (9600x7200 -> 533m x 400m)
const TERRAIN_HEIGHT_MULT = 26;
const WATER_LEVEL_BASE = 0.115 * TERRAIN_HEIGHT_MULT;

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function makeProceduralGrainTexture(size = 256, alphaStrength = 0.16, warm = false): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = warm ? '#9b7b56' : '#dcdcdc';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < size * 18; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const w = warm ? 2 + Math.random() * 14 : 1 + Math.random() * 3;
      const h = warm ? 1 + Math.random() * 2 : 1 + Math.random() * 3;
      const dark = Math.random() < 0.5;
      ctx.fillStyle = dark
        ? `rgba(20, 18, 15, ${alphaStrength * (0.4 + Math.random() * 0.8)})`
        : `rgba(255, 250, 238, ${alphaStrength * (0.4 + Math.random() * 0.7)})`;
      ctx.fillRect(x, y, w, h);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePlankTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#8b623c';
    ctx.fillRect(0, 0, 256, 256);
    const plankH = 32;
    for (let row = 0; row < 8; row++) {
      const shade = (row % 2 === 0 ? -8 : 8) + (Math.random() - 0.5) * 14;
      ctx.fillStyle = `rgb(${139 + shade}, ${98 + shade * 0.8}, ${60 + shade * 0.5})`;
      ctx.fillRect(0, row * plankH, 256, plankH - 2);
      ctx.fillStyle = 'rgba(35, 22, 12, 0.65)';
      ctx.fillRect(0, row * plankH + plankH - 2, 256, 2);
      for (let g = 0; g < 16; g++) {
        ctx.fillStyle = 'rgba(55, 36, 20, 0.14)';
        ctx.fillRect(Math.random() * 256, row * plankH + Math.random() * plankH, 18 + Math.random() * 44, 1.5);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1.5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeRoofShingleTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#6e472c';
    ctx.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 12; r++) {
      const y = r * 22;
      const offset = (r % 2) * 18;
      for (let x = -18; x < 274; x += 36) {
        const s = (Math.random() - 0.5) * 20;
        ctx.fillStyle = `rgb(${112 + s}, ${66 + s * 0.7}, ${42 + s * 0.5})`;
        ctx.fillRect(x + offset, y, 34, 19);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeWaterTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#1f7082';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(180, 232, 240, 0.25)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 24; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      ctx.beginPath();
      ctx.arc(x, y, 14 + Math.random() * 18, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(28, 28);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTextSprite(text: string, subText?: string): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 96;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 320, 96);
    const label = subText || text;
    ctx.font = subText ? '600 22px system-ui, sans-serif' : '700 24px system-ui, sans-serif';
    const tw = Math.min(296, ctx.measureText(label).width + 32);
    const x = (320 - tw) / 2;
    ctx.fillStyle = subText ? 'rgba(16, 22, 20, 0.88)' : 'rgba(16, 22, 20, 0.68)';
    ctx.strokeStyle = subText ? 'rgba(217, 138, 54, 0.85)' : 'rgba(232, 223, 206, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x, 18, tw, 52, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = subText ? '#f5cfa0' : '#f4ecdc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 160, 44, tw - 18);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(2.8, 0.84, 1);
  return sp;
}

function groundYAtWorld(wx: number, wy: number): number {
  const e = islandElevation(wx, wy);
  return Math.max(WATER_LEVEL_BASE - 1.2, e * TERRAIN_HEIGHT_MULT);
}

function to3DX(wx: number): number {
  return (wx - WORLD_W / 2) * WORLD_3D_SCALE;
}

function to3DZ(wy: number): number {
  return (wy - WORLD_H / 2) * WORLD_3D_SCALE;
}

// Reusable scratch math objects (zero GC inside render loop)
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _colorA = new THREE.Color();
const _colorB = new THREE.Color();
const _colorC = new THREE.Color();
const _dummy = new THREE.Object3D();

export interface FirstPersonRenderState {
  elapsed: number;
  minutes: number;
  weather: WeatherType;
  tide: TideType;
  px: number;
  py: number;
  pFacing: number;
  camPitch: number;
  pWalkCycle: number;
  pSpeedCur: number;
  backpackLevel: number;
  armorTier: number;
  hasHelmet: boolean;
  hasShield: boolean;
  equipped: EquippedTool;
  swingTimer: number;
  swingDuration: number;
  hurtFlash: number;
  dashTimer: number;
  playerPosture: 'stand' | 'sit' | 'lie';
  eatTimer: number;
  lightningAlpha: number;
  resources: ResourceNode[];
  structures: WorldStructure[];
  escapeSites: EscapeSite[];
  groundDrops: GroundDrop[];
  deathBags: DeathBag[];
  creatures: Creature[];
  villagers: Villager[];
  projectiles: Projectile[];
  status: 'title' | 'playing' | 'paused' | 'dead' | 'escaped';
  settings: GameSettings;
}

interface VillagerMeshEntry {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  head: THREE.Group;
  sprite: THREE.Sprite;
  lastText: string;
}

interface CreatureMeshEntry {
  group: THREE.Group;
  body: THREE.Object3D;
  limbs: THREE.Object3D[];
}

interface StructureMeshEntry {
  group: THREE.Group;
  flame?: THREE.Group;
  light?: THREE.PointLight;
  kind: WorldStructure['kind'];
}

export class FirstPersonRenderer {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private playerLight: THREE.PointLight;
  private sunOrb: THREE.Mesh;
  private moonOrb: THREE.Mesh;
  private waterMesh: THREE.Mesh;
  private waterTex: THREE.CanvasTexture;
  private terrainMesh: THREE.Mesh | null = null;
  private activeMapId = '';

  // Shared materials
  private plankTex: THREE.CanvasTexture;
  private roofTex: THREE.CanvasTexture;
  private terrainGrainTex: THREE.CanvasTexture;
  private woodMat: THREE.MeshStandardMaterial;
  private darkWoodMat: THREE.MeshStandardMaterial;
  private roofMat: THREE.MeshStandardMaterial;
  private stoneMat: THREE.MeshStandardMaterial;
  private windowGlowMat: THREE.MeshStandardMaterial;
  private skinMat: THREE.MeshStandardMaterial;
  private leafMat: THREE.MeshStandardMaterial;
  private leafDarkMat: THREE.MeshStandardMaterial;
  private palmLeafMat: THREE.MeshStandardMaterial;
  private metalMat: THREE.MeshStandardMaterial;

  // Dynamic entity pools
  private worldGroup = new THREE.Group();
  private resourceMeshes = new Map<string, THREE.Group>();
  private structureEntries = new Map<string, StructureMeshEntry>();
  private villagerEntries = new Map<string, VillagerMeshEntry>();
  private creatureEntries = new Map<string, CreatureMeshEntry>();
  private escapeEntries = new Map<string, { group: THREE.Group; beacon?: THREE.Mesh; stage: number }>();
  private dropMeshes = new Map<string, THREE.Mesh>();
  private bagMeshes = new Map<string, THREE.Group>();
  private projectileMeshes = new Map<string, THREE.Mesh>();

  // First-person viewmodel & third-person character
  private fpRig = new THREE.Group();
  private fpTools = new Map<EquippedTool, THREE.Group>();
  private fpTorchLight: THREE.PointLight;
  private tpPlayer = new THREE.Group();
  private tpLeftLeg!: THREE.Mesh;
  private tpRightLeg!: THREE.Mesh;
  private tpLeftArm!: THREE.Mesh;
  private tpRightArm!: THREE.Mesh;
  private tpBackpack!: THREE.Mesh;
  private tpHelmet!: THREE.Mesh;
  private tpShield!: THREE.Mesh;
  private tpTorso!: THREE.Mesh;
  private tpScarf: THREE.Mesh[] = [];
  private tpTools = new Map<EquippedTool, THREE.Group>();

  private instancedTrunks: THREE.InstancedMesh | null = null;
  private instancedCanopies: THREE.InstancedMesh | null = null;
  private lastResourcesRef: ResourceNode[] | null = null;
  private resourceCountKey = 0;

  private camSmoothPos = new THREE.Vector3();
  private initializedCam = false;
  private lastDpr = 1;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#7eb6d4');
    this.scene.fog = new THREE.FogExp2('#9fc5d6', 0.0068);

    // Procedural studio environment map for metallic & glossy accents
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(72, 16 / 9, 0.12, 460);
    this.scene.add(this.camera);
    this.scene.add(this.worldGroup);

    // Balanced warm/cool lighting rig
    this.hemiLight = new THREE.HemisphereLight('#c4e0f5', '#4b5a3c', 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fff0d2', 2.2);
    this.sunLight.position.set(60, 110, 45);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 260;
    const sd = 48;
    this.sunLight.shadow.camera.left = -sd;
    this.sunLight.shadow.camera.right = sd;
    this.sunLight.shadow.camera.top = sd;
    this.sunLight.shadow.camera.bottom = -sd;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.playerLight = new THREE.PointLight('#ffbd6e', 0, 18, 1.8);
    this.scene.add(this.playerLight);

    // Sun & Moon sky orbs
    this.sunOrb = new THREE.Mesh(
      new THREE.SphereGeometry(7, 16, 12),
      new THREE.MeshBasicMaterial({ color: '#ffe4a6', fog: false }),
    );
    this.scene.add(this.sunOrb);

    this.moonOrb = new THREE.Mesh(
      new THREE.SphereGeometry(5.5, 16, 12),
      new THREE.MeshBasicMaterial({ color: '#d4e2f2', fog: false }),
    );
    this.scene.add(this.moonOrb);

    // Shared procedural textures & PBR materials
    this.plankTex = makePlankTexture();
    this.roofTex = makeRoofShingleTexture();
    this.terrainGrainTex = makeProceduralGrainTexture(256, 0.14);
    this.waterTex = makeWaterTexture();

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.plankTex.anisotropy = maxAniso;
    this.roofTex.anisotropy = maxAniso;
    this.terrainGrainTex.anisotropy = maxAniso;
    this.waterTex.anisotropy = maxAniso;

    this.woodMat = new THREE.MeshStandardMaterial({ map: this.plankTex, roughness: 0.85, metalness: 0.02 });
    this.darkWoodMat = new THREE.MeshStandardMaterial({ color: '#4f3723', roughness: 0.9, metalness: 0.02 });
    this.roofMat = new THREE.MeshStandardMaterial({ map: this.roofTex, roughness: 0.88, metalness: 0.04 });
    this.stoneMat = new THREE.MeshStandardMaterial({ color: '#7a7e7b', roughness: 0.92, metalness: 0.05 });
    this.windowGlowMat = new THREE.MeshStandardMaterial({
      color: '#ffd991',
      emissive: '#f5a642',
      emissiveIntensity: 1.4,
      roughness: 0.25,
    });
    this.skinMat = new THREE.MeshStandardMaterial({ color: '#d6a47e', roughness: 0.78 });
    this.leafMat = new THREE.MeshStandardMaterial({ color: '#3b6e38', roughness: 0.88 });
    this.leafDarkMat = new THREE.MeshStandardMaterial({ color: '#274d2c', roughness: 0.9 });
    this.palmLeafMat = new THREE.MeshStandardMaterial({ color: '#4b863e', roughness: 0.84, side: THREE.DoubleSide });
    this.metalMat = new THREE.MeshStandardMaterial({ color: '#8f9aa0', roughness: 0.3, metalness: 0.82 });

    // Large ocean surface
    const waterGeo = new THREE.PlaneGeometry(1400, 1400, 1, 1);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = new THREE.MeshStandardMaterial({
      map: this.waterTex,
      color: '#2b8696',
      roughness: 0.22,
      metalness: 0.18,
      transparent: true,
      opacity: 0.88,
    });
    this.waterMesh = new THREE.Mesh(waterGeo, waterMat);
    this.waterMesh.position.y = WATER_LEVEL_BASE;
    this.waterMesh.receiveShadow = true;
    this.scene.add(this.waterMesh);

    // Build first-person hand & tool rig
    this.fpTorchLight = new THREE.PointLight('#ffaa4a', 0, 16, 1.8);
    this.fpRig.add(this.fpTorchLight);
    this.buildFirstPersonRig();
    this.camera.add(this.fpRig);

    // Build upgraded third-person survivor rig
    this.buildThirdPersonPlayer();
    this.scene.add(this.tpPlayer);

    this.rebuildTerrain();
  }

  public setSize(width: number, height: number, quality: GameSettings['quality']) {
    const w = Math.max(320, width);
    const h = Math.max(320, height);
    const targetDpr = this.isSoftwareGl
      ? 1
      : quality === 'tv_low'
        ? 0.85
        : quality === 'balanced'
          ? Math.min(window.devicePixelRatio || 1, 1.25)
          : Math.min(window.devicePixelRatio || 1, 1.75);

    if (Math.abs(targetDpr - this.lastDpr) > 0.01) {
      this.renderer.setPixelRatio(targetDpr);
      this.lastDpr = targetDpr;
    }
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && quality !== 'tv_low';
    this.sunLight.castShadow = !this.isSoftwareGl && quality !== 'tv_low';
  }

  public rebuildTerrain() {
    const m = getActiveMap();
    if (this.activeMapId === m.id && this.terrainMesh) return;
    this.activeMapId = m.id;

    // Clear dynamic pools so new map builds cleanly
    this.clearDynamicMeshes();

    if (this.terrainMesh) {
      this.scene.remove(this.terrainMesh);
      this.terrainMesh.geometry.dispose();
      (this.terrainMesh.material as THREE.Material).dispose();
      this.terrainMesh = null;
    }

    const w3 = WORLD_W * WORLD_3D_SCALE;
    const h3 = WORLD_H * WORLD_3D_SCALE;
    const segX = 128;
    const segZ = 96;
    const geo = new THREE.PlaneGeometry(w3, h3, segX, segZ);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const pal = m.palette;

    const toLin = (rgb: [number, number, number], target: THREE.Color) =>
      target.setRGB(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255).convertSRGBToLinear();

    for (let i = 0; i < pos.count; i++) {
      const x3 = pos.getX(i);
      const z3 = pos.getZ(i);
      const wx = x3 / WORLD_3D_SCALE + WORLD_W / 2;
      const wy = z3 / WORLD_3D_SCALE + WORLD_H / 2;
      const elev = islandElevation(wx, wy);
      const y3 = elev * TERRAIN_HEIGHT_MULT;
      pos.setY(i, y3);

      const zone = zoneAt(wx, wy);
      if (elev < 0.125) {
        toLin(pal.wetSand, _colorA);
      } else if (elev < 0.175) {
        const t = (elev - 0.125) / 0.05;
        toLin(pal.wetSand, _colorA);
        toLin(pal.drySand, _colorB);
        _colorA.lerp(_colorB, t);
      } else if (zone === 'Campamento') {
        toLin(pal.campEarth, _colorA);
        toLin(pal.campMoss, _colorB);
        _colorA.lerp(_colorB, 0.35);
      } else if (zone === 'Volcán') {
        toLin(pal.volcanoDark, _colorA);
        toLin(pal.volcanoAsh, _colorB);
        _colorA.lerp(_colorB, Math.min(1, elev * 0.9));
      } else if (zone === 'Ruinas') {
        toLin(pal.ruinStone, _colorA);
        toLin(pal.ruinMoss, _colorB);
        _colorA.lerp(_colorB, 0.45);
      } else if (zone === 'Acantilado') {
        toLin(pal.cliffDark, _colorA);
        toLin(pal.cliffMid, _colorB);
        _colorA.lerp(_colorB, 0.55);
      } else if (zone === 'Cueva') {
        toLin(pal.caveDark, _colorA);
        toLin(pal.caveStone, _colorB);
        _colorA.lerp(_colorB, 0.4);
      } else if (zone === 'Manglar') {
        toLin(pal.mangroveMud, _colorA);
        toLin(pal.mangroveMoss, _colorB);
        _colorA.lerp(_colorB, 0.55);
      } else if (zone === 'Playa') {
        toLin(pal.drySand, _colorA);
        toLin(pal.duneSand, _colorB);
        _colorA.lerp(_colorB, Math.min(1, (elev - 0.175) * 4));
      } else {
        toLin(pal.jungleDark, _colorA);
        toLin(pal.jungleBright, _colorB);
        _colorA.lerp(_colorB, Math.min(1, Math.max(0, (elev - 0.25) * 1.4)));
      }

      colors[i * 3] = _colorA.r;
      colors[i * 3 + 1] = _colorA.g;
      colors[i * 3 + 2] = _colorA.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    this.terrainGrainTex.repeat.set(32, 24);
    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: this.terrainGrainTex,
      roughness: 0.94,
      metalness: 0.02,
    });
    this.terrainMesh = new THREE.Mesh(geo, mat);
    this.terrainMesh.receiveShadow = true;
    this.scene.add(this.terrainMesh);
    this.initializedCam = false;
  }

  private clearDynamicMeshes() {
    while (this.worldGroup.children.length > 0) {
      this.worldGroup.remove(this.worldGroup.children[0]);
    }
    this.resourceMeshes.clear();
    this.structureEntries.clear();
    this.villagerEntries.clear();
    this.creatureEntries.clear();
    this.escapeEntries.clear();
    this.dropMeshes.clear();
    this.bagMeshes.clear();
    this.projectileMeshes.clear();
    this.instancedTrunks = null;
    this.instancedCanopies = null;
    this.lastResourcesRef = null;
  }

  private buildToolGroup(tool: EquippedTool): THREE.Group {
    const g = new THREE.Group();
    const handleMat = new THREE.MeshStandardMaterial({ color: '#78512d', roughness: 0.88 });
    if (tool === 'mano') {
      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.13, 0.2), this.skinMat);
      g.add(hand);
    } else if (tool === 'hacha') {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.62, 7), handleMat);
      shaft.rotation.x = 0.2;
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.2, 0.16), this.metalMat);
      head.position.set(0, 0.24, -0.09);
      g.add(shaft, head);
    } else if (tool === 'pico') {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.64, 7), handleMat);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.055, 0.055), this.metalMat);
      bar.position.set(0, 0.26, -0.02);
      bar.rotation.z = 0.15;
      g.add(shaft, bar);
    } else if (tool === 'lanza') {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 1.05, 7), handleMat);
      shaft.rotation.x = -Math.PI * 0.34;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.24, 6), this.metalMat);
      tip.rotation.x = -Math.PI * 0.84;
      tip.position.set(0, 0.28, -0.52);
      g.add(shaft, tip);
    } else if (tool === 'arco') {
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.022, 6, 14, Math.PI), handleMat);
      bow.rotation.z = Math.PI * 0.5;
      const string = new THREE.Mesh(
        new THREE.CylinderGeometry(0.004, 0.004, 0.56, 4),
        new THREE.MeshBasicMaterial({ color: '#e8dfce' }),
      );
      g.add(bow, string);
    } else if (tool === 'antorcha') {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.52, 7), handleMat);
      const wrap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.042, 0.036, 0.12, 7),
        new THREE.MeshStandardMaterial({ color: '#3b2b1e', roughness: 0.95 }),
      );
      wrap.position.y = 0.22;
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.075, 0.2, 7),
        new THREE.MeshBasicMaterial({ color: '#ffae42' }),
      );
      flame.position.y = 0.35;
      flame.name = 'torch_flame';
      g.add(shaft, wrap, flame);
    }
    return g;
  }

  private buildFirstPersonRig() {
    this.fpRig.position.set(0.32, -0.28, -0.5);
    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.11, 0.38),
      new THREE.MeshStandardMaterial({ color: '#c98842', roughness: 0.85 }),
    );
    arm.position.set(0.06, -0.05, 0.2);
    this.fpRig.add(arm);

    const tools: EquippedTool[] = ['mano', 'hacha', 'pico', 'lanza', 'arco', 'antorcha'];
    for (const t of tools) {
      const tg = this.buildToolGroup(t);
      tg.visible = t === 'mano';
      this.fpTools.set(t, tg);
      this.fpRig.add(tg);
    }
    this.fpTorchLight.position.set(0, 0.38, -0.15);
  }

  private buildThirdPersonPlayer() {
    const legMat = new THREE.MeshStandardMaterial({ color: '#3d332a', roughness: 0.9 });
    const bootMat = new THREE.MeshStandardMaterial({ color: '#2b2019', roughness: 0.82 });
    const torsoMat = new THREE.MeshStandardMaterial({ color: '#c9823c', roughness: 0.78 });

    const mkLeg = (x: number) => {
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.62, 0.22), legMat);
      l.position.set(x, 0.42, 0);
      l.castShadow = true;
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.3), bootMat);
      boot.position.set(0, -0.26, -0.04);
      l.add(boot);
      return l;
    };
    this.tpLeftLeg = mkLeg(-0.15);
    this.tpRightLeg = mkLeg(0.15);
    this.tpTorso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.66, 0.32), torsoMat);
    this.tpTorso.position.set(0, 1.02, 0);
    this.tpTorso.castShadow = true;

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.38), this.skinMat);
    head.position.set(0, 1.56, 0);
    head.castShadow = true;
    const hair = new THREE.Mesh(
      new THREE.BoxGeometry(0.41, 0.16, 0.41),
      new THREE.MeshStandardMaterial({ color: '#2c1d13', roughness: 0.9 }),
    );
    hair.position.set(0, 0.15, 0.02);
    head.add(hair);

    const eyeMat = new THREE.MeshBasicMaterial({ color: '#141414' });
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.03), eyeMat);
    eyeL.position.set(-0.09, 0.02, -0.19);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.09;
    head.add(eyeL, eyeR);

    this.tpHelmet = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.22, 0.44), this.metalMat);
    this.tpHelmet.position.set(0, 1.66, 0);
    this.tpHelmet.visible = false;

    const mkArm = (x: number) => {
      const a = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.54, 0.18), torsoMat);
      a.position.set(x, 1.02, 0);
      a.castShadow = true;
      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 0.15), this.skinMat);
      hand.position.y = -0.28;
      a.add(hand);
      return a;
    };
    this.tpLeftArm = mkArm(-0.38);
    this.tpRightArm = mkArm(0.38);

    this.tpBackpack = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.46, 0.26),
      new THREE.MeshStandardMaterial({ color: '#6b4d31', roughness: 0.92 }),
    );
    this.tpBackpack.position.set(0, 1.06, 0.26);
    this.tpBackpack.visible = false;

    this.tpShield = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.24, 0.06, 8),
      new THREE.MeshStandardMaterial({ color: '#6c492a', roughness: 0.85, metalness: 0.15 }),
    );
    this.tpShield.rotation.z = Math.PI / 2;
    this.tpShield.position.set(-0.14, -0.14, -0.12);
    this.tpShield.visible = false;
    this.tpLeftArm.add(this.tpShield);

    const tools: EquippedTool[] = ['mano', 'hacha', 'pico', 'lanza', 'arco', 'antorcha'];
    for (const t of tools) {
      const tg = this.buildToolGroup(t);
      tg.position.set(0, -0.26, -0.14);
      tg.scale.setScalar(0.85);
      tg.visible = false;
      this.tpTools.set(t, tg);
      this.tpRightArm.add(tg);
    }

    // Flowing red scarf segments
    const scarfMat = new THREE.MeshStandardMaterial({ color: '#c44536', roughness: 0.86 });
    for (let i = 0; i < 3; i++) {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.18 - i * 0.03, 0.08, 0.22), scarfMat);
      seg.position.set(0, 1.32 - i * 0.06, 0.22 + i * 0.18);
      this.tpScarf.push(seg);
      this.tpPlayer.add(seg);
    }

    this.tpPlayer.add(
      this.tpLeftLeg,
      this.tpRightLeg,
      this.tpTorso,
      head,
      this.tpHelmet,
      this.tpLeftArm,
      this.tpRightArm,
      this.tpBackpack,
    );
  }

  private buildHouseGroup(big: boolean): StructureMeshEntry {
    const g = new THREE.Group();
    const w = big ? 6.4 : 4.6;
    const d = big ? 5.2 : 4.0;
    const h = big ? 3.2 : 2.65;

    // 1. Stone foundation plinth
    const foundation = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.45, d + 0.5), this.stoneMat);
    foundation.position.y = 0.22;
    foundation.receiveShadow = true;
    foundation.castShadow = true;
    g.add(foundation);

    // 2. Timber walls
    const walls = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.woodMat);
    walls.position.y = 0.45 + h / 2;
    walls.castShadow = true;
    walls.receiveShadow = true;
    g.add(walls);

    // 3. Corner timber posts
    const postGeo = new THREE.BoxGeometry(0.28, h + 0.1, 0.28);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const post = new THREE.Mesh(postGeo, this.darkWoodMat);
        post.position.set(sx * (w / 2 - 0.06), 0.45 + h / 2, sz * (d / 2 - 0.06));
        g.add(post);
      }
    }

    // 4. Pitched gable roof
    const roofLen = w + 1.0;
    const slopeGeo = new THREE.BoxGeometry(roofLen, 0.24, d * 0.68);
    const roofA = new THREE.Mesh(slopeGeo, this.roofMat);
    roofA.position.set(0, 0.45 + h + 0.72, d * 0.26);
    roofA.rotation.x = 0.56;
    roofA.castShadow = true;
    const roofB = new THREE.Mesh(slopeGeo, this.roofMat);
    roofB.position.set(0, 0.45 + h + 0.72, -d * 0.26);
    roofB.rotation.x = -0.56;
    roofB.castShadow = true;
    g.add(roofA, roofB);

    // 5. Ridge beam & chimney
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(roofLen + 0.1, 0.24, 0.28), this.darkWoodMat);
    ridge.position.y = 0.45 + h + 1.48;
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.6, 0.7), this.stoneMat);
    chimney.position.set(w * 0.28, 0.45 + h + 1.25, -d * 0.2);
    chimney.castShadow = true;
    g.add(ridge, chimney);

    // 6. Front door & frame
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.05, 0.22), this.darkWoodMat);
    frame.position.set(0, 0.45 + 1.02, d / 2 + 0.06);
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(1.08, 1.88, 0.24),
      new THREE.MeshStandardMaterial({ color: '#422916', roughness: 0.9 }),
    );
    door.position.set(0, 0.45 + 0.95, d / 2 + 0.08);
    g.add(frame, door);

    // 7. Glowing amber windows (left, right & sides)
    const winGeo = new THREE.BoxGeometry(0.85, 0.75, 0.18);
    for (const wx of [-w * 0.3, w * 0.3]) {
      const win = new THREE.Mesh(winGeo, this.windowGlowMat);
      win.position.set(wx, 0.45 + 1.55, d / 2 + 0.05);
      g.add(win);
      const winBack = win.clone();
      winBack.position.z = -d / 2 - 0.05;
      g.add(winBack);
    }

    // 8. Warm porch lantern light
    const light = new THREE.PointLight('#ffbd6b', 1.4, 16, 1.8);
    light.position.set(0, 2.5, d / 2 + 1.2);
    g.add(light);

    return { group: g, light, kind: big ? 'big_house' : 'house' };
  }

  private buildStructureEntry(st: WorldStructure): StructureMeshEntry {
    if (st.kind === 'house' || st.kind === 'big_house') {
      return this.buildHouseGroup(st.kind === 'big_house');
    }
    const g = new THREE.Group();
    if (st.kind === 'campfire') {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), this.stoneMat);
        stone.position.set(Math.cos(a) * 0.72, 0.14, Math.sin(a) * 0.72);
        g.add(stone);
      }
      for (let i = 0; i < 3; i++) {
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.05, 6), this.darkWoodMat);
        log.position.y = 0.24;
        log.rotation.set(0.65, (i * Math.PI * 2) / 3, 0);
        g.add(log);
      }
      const flame = new THREE.Group();
      const f1 = new THREE.Mesh(
        new THREE.ConeGeometry(0.32, 0.88, 7),
        new THREE.MeshBasicMaterial({ color: '#ff8a2a', transparent: true, opacity: 0.9 }),
      );
      f1.position.y = 0.55;
      const f2 = new THREE.Mesh(
        new THREE.ConeGeometry(0.18, 0.58, 6),
        new THREE.MeshBasicMaterial({ color: '#ffe07d' }),
      );
      f2.position.y = 0.45;
      flame.add(f1, f2);
      g.add(flame);
      const light = new THREE.PointLight('#ff9b42', 3.0, 22, 1.6);
      light.position.y = 1.4;
      g.add(light);
      return { group: g, flame, light, kind: 'campfire' };
    }
    if (st.kind === 'lamp') {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 2.5, 6), this.darkWoodMat);
      post.position.y = 1.25;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.08), this.darkWoodMat);
      arm.position.set(0.26, 2.4, 0);
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.26), this.windowGlowMat);
      bulb.position.set(0.5, 2.2, 0);
      const light = new THREE.PointLight('#ffc878', 2.2, 18, 1.7);
      light.position.set(0.5, 2.1, 0);
      g.add(post, arm, bulb, light);
      return { group: g, light, kind: 'lamp' };
    }
    if (st.kind === 'chest') {
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.68, 0.72), this.woodMat);
      box.position.y = 0.34;
      box.castShadow = true;
      const lid = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.2, 0.78), this.darkWoodMat);
      lid.position.y = 0.74;
      const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.08), new THREE.MeshStandardMaterial({ color: '#d9a441', metalness: 0.85, roughness: 0.25 }));
      clasp.position.set(0, 0.64, 0.4);
      g.add(box, lid, clasp);
    } else if (st.kind === 'bed') {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.35, 2.1), this.darkWoodMat);
      frame.position.y = 0.22;
      const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.22, 1.92), new THREE.MeshStandardMaterial({ color: '#d9cfbb', roughness: 0.9 }));
      mattress.position.y = 0.48;
      const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.14, 1.2), new THREE.MeshStandardMaterial({ color: '#a84638', roughness: 0.88 }));
      blanket.position.set(0, 0.56, 0.32);
      const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.16, 0.42), new THREE.MeshStandardMaterial({ color: '#eee6d6', roughness: 0.9 }));
      pillow.position.set(0, 0.62, -0.62);
      g.add(frame, mattress, blanket, pillow);
    } else if (st.kind === 'table') {
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.12, 1.15), this.woodMat);
      top.position.y = 0.82;
      top.castShadow = true;
      for (const sx of [-0.75, 0.75]) {
        for (const sz of [-0.42, 0.42]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.8, 0.12), this.darkWoodMat);
          leg.position.set(sx, 0.4, sz);
          g.add(leg);
        }
      }
      g.add(top);
    } else if (st.kind === 'chair' || st.kind === 'bench') {
      const w = st.kind === 'bench' ? 1.7 : 0.65;
      const seat = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, 0.55), this.woodMat);
      seat.position.y = 0.48;
      const back = new THREE.Mesh(new THREE.BoxGeometry(w, 0.55, 0.08), this.darkWoodMat);
      back.position.set(0, 0.78, -0.24);
      g.add(seat, back);
      for (const sx of [-w * 0.4, w * 0.4]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.48, 0.48), this.darkWoodMat);
        leg.position.set(sx, 0.24, 0);
        g.add(leg);
      }
    } else if (st.kind === 'garden') {
      const border = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.22, 2.0), this.woodMat);
      border.position.y = 0.11;
      const soil = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.24, 1.75), new THREE.MeshStandardMaterial({ color: '#453020', roughness: 0.96 }));
      soil.position.y = 0.14;
      g.add(border, soil);
      for (let i = -2; i <= 2; i++) {
        const sprout = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.36, 5), this.leafMat);
        sprout.position.set(i * 0.42, 0.38, (i % 2) * 0.3);
        g.add(sprout);
      }
    } else if (st.kind === 'rug') {
      const rug = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.05, 1.7), new THREE.MeshStandardMaterial({ color: '#9c4b39', roughness: 0.95 }));
      rug.position.y = 0.04;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.06, 1.15), new THREE.MeshStandardMaterial({ color: '#d9a452', roughness: 0.95 }));
      stripe.position.y = 0.045;
      g.add(rug, stripe);
    } else if (st.kind === 'shelter') {
      const roof = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.18, 2.2), this.leafMat);
      roof.position.set(0, 1.25, 0);
      roof.rotation.x = 0.48;
      roof.castShadow = true;
      const poleL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.1, 6), this.darkWoodMat);
      poleL.position.set(-1.35, 1.0, 0.72);
      const poleR = poleL.clone();
      poleR.position.x = 1.35;
      g.add(roof, poleL, poleR);
    } else {
      // trap
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.04, 6, 12), this.darkWoodMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.08;
      const stake = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.55, 5), this.woodMat);
      stake.position.set(0.45, 0.25, 0);
      g.add(ring, stake);
    }
    return { group: g, kind: st.kind };
  }

  private buildVillagerEntry(v: Villager): VillagerMeshEntry {
    const group = new THREE.Group();
    const coatMat = new THREE.MeshStandardMaterial({ color: v.colorCoat, roughness: 0.8 });
    const skinMat = new THREE.MeshStandardMaterial({ color: v.skinTone, roughness: 0.78 });
    const pantMat = new THREE.MeshStandardMaterial({ color: '#3b342d', roughness: 0.9 });

    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.58, 0.2), pantMat);
    leftLeg.position.set(-0.13, 0.3, 0);
    leftLeg.castShadow = true;
    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.58, 0.2), pantMat);
    rightLeg.position.set(0.13, 0.3, 0);
    rightLeg.castShadow = true;

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.62, 0.28), coatMat);
    torso.position.y = 0.9;
    torso.castShadow = true;

    const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.48, 0.16), coatMat);
    leftArm.position.set(-0.34, 0.92, 0);
    const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.48, 0.16), coatMat);
    rightArm.position.set(0.34, 0.92, 0);

    const head = new THREE.Group();
    head.position.y = 1.44;
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.36), skinMat);
    skull.castShadow = true;
    const hat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.32, 0.12, 8),
      new THREE.MeshStandardMaterial({
        color: v.role === 'cazador' ? '#542e24' : v.role === 'medico' ? '#d8e3e3' : '#a8844c',
        roughness: 0.85,
      }),
    );
    hat.position.y = 0.18;
    const eyeMat = new THREE.MeshBasicMaterial({ color: '#141414' });
    const e1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.03), eyeMat);
    e1.position.set(-0.08, 0.02, -0.18);
    const e2 = e1.clone();
    e2.position.x = 0.08;
    head.add(skull, hat, e1, e2);

    const initText = v.speechTimer > 0 && v.speech ? v.speech : v.name;
    const sprite = createTextSprite(v.name, v.speechTimer > 0 ? v.speech : undefined);
    sprite.position.y = 2.25;

    group.add(leftLeg, rightLeg, torso, leftArm, rightArm, head, sprite);
    return { group, leftLeg, rightLeg, leftArm, rightArm, head, sprite, lastText: initText };
  }

  private buildCreatureEntry(c: Creature): CreatureMeshEntry {
    const group = new THREE.Group();
    const limbs: THREE.Object3D[] = [];
    let body: THREE.Object3D;

    if (c.kind === 'golem') {
      const rockMat = new THREE.MeshStandardMaterial({ color: '#423938', roughness: 0.92 });
      const magmaMat = new THREE.MeshBasicMaterial({ color: '#ff6e2b' });
      const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(1.35, 0), rockMat);
      torso.position.y = 2.0;
      torso.castShadow = true;
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), magmaMat);
      core.position.set(0, 2.0, -0.95);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 0.85), rockMat);
      head.position.y = 3.35;
      const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.1), magmaMat);
      eyeL.position.set(-0.22, 3.4, -0.44);
      const eyeR = eyeL.clone();
      eyeR.position.x = 0.22;
      const armL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.9, 0.65), rockMat);
      armL.position.set(-1.5, 1.7, 0);
      const armR = armL.clone();
      armR.position.x = 1.5;
      group.add(torso, core, head, eyeL, eyeR, armL, armR);
      limbs.push(armL, armR);
      body = torso;
    } else if (c.kind === 'shadow' || c.kind === 'specter') {
      const mat = new THREE.MeshStandardMaterial({
        color: c.kind === 'specter' ? '#4f3a6e' : '#1b1d24',
        emissive: c.kind === 'specter' ? '#63419c' : '#241428',
        emissiveIntensity: 0.7,
        transparent: true,
        opacity: 0.84,
      });
      body = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.2, 8), mat);
      body.position.y = 1.3;
      const eyeMat = new THREE.MeshBasicMaterial({ color: c.kind === 'specter' ? '#9be8ff' : '#ff4d4d' });
      const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), eyeMat);
      e1.position.set(-0.18, 1.75, -0.35);
      const e2 = e1.clone();
      e2.position.x = 0.18;
      group.add(body, e1, e2);
    } else if (c.kind === 'deer' || c.kind === 'wolf' || c.kind === 'boar') {
      const col = c.kind === 'deer' ? '#9e7048' : c.kind === 'wolf' ? '#6c7278' : '#574236';
      const s = c.kind === 'deer' ? 1.1 : c.kind === 'wolf' ? 0.95 : 0.85;
      const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.86 });
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.72 * s, 0.62 * s, 1.35 * s), mat);
      torso.position.y = 0.8 * s;
      torso.castShadow = true;
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.42 * s, 0.42 * s, 0.52 * s), mat);
      head.position.set(0, 1.15 * s, -0.78 * s);
      group.add(torso, head);
      if (c.kind === 'deer') {
        const antlerMat = new THREE.MeshStandardMaterial({ color: '#d8ccb4', roughness: 0.85 });
        const aL = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.55, 5), antlerMat);
        aL.position.set(-0.18, 1.55, -0.75);
        aL.rotation.z = 0.35;
        const aR = aL.clone();
        aR.position.x = 0.18;
        aR.rotation.z = -0.35;
        group.add(aL, aR);
      }
      for (const lx of [-0.24 * s, 0.24 * s]) {
        for (const lz of [-0.45 * s, 0.45 * s]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16 * s, 0.62 * s, 0.16 * s), mat);
          leg.position.set(lx, 0.31 * s, lz);
          group.add(leg);
          limbs.push(leg);
        }
      }
      body = torso;
    } else if (c.kind === 'crab' || c.kind === 'spider') {
      const mat = new THREE.MeshStandardMaterial({
        color: c.kind === 'crab' ? '#c94c38' : '#2b2429',
        roughness: 0.72,
      });
      body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), mat);
      body.scale.set(1.2, 0.55, 0.9);
      body.position.y = 0.32;
      group.add(body);
    } else if (c.kind === 'parrot') {
      body = new THREE.Mesh(
        new THREE.ConeGeometry(0.22, 0.62, 6),
        new THREE.MeshStandardMaterial({ color: '#e04f3d', roughness: 0.7 }),
      );
      body.position.y = 1.65;
      group.add(body);
    } else {
      const col = c.kind === 'croc' ? '#3f5c3a' : c.kind === 'turtle' ? '#586e48' : c.kind === 'snake' ? '#557d3d' : '#c9c2b2';
      body = new THREE.Mesh(
        new THREE.BoxGeometry(c.kind === 'croc' ? 0.85 : 0.48, 0.42, c.kind === 'croc' ? 2.1 : 0.7),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.84 }),
      );
      body.position.y = 0.32;
      body.castShadow = true;
      group.add(body);
    }

    return { group, body, limbs };
  }

  private buildResourceInstancedMeshes(resources: ResourceNode[]) {
    if (this.instancedTrunks) {
      this.worldGroup.remove(this.instancedTrunks);
      this.instancedTrunks.geometry.dispose();
      (this.instancedTrunks.material as THREE.Material).dispose();
      this.instancedTrunks = null;
    }
    if (this.instancedCanopies) {
      this.worldGroup.remove(this.instancedCanopies);
      this.instancedCanopies.geometry.dispose();
      (this.instancedCanopies.material as THREE.Material).dispose();
      this.instancedCanopies = null;
    }

    const treeKinds = new Set<ResourceNode['kind']>(['tree', 'palm', 'banana_tree', 'apple_tree', 'mangrove_tree', 'ash_tree']);
    const trees = resources.filter((r) => treeKinds.has(r.kind) && r.respawnTimer <= 0);
    if (trees.length > 0) {
      const trunkGeo = new THREE.CylinderGeometry(0.22, 0.34, 3.8, 7);
      trunkGeo.translate(0, 1.9, 0);
      const trunkMat = new THREE.MeshStandardMaterial({ color: '#6b4d32', roughness: 0.92 });
      this.instancedTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, trees.length);
      this.instancedTrunks.castShadow = !this.isSoftwareGl;

      const canopyGeo = new THREE.DodecahedronGeometry(1.9, 0);
      canopyGeo.translate(0, 4.3, 0);
      const canopyMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.88 });
      this.instancedCanopies = new THREE.InstancedMesh(canopyGeo, canopyMat, trees.length);
      this.instancedCanopies.castShadow = !this.isSoftwareGl;

      for (let i = 0; i < trees.length; i++) {
        const r = trees[i];
        const x = to3DX(r.x);
        const z = to3DZ(r.y);
        const y = groundYAtWorld(r.x, r.y) - 0.15;
        const sc = 0.85 + (r.variant % 4) * 0.14;
        const tall = r.kind === 'palm' ? 1.35 : r.kind === 'ash_tree' ? 1.25 : 1.0;

        _dummy.position.set(x, y, z);
        _dummy.rotation.set(0, r.variant * 1.4, r.kind === 'palm' ? 0.12 : 0);
        _dummy.scale.set(sc, sc * tall, sc);
        _dummy.updateMatrix();
        this.instancedTrunks.setMatrixAt(i, _dummy.matrix);

        _dummy.scale.set(
          r.kind === 'palm' ? sc * 1.15 : sc * 1.05,
          r.kind === 'palm' ? sc * 0.45 : sc * tall * 0.95,
          r.kind === 'palm' ? sc * 1.15 : sc * 1.05,
        );
        _dummy.position.set(x + (r.kind === 'palm' ? -0.35 : 0), y + (r.kind === 'palm' ? 0.9 : 0), z);
        _dummy.updateMatrix();
        this.instancedCanopies.setMatrixAt(i, _dummy.matrix);

        const tintHex =
          r.kind === 'palm'
            ? '#529446'
            : r.kind === 'banana_tree'
              ? '#6aa648'
              : r.kind === 'apple_tree'
                ? '#4c8240'
                : r.kind === 'mangrove_tree'
                  ? '#365e40'
                  : r.kind === 'ash_tree'
                    ? '#4d4843'
                    : '#366b35';
        _colorC.set(tintHex);
        if (r.variant % 2 === 0) _colorC.offsetHSL(0.015, 0.04, 0.03);
        this.instancedCanopies.setColorAt(i, _colorC);
      }

      this.instancedTrunks.instanceMatrix.needsUpdate = true;
      this.instancedCanopies.instanceMatrix.needsUpdate = true;
      if (this.instancedCanopies.instanceColor) this.instancedCanopies.instanceColor.needsUpdate = true;
      this.instancedTrunks.computeBoundingSphere();
      this.instancedCanopies.computeBoundingSphere();
      this.worldGroup.add(this.instancedTrunks, this.instancedCanopies);
    }

    // Remove previous non-tree resource groups
    for (const g of this.resourceMeshes.values()) this.worldGroup.remove(g);
    this.resourceMeshes.clear();

    // Non-tree landmarks & resources nearby or iconic
    for (const r of resources) {
      if (treeKinds.has(r.kind) || r.respawnTimer > 0) continue;
      const g = new THREE.Group();
      const y = groundYAtWorld(r.x, r.y);
      g.position.set(to3DX(r.x), y, to3DZ(r.y));

      if (r.kind === 'rock' || r.kind === 'flint_rock' || r.kind === 'iron_ore' || r.kind === 'salt_rock') {
        const col =
          r.kind === 'iron_ore' ? '#6c7278' : r.kind === 'flint_rock' ? '#42474c' : r.kind === 'salt_rock' ? '#dbd6ca' : '#7b7c75';
        const m = new THREE.Mesh(
          new THREE.DodecahedronGeometry(1.05 + (r.variant % 3) * 0.2, 0),
          new THREE.MeshStandardMaterial({ color: col, roughness: r.kind === 'iron_ore' ? 0.52 : 0.92, metalness: r.kind === 'iron_ore' ? 0.45 : 0.05 }),
        );
        m.position.y = 0.6;
        m.scale.set(1.15, 0.78, 1.0);
        m.castShadow = !this.isSoftwareGl;
        g.add(m);
      } else if (r.kind === 'crystal_node') {
        const mat = new THREE.MeshStandardMaterial({
          color: '#73dcff',
          emissive: '#2da5d4',
          emissiveIntensity: 0.9,
          roughness: 0.18,
          metalness: 0.3,
        });
        for (let k = 0; k < 3; k++) {
          const shard = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.4 - k * 0.25, 5), mat);
          shard.position.set((k - 1) * 0.32, 0.6, (k % 2) * 0.2);
          shard.rotation.z = (k - 1) * 0.35;
          g.add(shard);
        }
      } else if (r.kind === 'ruin_pillar') {
        const base = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.55, 1.6), this.stoneMat);
        base.position.y = 0.27;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 4.2, 8), this.stoneMat);
        col.position.y = 2.4;
        col.castShadow = !this.isSoftwareGl;
        g.add(base, col);
      } else if (r.kind === 'ship_wreck') {
        const hull = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.0, 6.2), this.darkWoodMat);
        hull.position.y = 0.9;
        hull.rotation.set(0.1, 0.5, 0.22);
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 6.2, 6), this.woodMat);
        mast.position.set(0, 3.2, 0.5);
        mast.rotation.z = 0.28;
        g.add(hull, mast);
      } else if (r.kind === 'crate') {
        const box = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.05, 1.05), this.woodMat);
        box.position.y = 0.52;
        box.rotation.y = r.variant * 0.7;
        g.add(box);
      } else if (r.kind === 'barrel') {
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.05, 8), this.darkWoodMat);
        bar.position.y = 0.52;
        g.add(bar);
      } else if (r.kind === 'radio_wreck') {
        const panel = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 1.1), this.metalMat);
        panel.position.y = 0.45;
        const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 2.6, 5), this.metalMat);
        ant.position.y = 1.6;
        ant.rotation.z = 0.25;
        g.add(panel, ant);
      } else if (r.kind === 'bush_red' || r.kind === 'bush_black') {
        const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 0), this.leafDarkMat);
        bush.position.y = 0.45;
        const berryMat = new THREE.MeshBasicMaterial({ color: r.kind === 'bush_red' ? '#e04f4f' : '#2a2238' });
        for (let b = 0; b < 4; b++) {
          const dot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 5, 5), berryMat);
          dot.position.set(Math.cos(b * 1.6) * 0.45, 0.58, Math.sin(b * 1.6) * 0.45);
          g.add(dot);
        }
        g.add(bush);
      } else if (r.kind === 'spring' || r.kind === 'fishing_spot') {
        const pool = new THREE.Mesh(
          new THREE.CircleGeometry(r.kind === 'spring' ? 2.4 : 1.6, 14),
          new THREE.MeshStandardMaterial({ color: '#39b8cc', roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.8 }),
        );
        pool.rotation.x = -Math.PI / 2;
        pool.position.y = 0.12;
        g.add(pool);
      } else {
        const tuft = new THREE.Mesh(
          new THREE.ConeGeometry(0.38, 0.55, 5),
          r.kind === 'mushroom_patch'
            ? new THREE.MeshStandardMaterial({ color: '#d4745c', roughness: 0.8 })
            : r.kind === 'driftwood'
              ? this.woodMat
              : this.leafMat,
        );
        tuft.position.y = 0.25;
        g.add(tuft);
      }
      this.resourceMeshes.set(r.id, g);
      this.worldGroup.add(g);
    }
  }

  private buildEscapeSite(site: EscapeSite): { group: THREE.Group; beacon?: THREE.Mesh; stage: number } {
    const g = new THREE.Group();
    let beacon: THREE.Mesh | undefined;
    if (site.id === 'radio') {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.4, 3.2), this.stoneMat);
      pad.position.y = 0.2;
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.9, 14, 4), this.metalMat);
      tower.position.y = 7.2;
      beacon = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), new THREE.MeshBasicMaterial({ color: '#ff4238' }));
      beacon.position.y = 14.4;
      g.add(pad, tower, beacon);
    } else if (site.id === 'baliza') {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.1, 1.2, 8), this.stoneMat);
      base.position.y = 0.6;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 7.5, 6), this.darkWoodMat);
      pole.position.y = 4.2;
      beacon = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.2, 6), new THREE.MeshBasicMaterial({ color: '#ffaa3b' }));
      beacon.position.y = 8.4;
      g.add(base, pole, beacon);
    } else {
      const raft = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.38, 5.2), this.woodMat);
      raft.position.y = 0.24;
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 4.4, 6), this.darkWoodMat);
      mast.position.y = 2.4;
      const sail = new THREE.Mesh(
        new THREE.PlaneGeometry(2.4, 2.8),
        new THREE.MeshStandardMaterial({ color: '#e8dfce', side: THREE.DoubleSide, roughness: 0.9 }),
      );
      sail.position.set(0, 2.8, 0.18);
      g.add(raft, mast, sail);
    }
    return { group: g, beacon, stage: site.stage };
  }

  public render(s: FirstPersonRenderState) {
    this.rebuildTerrain();

    // Update sky, sun/moon, lighting & fog from clock + weather
    const dayT = (s.minutes / (24 * 60)) * Math.PI * 2;
    const sunElev = Math.sin(dayT - Math.PI / 2); // -1 midnight, +1 noon
    const daylight = THREE.MathUtils.clamp((sunElev + 0.22) / 0.65, 0, 1);
    const sunsetFactor = Math.max(0, 1 - Math.abs(sunElev) * 3.8);
    const m = getActiveMap();

    _colorA.set('#0c1724'); // midnight sky
    _colorB.set(m.palette.skyDayHex);
    _colorA.lerp(_colorB, daylight);
    if (sunsetFactor > 0.01) {
      _colorB.set(m.palette.skySunsetHex);
      _colorA.lerp(_colorB, sunsetFactor * 0.55);
    }
    if (s.weather === 'Tormenta') _colorA.lerp(_colorC.set('#37424a'), 0.65);
    else if (s.weather === 'Lluvia tropical') _colorA.lerp(_colorC.set('#637a84'), 0.45);
    else if (s.weather === 'Niebla') _colorA.lerp(_colorC.set('#96a8a8'), 0.58);
    if (s.lightningAlpha > 0.05) _colorA.lerp(_colorC.set('#d8e8ff'), s.lightningAlpha * 0.8);

    this.scene.background = _colorA;
    const fog = this.scene.fog as THREE.FogExp2;
    fog.color.copy(_colorA);
    fog.density =
      s.weather === 'Niebla'
        ? 0.017
        : s.weather === 'Tormenta'
          ? 0.012
          : s.settings.quality === 'tv_low'
            ? 0.0085
            : 0.0052;

    this.sunLight.intensity = 0.25 + daylight * 2.15 + s.lightningAlpha * 2.8;
    this.sunLight.color.set(sunsetFactor > 0.25 ? '#ffc88c' : daylight > 0.25 ? '#fff2d6' : '#8aa8d6');
    this.hemiLight.intensity = 0.28 + daylight * 0.72;
    this.windowGlowMat.emissiveIntensity = 0.45 + (1 - daylight) * 1.65;

    const px3 = to3DX(s.px);
    const pz3 = to3DZ(s.py);
    const pyGround = groundYAtWorld(s.px, s.py);

    // Move sun/moon shadow rig centered on player
    const sunAngle = dayT - Math.PI / 2;
    const sx = Math.cos(sunAngle) * 120;
    const sy = Math.max(18, Math.sin(sunAngle) * 120);
    this.sunLight.position.set(px3 + sx * 0.65, pyGround + sy * 0.65, pz3 + 42);
    this.sunLight.target.position.set(px3, pyGround, pz3);
    this.sunOrb.position.set(px3 + Math.cos(sunAngle) * 210, Math.sin(sunAngle) * 190, pz3 - 130);
    this.sunOrb.visible = sunElev > -0.15;
    this.moonOrb.position.set(px3 - Math.cos(sunAngle) * 210, -Math.sin(sunAngle) * 190, pz3 - 130);
    this.moonOrb.visible = sunElev < 0.15;

    // Gentle water animation & tide level
    this.waterTex.offset.x = (s.elapsed * 0.025) % 1;
    this.waterTex.offset.y = (s.elapsed * 0.015) % 1;
    const tideOffset = s.tide === 'Marea alta' ? 0.42 : 0;
    this.waterMesh.position.y = WATER_LEVEL_BASE + tideOffset + Math.sin(s.elapsed * 1.1) * 0.05;

    // Sync instanced trees & world props when resource list changes or nodes break
    const aliveCount = s.resources.reduce((acc, r) => acc + (r.respawnTimer <= 0 ? 1 : 0), 0);
    if (this.lastResourcesRef !== s.resources || this.resourceCountKey !== aliveCount) {
      this.lastResourcesRef = s.resources;
      this.resourceCountKey = aliveCount;
      this.buildResourceInstancedMeshes(s.resources);
    }

    // Sync structures (villages + player-built)
    const activeStructIds = new Set<string>();
    for (const st of s.structures) {
      activeStructIds.add(st.id);
      let entry = this.structureEntries.get(st.id);
      if (!entry) {
        entry = this.buildStructureEntry(st);
        this.structureEntries.set(st.id, entry);
        this.worldGroup.add(entry.group);
      }
      const gy = groundYAtWorld(st.x, st.y);
      entry.group.position.set(to3DX(st.x), gy, to3DZ(st.y));
      entry.group.rotation.y = -(st.facing ?? 0);
      if (entry.flame) {
        const lit = st.fuel > 0;
        entry.flame.visible = lit;
        if (lit) {
          const flick = 0.88 + Math.sin(s.elapsed * 14 + st.x) * 0.16;
          entry.flame.scale.set(flick, flick * (0.95 + Math.cos(s.elapsed * 19) * 0.12), flick);
        }
      }
      if (entry.light) {
        const near = Math.hypot(st.x - s.px, st.y - s.py) < 950;
        entry.light.visible = near && (entry.kind !== 'campfire' || st.fuel > 0);
      }
    }
    for (const [id, entry] of this.structureEntries) {
      if (!activeStructIds.has(id)) {
        this.worldGroup.remove(entry.group);
        this.structureEntries.delete(id);
      }
    }

    // Sync escape sites
    for (const site of s.escapeSites) {
      let entry = this.escapeEntries.get(site.id);
      if (!entry) {
        entry = this.buildEscapeSite(site);
        this.escapeEntries.set(site.id, entry);
        this.worldGroup.add(entry.group);
      }
      entry.group.position.set(to3DX(site.x), groundYAtWorld(site.x, site.y), to3DZ(site.y));
      if (entry.beacon) {
        const blink = Math.sin(s.elapsed * 4.5) > 0;
        entry.beacon.visible = site.id === 'radio' ? blink || site.stage > 0 : true;
      }
    }

    // Sync villagers (articulated walking + floating speech bubbles!)
    const activeVillIds = new Set<string>();
    for (const v of s.villagers) {
      activeVillIds.add(v.id);
      let entry = this.villagerEntries.get(v.id);
      if (!entry) {
        entry = this.buildVillagerEntry(v);
        this.villagerEntries.set(v.id, entry);
        this.worldGroup.add(entry.group);
      }
      const dist = Math.hypot(v.x - s.px, v.y - s.py);
      entry.group.visible = dist < 1700;
      if (!entry.group.visible) continue;

      const vy = groundYAtWorld(v.x, v.y);
      entry.group.position.set(to3DX(v.x), vy, to3DZ(v.y));
      entry.group.rotation.y = -v.facing - Math.PI / 2;

      const moving = Math.hypot(v.vx, v.vy) > 4;
      const swing = moving ? Math.sin(v.walkCycle) * 0.55 : Math.sin(s.elapsed * 2.2) * 0.04;
      entry.leftLeg.rotation.x = swing;
      entry.rightLeg.rotation.x = -swing;
      entry.leftArm.rotation.x = -swing * 0.7;
      entry.rightArm.rotation.x = swing * 0.7;
      entry.head.rotation.y = Math.sin(s.elapsed * 1.4 + v.x) * 0.14;

      const wantSpeech = v.speechTimer > 0 && v.speech ? v.speech : v.name;
      if (entry.lastText !== wantSpeech) {
        entry.lastText = wantSpeech;
        entry.group.remove(entry.sprite);
        (entry.sprite.material as THREE.SpriteMaterial).map?.dispose();
        (entry.sprite.material as THREE.Material).dispose();
        entry.sprite = createTextSprite(v.name, v.speechTimer > 0 ? v.speech : undefined);
        entry.sprite.position.y = 2.25;
        entry.group.add(entry.sprite);
      }
      entry.sprite.visible = dist < 760;
    }
    for (const [id, entry] of this.villagerEntries) {
      if (!activeVillIds.has(id)) {
        this.worldGroup.remove(entry.group);
        this.villagerEntries.delete(id);
      }
    }

    // Sync creatures
    const activeCrIds = new Set<string>();
    for (const c of s.creatures) {
      activeCrIds.add(c.id);
      let entry = this.creatureEntries.get(c.id);
      if (!entry) {
        entry = this.buildCreatureEntry(c);
        this.creatureEntries.set(c.id, entry);
        this.worldGroup.add(entry.group);
      }
      const dist = Math.hypot(c.x - s.px, c.y - s.py);
      entry.group.visible = dist < 1500;
      if (!entry.group.visible) continue;
      entry.group.position.set(to3DX(c.x), groundYAtWorld(c.x, c.y), to3DZ(c.y));
      entry.group.rotation.y = -c.facing - Math.PI / 2;
      const spd = Math.hypot(c.vx, c.vy);
      if (entry.limbs.length > 0) {
        const w = spd > 5 ? Math.sin(s.elapsed * 9 + c.x) * 0.45 : 0;
        entry.limbs.forEach((l, idx) => {
          l.rotation.x = idx % 2 === 0 ? w : -w;
        });
      }
      if (c.kind === 'parrot') {
        entry.body.position.y = 1.65 + Math.sin(s.elapsed * 5 + c.x) * 0.28;
      }
    }
    for (const [id, entry] of this.creatureEntries) {
      if (!activeCrIds.has(id)) {
        this.worldGroup.remove(entry.group);
        this.creatureEntries.delete(id);
      }
    }

    // Sync ground drops
    const activeDropIds = new Set<string>();
    for (const d of s.groundDrops) {
      activeDropIds.add(d.id);
      let mesh = this.dropMeshes.get(d.id);
      if (!mesh) {
        const col =
          d.category === 'Comida y agua'
            ? '#f0b860'
            : d.category === 'Medicina'
              ? '#79d697'
              : d.category === 'Armaduras'
                ? '#98c4eb'
                : '#d8ccb4';
        mesh = new THREE.Mesh(
          new THREE.BoxGeometry(0.45, 0.36, 0.45),
          new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 }),
        );
        this.dropMeshes.set(d.id, mesh);
        this.worldGroup.add(mesh);
      }
      mesh.position.set(to3DX(d.x), groundYAtWorld(d.x, d.y) + 0.35 + Math.sin(d.bobPhase) * 0.1, to3DZ(d.y));
      mesh.rotation.y = d.bobPhase * 0.5;
    }
    for (const [id, mesh] of this.dropMeshes) {
      if (!activeDropIds.has(id)) {
        this.worldGroup.remove(mesh);
        this.dropMeshes.delete(id);
      }
    }

    // Sync death bags
    const activeBagIds = new Set<string>();
    for (const b of s.deathBags) {
      activeBagIds.add(b.id);
      let bg = this.bagMeshes.get(b.id);
      if (!bg) {
        bg = new THREE.Group();
        const pouch = new THREE.Mesh(
          new THREE.BoxGeometry(0.75, 0.85, 0.5),
          new THREE.MeshStandardMaterial({ color: '#c48a34', roughness: 0.78 }),
        );
        pouch.position.y = 0.5;
        const glow = new THREE.Mesh(
          new THREE.CylinderGeometry(0.1, 0.6, 8, 8, 1, true),
          new THREE.MeshBasicMaterial({ color: '#ffe082', transparent: true, opacity: 0.25, side: THREE.DoubleSide }),
        );
        glow.position.y = 4;
        bg.add(pouch, glow);
        this.bagMeshes.set(b.id, bg);
        this.worldGroup.add(bg);
      }
      bg.position.set(to3DX(b.x), groundYAtWorld(b.x, b.y), to3DZ(b.y));
    }
    for (const [id, bg] of this.bagMeshes) {
      if (!activeBagIds.has(id)) {
        this.worldGroup.remove(bg);
        this.bagMeshes.delete(id);
      }
    }

    // Sync projectiles
    const activeProjIds = new Set<string>();
    for (const p of s.projectiles) {
      activeProjIds.add(p.id);
      let mesh = this.projectileMeshes.get(p.id);
      if (!mesh) {
        mesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.03, 0.03, 0.9, 5),
          new THREE.MeshBasicMaterial({ color: p.color }),
        );
        mesh.rotation.x = Math.PI / 2;
        this.projectileMeshes.set(p.id, mesh);
        this.worldGroup.add(mesh);
      }
      mesh.position.set(to3DX(p.x), groundYAtWorld(p.x, p.y) + 1.25, to3DZ(p.y));
      mesh.rotation.y = -Math.atan2(p.vy, p.vx) - Math.PI / 2;
    }
    for (const [id, mesh] of this.projectileMeshes) {
      if (!activeProjIds.has(id)) {
        this.worldGroup.remove(mesh);
        this.projectileMeshes.delete(id);
      }
    }

    // ===== CAMERA & CHARACTER MODE =====
    const isFP = s.settings.cameraMode === 'first_person';
    const eyeHeight = s.playerPosture === 'lie' ? 0.65 : s.playerPosture === 'sit' ? 1.18 : 1.72;
    const moving = s.pSpeedCur > 8;
    const bobY = isFP && moving ? Math.abs(Math.sin(s.pWalkCycle)) * 0.065 : Math.sin(s.elapsed * 2.1) * 0.015;

    // Direction vector in 3D corresponding to 2D facing angle (pFacing: 0 = +X, PI/2 = +Z)
    const dirX = Math.cos(s.pFacing);
    const dirZ = Math.sin(s.pFacing);

    if (isFP) {
      _vecA.set(px3, pyGround + eyeHeight + bobY, pz3);
      if (!this.initializedCam) {
        this.camSmoothPos.copy(_vecA);
        this.initializedCam = true;
      } else {
        this.camSmoothPos.lerp(_vecA, 0.36);
      }
      this.camera.position.copy(this.camSmoothPos);
      const lookDist = 12;
      _vecB.set(
        this.camSmoothPos.x + dirX * Math.cos(s.camPitch) * lookDist,
        this.camSmoothPos.y + Math.sin(s.camPitch) * lookDist,
        this.camSmoothPos.z + dirZ * Math.cos(s.camPitch) * lookDist,
      );
      this.camera.lookAt(_vecB);
    } else {
      // Third-person close over-the-shoulder character perspective
      const camBack = 5.2;
      const camUp = 3.1;
      _vecA.set(px3 - dirX * camBack, pyGround + camUp - s.camPitch * 2.0, pz3 - dirZ * camBack);
      if (!this.initializedCam) {
        this.camSmoothPos.copy(_vecA);
        this.initializedCam = true;
      } else {
        this.camSmoothPos.lerp(_vecA, 0.2);
      }
      this.camera.position.copy(this.camSmoothPos);
      _vecB.set(px3 + dirX * 3.0, pyGround + 1.45, pz3 + dirZ * 3.0);
      this.camera.lookAt(_vecB);
    }

    // First-person hands & tool animation
    this.fpRig.visible = isFP && s.status === 'playing';
    if (this.fpRig.visible) {
      for (const [tool, grp] of this.fpTools) grp.visible = tool === s.equipped;
      const swingP = s.swingTimer > 0 ? 1 - s.swingTimer / s.swingDuration : 0;
      const swingArc = swingP > 0 ? Math.sin(swingP * Math.PI) : 0;
      const eatOffset = s.eatTimer > 0 ? Math.sin(s.elapsed * 18) * 0.06 : 0;
      const walkBobX = moving ? Math.cos(s.pWalkCycle) * 0.025 : 0;
      const walkBobY = moving ? Math.abs(Math.sin(s.pWalkCycle)) * 0.032 : Math.sin(s.elapsed * 2.0) * 0.008;
      this.fpRig.position.set(0.32 + walkBobX - swingArc * 0.14, -0.28 + walkBobY + eatOffset - swingArc * 0.06, -0.5 - swingArc * 0.16);
      this.fpRig.rotation.set(-swingArc * 0.95, swingArc * 0.35, -swingArc * 0.25);
      this.fpTorchLight.intensity = s.equipped === 'antorcha' ? 2.4 + Math.sin(s.elapsed * 16) * 0.35 : 0;
      if (s.equipped === 'antorcha') {
        const tg = this.fpTools.get('antorcha');
        const fl = tg?.getObjectByName('torch_flame');
        if (fl) fl.scale.setScalar(0.88 + Math.sin(s.elapsed * 22) * 0.15);
      }
    }

    // Player light (night / torch comfort)
    this.playerLight.position.set(px3, pyGround + 1.8, pz3);
    this.playerLight.intensity = s.equipped === 'antorcha' ? 2.6 : (1 - daylight) * 0.8;

    // Upgraded third-person player model
    this.tpPlayer.visible = !isFP;
    if (!isFP) {
      this.tpPlayer.position.set(px3, pyGround, pz3);
      this.tpPlayer.rotation.y = -s.pFacing - Math.PI / 2;
      const legSwing = moving ? Math.sin(s.pWalkCycle) * 0.65 : 0;
      const swingP = s.swingTimer > 0 ? 1 - s.swingTimer / s.swingDuration : 0;
      const swingArc = swingP > 0 ? Math.sin(swingP * Math.PI) * 1.45 : 0;
      this.tpLeftLeg.rotation.x = legSwing;
      this.tpRightLeg.rotation.x = -legSwing;
      this.tpLeftArm.rotation.x = -legSwing * 0.7;
      this.tpRightArm.rotation.x = legSwing * 0.6 - swingArc;
      this.tpBackpack.visible = s.backpackLevel > 0;
      if (s.backpackLevel > 0) this.tpBackpack.scale.setScalar(0.85 + s.backpackLevel * 0.16);
      this.tpHelmet.visible = s.hasHelmet;
      this.tpShield.visible = s.hasShield;
      for (const [tool, grp] of this.tpTools) grp.visible = tool === s.equipped;

      const armorColors = ['#c9823c', '#8c6b48', '#687886', '#98a6b5', '#4290ad'];
      (this.tpTorso.material as THREE.MeshStandardMaterial).color.set(armorColors[Math.min(s.armorTier, armorColors.length - 1)]);

      // Flowing scarf wave
      this.tpScarf.forEach((seg, idx) => {
        seg.position.x = Math.sin(s.elapsed * (moving ? 10 : 3.5) + idx * 0.9) * (moving ? 0.08 + idx * 0.04 : 0.02);
      });
    }

    this.renderer.render(this.scene, this.camera);
  }

  public dispose() {
    this.clearDynamicMeshes();
    this.plankTex.dispose();
    this.roofTex.dispose();
    this.terrainGrainTex.dispose();
    this.waterTex.dispose();
    if (this.terrainMesh) {
      this.terrainMesh.geometry.dispose();
      (this.terrainMesh.material as THREE.Material).dispose();
    }
    this.renderer.dispose();
  }
}
