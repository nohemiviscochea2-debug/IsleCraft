import { FirstPersonRenderer } from './firstPersonRenderer.ts';
import { getMapById, type MapId } from './maps.ts';
import {
  createSaveSlotId,
  deleteSaveSlot,
  listSaveSlots,
  migrateLegacySaveIfNeeded,
  readSaveSlotData,
  writeSaveSlotData,
  type SaveSlotMeta,
} from './saves.ts';
import {
  ARMOR_REDUCTION,
  BACKPACK_MAX_WEIGHT,
  ESCAPE_STAGE_COSTS,
  ITEM_META,
  MISSIONS,
  RECIPES,
  STRUCTURE_REFUNDS,
  UPGRADE_TRACKS,
} from './recipes.ts';
import { RealisticRenderer } from './renderer.ts';
import {
  loadSettings,
  saveSettings,
  type CameraMode,
  type GameSettings,
} from './settings.ts';
import { PlayableAudio } from './sound.ts';
import { bakeRealisticTerrain } from './textures.ts';
import { rustWarmup } from './rustBridge.ts';
import type {
  ActiveBuff,
  BodyTemp,
  BuffId,
  Creature,
  DeathBag,
  EquippedTool,
  EscapeRouteId,
  EscapeSite,
  FlareEffect,
  FloatingText,
  GameSnapshot,
  GroundDrop,
  InventoryItem,
  ItemCategory,
  ItemCondition,
  MissionProgress,
  Particle,
  Projectile,
  RainSplash,
  ResourceNode,
  SmokeCloud,
  TideType,
  UpgradeTrackId,
  VfxRing,
  Villager,
  VillagerRole,
  WeatherType,
  WorldStructure,
  ZoneId,
} from './types.ts';
import {
  CAMP_X,
  CAMP_Y,
  SPAWN_X,
  SPAWN_Y,
  WORLD_H,
  WORLD_W,
  generateInitialWorld,
  getActiveMap,
  isWalkable,
  setActiveMap,
  zoneAt,
} from './worldGen.ts';

const SAVE_KEY = 'isla_cuervo_playable_v1';
const CHEST_MAX_WEIGHT_KG = 80;

const VILLAGER_NAMES = ['Mateo', 'Lucía', 'Tomás', 'Sofía', 'Diego', 'Valeria', 'Bruno', 'Elena', 'Marco', 'Clara'];
const VILLAGER_SKIN_TONES = ['#d9ad87', '#c28d64', '#a8744e', '#e3be9c'];
const VILLAGER_ROLE_COATS: Record<VillagerRole, string> = {
  recolector: '#6b7d48',
  cazador: '#7a3f34',
  medico: '#4d7a7d',
};

interface SavedState {
  mapId?: MapId;
  saveId?: string;
  day: number;
  minutes: number;
  weather: WeatherType;
  tide: TideType;
  playerX: number;
  playerY: number;
  health: number;
  energy: number;
  hunger: number;
  thirst: number;
  sanity: number;
  hasBackpack?: boolean;
  backpackLevel?: number;
  armorTier?: number;
  hasHelmet?: boolean;
  gearLevels?: Record<UpgradeTrackId, number>;
  equipped: EquippedTool;
  injuries: string[];
  inventory: InventoryItem[];
  structures: WorldStructure[];
  escapeSites: EscapeSite[];
  resources: ResourceNode[];
  creatures: Creature[];
  groundDrops: GroundDrop[];
  villagers?: Villager[];
  deathBags?: DeathBag[];
  claimedMissions?: string[];
  visitedZones?: ZoneId[];
  stats: {
    resourcesGathered: number;
    creaturesDefeated: number;
    itemsCrafted: number;
    housesBuilt?: number;
    chestsBuilt?: number;
    upgradesMade?: number;
    villagersRecruited?: number;
    fishCaught?: number;
    zonesVisited?: number;
    furnitureBuilt?: number;
    elixirsUsed?: number;
  };
  radioWreckGiven: number;
  shipSalvageDay?: number;
}

interface ActionTarget {
  type:
    | 'resource'
    | 'creature'
    | 'drop'
    | 'death_bag'
    | 'villager'
    | 'escape'
    | 'campfire'
    | 'shelter'
    | 'house'
    | 'big_house'
    | 'chest'
    | 'garden'
    | 'trap'
    | 'chair'
    | 'table'
    | 'bench'
    | 'bed'
    | 'lamp'
    | 'rug';
  id: string;
  label: string;
  x: number;
  y: number;
  dist: number;
}

function defaultGearLevels(): Record<UpgradeTrackId, number> {
  return {
    hacha: 0,
    pico: 0,
    lanza: 0,
    arco: 0,
    antorcha: 0,
    escudo: 0,
    mochila: 0,
  };
}

export class IslaCuervoGame {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private canvas3d: HTMLCanvasElement | null = null;
  private fpRenderer: FirstPersonRenderer | null = null;
  private onSnapshot: (snap: GameSnapshot) => void;
  private audio = new PlayableAudio();
  private settings: GameSettings;
  private renderer: RealisticRenderer;
  private activeMapId: MapId = 'isla_cuervo';
  private activeSaveId: string | null = null;
  private savedSlots: SaveSlotMeta[] = [];
  private camPitch = -0.06;
  private lookDragging = false;
  private lookDragMoved = 0;
  private lookLastX = 0;
  private lookLastY = 0;

  private rafId: number | null = null;
  private lastFrame = 0;
  private lastLogicFrame = 0;
  private elapsed = 0;
  private snapshotAccum = 0;
  private saveAccum = 0;
  private ambienceAccum = 0;
  private fpsSmoothed = 60;
  private resizeObserver: ResizeObserver | null = null;

  private viewW = 1280;
  private viewH = 720;

  // Input state
  private keys = new Set<string>();
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchSprint = false;
  private modalOpen = false;

  // Core game state
  private status: GameSnapshot['status'] = 'title';
  private day = 1;
  private minutes = 9 * 60 + 20;
  private weather: WeatherType = 'Soleado';
  private weatherTimer = 95;
  private tide: TideType = 'Marea baja';
  private lightningAlpha = 0;
  private nextLightning = 14;

  // Player state
  private px = SPAWN_X;
  private py = SPAWN_Y;
  private pFacing = -Math.PI / 2;
  private pWalkCycle = 0;
  private pSpeedCur = 0;
  private swingTimer = 0;
  private swingDuration = 0.24;
  private swingAngle = 0;
  private attackCooldown = 0;
  private hurtFlash = 0;
  private dashTimer = 0;
  private dashDuration = 0.24;
  private dashCooldown = 0;
  private dashDirX = 0;
  private dashDirY = 0;
  private nextBirdTimer = 14;
  private scarfTrail: { x: number; y: number }[] = [];
  private playerPosture: 'stand' | 'sit' | 'lie' = 'stand';
  private seatedStructureId: string | null = null;
  private eatTimer = 0;
  private eatColor = '#d98a36';
  private zzzAccum = 0;
  private dustAccum = 0;

  private health = 94;
  private energy = 92;
  private hunger = 88;
  private thirst = 85;
  private sanity = 90;
  private temperature: BodyTemp = 'Óptima';
  private backpackLevel = 0;
  private armorTier = 0;
  private hasHelmet = false;
  private gearLevels: Record<UpgradeTrackId, number> = defaultGearLevels();
  private equipped: EquippedTool = 'mano';
  private injuries: string[] = ['Rasguño leve en el hombro'];

  private inventory: InventoryItem[] = [];
  private resources: ResourceNode[] = [];
  private creatures: Creature[] = [];
  private villagers: Villager[] = [];
  private projectiles: Projectile[] = [];
  private groundDrops: GroundDrop[] = [];
  private deathBags: DeathBag[] = [];
  private dropCooldowns = new Map<string, number>();
  private structures: WorldStructure[] = [];
  private escapeSites: EscapeSite[] = [];
  private particles: Particle[] = [];
  private vfxRings: VfxRing[] = [];
  private smokeClouds: SmokeCloud[] = [];
  private flares: FlareEffect[] = [];
  private rainSplashes: RainSplash[] = [];
  private activeBuffs: ActiveBuff[] = [];
  private floatingTexts: FloatingText[] = [];
  private claimedMissions: string[] = [];
  private visitedZones: ZoneId[] = [];
  private openChestId: string | null = null;
  private smokeAccum = 0;
  private splashAccum = 0;
  private emberAccum = 0;

  private radioWreckGiven = 0;
  private shipSalvageDay = 0;
  private shadowSpawnTimer = 26;

  private camX = SPAWN_X;
  private camY = SPAWN_Y;
  private shakeMag = 0;
  private hitstopTimer = 0;

  private toast: string | null = null;
  private toastTimer = 0;
  private endTitle?: string;
  private endSummary?: string;
  private escapedBy?: EscapeRouteId;

  private stats = {
    resourcesGathered: 0,
    creaturesDefeated: 0,
    itemsCrafted: 0,
    housesBuilt: 0,
    chestsBuilt: 0,
    upgradesMade: 0,
    villagersRecruited: 0,
    fishCaught: 0,
    zonesVisited: 1,
    furnitureBuilt: 0,
    elixirsUsed: 0,
  };

  private activeTarget: ActionTarget | null = null;
  private savedDay?: number;
  private hasSave = false;
  private idCounter = 1;

  private rainDrops: { x: number; y: number; len: number; speed: number }[] = [];
  private footprints: { x: number; y: number; angle: number; life: number }[] = [];
  private footprintAccum = 0;
  private gamepadButtonsPrev: boolean[] = [];

  constructor(canvas: HTMLCanvasElement, onSnapshot: (snap: GameSnapshot) => void, canvas3d?: HTMLCanvasElement | null) {
    this.canvas = canvas;
    this.canvas3d = canvas3d ?? null;
    // alpha: false dramatically improves compositor throughput on Smart TVs / Android TV
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) throw new Error('Canvas 2D no disponible');
    this.ctx = context;
    this.onSnapshot = onSnapshot;

    this.settings = loadSettings();
    this.audio.setVolumes(this.settings.masterVolume, this.settings.sfxVolume, this.settings.ambienceVolume);

    setActiveMap(this.activeMapId);
    const terrainAssets = bakeRealisticTerrain();
    this.renderer = new RealisticRenderer(terrainAssets);
    if (this.canvas3d) {
      try {
        this.fpRenderer = new FirstPersonRenderer(this.canvas3d);
      } catch {
        this.fpRenderer = null;
      }
    }
    rustWarmup();

    for (let i = 0; i < 95; i++) {
      this.rainDrops.push({
        x: Math.random(),
        y: Math.random(),
        len: 12 + Math.random() * 14,
        speed: 0.78 + Math.random() * 0.52,
      });
    }

    this.savedSlots = migrateLegacySaveIfNeeded();
    this.checkSaveMeta();
    this.initFreshWorldState(this.activeMapId);
    this.bindEvents();
    this.handleResize();
    this.emitSnapshot();

    const now = performance.now();
    this.lastFrame = now;
    this.lastLogicFrame = now;
    this.rafId = requestAnimationFrame(this.loop);
  }

  public attach3DCanvas(canvas3d: HTMLCanvasElement | null) {
    if (this.canvas3d === canvas3d) return;
    if (this.canvas3d) {
      this.canvas3d.removeEventListener('pointerdown', this.onCanvasPointerDown);
    }
    if (this.fpRenderer) {
      this.fpRenderer.dispose();
      this.fpRenderer = null;
    }
    this.canvas3d = canvas3d;
    if (this.canvas3d) {
      this.canvas3d.addEventListener('pointerdown', this.onCanvasPointerDown);
      try {
        this.fpRenderer = new FirstPersonRenderer(this.canvas3d);
        this.fpRenderer.setSize(this.viewW, this.viewH, this.settings.quality);
      } catch {
        this.fpRenderer = null;
      }
    }
  }

  private nextId(prefix: string): string {
    return `${prefix}_${Date.now().toString(36)}_${this.idCounter++}`;
  }

  private checkSaveMeta() {
    this.savedSlots = listSaveSlots();
    if (this.savedSlots.length > 0) {
      this.hasSave = true;
      this.savedDay = this.savedSlots[0].day;
      return;
    }
    try {
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SavedState;
        if (parsed && typeof parsed.day === 'number') {
          this.hasSave = true;
          this.savedDay = parsed.day;
        }
      }
    } catch {
      this.hasSave = false;
    }
  }

  private createInitialVillagers(): Villager[] {
    return [
      {
        id: 'v_rescue_1',
        name: 'Lucía',
        role: 'recolector',
        homeStructureId: '',
        x: 3460,
        y: 3440,
        vx: 0,
        vy: 0,
        facing: Math.PI,
        walkCycle: 0,
        taskTimer: 16,
        actionCooldown: 0,
        hp: 100,
        maxHp: 100,
        colorCoat: VILLAGER_ROLE_COATS.recolector,
        skinTone: VILLAGER_SKIN_TONES[0],
        speech: '¡Por aquí!',
        speechTimer: 4,
        rescued: false,
      },
      {
        id: 'v_rescue_2',
        name: 'Tomás',
        role: 'cazador',
        homeStructureId: '',
        x: 2560,
        y: 2540,
        vx: 0,
        vy: 0,
        facing: Math.PI / 2,
        walkCycle: 0,
        taskTimer: 18,
        actionCooldown: 0,
        hp: 100,
        maxHp: 100,
        colorCoat: VILLAGER_ROLE_COATS.cazador,
        skinTone: VILLAGER_SKIN_TONES[1],
        speech: '¡Ayuda!',
        speechTimer: 4,
        rescued: false,
      },
      {
        id: 'v_rescue_3',
        name: 'Elena',
        role: 'medico',
        homeStructureId: '',
        x: 1860,
        y: 2440,
        vx: 0,
        vy: 0,
        facing: 0,
        walkCycle: 0,
        taskTimer: 22,
        actionCooldown: 0,
        hp: 100,
        maxHp: 100,
        colorCoat: VILLAGER_ROLE_COATS.medico,
        skinTone: VILLAGER_SKIN_TONES[3],
        speech: 'Las ruinas...',
        speechTimer: 4,
        rescued: false,
      },
    ];
  }

  private initFreshWorldState(mapId?: MapId) {
    const chosenId = mapId ?? this.activeMapId;
    this.activeMapId = chosenId;
    const mapChanged = getActiveMap().id !== chosenId;
    const initial = generateInitialWorld(chosenId);
    if (mapChanged) {
      this.renderer.setTerrainAssets(bakeRealisticTerrain());
      this.fpRenderer?.rebuildTerrain();
    }

    this.resources = initial.resources;
    this.creatures = initial.creatures;
    this.escapeSites = initial.escapeSites;
    this.groundDrops = initial.groundDrops;
    // Load pre-built inhabited villages and living villagers!
    this.structures = initial.structures.length > 0 ? initial.structures : [];
    this.villagers = initial.villagers.length > 0 ? initial.villagers : this.createInitialVillagers();
    this.projectiles = [];
    this.deathBags = [];
    this.particles = [];
    this.vfxRings = [];
    this.smokeClouds = [];
    this.flares = [];
    this.rainSplashes = [];
    this.activeBuffs = [];
    this.floatingTexts = [];
    this.footprints = [];
    this.dropCooldowns.clear();
    this.claimedMissions = [];
    this.openChestId = null;
    this.radioWreckGiven = 0;
    this.shipSalvageDay = 0;

    this.day = 1;
    this.minutes = 9 * 60 + 20;
    this.weather = 'Soleado';
    this.weatherTimer = 95;
    this.tide = 'Marea baja';
    this.lightningAlpha = 0;

    this.px = SPAWN_X;
    this.py = SPAWN_Y;
    this.camX = SPAWN_X;
    this.camY = SPAWN_Y;
    this.pFacing = -Math.PI / 2; // Look straight toward the pre-built village & campfire!
    this.camPitch = -0.05;
    this.playerPosture = 'stand';
    this.seatedStructureId = null;
    this.eatTimer = 0;
    this.scarfTrail = Array.from({ length: 6 }, () => ({ x: SPAWN_X, y: SPAWN_Y }));

    this.health = 94;
    this.energy = 92;
    this.hunger = 88;
    this.thirst = 85;
    this.sanity = 90;
    this.temperature = 'Óptima';
    this.backpackLevel = 0;
    this.armorTier = 0;
    this.hasHelmet = false;
    this.gearLevels = defaultGearLevels();
    this.equipped = 'mano';
    this.injuries = ['Rasguño leve en el hombro'];

    const startZone = zoneAt(SPAWN_X, SPAWN_Y);
    this.visitedZones = [startZone];

    this.inventory = [
      { id: this.nextId('i'), name: 'Coco', quantity: 2, unitWeightKg: 0.65, category: 'Comida y agua', condition: 'Fresco' },
      { id: this.nextId('i'), name: 'Agua dulce', quantity: 2, unitWeightKg: 0.6, category: 'Comida y agua', condition: 'Fresco' },
      { id: this.nextId('i'), name: 'Madera', quantity: 3, unitWeightKg: 0.7, category: 'Materiales', condition: 'Fresco' },
    ];

    this.stats = {
      resourcesGathered: 0,
      creaturesDefeated: 0,
      itemsCrafted: 0,
      housesBuilt: this.getHouseCount(),
      chestsBuilt: this.structures.filter((s) => s.kind === 'chest').length,
      upgradesMade: 0,
      villagersRecruited: this.villagers.filter((v) => v.rescued).length,
      fishCaught: 0,
      zonesVisited: 1,
      furnitureBuilt: 0,
      elixirsUsed: 0,
    };
    this.endTitle = undefined;
    this.endSummary = undefined;
    this.escapedBy = undefined;
  }

  public startNewGame(mapId?: MapId) {
    this.audio.enableOnGesture();
    this.audio.playUiClick();
    const chosenId = mapId ?? this.activeMapId;
    this.activeSaveId = createSaveSlotId(chosenId);
    this.initFreshWorldState(chosenId);
    this.status = 'playing';
    this.showToast(`¡Bienvenido a ${getMapById(chosenId).name}! Explora la aldea frente a ti`);
    this.saveState();
    this.emitSnapshot();
  }

  public continueGame(slotId?: string) {
    const targetId = slotId ?? this.savedSlots[0]?.id;
    if (targetId) {
      this.loadSaveSlot(targetId);
      return;
    }
    try {
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (!raw) {
        this.startNewGame();
        return;
      }
      const s = JSON.parse(raw) as SavedState;
      this.applyLoadedState(s, null);
    } catch {
      this.startNewGame();
    }
  }

  public loadSaveSlot(slotId: string) {
    const s = readSaveSlotData<SavedState>(slotId);
    if (!s) {
      this.showToast('No se pudo cargar esa partida');
      return;
    }
    this.applyLoadedState(s, slotId);
  }

  public deleteSaveSlotById(slotId: string) {
    this.savedSlots = deleteSaveSlot(slotId);
    if (this.activeSaveId === slotId) this.activeSaveId = null;
    this.checkSaveMeta();
    this.emitSnapshot();
  }

  public returnToTitle() {
    if (this.status === 'playing' || this.status === 'paused') {
      this.saveState();
    }
    try {
      document.exitPointerLock?.();
    } catch {
      // ignore
    }
    this.status = 'title';
    this.openChestId = null;
    this.keys.clear();
    this.checkSaveMeta();
    this.emitSnapshot();
  }

  public cycleCameraMode() {
    const order: CameraMode[] = ['first_person', 'third_person', 'overhead'];
    const curIdx = order.indexOf(this.settings.cameraMode);
    const next = order[(curIdx + 1) % order.length];
    this.settings = { ...this.settings, cameraMode: next };
    saveSettings(this.settings);
    const labels: Record<CameraMode, string> = {
      first_person: 'Vista: Primera persona',
      third_person: 'Vista: Tercera persona',
      overhead: 'Vista: Cenital',
    };
    this.showToast(labels[next]);
    this.handleResize();
    this.emitSnapshot();
  }

  public lookBy(dx: number, dy: number) {
    if (this.settings.cameraMode === 'overhead' || this.status !== 'playing' || this.modalOpen) return;
    const sens = 0.0042 * (this.settings.lookSensitivity || 1);
    this.pFacing += dx * sens;
    this.camPitch = Math.max(-0.62, Math.min(0.58, this.camPitch - dy * sens * 0.85));
  }

  private applyLoadedState(s: SavedState, slotId: string | null) {
    const mapId: MapId = s.mapId ?? 'isla_cuervo';
    this.activeMapId = mapId;
    this.activeSaveId = slotId ?? s.saveId ?? createSaveSlotId(mapId);
    const mapChanged = getActiveMap().id !== mapId;
    setActiveMap(mapId);
    if (mapChanged) {
      this.renderer.setTerrainAssets(bakeRealisticTerrain());
      this.fpRenderer?.rebuildTerrain();
    }

    this.day = s.day;
    this.minutes = s.minutes;
    this.weather = s.weather;
    this.tide = s.tide;
    this.px = s.playerX;
    this.py = s.playerY;
    this.camX = s.playerX;
    this.camY = s.playerY;
    this.scarfTrail = Array.from({ length: 6 }, () => ({ x: this.px, y: this.py }));
    this.health = s.health;
    this.energy = s.energy;
    this.hunger = s.hunger;
    this.thirst = s.thirst;
    this.sanity = s.sanity;
    this.backpackLevel = typeof s.backpackLevel === 'number' ? s.backpackLevel : s.hasBackpack ? 1 : 0;
    this.armorTier = s.armorTier ?? 0;
    this.hasHelmet = Boolean(s.hasHelmet);
    this.gearLevels = { ...defaultGearLevels(), ...(s.gearLevels ?? {}), mochila: this.backpackLevel };
    this.equipped = s.equipped || 'mano';
    this.injuries = s.injuries || [];
    this.inventory = s.inventory || [];
    this.structures = s.structures || [];
    this.escapeSites = s.escapeSites || [];
    this.resources = s.resources || [];
    this.creatures = s.creatures || [];
    this.groundDrops = s.groundDrops || [];
    this.villagers = s.villagers && s.villagers.length > 0 ? s.villagers : this.createInitialVillagers();
    this.deathBags = s.deathBags || [];
    this.claimedMissions = s.claimedMissions || [];
    this.visitedZones = s.visitedZones || [zoneAt(this.px, this.py)];
    this.projectiles = [];
    this.openChestId = null;

    this.stats = {
      resourcesGathered: s.stats?.resourcesGathered ?? 0,
      creaturesDefeated: s.stats?.creaturesDefeated ?? 0,
      itemsCrafted: s.stats?.itemsCrafted ?? 0,
      housesBuilt: s.stats?.housesBuilt ?? this.getHouseCount(),
      chestsBuilt: s.stats?.chestsBuilt ?? this.structures.filter((st) => st.kind === 'chest').length,
      upgradesMade: s.stats?.upgradesMade ?? 0,
      villagersRecruited: s.stats?.villagersRecruited ?? this.villagers.filter((v) => v.rescued).length,
      fishCaught: s.stats?.fishCaught ?? 0,
      zonesVisited: this.visitedZones.length,
      furnitureBuilt: s.stats?.furnitureBuilt ?? 0,
      elixirsUsed: s.stats?.elixirsUsed ?? 0,
    };
    this.vfxRings = [];
    this.smokeClouds = [];
    this.flares = [];
    this.rainSplashes = [];
    this.activeBuffs = [];
    this.radioWreckGiven = s.radioWreckGiven || 0;
    this.shipSalvageDay = s.shipSalvageDay || 0;
    this.status = 'playing';
    this.audio.enableOnGesture();
    this.audio.playUiClick();
    this.syncAmbienceNow();
    this.showToast(`${getMapById(mapId).name} · Día ${this.day} reanudado`);
    this.emitSnapshot();
  }

  public applySettings(next: GameSettings) {
    this.settings = {
      ...next,
      keyBindings: { ...next.keyBindings },
    };
    saveSettings(this.settings);
    this.audio.setVolumes(this.settings.masterVolume, this.settings.sfxVolume, this.settings.ambienceVolume);
    this.handleResize();
    this.emitSnapshot();
  }

  public playTestSound() {
    this.audio.enableOnGesture();
    this.audio.playMissionComplete();
  }

  private saveState() {
    if (this.status !== 'playing' && this.status !== 'paused' && this.status !== 'dead') return;
    try {
      if (!this.activeSaveId) {
        this.activeSaveId = createSaveSlotId(this.activeMapId);
      }
      const payload: SavedState = {
        mapId: this.activeMapId,
        saveId: this.activeSaveId,
        day: this.day,
        minutes: this.minutes,
        weather: this.weather,
        tide: this.tide,
        playerX: this.px,
        playerY: this.py,
        health: this.health,
        energy: this.energy,
        hunger: this.hunger,
        thirst: this.thirst,
        sanity: this.sanity,
        hasBackpack: this.backpackLevel > 0,
        backpackLevel: this.backpackLevel,
        armorTier: this.armorTier,
        hasHelmet: this.hasHelmet,
        gearLevels: { ...this.gearLevels },
        equipped: this.equipped,
        injuries: this.injuries,
        inventory: this.inventory,
        structures: this.structures,
        escapeSites: this.escapeSites,
        resources: this.resources,
        creatures: this.creatures,
        groundDrops: this.groundDrops,
        villagers: this.villagers,
        deathBags: this.deathBags,
        claimedMissions: this.claimedMissions,
        visitedZones: this.visitedZones,
        stats: { ...this.stats },
        radioWreckGiven: this.radioWreckGiven,
        shipSalvageDay: this.shipSalvageDay,
      };
      const h = Math.floor(this.minutes / 60) % 24;
      const m = Math.floor(this.minutes % 60);
      const meta: SaveSlotMeta = {
        id: this.activeSaveId,
        mapId: this.activeMapId,
        mapName: getMapById(this.activeMapId).name,
        day: this.day,
        clock: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`,
        zone: zoneAt(this.px, this.py),
        houseCount: this.getHouseCount(),
        villagerCount: this.villagers.filter((v) => v.rescued).length,
        health: Math.round(this.health),
        updatedAt: Date.now(),
      };
      writeSaveSlotData(meta, payload);
      this.savedSlots = listSaveSlots();
      this.hasSave = this.savedSlots.length > 0;
      this.savedDay = this.savedSlots[0]?.day ?? this.day;
    } catch {
      // ignore storage quota errors
    }
  }

  private clearSave() {
    if (this.activeSaveId) {
      this.savedSlots = deleteSaveSlot(this.activeSaveId);
      this.activeSaveId = null;
    }
    this.hasSave = this.savedSlots.length > 0;
    this.savedDay = this.savedSlots[0]?.day;
  }

  public respawn() {
    if (this.status !== 'dead') return;
    // Prioritize nearest bed, then house/big_house, otherwise Campamento
    let rx = CAMP_X;
    let ry = CAMP_Y;
    let bestD = Infinity;
    for (const st of this.structures) {
      if (st.kind === 'bed') {
        const d = Math.hypot(st.x - this.px, st.y - this.py);
        if (d < bestD) {
          bestD = d;
          rx = st.x;
          ry = st.y + 38;
        }
      }
    }
    if (bestD === Infinity) {
      for (const st of this.structures) {
        if (st.kind === 'house' || st.kind === 'big_house') {
          const d = Math.hypot(st.x - this.px, st.y - this.py);
          if (d < bestD) {
            bestD = d;
            rx = st.x;
            ry = st.y + 68;
          }
        }
      }
    }
    this.px = rx;
    this.py = ry;
    this.camX = rx;
    this.camY = ry;
    this.playerPosture = 'stand';
    this.seatedStructureId = null;
    this.health = 85;
    this.energy = 90;
    this.hunger = 80;
    this.thirst = 80;
    this.sanity = 80;
    this.injuries = [];
    this.hurtFlash = 0;
    this.equipped = 'mano';
    this.status = 'playing';
    this.openChestId = null;
    this.endTitle = undefined;
    this.endSummary = undefined;
    this.audio.enableOnGesture();
    this.audio.playPickup();
    this.showToast(
      this.deathBags.length > 0
        ? 'Sigue el haz dorado para recuperar todas tus cosas'
        : 'Reapareciste a salvo en tu campamento',
    );
    this.saveState();
    this.emitSnapshot();
  }

  public setPaused(paused: boolean) {
    if (this.status !== 'playing' && this.status !== 'paused') return;
    this.status = paused ? 'paused' : 'playing';
    this.keys.clear();
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    if (paused) this.saveState();
    this.emitSnapshot();
  }

  public toggleAudio(): boolean {
    const on = this.audio.toggle();
    this.syncAmbienceNow();
    if (on) this.audio.playUiClick();
    this.emitSnapshot();
    return on;
  }

  public playUiClick() {
    this.audio.playUiClick();
  }

  private syncAmbienceNow() {
    let fireProx = 0;
    for (const st of this.structures) {
      if (st.kind === 'campfire' && st.fuel > 0) {
        const d = Math.hypot(st.x - this.px, st.y - this.py);
        fireProx = Math.max(fireProx, Math.max(0, 1 - d / 340));
      }
    }
    const z = zoneAt(this.px, this.py);
    this.audio.syncAmbience(this.weather, fireProx, this.isNight(), z === 'Playa');
  }

  public setMoveVector(dx: number, dy: number) {
    const mag = Math.hypot(dx, dy);
    if (mag > 1) {
      this.touchMoveX = dx / mag;
      this.touchMoveY = dy / mag;
    } else {
      this.touchMoveX = dx;
      this.touchMoveY = dy;
    }
  }

  public setSprint(active: boolean) {
    this.touchSprint = active;
  }

  public triggerDash() {
    if (this.status !== 'playing' || this.dashCooldown > 0 || this.dashTimer > 0) return;
    if (this.energy < 11) {
      this.showToast('Sin energía suficiente para esquivar');
      return;
    }
    const kb = this.settings.keyBindings;
    let dx = this.touchMoveX;
    let dy = this.touchMoveY;
    if (this.keys.has(kb.moveUp) || this.keys.has('ArrowUp')) dy -= 1;
    if (this.keys.has(kb.moveDown) || this.keys.has('ArrowDown')) dy += 1;
    if (this.keys.has(kb.moveLeft) || this.keys.has('ArrowLeft')) dx -= 1;
    if (this.keys.has(kb.moveRight) || this.keys.has('ArrowRight')) dx += 1;
    const len = Math.hypot(dx, dy);
    if (len > 0.1) {
      this.dashDirX = dx / len;
      this.dashDirY = dy / len;
      this.pFacing = Math.atan2(this.dashDirY, this.dashDirX);
    } else {
      this.dashDirX = Math.cos(this.pFacing);
      this.dashDirY = Math.sin(this.pFacing);
    }
    this.dashTimer = this.dashDuration;
    this.dashCooldown = 0.7;
    this.energy = Math.max(0, this.energy - 11);
    this.spawnParticles(this.px, this.py + 8, '#cfc1a3', 8);
    this.audio.playDash();
  }

  public setModalOpen(open: boolean) {
    this.modalOpen = open;
    if (open) {
      this.keys.clear();
      this.touchMoveX = 0;
      this.touchMoveY = 0;
      this.touchSprint = false;
    }
  }

  public equipTool(tool: EquippedTool) {
    if (tool === 'hacha' && this.countItem('Hacha primitiva') <= 0) {
      this.showToast('Necesitas fabricar un Hacha primitiva');
      return;
    }
    if (tool === 'pico' && this.countItem('Pico de hueso') <= 0) {
      this.showToast('Necesitas fabricar un Pico de hueso');
      return;
    }
    if (tool === 'lanza' && this.countItem('Lanza') <= 0) {
      this.showToast('Necesitas fabricar una Lanza');
      return;
    }
    if (tool === 'arco' && this.countItem('Arco de caza') <= 0) {
      this.showToast('Necesitas fabricar un Arco de caza');
      return;
    }
    if (tool === 'antorcha' && this.countItem('Antorcha') <= 0) {
      this.showToast('Necesitas fabricar una Antorcha');
      return;
    }
    this.equipped = tool;
    this.audio.playEquip();
    this.emitSnapshot();
  }

  public quickUseFoodOrMed() {
    const priority = [
      'Poción de vida',
      'Antiséptico',
      'Vendaje',
      'Té calmante',
      'Poción de vigor',
      'Infusión herbal',
      'Guiso del bosque',
      'Brocheta real',
      'Carne estofada',
      'Pastel de bayas',
      'Pan de coco',
      'Pescado salado',
      'Cangrejo asado',
      'Bollo de miel',
      'Jugo tropical',
      'Fruta confitada',
      'Ensalada tropical',
      'Sopa de setas',
      'Pescado asado',
      'Carne ahumada',
      'Manzana',
      'Plátano',
      'Zanahoria',
      'Miel silvestre',
      'Coco',
      'Agua dulce',
      'Almeja',
      'Bayas rojas',
      'Seta silvestre',
      'Pescado fresco',
    ];
    for (const name of priority) {
      const item = this.inventory.find((i) => i.name === name && i.quantity > 0);
      if (item) {
        this.useItem(item.id);
        return;
      }
    }
    this.showToast('No llevas comida, agua ni medicinas');
  }

  public standUp() {
    if (this.playerPosture === 'stand') return;
    const prev = this.seatedStructureId
      ? this.structures.find((s) => s.id === this.seatedStructureId)
      : undefined;
    this.playerPosture = 'stand';
    this.seatedStructureId = null;
    if (prev && prev.kind === 'bed') {
      this.py = prev.y + 34;
    }
    this.audio.playSit();
    this.emitSnapshot();
  }

  public dismantleNearestStructure(): boolean {
    if (this.status !== 'playing') return false;
    const st = this.findNearestRemovableStructure(92);
    if (!st) {
      this.showToast('Acércate a una fogata, mueble u otra construcción para quitarla');
      return false;
    }

    if (this.seatedStructureId === st.id) {
      this.playerPosture = 'stand';
      this.seatedStructureId = null;
    }
    if (this.openChestId === st.id) {
      this.openChestId = null;
    }

    // Safely drop chest contents so no items are ever lost
    if (st.kind === 'chest' && st.chestItems && st.chestItems.length > 0) {
      for (const item of st.chestItems) {
        this.spawnDrop(st.x + (Math.random() - 0.5) * 26, st.y + (Math.random() - 0.5) * 26, item.name, item.quantity);
      }
    }

    this.structures = this.structures.filter((s) => s.id !== st.id);
    const refund = STRUCTURE_REFUNDS[st.kind];
    if (refund) {
      for (const r of refund.items) {
        const added = this.addItem(r.name, r.quantity);
        if (!added) this.spawnDrop(st.x, st.y, r.name, r.quantity);
      }
      this.addFloat(st.x, st.y - 24, `Quitaste ${refund.label}`, '#f2c779');
      this.showToast(`Quitaste ${refund.label} y recuperaste materiales`);
    }
    this.spawnParticles(st.x, st.y, '#c7a270', 14);
    this.audio.playDismantle();
    this.saveState();
    this.emitSnapshot();
    return true;
  }

  public sleep() {
    if (this.status !== 'playing') return;
    const onBed = this.playerPosture === 'lie' || this.isNearStructure('bed', 110);
    const nearHouse = this.isNearStructure('house', 140) || this.isNearStructure('big_house', 160);
    const nearShelter = this.isNearStructure('shelter', 115);
    const nearFire = this.isNearActiveCampfire(145);
    if (!onBed && !nearHouse && !nearShelter && !nearFire) {
      this.showToast('Acércate a una Cama, Casa, Refugio o Fogata encendida para dormir');
      return;
    }
    this.minutes += 6 * 60;
    while (this.minutes >= 24 * 60) {
      this.minutes -= 24 * 60;
      this.day += 1;
    }
    const heal = onBed ? 60 : nearHouse ? 46 : nearShelter ? 30 : 16;
    this.health = Math.min(100, this.health + heal);
    this.energy = Math.min(100, this.energy + (onBed ? 100 : nearHouse ? 85 : 65));
    this.sanity = Math.min(100, this.sanity + (onBed ? 48 : nearHouse ? 38 : nearShelter ? 26 : 16));
    this.hunger = Math.max(5, this.hunger - (onBed ? 8 : 11));
    this.thirst = Math.max(5, this.thirst - (onBed ? 10 : 13));
    if (onBed) this.injuries = [];
    this.spawnParticles(this.px, this.py - 12, '#a7d8f5', 10);
    this.addFloat(this.px, this.py - 32, `+${heal} Salud · ¡Descanso profundo!`, '#8fd19e');
    this.showToast(
      onBed
        ? 'Dormiste en tu cama artesanal (+6 h · energía al máximo)'
        : nearHouse
          ? 'Dormiste en tu casa (+6 h)'
          : nearShelter
            ? 'Descansaste bajo el refugio (+6 h)'
            : 'Dormiste junto a la fogata (+6 h)',
    );
    this.audio.playCraft();
    this.saveState();
    this.emitSnapshot();
  }

  public useItem(itemId: string) {
    const item = this.inventory.find((i) => i.id === itemId);
    if (!item) return;

    if (item.name === 'Hacha primitiva') {
      this.equipped = 'hacha';
      this.audio.playEquip();
      this.showToast('Hacha equipada');
      this.emitSnapshot();
      return;
    }
    if (item.name === 'Pico de hueso') {
      this.equipped = 'pico';
      this.audio.playEquip();
      this.showToast('Pico equipado');
      this.emitSnapshot();
      return;
    }
    if (item.name === 'Lanza') {
      this.equipped = 'lanza';
      this.audio.playEquip();
      this.showToast('Lanza equipada');
      this.emitSnapshot();
      return;
    }
    if (item.name === 'Arco de caza') {
      this.equipped = 'arco';
      this.audio.playEquip();
      this.showToast('Arco de caza equipado');
      this.emitSnapshot();
      return;
    }
    if (item.name === 'Antorcha') {
      this.equipped = 'antorcha';
      this.audio.playEquip();
      this.showToast('Antorcha encendida y equipada');
      this.emitSnapshot();
      return;
    }
    if (item.name === 'Armadura de cuero') {
      this.armorTier = Math.max(this.armorTier, 1);
      this.audio.playEquip();
      this.showToast('Armadura de cuero puesta (-25% daño)');
      this.emitSnapshot();
      return;
    }
    if (item.name === 'Armadura de hueso') {
      this.armorTier = Math.max(this.armorTier, 2);
      this.audio.playEquip();
      this.showToast('Armadura de hueso puesta (-44% daño)');
      this.emitSnapshot();
      return;
    }
    if (item.name === 'Armadura de hierro') {
      this.armorTier = Math.max(this.armorTier, 3);
      this.audio.playEquip();
      this.showToast('Armadura de hierro puesta (-62% daño)');
      this.emitSnapshot();
      return;
    }
    if (item.name === 'Casco de explorador') {
      this.hasHelmet = true;
      this.audio.playEquip();
      this.showToast('Casco de explorador equipado');
      this.emitSnapshot();
      return;
    }

    if (item.condition === 'Podrido') {
      this.health = Math.max(0, this.health - 12);
      this.hunger = Math.min(100, this.hunger + 8);
      this.sanity = Math.max(0, this.sanity - 8);
      this.addFloat(this.px, this.py - 28, '¡Podrido! -12 Salud', '#e06b5c');
      this.audio.playHurt();
      this.consumeInventoryItem(item.name, 1);
      this.checkDeath();
      this.emitSnapshot();
      return;
    }

    const sittingBonus = this.playerPosture === 'sit' && this.isNearStructure('table', 95) ? 1.25 : 1;
    const isDrink =
      item.name === 'Agua dulce' ||
      item.name === 'Agua de coco' ||
      item.name === 'Té helado' ||
      item.name === 'Té de volcán' ||
      item.name === 'Jugo tropical' ||
      item.name === 'Infusión herbal' ||
      item.name === 'Té calmante' ||
      item.name === 'Sopa de setas' ||
      item.name === 'Sopa de almejas' ||
      item.name === 'Guiso picante' ||
      item.name === 'Guiso del bosque';
    const eatFx = (col: string) => {
      this.eatTimer = 0.72;
      this.eatColor = col;
      this.spawnParticles(this.px + Math.cos(this.pFacing) * 8, this.py - 18, col, sittingBonus > 1 ? 12 : 6);
      if (sittingBonus > 1) {
        this.spawnRing(this.px, this.py + 2, 54, '#ffd275', 0.55, 2.5);
      }
    };
    const gain = (v: number) => Math.round(v * sittingBonus);

    // Passive gear reminders
    if (
      item.name === 'Botas de explorador' ||
      item.name === 'Guantes de tala' ||
      item.name === 'Capa de piel' ||
      item.name === 'Catalejo' ||
      item.name === 'Collar de conchas' ||
      item.name === 'Amuleto volcánico' ||
      item.name === 'Machete de hierro'
    ) {
      this.audio.playEquip();
      this.showToast(`${item.name} ya aplica su efecto pasivo en tu mochila`);
      this.emitSnapshot();
      return;
    }

    switch (item.name) {
      case 'Coco':
        this.hunger = Math.min(100, this.hunger + gain(16));
        this.thirst = Math.min(100, this.thirst + gain(18));
        this.energy = Math.min(100, this.energy + gain(8));
        this.addFloat(this.px, this.py - 28, `+${gain(16)} HAM · +${gain(18)} SED`, '#8fd19e');
        this.audio.playEat();
        eatFx('#f0ead8');
        break;
      case 'Manzana':
        this.hunger = Math.min(100, this.hunger + gain(14));
        this.thirst = Math.min(100, this.thirst + gain(10));
        this.energy = Math.min(100, this.energy + gain(8));
        this.addFloat(this.px, this.py - 28, `+${gain(14)} HAM · +${gain(10)} SED`, '#8fd19e');
        this.audio.playEat();
        eatFx('#e05646');
        break;
      case 'Plátano':
        this.hunger = Math.min(100, this.hunger + gain(16));
        this.energy = Math.min(100, this.energy + gain(18));
        this.addFloat(this.px, this.py - 28, `+${gain(16)} HAM · +${gain(18)} EN`, '#f2c779');
        this.audio.playEat();
        eatFx('#f0c94a');
        break;
      case 'Zanahoria':
        this.hunger = Math.min(100, this.hunger + gain(15));
        this.health = Math.min(100, this.health + gain(5));
        this.addFloat(this.px, this.py - 28, `+${gain(15)} HAM · +${gain(5)} SAL`, '#eb9c52');
        this.audio.playEat();
        eatFx('#eb8226');
        break;
      case 'Miel silvestre':
        this.hunger = Math.min(100, this.hunger + gain(12));
        this.energy = Math.min(100, this.energy + gain(24));
        this.sanity = Math.min(100, this.sanity + gain(16));
        this.addFloat(this.px, this.py - 28, `+${gain(24)} EN · +${gain(16)} COR`, '#ffd26e');
        this.audio.playEat();
        eatFx('#f5b33d');
        break;
      case 'Agua dulce':
        this.thirst = Math.min(100, this.thirst + gain(34));
        this.energy = Math.min(100, this.energy + gain(6));
        this.addFloat(this.px, this.py - 28, `+${gain(34)} SED`, '#7db6db');
        this.audio.playDrink();
        eatFx('#7db6db');
        break;
      case 'Bayas rojas':
        this.hunger = Math.min(100, this.hunger + gain(12));
        this.thirst = Math.min(100, this.thirst + gain(7));
        this.addFloat(this.px, this.py - 28, `+${gain(12)} HAM`, '#d98a36');
        this.audio.playEat();
        eatFx('#d94c3e');
        break;
      case 'Bayas negras':
        this.health = Math.max(0, this.health - 15);
        this.sanity = Math.max(0, this.sanity - 10);
        this.addFloat(this.px, this.py - 28, '¡Tóxicas! -15 SAL', '#e06b5c');
        this.audio.playHurt();
        break;
      case 'Carne cruda':
        this.hunger = Math.min(100, this.hunger + gain(22));
        this.health = Math.max(0, this.health - 6);
        this.addFloat(this.px, this.py - 28, `+${gain(22)} HAM · -6 SAL`, '#d98a36');
        this.audio.playEat();
        eatFx('#b84438');
        break;
      case 'Carne ahumada':
        this.hunger = Math.min(100, this.hunger + gain(40));
        this.energy = Math.min(100, this.energy + gain(18));
        this.sanity = Math.min(100, this.sanity + gain(6));
        this.addFloat(this.px, this.py - 28, `+${gain(40)} HAM · +${gain(18)} EN`, '#8fd19e');
        this.audio.playEat();
        eatFx('#b87442');
        break;
      case 'Carne estofada':
        this.hunger = Math.min(100, this.hunger + gain(55));
        this.thirst = Math.min(100, this.thirst + gain(25));
        this.energy = Math.min(100, this.energy + gain(25));
        this.health = Math.min(100, this.health + gain(15));
        this.addFloat(this.px, this.py - 28, `+${gain(55)} HAM · +${gain(25)} SED · +${gain(15)} SAL`, '#8fd19e');
        this.audio.playEat();
        eatFx('#c46a35');
        break;
      case 'Ensalada tropical':
        this.hunger = Math.min(100, this.hunger + gain(26));
        this.thirst = Math.min(100, this.thirst + gain(22));
        this.energy = Math.min(100, this.energy + gain(18));
        this.sanity = Math.min(100, this.sanity + gain(14));
        this.addFloat(this.px, this.py - 28, `+${gain(26)} HAM · +${gain(22)} SED · +${gain(14)} COR`, '#8fd19e');
        this.audio.playEat();
        eatFx('#74c46a');
        break;
      case 'Cangrejo':
        this.hunger = Math.min(100, this.hunger + gain(18));
        this.addFloat(this.px, this.py - 28, `+${gain(18)} HAM`, '#d98a36');
        this.audio.playEat();
        eatFx('#e06444');
        break;
      case 'Cangrejo asado':
        this.hunger = Math.min(100, this.hunger + gain(34));
        this.energy = Math.min(100, this.energy + gain(16));
        this.sanity = Math.min(100, this.sanity + gain(8));
        this.addFloat(this.px, this.py - 28, `+${gain(34)} HAM · +${gain(16)} EN`, '#8fd19e');
        this.audio.playEat();
        eatFx('#d9532f');
        break;
      case 'Pescado fresco':
        this.hunger = Math.min(100, this.hunger + gain(20));
        this.thirst = Math.min(100, this.thirst + gain(4));
        this.addFloat(this.px, this.py - 28, `+${gain(20)} HAM`, '#d98a36');
        this.audio.playEat();
        eatFx('#8fb0c4');
        break;
      case 'Pescado salado':
        this.hunger = Math.min(100, this.hunger + gain(36));
        this.energy = Math.min(100, this.energy + gain(14));
        this.sanity = Math.min(100, this.sanity + gain(8));
        this.addFloat(this.px, this.py - 28, `+${gain(36)} HAM · +${gain(14)} EN`, '#b7d4e6');
        this.audio.playEat();
        eatFx('#b7d4e6');
        break;
      case 'Pescado asado':
        this.hunger = Math.min(100, this.hunger + gain(38));
        this.energy = Math.min(100, this.energy + gain(22));
        this.sanity = Math.min(100, this.sanity + gain(10));
        this.addFloat(this.px, this.py - 28, `+${gain(38)} HAM · +${gain(22)} EN`, '#8fd19e');
        this.audio.playEat();
        eatFx('#d99b52');
        break;
      case 'Pan de coco':
        this.hunger = Math.min(100, this.hunger + gain(42));
        this.energy = Math.min(100, this.energy + gain(20));
        this.sanity = Math.min(100, this.sanity + gain(12));
        this.addFloat(this.px, this.py - 28, `+${gain(42)} HAM · +${gain(20)} EN`, '#f2cf88');
        this.audio.playEat();
        eatFx('#e5b970');
        break;
      case 'Bollo de miel':
        this.hunger = Math.min(100, this.hunger + gain(30));
        this.energy = Math.min(100, this.energy + gain(32));
        this.sanity = Math.min(100, this.sanity + gain(22));
        this.addFloat(this.px, this.py - 28, `+${gain(30)} HAM · +${gain(32)} EN · +${gain(22)} COR`, '#ffd26e');
        this.audio.playEat();
        eatFx('#f5be48');
        break;
      case 'Brocheta real':
        this.hunger = Math.min(100, this.hunger + gain(52));
        this.health = Math.min(100, this.health + gain(22));
        this.energy = Math.min(100, this.energy + gain(28));
        this.addFloat(this.px, this.py - 28, `+${gain(52)} HAM · +${gain(22)} SAL`, '#8fd19e');
        this.audio.playEat();
        eatFx('#c96a38');
        break;
      case 'Guiso del bosque':
        this.hunger = Math.min(100, this.hunger + gain(62));
        this.thirst = Math.min(100, this.thirst + gain(28));
        this.health = Math.min(100, this.health + gain(24));
        this.sanity = Math.min(100, this.sanity + gain(22));
        this.addFloat(this.px, this.py - 28, `+${gain(62)} HAM · +${gain(24)} SAL · +${gain(22)} COR`, '#8fd19e');
        this.audio.playDrink();
        eatFx('#d98d3c');
        break;
      case 'Pastel de bayas':
        this.hunger = Math.min(100, this.hunger + gain(44));
        this.energy = Math.min(100, this.energy + gain(26));
        this.sanity = Math.min(100, this.sanity + gain(34));
        this.addFloat(this.px, this.py - 28, `+${gain(44)} HAM · +${gain(34)} COR`, '#f0a6b4');
        this.audio.playEat();
        eatFx('#cf5166');
        break;
      case 'Jugo tropical':
        this.thirst = Math.min(100, this.thirst + gain(46));
        this.energy = Math.min(100, this.energy + gain(26));
        this.sanity = Math.min(100, this.sanity + gain(18));
        this.addFloat(this.px, this.py - 28, `+${gain(46)} SED · +${gain(26)} EN`, '#ffd66e');
        this.audio.playDrink();
        eatFx('#f5b33d');
        break;
      case 'Fruta confitada':
        this.hunger = Math.min(100, this.hunger + gain(24));
        this.energy = Math.min(100, this.energy + gain(28));
        this.sanity = Math.min(100, this.sanity + gain(16));
        this.addFloat(this.px, this.py - 28, `+${gain(24)} HAM · +${gain(28)} EN`, '#f2c779');
        this.audio.playEat();
        eatFx('#eb6e3c');
        break;
      case 'Almeja':
        this.hunger = Math.min(100, this.hunger + gain(11));
        this.thirst = Math.min(100, this.thirst + gain(6));
        this.addFloat(this.px, this.py - 28, `+${gain(11)} HAM · +${gain(6)} SED`, '#7db6db');
        this.audio.playEat();
        eatFx('#d9d2c5');
        break;
      case 'Seta silvestre':
        this.hunger = Math.min(100, this.hunger + gain(10));
        this.energy = Math.min(100, this.energy + gain(6));
        this.addFloat(this.px, this.py - 28, `+${gain(10)} HAM`, '#d98a36');
        this.audio.playEat();
        eatFx('#c49b6c');
        break;
      case 'Sopa de setas':
        this.hunger = Math.min(100, this.hunger + gain(28));
        this.thirst = Math.min(100, this.thirst + gain(26));
        this.health = Math.min(100, this.health + gain(12));
        this.sanity = Math.min(100, this.sanity + gain(12));
        this.addFloat(this.px, this.py - 28, `+${gain(28)} HAM · +${gain(26)} SED · +${gain(12)} SAL`, '#8fd19e');
        this.audio.playDrink();
        eatFx('#c7a474');
        break;
      case 'Vendaje':
        this.health = Math.min(100, this.health + 26);
        this.injuries = [];
        this.addFloat(this.px, this.py - 28, '+26 SAL · Herida cerrada', '#8fd19e');
        this.audio.playCraft();
        break;
      case 'Infusión herbal':
        this.health = Math.min(100, this.health + gain(20));
        this.sanity = Math.min(100, this.sanity + gain(24));
        this.thirst = Math.min(100, this.thirst + gain(22));
        this.addFloat(this.px, this.py - 28, `+${gain(20)} SAL · +${gain(24)} COR`, '#8fd19e');
        this.audio.playDrink();
        eatFx('#8fd19e');
        break;
      case 'Té calmante':
        this.health = Math.min(100, this.health + gain(30));
        this.sanity = Math.min(100, this.sanity + gain(42));
        this.thirst = Math.min(100, this.thirst + gain(32));
        this.addFloat(this.px, this.py - 28, `+${gain(30)} SAL · +${gain(42)} COR`, '#7fd1c2');
        this.audio.playDrink();
        eatFx('#7fd1c2');
        break;
      case 'Antiséptico':
        this.health = Math.min(100, this.health + 40);
        this.sanity = Math.min(100, this.sanity + 12);
        this.injuries = [];
        this.addFloat(this.px, this.py - 28, '+40 SAL · Heridas curadas', '#7fd196');
        this.audio.playCraft();
        break;
      case 'Poción de vida':
        this.health = Math.min(100, this.health + 75);
        this.injuries = [];
        this.spawnRing(this.px, this.py, 72, '#6de08d', 0.65, 3);
        this.spawnParticles(this.px, this.py - 10, '#6de08d', 16);
        this.addFloat(this.px, this.py - 28, '+75 Salud · ¡Curado!', '#6de08d');
        this.audio.playUpgrade();
        break;
      case 'Poción de vigor':
        this.energy = Math.min(100, this.energy + 85);
        this.sanity = Math.min(100, this.sanity + 35);
        this.spawnRing(this.px, this.py, 68, '#7ac7f0', 0.6, 2.8);
        this.spawnParticles(this.px, this.py - 10, '#7ac7f0', 14);
        this.addFloat(this.px, this.py - 28, '+85 Energía · +35 Cordura', '#7ac7f0');
        this.audio.playUpgrade();
        break;
      case 'Poción de velocidad':
        this.stats.elixirsUsed += 1;
        this.addBuff('speed', 'Velocidad', 60, '#46c2a5');
        this.spawnRing(this.px, this.py, 78, '#46c2a5', 0.6, 3);
        this.spawnParticles(this.px, this.py - 8, '#79f0d4', 18);
        this.addFloat(this.px, this.py - 30, '¡Velocidad +35% (60 s)!', '#79f0d4');
        this.audio.playUpgrade();
        break;
      case 'Elixir de fuerza':
        this.stats.elixirsUsed += 1;
        this.addBuff('strength', 'Fuerza', 60, '#e87e38');
        this.spawnRing(this.px, this.py, 82, '#e87e38', 0.65, 3.2);
        this.spawnParticles(this.px, this.py - 8, '#ffb366', 18);
        this.addFloat(this.px, this.py - 30, '¡Fuerza +40% (60 s)!', '#ffb366');
        this.audio.playUpgrade();
        break;
      case 'Elixir de sombra':
        this.stats.elixirsUsed += 1;
        this.addBuff('shadow_ward', 'Escudo oscuro', 75, '#a87de0');
        this.spawnRing(this.px, this.py, 88, '#a87de0', 0.7, 3);
        this.spawnParticles(this.px, this.py - 8, '#c7a4f7', 20);
        this.addFloat(this.px, this.py - 30, '¡Escudo de sombra (75 s)!', '#c7a4f7');
        this.audio.playUpgrade();
        break;
      case 'Tónico de pesca':
        this.stats.elixirsUsed += 1;
        this.addBuff('luck_fish', 'Pesca x2', 90, '#48b5d6');
        this.spawnRing(this.px, this.py, 68, '#48b5d6', 0.6, 2.6);
        this.spawnParticles(this.px, this.py - 8, '#8be4ff', 14);
        this.addFloat(this.px, this.py - 30, '¡Suerte de pesca x2 (90 s)!', '#8be4ff');
        this.audio.playUpgrade();
        break;
      case 'Té de volcán':
        this.stats.elixirsUsed += 1;
        this.energy = Math.min(100, this.energy + gain(25));
        this.temperature = 'Óptima';
        this.addBuff('cold_resist', 'Antifrío', 90, '#ff7e45');
        this.spawnRing(this.px, this.py, 72, '#ff7e45', 0.65, 2.8);
        this.addFloat(this.px, this.py - 30, '¡Inmune al frío (90 s)!', '#ffaa78');
        this.audio.playDrink();
        eatFx('#ff8a4c');
        break;
      case 'Bomba de humo': {
        this.stats.elixirsUsed += 1;
        this.smokeClouds.push({ x: this.px, y: this.py, r: 96, life: 6.5, maxLife: 6.5 });
        this.spawnRing(this.px, this.py, 155, '#9ea8b0', 0.55, 4);
        this.spawnParticles(this.px, this.py, '#b8c2c9', 26);
        for (const c of this.creatures) {
          if (Math.hypot(c.x - this.px, c.y - this.py) < 220) {
            c.state = 'flee';
            c.stateTimer = 4.2;
            const ang = Math.atan2(c.y - this.py, c.x - this.px);
            c.vx = Math.cos(ang) * c.speed * 1.4;
            c.vy = Math.sin(ang) * c.speed * 1.4;
          }
        }
        this.addFloat(this.px, this.py - 30, '¡Cortina de humo!', '#dce4e8');
        this.audio.playRustle();
        break;
      }
      case 'Bengala': {
        this.stats.elixirsUsed += 1;
        const fx = this.px + Math.cos(this.pFacing) * 28;
        const fy = this.py + Math.sin(this.pFacing) * 28;
        this.flares.push({ x: fx, y: fy, life: 36, maxLife: 36 });
        this.spawnRing(fx, fy, 130, '#ff7336', 0.6, 3.2);
        this.spawnParticles(fx, fy - 8, '#ffd26e', 22);
        for (const c of this.creatures) {
          if ((c.kind === 'shadow' || c.kind === 'specter') && Math.hypot(c.x - fx, c.y - fy) < 320) {
            c.state = 'flee';
            c.stateTimer = 5;
          }
        }
        this.addFloat(fx, fy - 28, '¡Bengala encendida!', '#ffd275');
        this.audio.playCraft();
        break;
      }
      case 'Sopa de almejas':
        this.hunger = Math.min(100, this.hunger + gain(42));
        this.thirst = Math.min(100, this.thirst + gain(32));
        this.health = Math.min(100, this.health + gain(20));
        this.sanity = Math.min(100, this.sanity + gain(18));
        this.addFloat(this.px, this.py - 28, `+${gain(42)} HAM · +${gain(32)} SED · +${gain(20)} SAL`, '#8fd19e');
        this.audio.playDrink();
        eatFx('#e8dfc8');
        break;
      case 'Empanada de cangrejo':
        this.hunger = Math.min(100, this.hunger + gain(48));
        this.energy = Math.min(100, this.energy + gain(24));
        this.sanity = Math.min(100, this.sanity + gain(16));
        this.addFloat(this.px, this.py - 28, `+${gain(48)} HAM · +${gain(24)} EN`, '#f2cf88');
        this.audio.playEat();
        eatFx('#d99643');
        break;
      case 'Pincho marino':
        this.hunger = Math.min(100, this.hunger + gain(46));
        this.health = Math.min(100, this.health + gain(22));
        this.energy = Math.min(100, this.energy + gain(24));
        this.addFloat(this.px, this.py - 28, `+${gain(46)} HAM · +${gain(22)} SAL`, '#89d4eb');
        this.audio.playEat();
        eatFx('#89d4eb');
        break;
      case 'Guiso picante':
        this.hunger = Math.min(100, this.hunger + gain(56));
        this.health = Math.min(100, this.health + gain(20));
        this.energy = Math.min(100, this.energy + gain(30));
        this.addBuff('strength', 'Fuerza', 45, '#e87e38');
        this.spawnRing(this.px, this.py, 70, '#ff8040', 0.55, 2.5);
        this.addFloat(this.px, this.py - 28, `+${gain(56)} HAM · ¡Fuerza (45 s)!`, '#ff9c66');
        this.audio.playDrink();
        eatFx('#e06030');
        break;
      case 'Agua de coco':
        this.thirst = Math.min(100, this.thirst + gain(44));
        this.energy = Math.min(100, this.energy + gain(18));
        this.sanity = Math.min(100, this.sanity + gain(14));
        this.addFloat(this.px, this.py - 28, `+${gain(44)} SED · +${gain(18)} EN`, '#a8e4f0');
        this.audio.playDrink();
        eatFx('#f0ead8');
        break;
      case 'Té helado':
        this.thirst = Math.min(100, this.thirst + gain(50));
        this.energy = Math.min(100, this.energy + gain(22));
        this.sanity = Math.min(100, this.sanity + gain(24));
        this.temperature = 'Óptima';
        this.addFloat(this.px, this.py - 28, `+${gain(50)} SED · +${gain(24)} COR`, '#8be0d2');
        this.audio.playDrink();
        eatFx('#63b5a8');
        break;
      case 'Pastel de miel':
        this.hunger = Math.min(100, this.hunger + gain(48));
        this.energy = Math.min(100, this.energy + gain(34));
        this.sanity = Math.min(100, this.sanity + gain(36));
        this.addFloat(this.px, this.py - 28, `+${gain(48)} HAM · +${gain(36)} COR`, '#ffd875');
        this.audio.playEat();
        eatFx('#f5be48');
        break;
      case 'Jalea real':
        this.hunger = Math.min(100, this.hunger + gain(35));
        this.energy = Math.min(100, this.energy + gain(45));
        this.health = Math.min(100, this.health + gain(35));
        this.sanity = Math.min(100, this.sanity + gain(30));
        this.addBuff('regen', 'Regeneración', 60, '#ffd86b');
        this.spawnRing(this.px, this.py, 78, '#ffd86b', 0.65, 3);
        this.addFloat(this.px, this.py - 30, '¡Jalea real · Regen (60 s)!', '#ffe58f');
        this.audio.playUpgrade();
        eatFx('#ffd86b');
        break;
      case 'Reliquia antigua':
        this.sanity = Math.min(100, this.sanity + 50);
        this.health = Math.min(100, this.health + 40);
        this.spawnRing(this.px, this.py, 110, '#54d6e8', 0.75, 3.5);
        this.spawnParticles(this.px, this.py - 10, '#54d6e8', 24);
        this.addFloat(this.px, this.py - 32, '¡Poder antiguo! +40 SAL · +50 COR', '#8bf0ff');
        this.audio.playMissionComplete();
        break;
      default:
        this.showToast(`${item.name}: material para crafteo, mejoras o escape`);
        return;
    }

    if (sittingBonus > 1 && !isDrink) {
      this.showToast('¡Banquete en la mesa! (+25% bono)');
    } else if (sittingBonus > 1 && isDrink) {
      this.showToast('¡Qué rico en la mesa! (+25% bono)');
    }
    this.consumeInventoryItem(item.name, 1);
    this.checkDeath();
    this.emitSnapshot();
  }

  public dropItem(itemId: string) {
    const item = this.inventory.find((i) => i.id === itemId);
    if (!item) return;

    const dropId = this.nextId('drop');
    const ox = Math.cos(this.pFacing) * 34;
    const oy = Math.sin(this.pFacing) * 34;
    this.groundDrops.push({
      id: dropId,
      name: item.name,
      quantity: 1,
      unitWeightKg: item.unitWeightKg,
      category: item.category,
      condition: item.condition,
      x: this.px + ox,
      y: this.py + oy,
      vx: Math.cos(this.pFacing) * 55,
      vy: Math.sin(this.pFacing) * 55,
      bobPhase: Math.random() * Math.PI * 2,
    });
    this.dropCooldowns.set(dropId, 2.2);
    this.consumeInventoryItem(item.name, 1);
    this.addFloat(this.px, this.py - 24, `Soltaste ${item.name}`, '#d9d0bd');
    this.audio.playDrop();
    this.emitSnapshot();
  }

  public craftRecipe(recipeId: string): boolean {
    const recipe = RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return false;
    if (recipe.unlockBackpack && this.backpackLevel > 0) {
      this.showToast('Ya tienes mochila. Mejórala en el panel Mejoras.');
      return false;
    }
    if (recipe.requiresCampfire && !this.isNearActiveCampfire(145)) {
      this.showToast('Necesitas estar junto a una fogata encendida');
      return false;
    }
    if (this.energy < recipe.energyCost) {
      this.showToast('Estás muy agotado para fabricar esto');
      return false;
    }
    for (const ing of recipe.ingredients) {
      if (this.countItem(ing.name) < ing.quantity) {
        this.showToast(`Te falta: ${ing.name}`);
        return false;
      }
    }

    for (const ing of recipe.ingredients) {
      this.consumeInventoryItem(ing.name, ing.quantity);
    }
    this.energy = Math.max(0, this.energy - recipe.energyCost);
    this.stats.itemsCrafted += 1;

    if (recipe.unlockBackpack) {
      this.backpackLevel = 1;
      this.gearLevels.mochila = 1;
      this.addFloat(this.px, this.py - 32, `Carga máx.: ${BACKPACK_MAX_WEIGHT[1]} kg`, '#8fd19e');
      this.showToast(`Mochila de fibra equipada (${BACKPACK_MAX_WEIGHT[1]} kg)`);
    } else if (recipe.structureKind) {
      const sk = recipe.structureKind;
      const dist = sk === 'house' || sk === 'big_house' ? 76 : sk === 'rug' ? 40 : 54;
      const sx = this.px + Math.cos(this.pFacing) * dist;
      const sy = this.py + Math.sin(this.pFacing) * dist;
      const stId = this.nextId('st');
      const chestIdx = this.structures.filter((s) => s.kind === 'chest').length + 1;
      const houseIdx = this.getHouseCount() + 1;
      const radiusByKind: Record<WorldStructure['kind'], number> = {
        big_house: 56,
        house: 46,
        campfire: 24,
        chest: 26,
        garden: 34,
        trap: 20,
        shelter: 42,
        chair: 16,
        table: 28,
        bench: 26,
        bed: 32,
        lamp: 14,
        rug: 28,
      };
      this.structures.push({
        id: stId,
        kind: sk,
        x: sx,
        y: sy,
        radius: radiusByKind[sk],
        fuel: 100,
        placePop: 1,
        facing: this.pFacing,
        trapTimer: sk === 'trap' ? 28 : undefined,
        trapCaught: sk === 'trap' ? false : undefined,
        gardenTimer: sk === 'garden' ? 35 : undefined,
        gardenReady: sk === 'garden' ? false : undefined,
        chestItems: sk === 'chest' ? [] : undefined,
        label:
          sk === 'chest'
            ? `Cofre #${chestIdx}`
            : sk === 'house'
              ? `Casa #${houseIdx}`
              : sk === 'big_house'
                ? `Cabaña grande #${houseIdx}`
                : undefined,
      });

      if (sk === 'house' || sk === 'big_house') {
        this.stats.housesBuilt += 1;
      }
      if (sk === 'chest') {
        this.stats.chestsBuilt += 1;
      }
      if (sk === 'chair' || sk === 'table' || sk === 'bench' || sk === 'bed' || sk === 'lamp' || sk === 'rug') {
        this.stats.furnitureBuilt += 1;
      }

      this.spawnParticles(sx, sy, '#e8b66c', 16);
      this.spawnRing(sx, sy, sk === 'house' || sk === 'big_house' ? 92 : 52, '#f2c779', 0.5, 2.5);
      const msgs: Record<WorldStructure['kind'], string> = {
        campfire: 'Fogata encendida (usa [X] cerca si quieres quitarla)',
        trap: 'Trampa lista: volverá a llenarse pronto',
        shelter: 'Refugio construido: te protege y permite dormir',
        chest: 'Cofre colocado: guarda hasta 80 kg de objetos',
        house: '¡Casa construida! (+1 capacidad de aldeano y reaparición)',
        big_house: '¡Cabaña grande construida! (+2 capacidad de aldeano)',
        garden: '¡Huerto listo! Producirá cultivos automáticamente',
        chair: 'Silla colocada: pulsa [E] cerca para sentarte y comer',
        table: 'Mesa colocada: comer sentado cerca da +25% bono',
        bench: 'Banco de jardín colocado: pulsa [E] cerca para sentarte',
        bed: '¡Cama lista! Pulsa [E] cerca para acostarte o dormir',
        lamp: 'Farol colocado: ilumina tu campamento de noche',
        rug: 'Alfombra extendida: da un toque acogedor a tu hogar',
      };
      this.addFloat(sx, sy - 30, recipe.name, '#e8c17d');
      this.showToast(msgs[sk]);
    } else if (recipe.resultItem) {
      const added = this.addItem(
        recipe.resultItem.name,
        recipe.resultItem.quantity,
        recipe.resultItem.unitWeightKg,
        recipe.resultItem.category,
        recipe.resultItem.condition,
      );
      if (!added) {
        this.spawnDrop(this.px, this.py, recipe.resultItem.name, recipe.resultItem.quantity);
        this.showToast(`Mochila llena: ${recipe.resultItem.name} cayó al suelo`);
      } else {
        this.addFloat(this.px, this.py - 30, `+${recipe.resultItem.quantity} ${recipe.resultItem.name}`, '#e8c17d');
        this.showToast(`Fabricaste ${recipe.resultItem.name}`);
      }
      if (recipe.armorTier) {
        this.armorTier = Math.max(this.armorTier, recipe.armorTier);
        this.showToast(`${recipe.resultItem.name} equipada automáticamente`);
      }
      if (recipe.unlockHelmet) {
        this.hasHelmet = true;
      }
      if (recipe.resultItem.name === 'Hacha primitiva') this.equipped = 'hacha';
      if (recipe.resultItem.name === 'Pico de hueso') this.equipped = 'pico';
      if (recipe.resultItem.name === 'Lanza') this.equipped = 'lanza';
      if (recipe.resultItem.name === 'Arco de caza') this.equipped = 'arco';
      if (recipe.resultItem.name === 'Antorcha') this.equipped = 'antorcha';
    }

    this.audio.playCraft();
    this.saveState();
    this.emitSnapshot();
    return true;
  }

  public upgradeGear(track: UpgradeTrackId): boolean {
    const def = UPGRADE_TRACKS[track];
    if (!def) return false;
    const curLv = track === 'mochila' ? this.backpackLevel : this.gearLevels[track];
    if (curLv >= def.levels.length) {
      this.showToast(`${def.title} ya está al nivel máximo`);
      return false;
    }
    if (def.baseItemName && this.countItem(def.baseItemName) <= 0) {
      this.showToast(`Primero fabrica ${def.baseItemName}`);
      return false;
    }
    const nextDef = def.levels[curLv];
    if (nextDef.requiresCampfire && !this.isNearActiveCampfire(145)) {
      this.showToast('Acércate a una fogata encendida para forjar esta mejora');
      return false;
    }
    if (this.energy < nextDef.energyCost) {
      this.showToast('Sin energía suficiente para mejorar');
      return false;
    }
    for (const ing of nextDef.ingredients) {
      if (this.countItem(ing.name) < ing.quantity) {
        this.showToast(`Te falta: ${ing.name}`);
        return false;
      }
    }

    for (const ing of nextDef.ingredients) {
      this.consumeInventoryItem(ing.name, ing.quantity);
    }
    this.energy = Math.max(0, this.energy - nextDef.energyCost);
    this.stats.upgradesMade += 1;

    if (track === 'mochila') {
      this.backpackLevel = nextDef.level;
      this.gearLevels.mochila = nextDef.level;
    } else {
      this.gearLevels[track] = nextDef.level;
    }

    this.spawnParticles(this.px, this.py - 12, '#ffd275', 18);
    this.addFloat(this.px, this.py - 36, `¡${nextDef.label}!`, '#ffd275');
    this.showToast(`Mejoraste ${def.title}: ${nextDef.statLabel}`);
    this.audio.playUpgrade();
    this.saveState();
    this.emitSnapshot();
    return true;
  }

  public claimMission(missionId: string): boolean {
    if (this.claimedMissions.includes(missionId)) return false;
    const def = MISSIONS.find((m) => m.id === missionId);
    if (!def) return false;
    const progress = this.computeMissionProgress().find((m) => m.id === missionId);
    if (!progress || !progress.completed) return false;

    this.claimedMissions.push(missionId);
    for (const r of def.rewards) {
      const ok = this.addItem(r.name, r.quantity);
      if (!ok) this.spawnDrop(this.px, this.py, r.name, r.quantity);
    }
    if (def.healBonus) {
      this.health = Math.min(100, this.health + def.healBonus);
    }
    this.spawnParticles(this.px, this.py - 10, '#85e09b', 20);
    this.spawnRing(this.px, this.py, 96, '#85e09b', 0.7, 3.2);
    this.addFloat(this.px, this.py - 36, `¡Misión: ${def.title}!`, '#85e09b');
    this.showToast(`Recompensa recibida: ${def.rewardText}`);
    this.audio.playMissionComplete();
    this.saveState();
    this.emitSnapshot();
    return true;
  }

  // ===== CHESTS =====

  public openChest(chestId: string) {
    const chest = this.structures.find((s) => s.id === chestId && s.kind === 'chest');
    if (!chest) return;
    if (!chest.chestItems) chest.chestItems = [];
    this.openChestId = chestId;
    this.audio.playEquip();
    this.emitSnapshot();
  }

  public closeChest() {
    this.openChestId = null;
    this.emitSnapshot();
  }

  public depositToChest(itemId: string, qty: number) {
    if (!this.openChestId) return;
    const chest = this.structures.find((s) => s.id === this.openChestId && s.kind === 'chest');
    const item = this.inventory.find((i) => i.id === itemId);
    if (!chest || !item) return;
    if (!chest.chestItems) chest.chestItems = [];

    const amount = Math.max(1, Math.min(item.quantity, qty));
    const curW = this.chestWeightKg(chest);
    const fitQty = Math.floor((CHEST_MAX_WEIGHT_KG - curW + 0.001) / Math.max(0.01, item.unitWeightKg));
    const moveQty = Math.min(amount, Math.max(0, fitQty));
    if (moveQty <= 0) {
      this.showToast('El cofre está lleno (80 kg máx.)');
      return;
    }

    const existing = chest.chestItems.find((i) => i.name === item.name && i.condition === item.condition);
    if (existing) existing.quantity += moveQty;
    else {
      chest.chestItems.push({
        ...item,
        id: this.nextId('ci'),
        quantity: moveQty,
      });
    }
    this.consumeInventoryItem(item.name, moveQty);
    this.audio.playDrop();
    this.saveState();
    this.emitSnapshot();
  }

  public withdrawFromChest(itemId: string, qty: number) {
    if (!this.openChestId) return;
    const chest = this.structures.find((s) => s.id === this.openChestId && s.kind === 'chest');
    if (!chest || !chest.chestItems) return;
    const idx = chest.chestItems.findIndex((i) => i.id === itemId);
    if (idx < 0) return;
    const item = chest.chestItems[idx];

    const amount = Math.max(1, Math.min(item.quantity, qty));
    let moved = 0;
    for (let k = 0; k < amount; k++) {
      if (this.addItem(item.name, 1, item.unitWeightKg, item.category, item.condition)) {
        moved++;
      } else {
        break;
      }
    }
    if (moved <= 0) {
      this.showToast('Tu mochila está llena');
      return;
    }
    item.quantity -= moved;
    if (item.quantity <= 0) chest.chestItems.splice(idx, 1);
    this.audio.playPickup();
    this.saveState();
    this.emitSnapshot();
  }

  // ===== VILLAGERS =====

  private getHouseCount(): number {
    return this.structures.filter((s) => s.kind === 'house' || s.kind === 'big_house').length;
  }

  private getVillagerCapacity(): number {
    return this.structures.reduce(
      (sum, s) => sum + (s.kind === 'big_house' ? 2 : s.kind === 'house' ? 1 : 0),
      0,
    );
  }

  public recruitVillager() {
    const rescued = this.villagers.filter((v) => v.rescued).length;
    const cap = this.getVillagerCapacity();
    if (rescued >= cap) {
      this.showToast('Construye otra Casa o Cabaña grande para alojar más aldeanos');
      return;
    }
    const houses = this.structures.filter((s) => s.kind === 'house' || s.kind === 'big_house');
    const home = houses[rescued % houses.length];
    const name = VILLAGER_NAMES[this.villagers.length % VILLAGER_NAMES.length];
    const roles: VillagerRole[] = ['recolector', 'cazador', 'medico'];
    const role = roles[this.villagers.length % roles.length];
    this.villagers.push({
      id: this.nextId('v'),
      name,
      role,
      homeStructureId: home?.id ?? '',
      x: (home?.x ?? CAMP_X) + (Math.random() - 0.5) * 60,
      y: (home?.y ?? CAMP_Y) + 64,
      vx: 0,
      vy: 0,
      facing: Math.PI / 2,
      walkCycle: 0,
      taskTimer: 16,
      actionCooldown: 0,
      hp: 100,
      maxHp: 100,
      colorCoat: VILLAGER_ROLE_COATS[role],
      skinTone: VILLAGER_SKIN_TONES[this.villagers.length % VILLAGER_SKIN_TONES.length],
      speech: '¡A la orden!',
      speechTimer: 3.5,
      rescued: true,
    });
    this.stats.villagersRecruited += 1;
    this.audio.playMissionComplete();
    this.showToast(`¡${name} se unió a tu aldea como ${role}!`);
    this.saveState();
    this.emitSnapshot();
  }

  public setVillagerRole(villagerId: string, role: VillagerRole) {
    const v = this.villagers.find((vi) => vi.id === villagerId);
    if (!v) return;
    v.role = role;
    v.colorCoat = VILLAGER_ROLE_COATS[role];
    v.speech = role === 'cazador' ? '¡A cazar!' : role === 'medico' ? 'Te cuidaré' : 'Traeré madera';
    v.speechTimer = 2.6;
    this.audio.playUiClick();
    this.saveState();
    this.emitSnapshot();
  }

  // ===== INVENTORY HELPERS =====

  private maxWeightKg(): number {
    return BACKPACK_MAX_WEIGHT[Math.min(this.backpackLevel, BACKPACK_MAX_WEIGHT.length - 1)];
  }

  private currentWeightKg(): number {
    return Number(this.inventory.reduce((sum, i) => sum + i.quantity * i.unitWeightKg, 0).toFixed(2));
  }

  private chestWeightKg(chest: WorldStructure): number {
    const items = chest.chestItems ?? [];
    return Number(items.reduce((sum, i) => sum + i.quantity * i.unitWeightKg, 0).toFixed(2));
  }

  private countItem(name: string): number {
    return this.inventory.filter((i) => i.name === name).reduce((sum, i) => sum + i.quantity, 0);
  }

  private addItem(
    name: string,
    qty: number,
    unitWeightKg?: number,
    category?: ItemCategory,
    condition?: ItemCondition,
    ignoreWeight = false,
  ): boolean {
    const meta = ITEM_META[name] ?? {
      unitWeightKg: 0.4,
      category: 'Materiales' as ItemCategory,
      condition: 'Fresco' as ItemCondition,
    };
    const w = unitWeightKg ?? meta.unitWeightKg;
    if (!ignoreWeight && this.currentWeightKg() + w * qty > this.maxWeightKg() + 0.001) {
      return false;
    }

    const cat = category ?? meta.category;
    const cond = condition ?? meta.condition;
    const existing = this.inventory.find((i) => i.name === name && i.condition === cond);
    if (existing) {
      existing.quantity += qty;
    } else {
      this.inventory.push({
        id: this.nextId('i'),
        name,
        quantity: qty,
        unitWeightKg: w,
        category: cat,
        condition: cond,
        spoilSeconds: meta.spoilSeconds,
      });
    }
    return true;
  }

  private consumeInventoryItem(name: string, qty: number) {
    let left = qty;
    for (let idx = this.inventory.length - 1; idx >= 0 && left > 0; idx--) {
      const it = this.inventory[idx];
      if (it.name !== name) continue;
      if (it.quantity <= left) {
        left -= it.quantity;
        this.inventory.splice(idx, 1);
      } else {
        it.quantity -= left;
        left = 0;
      }
    }
    if (this.equipped === 'hacha' && this.countItem('Hacha primitiva') <= 0) this.equipped = 'mano';
    if (this.equipped === 'pico' && this.countItem('Pico de hueso') <= 0) this.equipped = 'mano';
    if (this.equipped === 'lanza' && this.countItem('Lanza') <= 0) this.equipped = 'mano';
    if (this.equipped === 'arco' && this.countItem('Arco de caza') <= 0) this.equipped = 'mano';
    if (this.equipped === 'antorcha' && this.countItem('Antorcha') <= 0) this.equipped = 'mano';
  }

  private spawnDrop(x: number, y: number, name: string, quantity = 1) {
    const meta = ITEM_META[name] ?? {
      unitWeightKg: 0.4,
      category: 'Materiales' as ItemCategory,
      condition: 'Fresco' as ItemCondition,
    };
    const angle = Math.random() * Math.PI * 2;
    const speed = 42 + Math.random() * 52;
    this.groundDrops.push({
      id: this.nextId('drop'),
      name,
      quantity,
      unitWeightKg: meta.unitWeightKg,
      category: meta.category,
      condition: meta.condition,
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      bobPhase: Math.random() * Math.PI * 2,
    });
  }

  private isNearActiveCampfire(radius: number): boolean {
    return this.structures.some(
      (s) => s.kind === 'campfire' && s.fuel > 0 && Math.hypot(s.x - this.px, s.y - this.py) <= radius,
    );
  }

  private isNearStructure(kind: WorldStructure['kind'], radius: number): boolean {
    return this.structures.some((s) => s.kind === kind && Math.hypot(s.x - this.px, s.y - this.py) <= radius);
  }

  private showToast(msg: string) {
    this.toast = msg;
    this.toastTimer = 3.2;
  }

  private addFloat(x: number, y: number, text: string, color: string) {
    if (this.floatingTexts.length > 26) this.floatingTexts.shift();
    this.floatingTexts.push({ x, y, text, color, life: 1.25, maxLife: 1.25 });
  }

  private addBuff(id: BuffId, label: string, duration: number, color: string) {
    const existing = this.activeBuffs.find((b) => b.id === id);
    if (existing) {
      existing.remaining = Math.max(existing.remaining, duration);
      existing.duration = Math.max(existing.duration, duration);
      existing.label = label;
      existing.color = color;
    } else {
      this.activeBuffs.push({ id, label, remaining: duration, duration, color });
    }
  }

  private hasBuff(id: BuffId): boolean {
    return this.activeBuffs.some((b) => b.id === id && b.remaining > 0);
  }

  private spawnRing(x: number, y: number, maxR: number, color: string, duration = 0.45, lineWidth = 2.4) {
    if (this.settings.quality === 'tv_low' && !this.settings.showParticles) return;
    if (this.vfxRings.length > 22) this.vfxRings.shift();
    this.vfxRings.push({ x, y, r: 8, maxR, color, life: duration, maxLife: duration, lineWidth });
  }

  private spawnParticles(x: number, y: number, color: string, count: number) {
    if (!this.settings.showParticles) return;
    const cap = this.settings.quality === 'tv_low' ? 32 : 125;
    const actual = Math.min(count, Math.max(0, cap - this.particles.length));
    for (let i = 0; i < actual; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 35 + Math.random() * 115;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 28,
        size: 2.5 + Math.random() * 3.5,
        color,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        gravity: 220,
      });
    }
  }

  // ===== ACTION / COMBAT / INTERACTION =====

  private shootArrow() {
    if (this.countItem('Flecha') <= 0) {
      this.showToast('Sin flechas. Fabrica más en Crafteo.');
      return;
    }
    this.consumeInventoryItem('Flecha', 1);
    const dmg = 22 + this.gearLevels.arco * 14;
    // Slight soft aim assist toward nearest visible creature in front
    let angle = this.pFacing;
    let bestD = 420;
    for (const c of this.creatures) {
      const d = Math.hypot(c.x - this.px, c.y - this.py);
      if (d < bestD) {
        const a = Math.atan2(c.y - this.py, c.x - this.px);
        let diff = Math.abs(a - this.pFacing);
        if (diff > Math.PI) diff = Math.PI * 2 - diff;
        if (diff < 0.65) {
          bestD = d;
          angle = a;
        }
      }
    }
    this.pFacing = angle;
    this.projectiles.push({
      id: this.nextId('pr'),
      x: this.px + Math.cos(angle) * 20,
      y: this.py - 8 + Math.sin(angle) * 20,
      vx: Math.cos(angle) * 560,
      vy: Math.sin(angle) * 560,
      damage: dmg,
      life: 1.05,
      fromPlayer: true,
      color: this.gearLevels.arco >= 3 ? '#66e0ff' : '#e8963c',
    });
    this.audio.playBow();
    this.emitSnapshot();
  }

  public triggerAction() {
    if (this.status !== 'playing' || this.attackCooldown > 0) return;

    if (this.playerPosture !== 'stand') {
      this.standUp();
      return;
    }

    const target = this.findNearestTarget(92);

    // If holding bow and no close non-combat interactable, shoot an arrow!
    if (this.equipped === 'arco' && (!target || target.type === 'creature')) {
      this.attackCooldown = Math.max(0.28, 0.42 - this.gearLevels.arco * 0.04);
      this.swingTimer = 0.16;
      this.swingAngle = this.pFacing;
      this.shootArrow();
      return;
    }

    this.swingTimer = this.swingDuration;
    this.attackCooldown = this.equipped === 'lanza' ? 0.27 : 0.25;
    this.swingAngle = this.pFacing;
    this.audio.playSwing();

    if (!target) return;

    this.pFacing = Math.atan2(target.y - this.py, target.x - this.px);
    this.swingAngle = this.pFacing;

    if (target.type === 'death_bag') {
      const bag = this.deathBags.find((b) => b.id === target.id);
      if (bag) this.collectDeathBag(bag);
      return;
    }

    if (target.type === 'villager') {
      const v = this.villagers.find((vi) => vi.id === target.id);
      if (!v) return;
      if (!v.rescued) {
        v.rescued = true;
        const home = this.structures.find((s) => s.kind === 'house' || s.kind === 'big_house');
        v.homeStructureId = home?.id ?? '';
        v.speech = '¡Gracias por rescatarme!';
        v.speechTimer = 4;
        this.stats.villagersRecruited += 1;
        this.audio.playMissionComplete();
        this.showToast(`¡Rescataste a ${v.name} (${v.role})!`);
        this.saveState();
      } else {
        const lines: Record<VillagerRole, string> = {
          recolector: 'Buscaré madera y piedra',
          cazador: 'Vigilo los monstruos',
          medico: 'Te curaré si te acercas',
        };
        v.speech = lines[v.role];
        v.speechTimer = 2.6;
        this.audio.playUiClick();
      }
      this.emitSnapshot();
      return;
    }

    if (target.type === 'chest') {
      this.openChest(target.id);
      return;
    }

    if (target.type === 'drop') {
      const drop = this.groundDrops.find((d) => d.id === target.id);
      if (drop) this.collectDrop(drop);
      return;
    }

    if (target.type === 'garden') {
      const g = this.structures.find((s) => s.id === target.id);
      if (!g) return;
      if (g.gardenReady) {
        g.gardenReady = false;
        g.gardenTimer = 38;
        this.spawnDrop(g.x, g.y + 8, 'Zanahoria', 2);
        this.spawnDrop(g.x + 12, g.y, Math.random() < 0.5 ? 'Hierbas medicinales' : 'Bayas rojas', 1);
        this.stats.resourcesGathered += 1;
        this.spawnParticles(g.x, g.y, '#7bd975', 10);
        this.addFloat(g.x, g.y - 24, '¡Huerto cosechado!', '#8fd19e');
        this.audio.playPickup();
        this.saveState();
      } else {
        this.showToast(`Cultivos creciendo (~${Math.max(1, Math.ceil(g.gardenTimer ?? 20))} s)`);
      }
      this.emitSnapshot();
      return;
    }

    if (target.type === 'campfire') {
      const fire = this.structures.find((s) => s.id === target.id);
      if (!fire) return;
      if (this.countItem('Madera seca') > 0) {
        this.consumeInventoryItem('Madera seca', 1);
        fire.fuel = Math.min(100, fire.fuel + 45);
        this.addFloat(fire.x, fire.y - 26, '+Leña · Fogata viva', '#f0a64c');
        this.spawnParticles(fire.x, fire.y, '#f5b04d', 10);
        this.audio.playCraft();
      } else if (this.countItem('Madera') > 0) {
        this.consumeInventoryItem('Madera', 1);
        fire.fuel = Math.min(100, fire.fuel + 35);
        this.addFloat(fire.x, fire.y - 26, '+Leña · Fogata viva', '#f0a64c');
        this.spawnParticles(fire.x, fire.y, '#f5b04d', 10);
        this.audio.playCraft();
      } else {
        this.showToast('Necesitas Madera o Madera seca para avivar la fogata');
      }
      this.emitSnapshot();
      return;
    }

    if (target.type === 'chair' || target.type === 'bench') {
      const seat = this.structures.find((s) => s.id === target.id);
      if (!seat) return;
      this.playerPosture = 'sit';
      this.seatedStructureId = seat.id;
      this.px = seat.x;
      this.py = seat.y + 2;
      const nearbyTable = this.structures.find(
        (s) => s.kind === 'table' && Math.hypot(s.x - seat.x, s.y - seat.y) < 95,
      );
      this.pFacing = nearbyTable ? Math.atan2(nearbyTable.y - seat.y, nearbyTable.x - seat.x) : Math.PI / 2;
      this.audio.playSit();
      this.showToast(
        nearbyTable
          ? 'Sentado junto a la mesa: ¡comer da +25% bono! (Muévete para levantarte)'
          : 'Sentado descansando (muévete o pulsa Acción para levantarte)',
      );
      this.emitSnapshot();
      return;
    }

    if (target.type === 'bed') {
      const bed = this.structures.find((s) => s.id === target.id);
      if (!bed) return;
      this.playerPosture = 'lie';
      this.seatedStructureId = bed.id;
      this.px = bed.x;
      this.py = bed.y - 2;
      this.pFacing = 0;
      this.zzzAccum = 0.2;
      this.audio.playSit();
      this.showToast('Acostado en la cama: recupera energía rápido o pulsa Dormir');
      this.emitSnapshot();
      return;
    }

    if (target.type === 'table') {
      const nearSeat = this.structures.find(
        (s) => (s.kind === 'chair' || s.kind === 'bench') && Math.hypot(s.x - target.x, s.y - target.y) < 95,
      );
      if (nearSeat) {
        this.playerPosture = 'sit';
        this.seatedStructureId = nearSeat.id;
        this.px = nearSeat.x;
        this.py = nearSeat.y + 2;
        this.pFacing = Math.atan2(target.y - nearSeat.y, target.x - nearSeat.x);
        this.audio.playSit();
        this.showToast('Sentado a la mesa: ¡pulsa Usar/Comida para comer con +25% bono!');
      } else {
        this.showToast('Coloca una Silla o Banco junto a la mesa para sentarte a comer');
      }
      this.emitSnapshot();
      return;
    }

    if (target.type === 'lamp') {
      this.showToast('Farol encendido: ilumina tu aldea durante toda la noche');
      return;
    }

    if (target.type === 'rug') {
      this.showToast('Alfombra tejida: aporta calidez y comodidad (usa [X] para quitarla)');
      return;
    }

    if (target.type === 'shelter' || target.type === 'house' || target.type === 'big_house') {
      this.sleep();
      return;
    }

    if (target.type === 'trap') {
      const trap = this.structures.find((s) => s.id === target.id);
      if (!trap) return;
      if (trap.trapCaught) {
        trap.trapCaught = false;
        trap.trapTimer = 30;
        const prey = Math.random() < 0.5 ? 'Cangrejo' : 'Carne cruda';
        this.spawnDrop(trap.x, trap.y + 8, prey, 1);
        if (Math.random() < 0.5) this.spawnDrop(trap.x, trap.y + 12, 'Hueso', 1);
        this.stats.resourcesGathered += 1;
        this.spawnParticles(trap.x, trap.y, '#e8c17d', 10);
        this.addFloat(trap.x, trap.y - 24, `¡${prey} atrapado!`, '#8fd19e');
        this.audio.playPickup();
        this.saveState();
      } else {
        this.showToast(`Trampa armada: revisa en ~${Math.max(1, Math.ceil(trap.trapTimer ?? 20))} s`);
      }
      this.emitSnapshot();
      return;
    }

    if (target.type === 'escape') {
      const site = this.escapeSites.find((s) => s.id === target.id);
      if (site) this.advanceEscapeSite(site);
      return;
    }

    if (target.type === 'creature') {
      const c = this.creatures.find((cr) => cr.id === target.id);
      if (!c) return;
      const baseDmg =
        this.equipped === 'lanza'
          ? 26 + this.gearLevels.lanza * 14
          : this.equipped === 'hacha'
            ? 20 + this.gearLevels.hacha * 9
            : this.equipped === 'antorcha'
              ? 16 + this.gearLevels.antorcha * 9
              : this.equipped === 'pico'
                ? 15 + this.gearLevels.pico * 6
                : 10;
      const dmgMult =
        (this.countItem('Amuleto volcánico') > 0 ? 1.22 : 1) *
        (this.countItem('Machete de hierro') > 0 ? 1.15 : 1) *
        (this.hasBuff('strength') ? 1.4 : 1);
      const dmg = Math.round(baseDmg * dmgMult);
      this.damageCreature(c, dmg, this.hasBuff('strength') ? '#ffb366' : '#f3d4b8');
      this.spawnRing(c.x, c.y, c.radius + 26, this.hasBuff('strength') ? '#ff9c42' : '#f3d4b8', 0.28, 2.2);
      this.energy = Math.max(0, this.energy - 2.2);
      this.hitstopTimer = 0.032;
      if (this.settings.cameraShake) this.shakeMag = Math.max(this.shakeMag, 4.2);
      this.audio.playChop();
      this.emitSnapshot();
      return;
    }

    if (target.type === 'resource') {
      const r = this.resources.find((res) => res.id === target.id);
      if (!r || r.respawnTimer > 0) return;

      if (r.kind === 'spring') {
        this.thirst = Math.min(100, this.thirst + 48);
        this.energy = Math.min(100, this.energy + 10);
        if (this.countItem('Agua dulce') < 4 && this.addItem('Agua dulce', 1)) {
          this.addFloat(this.px, this.py - 32, 'Bebiste · +1 Agua dulce', '#7db6db');
        } else {
          this.addFloat(this.px, this.py - 32, '+48 Sed', '#7db6db');
        }
        this.spawnParticles(r.x, r.y, '#72b6de', 10);
        this.audio.playDrink();
        this.emitSnapshot();
        return;
      }

      if (r.kind === 'fishing_spot') {
        const hasRod = this.countItem('Caña de pescar') > 0;
        const chance = hasRod ? 1 : this.equipped === 'lanza' ? 0.75 : 0.5;
        this.energy = Math.max(0, this.energy - 3.2);
        this.spawnParticles(r.x, r.y, '#88d2e8', 12);
        this.audio.playDrink();
        if (Math.random() < chance) {
          const fishCount = this.hasBuff('luck_fish') ? 2 : 1;
          this.spawnDrop(this.px, this.py - 10, 'Pescado fresco', fishCount);
          if (this.hasBuff('luck_fish') && Math.random() < 0.65) {
            this.spawnDrop(this.px + 10, this.py - 6, 'Almeja', 1);
          }
          this.spawnRing(r.x, r.y, 48, '#88d2e8', 0.5, 2.2);
          this.stats.resourcesGathered += 1;
          this.stats.fishCaught += fishCount;
          this.addFloat(r.x, r.y - 24, fishCount > 1 ? '¡Pesca doble!' : '¡Pescado fresco!', '#89d4eb');
          r.respawnTimer = 24;
          this.showToast(hasRod ? '¡Buena pesca con tu caña!' : 'Atrapaste un pez en la orilla');
        } else {
          this.addFloat(r.x, r.y - 24, 'Se escapó el pez', '#cfc4ae');
          this.showToast('Sin suerte. Fabrica una Caña de pescar');
        }
        this.emitSnapshot();
        return;
      }

      if (r.kind === 'ship_wreck') {
        if (this.shipSalvageDay >= this.day) {
          this.showToast('Ya registraste el casco hoy. Vuelve mañana');
          return;
        }
        this.shipSalvageDay = this.day;
        this.energy = Math.max(0, this.energy - 5);
        if (this.settings.cameraShake) this.shakeMag = Math.max(this.shakeMag, 3.2);
        this.spawnParticles(r.x, r.y, '#a98558', 12);
        this.audio.playChop();
        this.spawnDrop(this.px, this.py + 8, 'Madera', 2);
        this.spawnDrop(this.px, this.py - 8, Math.random() < 0.5 ? 'Tela de naufragio' : 'Cuerda', 1);
        if (Math.random() < 0.6) this.spawnDrop(this.px + 10, this.py, 'Mineral de hierro', 1);
        this.stats.resourcesGathered += 1;
        this.addFloat(r.x, r.y - 32, 'Restos rescatados del casco', '#f2c779');
        this.saveState();
        this.emitSnapshot();
        return;
      }

      if (r.kind === 'ruin_pillar') {
        this.showToast('Antiguas columnas cubiertas de musgo. Hay cristales cerca.');
        return;
      }

      const isRock =
        r.kind === 'rock' ||
        r.kind === 'flint_rock' ||
        r.kind === 'salt_rock' ||
        r.kind === 'iron_ore' ||
        r.kind === 'crystal_node' ||
        r.kind === 'radio_wreck';
      const basePower = isRock
        ? this.equipped === 'pico'
          ? 24 + this.gearLevels.pico * 14
          : this.equipped === 'hacha'
            ? 14 + this.gearLevels.hacha * 6
            : 8
        : this.equipped === 'hacha'
          ? 22 + this.gearLevels.hacha * 14
          : this.equipped === 'lanza'
            ? 13 + this.gearLevels.lanza * 5
            : 11;
      const harvestMult =
        (this.countItem('Guantes de tala') > 0 ? 1.28 : 1) *
        (this.countItem('Machete de hierro') > 0 ? 1.2 : 1) *
        (this.hasBuff('strength') ? 1.35 : 1);
      const power = Math.round(basePower * harvestMult);

      r.hp -= power;
      r.hitFlash = 0.16;
      r.shake = 0.18;
      this.energy = Math.max(0, this.energy - 1.6);
      this.hitstopTimer = 0.025;
      if (this.settings.cameraShake) this.shakeMag = Math.max(this.shakeMag, 3);

      const pColor =
        r.kind === 'crystal_node'
          ? '#6ee2ff'
          : r.kind === 'iron_ore'
            ? '#d49059'
            : isRock
              ? '#9aa0a3'
              : r.kind === 'carrot_patch'
                ? '#eb8428'
                : r.kind === 'bush_red'
                  ? '#c4493b'
                  : r.kind === 'bush_black'
                    ? '#47364d'
                    : r.kind === 'herb'
                      ? '#6ab578'
                      : '#a98558';
      this.spawnParticles(r.x, r.y, pColor, 8);
      if (r.kind === 'tree' || r.kind === 'palm' || r.kind === 'apple_tree' || r.kind === 'banana_tree' || r.kind === 'mangrove_tree') {
        this.spawnParticles(r.x, r.y - 24, '#5fa858', 5);
      } else if (r.kind === 'ash_tree') {
        this.spawnParticles(r.x, r.y - 20, '#ff8243', 5);
      }
      if (isRock) {
        this.spawnRing(r.x, r.y, r.radius + 18, r.kind === 'crystal_node' ? '#6ee2ff' : '#d6dfe3', 0.25, 2);
      }
      if (isRock) this.audio.playMine();
      else if (
        r.kind === 'bush_red' ||
        r.kind === 'bush_black' ||
        r.kind === 'herb' ||
        r.kind === 'carrot_patch' ||
        r.kind === 'mushroom_patch' ||
        r.kind === 'shell_pile'
      ) {
        this.audio.playRustle();
      } else {
        this.audio.playChop();
      }

      if (r.hp <= 0) this.onResourceHarvested(r);
      this.emitSnapshot();
    }
  }

  private damageCreature(c: Creature, dmg: number, textColor: string) {
    c.hp -= dmg;
    c.hitFlash = 0.2;
    const ang = Math.atan2(c.y - this.py, c.x - this.px);
    c.vx += Math.cos(ang) * 90;
    c.vy += Math.sin(ang) * 90;
    if (!c.aggressive) {
      c.state = 'flee';
      c.stateTimer = 2.6;
    } else {
      c.state = 'chase';
    }
    this.spawnParticles(c.x, c.y, c.kind === 'shadow' || c.kind === 'specter' ? '#6d5e87' : c.kind === 'golem' ? '#e88235' : '#d65a4f', 9);
    this.addFloat(c.x, c.y - c.radius - 6, `-${dmg}`, textColor);
    if (c.hp <= 0) this.onCreatureKilled(c);
  }

  private onCreatureKilled(c: Creature) {
    this.creatures = this.creatures.filter((cr) => cr.id !== c.id);
    this.stats.creaturesDefeated += 1;
    switch (c.kind) {
      case 'crab':
        this.spawnDrop(c.x, c.y, 'Cangrejo', 1);
        break;
      case 'rabbit':
        this.spawnDrop(c.x, c.y, 'Carne cruda', 1);
        this.spawnDrop(c.x, c.y, 'Piel', 1);
        break;
      case 'turtle':
        this.spawnDrop(c.x, c.y, 'Caparazón', 1);
        this.spawnDrop(c.x, c.y, 'Carne cruda', 1);
        break;
      case 'parrot':
        this.spawnDrop(c.x, c.y, 'Pluma', 3);
        break;
      case 'deer':
        this.spawnDrop(c.x, c.y, 'Carne cruda', 2);
        this.spawnDrop(c.x, c.y, 'Piel', 2);
        this.spawnDrop(c.x, c.y, 'Hueso', 1);
        break;
      case 'boar':
        this.spawnDrop(c.x, c.y, 'Carne cruda', 2);
        this.spawnDrop(c.x, c.y, 'Piel', 1);
        this.spawnDrop(c.x, c.y, 'Colmillo', 1);
        break;
      case 'wolf':
        this.spawnDrop(c.x, c.y, 'Piel', 2);
        this.spawnDrop(c.x, c.y, 'Colmillo', 2);
        this.spawnDrop(c.x, c.y, 'Hueso', 1);
        break;
      case 'snake':
        this.spawnDrop(c.x, c.y, 'Veneno', 1);
        this.spawnDrop(c.x, c.y, 'Hueso', 1);
        break;
      case 'spider':
        this.spawnDrop(c.x, c.y, 'Seda', 2);
        this.spawnDrop(c.x, c.y, 'Veneno', 1);
        break;
      case 'croc':
        this.spawnDrop(c.x, c.y, 'Carne cruda', 2);
        this.spawnDrop(c.x, c.y, 'Piel', 2);
        this.spawnDrop(c.x, c.y, 'Colmillo', 2);
        break;
      case 'golem':
        this.spawnDrop(c.x, c.y, 'Cristal volcánico', 3);
        this.spawnDrop(c.x, c.y, 'Vidrio volcánico', 2);
        this.spawnDrop(c.x, c.y, 'Mineral de hierro', 4);
        this.spawnDrop(c.x, c.y, 'Piedra', 4);
        this.spawnDrop(c.x, c.y, 'Reliquia antigua', 1);
        this.spawnRing(c.x, c.y, 130, '#ff8838', 0.75, 4);
        this.audio.playMissionComplete();
        break;
      case 'specter':
      case 'shadow':
        this.spawnDrop(c.x, c.y, 'Cristal volcánico', Math.random() < 0.45 ? 1 : 0 || 1);
        this.spawnDrop(c.x, c.y, 'Resina', 1);
        this.sanity = Math.min(100, this.sanity + 14);
        break;
    }
    this.addFloat(c.x, c.y - 16, `${c.name} vencido`, '#f3d4b8');
  }

  private onResourceHarvested(r: ResourceNode) {
    this.stats.resourcesGathered += 1;
    r.respawnTimer = r.kind === 'crate' || r.kind === 'radio_wreck' ? 999999 : 135;
    r.hp = 0;

    switch (r.kind) {
      case 'tree':
        this.spawnDrop(r.x, r.y, 'Madera', 2);
        this.spawnDrop(r.x, r.y, 'Madera de roble', 1);
        this.spawnDrop(r.x, r.y, 'Tronco', 1);
        if (Math.random() < 0.72) this.spawnDrop(r.x, r.y, 'Resina', 1);
        if (Math.random() < 0.35) this.spawnDrop(r.x, r.y, 'Miel silvestre', 1);
        break;
      case 'mangrove_tree':
        this.spawnDrop(r.x, r.y, 'Madera', 2);
        this.spawnDrop(r.x, r.y, 'Madera de manglar', 2);
        this.spawnDrop(r.x, r.y, 'Tronco', 1);
        if (Math.random() < 0.65) this.spawnDrop(r.x, r.y, 'Resina', 1);
        break;
      case 'ash_tree':
        this.spawnDrop(r.x, r.y, 'Madera de ceniza', 2);
        this.spawnDrop(r.x, r.y, 'Madera seca', 1);
        if (Math.random() < 0.5) this.spawnDrop(r.x, r.y, 'Carbón vegetal', 1);
        break;
      case 'apple_tree':
        this.spawnDrop(r.x, r.y, 'Manzana', 2);
        this.spawnDrop(r.x, r.y, 'Madera de roble', 1);
        this.spawnDrop(r.x, r.y, 'Madera', 1);
        if (Math.random() < 0.3) this.spawnDrop(r.x, r.y, 'Miel silvestre', 1);
        break;
      case 'banana_tree':
        this.spawnDrop(r.x, r.y, 'Plátano', 3);
        this.spawnDrop(r.x, r.y, 'Fibra', 2);
        break;
      case 'palm':
        this.spawnDrop(r.x, r.y, 'Madera de palma', 2);
        this.spawnDrop(r.x, r.y, 'Madera', 1);
        this.spawnDrop(r.x, r.y, 'Fibra', 2);
        this.spawnDrop(r.x, r.y, 'Coco', 1);
        break;
      case 'driftwood':
        this.spawnDrop(r.x, r.y, 'Madera seca', 2);
        this.spawnDrop(r.x, r.y, 'Fibra', 1);
        break;
      case 'rock':
        this.spawnDrop(r.x, r.y, 'Piedra', 2);
        if (Math.random() < 0.55) this.spawnDrop(r.x, r.y, 'Piedra afilada', 1);
        break;
      case 'salt_rock':
        this.spawnDrop(r.x, r.y, 'Sal marina', 2);
        this.spawnDrop(r.x, r.y, 'Piedra', 1);
        break;
      case 'flint_rock':
        this.spawnDrop(r.x, r.y, 'Pedernal', 1);
        this.spawnDrop(r.x, r.y, 'Piedra afilada', 1);
        this.spawnDrop(r.x, r.y, 'Piedra', 1);
        break;
      case 'iron_ore':
        this.spawnDrop(r.x, r.y, 'Mineral de hierro', 2);
        this.spawnDrop(r.x, r.y, 'Piedra', 1);
        break;
      case 'crystal_node':
        this.spawnDrop(r.x, r.y, 'Cristal volcánico', 2);
        if (Math.random() < 0.55) this.spawnDrop(r.x, r.y, 'Vidrio volcánico', 1);
        if (Math.random() < 0.45) this.spawnDrop(r.x, r.y, 'Mineral de hierro', 1);
        break;
      case 'bush_red':
        this.spawnDrop(r.x, r.y, 'Bayas rojas', 2);
        this.spawnDrop(r.x, r.y, 'Fibra', 1);
        break;
      case 'bush_black':
        this.spawnDrop(r.x, r.y, 'Bayas negras', 2);
        this.spawnDrop(r.x, r.y, 'Fibra', 1);
        break;
      case 'herb':
        this.spawnDrop(r.x, r.y, 'Hierbas medicinales', 2);
        break;
      case 'carrot_patch':
        this.spawnDrop(r.x, r.y, 'Zanahoria', 3);
        break;
      case 'shell_pile':
        this.spawnDrop(r.x, r.y, 'Almeja', 2);
        if (Math.random() < 0.55) this.spawnDrop(r.x, r.y, 'Sal marina', 1);
        break;
      case 'mushroom_patch':
        this.spawnDrop(r.x, r.y, 'Seta silvestre', 2);
        if (Math.random() < 0.35) this.spawnDrop(r.x, r.y, 'Hierbas medicinales', 1);
        break;
      case 'barrel':
        this.spawnDrop(r.x, r.y, 'Agua dulce', 1);
        this.spawnDrop(r.x, r.y, Math.random() < 0.5 ? 'Cuerda' : 'Resina', 1);
        if (Math.random() < 0.55) this.spawnDrop(r.x, r.y, 'Tela de naufragio', 1);
        break;
      case 'crate':
        this.spawnDrop(r.x, r.y, 'Tela de naufragio', 2);
        this.spawnDrop(r.x, r.y, 'Cuerda', 1);
        if (Math.random() < 0.65) this.spawnDrop(r.x, r.y, 'Agua dulce', 1);
        if (Math.random() < 0.45) this.spawnDrop(r.x, r.y, 'Madera seca', 1);
        if (Math.random() < 0.35) this.spawnDrop(r.x, r.y, 'Mineral de hierro', 1);
        if (Math.random() < 0.25) this.spawnDrop(r.x, r.y, 'Reliquia antigua', 1);
        break;
      case 'radio_wreck':
        if (this.radioWreckGiven === 0) this.spawnDrop(r.x, r.y, 'Radio averiada', 1);
        else if (this.radioWreckGiven === 1) this.spawnDrop(r.x, r.y, 'Bobina de cobre', 1);
        else this.spawnDrop(r.x, r.y, 'Batería marina', 1);
        this.radioWreckGiven += 1;
        this.spawnDrop(r.x, r.y, 'Resina', 1);
        break;
    }
    this.saveState();
  }

  private collectDrop(drop: GroundDrop) {
    const added = this.addItem(drop.name, drop.quantity, drop.unitWeightKg, drop.category, drop.condition);
    if (!added) {
      this.showToast(`Mochila llena (${this.currentWeightKg()}/${this.maxWeightKg()} kg). Usa un Cofre o mejora la Mochila.`);
      return;
    }
    this.groundDrops = this.groundDrops.filter((d) => d.id !== drop.id);
    this.addFloat(drop.x, drop.y - 16, `+${drop.quantity} ${drop.name}`, '#e8dfce');
    this.audio.playPickup();
    this.emitSnapshot();
  }

  private collectDeathBag(bag: DeathBag) {
    let count = 0;
    for (const item of bag.items) {
      this.addItem(item.name, item.quantity, item.unitWeightKg, item.category, item.condition, true);
      count += item.quantity;
    }
    this.deathBags = this.deathBags.filter((b) => b.id !== bag.id);
    this.spawnParticles(bag.x, bag.y, '#ffd275', 22);
    this.addFloat(bag.x, bag.y - 26, `¡Recuperaste ${count} objetos!`, '#ffe59c');
    this.showToast(`Recuperaste todo tu equipo (${count} objetos)`);
    this.audio.playMissionComplete();
    this.saveState();
    this.emitSnapshot();
  }

  private advanceEscapeSite(site: EscapeSite) {
    const stages = ESCAPE_STAGE_COSTS[site.id];
    const next = stages[site.stage];
    if (!next) return;

    for (const req of next.req) {
      if (this.countItem(req.name) < req.quantity) {
        const missing = next.req.map((r) => `${r.quantity} ${r.name}`).join(' + ');
        this.showToast(`${site.label}: necesitas ${missing}`);
        return;
      }
    }

    for (const req of next.req) {
      this.consumeInventoryItem(req.name, req.quantity);
    }
    site.stage += 1;
    this.spawnParticles(site.x, site.y, '#f2b857', 22);
    if (this.settings.cameraShake) this.shakeMag = Math.max(this.shakeMag, 6);
    this.audio.playCraft();

    if (site.stage >= site.maxStage) {
      this.status = 'escaped';
      this.escapedBy = site.id;
      this.audio.playVictory();
      this.clearSave();
      if (site.id === 'balsa') {
        this.endTitle = 'Zarpaste de Isla Cuervo';
        this.endSummary = `En el día ${this.day}, tu balsa cruzó la rompiente hacia el océano abierto.`;
      } else if (site.id === 'baliza') {
        this.endTitle = 'Señal divisada en el acantilado';
        this.endSummary = `La columna de fuego y humo de tu baliza atrajo a un carguero en el día ${this.day}.`;
      } else {
        this.endTitle = 'Rescate confirmado por radio';
        this.endSummary = `En el día ${this.day}, tu señal SOS llegó al guardacostas antes de la tormenta.`;
      }
    } else {
      this.addFloat(site.x, site.y - 42, `${site.label} (${site.stage}/${site.maxStage})`, '#f2c779');
      this.showToast(`Avanzaste ${site.label}: ${next.name}`);
      this.saveState();
    }
    this.emitSnapshot();
  }

  private findNearestTarget(maxDist: number): ActionTarget | null {
    let best: ActionTarget | null = null;
    let bestScore = maxDist;

    for (const bag of this.deathBags) {
      const d = Math.hypot(bag.x - this.px, bag.y - this.py);
      if (d < Math.min(bestScore, 76)) {
        bestScore = d;
        best = {
          type: 'death_bag',
          id: bag.id,
          label: `Recuperar tus cosas (${bag.items.length})`,
          x: bag.x,
          y: bag.y,
          dist: d,
        };
      }
    }

    for (const v of this.villagers) {
      const d = Math.hypot(v.x - this.px, v.y - this.py);
      if (d < Math.min(bestScore, 68)) {
        bestScore = d;
        best = {
          type: 'villager',
          id: v.id,
          label: v.rescued ? `Hablar con ${v.name}` : `Rescatar a ${v.name}`,
          x: v.x,
          y: v.y,
          dist: d,
        };
      }
    }

    for (const s of this.escapeSites) {
      const d = Math.hypot(s.x - this.px, s.y - this.py) - s.radius;
      if (d < bestScore) {
        const nextStage = ESCAPE_STAGE_COSTS[s.id][s.stage];
        bestScore = d;
        best = {
          type: 'escape',
          id: s.id,
          label: nextStage ? `${s.label}: ${nextStage.name}` : s.label,
          x: s.x,
          y: s.y,
          dist: d,
        };
      }
    }

    for (const dItem of this.groundDrops) {
      if ((this.dropCooldowns.get(dItem.id) ?? 0) > 0) continue;
      const d = Math.hypot(dItem.x - this.px, dItem.y - this.py);
      if (d < Math.min(bestScore, 58)) {
        bestScore = d;
        best = {
          type: 'drop',
          id: dItem.id,
          label: `Recoger ${dItem.name}`,
          x: dItem.x,
          y: dItem.y,
          dist: d,
        };
      }
    }

    for (const st of this.structures) {
      const d = Math.hypot(st.x - this.px, st.y - this.py) - st.radius;
      if (d < Math.min(bestScore, 64)) {
        bestScore = d;
        const label =
          st.kind === 'campfire'
            ? 'Avivar fogata'
            : st.kind === 'chest'
              ? `Abrir ${st.label || 'cofre'}`
              : st.kind === 'garden'
                ? st.gardenReady
                  ? 'Cosechar huerto'
                  : 'Ver huerto'
                : st.kind === 'chair'
                  ? 'Sentarse'
                  : st.kind === 'bench'
                    ? 'Sentarse en banco'
                    : st.kind === 'bed'
                      ? 'Acostarse en cama'
                      : st.kind === 'table'
                        ? 'Comer en mesa'
                        : st.kind === 'lamp'
                          ? 'Farol'
                          : st.kind === 'rug'
                            ? 'Alfombra'
                            : st.kind === 'house' || st.kind === 'big_house'
                              ? 'Descansar en casa'
                              : st.kind === 'trap'
                                ? st.trapCaught
                                  ? 'Recoger presa'
                                  : 'Revisar trampa'
                                : 'Dormir en refugio';
        best = { type: st.kind, id: st.id, label, x: st.x, y: st.y, dist: d };
      }
    }

    for (const c of this.creatures) {
      const d = Math.hypot(c.x - this.px, c.y - this.py) - c.radius;
      if (d < bestScore) {
        bestScore = d;
        best = { type: 'creature', id: c.id, label: `Atacar ${c.name}`, x: c.x, y: c.y, dist: d };
      }
    }

    for (const r of this.resources) {
      if (r.respawnTimer > 0) continue;
      const d = Math.hypot(r.x - this.px, r.y - this.py) - r.radius;
      if (d < bestScore) {
        bestScore = d;
        const label =
          r.kind === 'spring'
            ? 'Beber agua dulce'
            : r.kind === 'tree'
              ? 'Talar roble'
              : r.kind === 'mangrove_tree'
                ? 'Talar manglar'
                : r.kind === 'ash_tree'
                  ? 'Talar árbol de ceniza'
                  : r.kind === 'apple_tree'
                    ? 'Talar manzano'
                    : r.kind === 'banana_tree'
                      ? 'Cortar platanero'
                      : r.kind === 'palm'
                        ? 'Talar palmera'
                        : r.kind === 'driftwood'
                          ? 'Recoger madera seca'
                          : r.kind === 'rock'
                            ? 'Picar roca'
                            : r.kind === 'salt_rock'
                              ? 'Extraer sal marina'
                              : r.kind === 'flint_rock'
                                ? 'Extraer pedernal'
                                : r.kind === 'iron_ore'
                                  ? 'Minar hierro'
                                  : r.kind === 'crystal_node'
                                    ? 'Picar cristal volcánico'
                                    : r.kind === 'crate'
                                      ? 'Abrir caja'
                                      : r.kind === 'radio_wreck'
                                        ? 'Desmontar radio'
                                        : r.kind === 'herb'
                                          ? 'Recolectar hierbas'
                                          : r.kind === 'carrot_patch'
                                            ? 'Cosechar zanahorias'
                                            : r.kind === 'ruin_pillar'
                                              ? 'Pilar antiguo'
                                              : r.kind === 'ship_wreck'
                                                ? this.shipSalvageDay < this.day
                                                  ? 'Registrar naufragio'
                                                  : 'Casco registrado'
                                                : r.kind === 'fishing_spot'
                                                  ? 'Pescar'
                                                  : r.kind === 'shell_pile'
                                                    ? 'Recoger almejas'
                                                    : r.kind === 'mushroom_patch'
                                                      ? 'Recolectar setas'
                                                      : r.kind === 'barrel'
                                                        ? 'Abrir barril'
                                                        : 'Cosechar bayas';
        best = { type: 'resource', id: r.id, label, x: r.x, y: r.y, dist: d };
      }
    }

    return best;
  }

  private findNearestRemovableStructure(maxDist: number): WorldStructure | null {
    let best: WorldStructure | null = null;
    let bestD = maxDist;
    for (const st of this.structures) {
      const d = Math.hypot(st.x - this.px, st.y - this.py) - st.radius;
      if (d < bestD) {
        bestD = d;
        best = st;
      }
    }
    return best;
  }

  private checkDeath() {
    if (this.health > 0 || this.status !== 'playing') return;
    // Drop EVERYTHING into a glowing recoverable DeathBag — NEVER delete save or lose items!
    const z = zoneAt(this.px, this.py);
    if (this.inventory.length > 0) {
      this.deathBags.push({
        id: this.nextId('bag'),
        x: this.px,
        y: this.py,
        day: this.day,
        zone: z,
        items: this.inventory.map((i) => ({ ...i })),
      });
      this.inventory = [];
    }
    this.openChestId = null;
    this.status = 'dead';
    this.endTitle = 'Caíste en la isla';
    this.endSummary =
      this.deathBags.length > 0
        ? `Tus cosas quedaron en ${z}. Reaparece y sigue el haz dorado para recuperarlas.`
        : `Sobreviviste hasta el día ${this.day}. Puedes reaparecer en tu campamento.`;
    this.audio.playHurt();
    this.saveState();
  }

  private isNight(): boolean {
    const h = this.minutes / 60;
    return h >= 20 || h < 5.75;
  }

  private computeMissionProgress(): MissionProgress[] {
    const rescuedCount = this.villagers.filter((v) => v.rescued).length;
    const valueById: Record<string, number> = {
      m_gather_5: this.stats.resourcesGathered,
      m_craft_3: this.stats.itemsCrafted,
      m_chest_1: this.stats.chestsBuilt,
      m_backpack_1: this.backpackLevel,
      m_hunt_3: this.stats.creaturesDefeated,
      m_house_1: this.stats.housesBuilt,
      m_villager_1: rescuedCount,
      m_upgrade_2: this.stats.upgradesMade,
      m_armor_1: this.armorTier,
      m_explore_5: this.visitedZones.length,
      m_hunt_10: this.stats.creaturesDefeated,
      m_village_3: rescuedCount,
      m_gather_30: this.stats.resourcesGathered,
      m_furniture_2: this.stats.furnitureBuilt,
      m_elixir_2: this.stats.elixirsUsed,
      m_craft_12: this.stats.itemsCrafted,
    };
    return MISSIONS.map((m) => {
      const current = valueById[m.id] ?? 0;
      const completed = current >= m.goal;
      return {
        id: m.id,
        title: m.title,
        description: m.description,
        category: m.category,
        current: Math.min(current, m.goal),
        goal: m.goal,
        completed,
        claimed: this.claimedMissions.includes(m.id),
        rewardText: m.rewardText,
      };
    });
  }

  // ===== MAIN UPDATE LOOP =====

  private update(dt: number) {
    this.elapsed += dt;

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toast = null;
    }

    if (this.status !== 'playing') return;

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    // Track visited zones for exploration mission
    const curZone = zoneAt(this.px, this.py);
    if (!this.visitedZones.includes(curZone)) {
      this.visitedZones.push(curZone);
      this.stats.zonesVisited = this.visitedZones.length;
      this.showToast(`Zona descubierta: ${curZone}`);
    }

    // Clocks, weather & tides
    this.minutes += dt * 2.4;
    if (this.minutes >= 24 * 60) {
      this.minutes -= 24 * 60;
      this.day += 1;
      this.showToast(`Amanece el Día ${this.day}`);
    }
    this.tide = Math.sin((this.minutes / (24 * 60)) * Math.PI * 2) > 0.15 ? 'Marea alta' : 'Marea baja';

    this.weatherTimer -= dt;
    if (this.weatherTimer <= 0) {
      const roll = Math.random();
      this.weather = roll < 0.5 ? 'Soleado' : roll < 0.74 ? 'Lluvia tropical' : roll < 0.9 ? 'Niebla' : 'Tormenta';
      this.weatherTimer = 65 + Math.random() * 55;
      this.syncAmbienceNow();
      this.showToast(`Clima: ${this.weather}`);
    }

    if (this.weather === 'Tormenta') {
      this.nextLightning -= dt;
      if (this.nextLightning <= 0) {
        this.lightningAlpha = 0.55;
        this.audio.playThunder();
        this.nextLightning = 10 + Math.random() * 14;
      }
    }
    this.lightningAlpha = Math.max(0, this.lightningAlpha - dt * 1.45);

    // Cooldowns & timers
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.swingTimer = Math.max(0, this.swingTimer - dt);
    this.eatTimer = Math.max(0, this.eatTimer - dt);
    this.hurtFlash = Math.max(0, this.hurtFlash - dt);
    this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    this.shakeMag = Math.max(0, this.shakeMag - dt * 18);

    // Occasional distant coastal seabird calls in daylight
    this.nextBirdTimer -= dt;
    if (this.nextBirdTimer <= 0) {
      if (!this.isNight() && this.weather !== 'Tormenta') this.audio.playBird();
      this.nextBirdTimer = 18 + Math.random() * 24;
    }

    // Throttle ambience Web Audio updates to 3 Hz (huge CPU savings on TV!)
    this.ambienceAccum += dt;
    if (this.ambienceAccum >= 0.35) {
      this.ambienceAccum = 0;
      this.syncAmbienceNow();
    }

    // Player movement (camera-relative in 1P/3P character POV, world-aligned in overhead)
    const kb = this.settings.keyBindings;
    const isCharacterPov = this.settings.cameraMode !== 'overhead';
    let mx = this.touchMoveX;
    let my = this.touchMoveY;
    if (this.keys.has(kb.moveUp) || this.keys.has('ArrowUp')) my -= 1;
    if (this.keys.has(kb.moveDown) || this.keys.has('ArrowDown')) my += 1;
    if (isCharacterPov) {
      if (this.keys.has(kb.moveLeft)) mx -= 1;
      if (this.keys.has(kb.moveRight)) mx += 1;
      // Arrow left/right turn the view smoothly in first/third person (great for PC & TV remote!)
      const turnRate = 2.1 * dt * (this.settings.lookSensitivity || 1);
      if (this.keys.has('ArrowLeft')) this.pFacing -= turnRate;
      if (this.keys.has('ArrowRight')) this.pFacing += turnRate;
    } else {
      if (this.keys.has(kb.moveLeft) || this.keys.has('ArrowLeft')) mx -= 1;
      if (this.keys.has(kb.moveRight) || this.keys.has('ArrowRight')) mx += 1;
    }

    let padSprint = false;
    const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads.find((g) => g && g.connected) ?? null;
    if (pad) {
      const ax = pad.axes[0] ?? 0;
      const ay = pad.axes[1] ?? 0;
      if (Math.hypot(ax, ay) > 0.22) {
        mx += ax;
        my += ay;
      }
      // Right stick camera look in character POV
      if (isCharacterPov) {
        const rx = pad.axes[2] ?? 0;
        const ry = pad.axes[3] ?? 0;
        if (Math.abs(rx) > 0.2) this.pFacing += rx * 2.4 * dt * (this.settings.lookSensitivity || 1);
        if (Math.abs(ry) > 0.2) this.camPitch = Math.max(-0.62, Math.min(0.58, this.camPitch - ry * 1.4 * dt));
      }
      if (pad.buttons[12]?.pressed) my -= 1;
      if (pad.buttons[13]?.pressed) my += 1;
      if (pad.buttons[14]?.pressed) {
        if (isCharacterPov) this.pFacing -= 2.1 * dt;
        else mx -= 1;
      }
      if (pad.buttons[15]?.pressed) {
        if (isCharacterPov) this.pFacing += 2.1 * dt;
        else mx += 1;
      }
      if (pad.buttons[6]?.pressed || pad.buttons[7]?.pressed) padSprint = true;

      const pressedNow = (idx: number) => Boolean(pad.buttons[idx]?.pressed);
      const justPressed = (idx: number) => pressedNow(idx) && !this.gamepadButtonsPrev[idx];

      if (justPressed(0)) this.triggerAction();
      if (justPressed(1)) this.triggerDash();
      if (justPressed(2)) this.quickUseFoodOrMed();
      if (justPressed(3)) this.cycleCameraMode();
      if (justPressed(9)) this.setPaused(true);
      if (justPressed(4) || justPressed(5)) {
        const order: EquippedTool[] = ['mano', 'hacha', 'pico', 'lanza', 'arco', 'antorcha'];
        const curIdx = order.indexOf(this.equipped);
        const dir = justPressed(5) ? 1 : -1;
        for (let step = 1; step <= order.length; step++) {
          const next = order[(curIdx + dir * step + order.length) % order.length];
          const owned =
            next === 'mano' ||
            (next === 'hacha' && this.countItem('Hacha primitiva') > 0) ||
            (next === 'pico' && this.countItem('Pico de hueso') > 0) ||
            (next === 'lanza' && this.countItem('Lanza') > 0) ||
            (next === 'arco' && this.countItem('Arco de caza') > 0) ||
            (next === 'antorcha' && this.countItem('Antorcha') > 0);
          if (owned) {
            this.equipTool(next);
            break;
          }
        }
      }
      this.gamepadButtonsPrev = pad.buttons.map((b) => Boolean(b?.pressed));
    }

    const mag = Math.hypot(mx, my);
    const sprinting =
      (this.keys.has(kb.sprint) || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchSprint || padSprint) &&
      this.energy > 5 &&
      mag > 0.1;

    if (this.dashTimer > 0) {
      if (this.playerPosture !== 'stand') this.standUp();
      this.dashTimer = Math.max(0, this.dashTimer - dt);
      const dashSpeed = 435;
      this.movePlayerWithCollisions(this.dashDirX * dashSpeed * dt, this.dashDirY * dashSpeed * dt);
      this.pSpeedCur = dashSpeed;
    } else if (mag > 0.05) {
      if (this.playerPosture !== 'stand') this.standUp();
      const inX = mx / Math.max(1, mag);
      const inY = my / Math.max(1, mag);
      let nx = inX;
      let ny = inY;
      if (isCharacterPov) {
        // Forward = -inY along pFacing; Strafe right = inX perpendicular to pFacing
        const forward = -inY;
        const strafe = inX;
        const cosF = Math.cos(this.pFacing);
        const sinF = Math.sin(this.pFacing);
        nx = cosF * forward - sinF * strafe;
        ny = sinF * forward + cosF * strafe;
      }
      const overweight = this.currentWeightKg() > this.maxWeightKg() ? 0.7 : 1;
      const speedMult =
        (this.countItem('Botas de explorador') > 0 ? 1.22 : 1) *
        (this.hasBuff('speed') ? 1.35 : 1);
      const baseSpeed = (sprinting ? 260 : 185) * overweight * speedMult;
      this.movePlayerWithCollisions(nx * baseSpeed * dt, ny * baseSpeed * dt);
      if (!isCharacterPov) {
        this.pFacing = Math.atan2(ny, nx);
      }
      this.pWalkCycle += dt * (sprinting ? 14 : 9.5);
      this.pSpeedCur = baseSpeed;
      if (sprinting) this.energy = Math.max(0, this.energy - dt * 7);

      // Subtle step dust puffs on higher visual modes
      if (this.settings.showParticles) {
        this.dustAccum += dt;
        if (this.dustAccum >= (sprinting ? 0.14 : 0.28)) {
          this.dustAccum = 0;
          const dustCol = curZone === 'Playa' ? '#d8c298' : curZone === 'Volcán' ? '#5e5652' : '#9c8c72';
          this.spawnParticles(this.px, this.py + 10, dustCol, sprinting ? 2 : 1);
        }
      }

      this.footprintAccum += dt;
      if (this.footprintAccum >= (sprinting ? 0.22 : 0.34)) {
        this.footprintAccum = 0;
        if (this.settings.quality !== 'tv_low') {
          const side = Math.sin(this.pWalkCycle) >= 0 ? 4 : -4;
          const pxFoot = this.px - Math.sin(this.pFacing) * side;
          const pyFoot = this.py + 8 + Math.cos(this.pFacing) * side * 0.4;
          this.footprints.push({ x: pxFoot, y: pyFoot, angle: this.pFacing, life: 4 });
          if (this.footprints.length > 26) this.footprints.shift();
        }
        this.audio.playFootstep(curZone, sprinting);
      }
    } else {
      this.pSpeedCur = 0;
    }

    // Floating sleepy Zzz while lying in bed
    if (this.playerPosture === 'lie') {
      this.zzzAccum -= dt;
      if (this.zzzAccum <= 0) {
        this.zzzAccum = 1.5;
        this.addFloat(this.px + 10, this.py - 18, 'Zzz', '#bcd6f0');
      }
    }

    for (let i = this.footprints.length - 1; i >= 0; i--) {
      this.footprints[i].life -= dt;
      if (this.footprints[i].life <= 0) this.footprints.splice(i, 1);
    }

    // Scarf follow trail
    if (this.scarfTrail.length > 0) {
      this.scarfTrail[0].x = this.px - Math.cos(this.pFacing) * 7;
      this.scarfTrail[0].y = this.py - (this.playerPosture === 'sit' ? 11 : this.playerPosture === 'lie' ? 6 : 16);
      for (let i = 1; i < this.scarfTrail.length; i++) {
        const prev = this.scarfTrail[i - 1];
        const cur = this.scarfTrail[i];
        cur.x += (prev.x - cur.x) * Math.min(1, dt * 16) + Math.sin(this.elapsed * 5 + i) * 0.25;
        cur.y += (prev.y - cur.y) * Math.min(1, dt * 16);
      }
    }

    // Survival vitals decay + cozy home comfort bonuses
    const nearFire = this.isNearActiveCampfire(145);
    const nearHouse = this.isNearStructure('house', 140) || this.isNearStructure('big_house', 160);
    const nearLamp = this.isNearStructure('lamp', 175);
    const nearRug = this.isNearStructure('rug', 95);
    const nearShelter = nearHouse || this.isNearStructure('shelter', 115);
    const comfortBonus = (nearRug ? 0.5 : 0) + (nearLamp ? 0.4 : 0) + (this.playerPosture === 'sit' ? 1.8 : this.playerPosture === 'lie' ? 3.2 : 0);
    const night = this.isNight();
    const coldWet = this.weather === 'Tormenta' || this.weather === 'Lluvia tropical' || night;

    this.hunger = Math.max(0, this.hunger - dt * 0.22);
    this.thirst = Math.max(0, this.thirst - dt * 0.3);
    if (mag < 0.05) {
      this.energy = Math.min(100, this.energy + dt * ((nearFire || nearHouse ? 3.2 : 1.5) + comfortBonus * 2.2));
    }

    if (this.playerPosture === 'lie') {
      this.health = Math.min(100, this.health + dt * 1.4);
      this.sanity = Math.min(100, this.sanity + dt * 2.2);
    } else if (this.playerPosture === 'sit') {
      this.health = Math.min(100, this.health + dt * 0.35);
      this.sanity = Math.min(100, this.sanity + dt * 1.5);
    }

    // Active buffs tick
    for (let i = this.activeBuffs.length - 1; i >= 0; i--) {
      this.activeBuffs[i].remaining -= dt;
      if (this.activeBuffs[i].remaining <= 0) {
        this.activeBuffs.splice(i, 1);
      }
    }
    if (this.hasBuff('regen') && this.health > 0 && this.health < 100) {
      this.health = Math.min(100, this.health + dt * 1.8);
    }
    if (this.countItem('Collar de conchas') > 0) {
      this.sanity = Math.min(100, this.sanity + dt * 0.25);
    }

    const coldProtected =
      nearFire ||
      nearShelter ||
      nearLamp ||
      this.armorTier >= 1 ||
      this.countItem('Capa de piel') > 0 ||
      this.hasBuff('cold_resist');

    if (coldProtected) {
      this.temperature = 'Óptima';
      if (nearFire || nearHouse || nearLamp || nearRug) this.sanity = Math.min(100, this.sanity + dt * 0.75);
      if (nearHouse && this.health < 100) this.health = Math.min(100, this.health + dt * 0.5);
    } else if (coldWet && this.equipped !== 'antorcha' && this.countItem('Linterna') <= 0) {
      this.temperature = 'Hipotermia';
      this.sanity = Math.max(0, this.sanity - dt * (night ? 0.75 : 0.32));
      this.health = Math.max(0, this.health - dt * 0.22);
    } else if (this.weather === 'Soleado' && this.minutes > 12 * 60 && this.minutes < 16 * 60) {
      this.temperature = 'Golpe de calor';
      this.thirst = Math.max(0, this.thirst - dt * 0.2);
    } else {
      this.temperature = 'Óptima';
    }

    if (this.hunger <= 0) this.health = Math.max(0, this.health - dt * 1.0);
    if (this.thirst <= 0) this.health = Math.max(0, this.health - dt * 1.25);

    // Inventory spoilage
    for (const item of this.inventory) {
      if (item.spoilSeconds !== undefined && item.condition !== 'Podrido') {
        item.spoilSeconds -= dt;
        if (item.spoilSeconds <= 0) {
          item.condition = 'Podrido';
          this.showToast(`${item.name} se ha echado a perder`);
        }
      }
    }

    // Structures update (campfire, traps, gardens, pop-in animation)
    for (const st of this.structures) {
      if (st.placePop && st.placePop > 0) {
        st.placePop = Math.max(0, st.placePop - dt * 3.8);
      }
      if (st.kind === 'campfire' && st.fuel > 0) {
        st.fuel = Math.max(0, st.fuel - dt * (this.weather === 'Tormenta' ? 0.85 : 0.28));
        if (this.settings.showParticles && Math.random() < dt * 4.5) {
          this.spawnParticles(st.x + (Math.random() - 0.5) * 10, st.y - 6, '#f7b952', 1);
        }
      } else if (st.kind === 'trap' && !st.trapCaught) {
        st.trapTimer = (st.trapTimer ?? 28) - dt;
        if (st.trapTimer <= 0) {
          st.trapCaught = true;
          this.addFloat(st.x, st.y - 24, '¡Trampa llena!', '#f2c779');
          this.audio.playPickup();
        }
      } else if (st.kind === 'garden' && !st.gardenReady) {
        st.gardenTimer = (st.gardenTimer ?? 35) - dt;
        if (st.gardenTimer <= 0) {
          st.gardenReady = true;
          this.addFloat(st.x, st.y - 24, '¡Huerto listo!', '#8fd19e');
        }
      }
    }

    // Respawning resource nodes
    for (const r of this.resources) {
      if (r.hitFlash > 0) r.hitFlash = Math.max(0, r.hitFlash - dt);
      if (r.shake > 0) r.shake = Math.max(0, r.shake - dt);
      if (r.respawnTimer > 0 && r.respawnTimer < 50000) {
        r.respawnTimer -= dt;
        if (r.respawnTimer <= 0) r.hp = r.maxHp;
      }
    }

    // Ground drops physics + auto-pickup
    for (const [id, t] of this.dropCooldowns) {
      if (t - dt <= 0) this.dropCooldowns.delete(id);
      else this.dropCooldowns.set(id, t - dt);
    }
    for (let i = this.groundDrops.length - 1; i >= 0; i--) {
      const d = this.groundDrops[i];
      d.bobPhase += dt * 4;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vx *= Math.pow(0.05, dt);
      d.vy *= Math.pow(0.05, dt);

      const dx = this.px - d.x;
      const dy = this.py - d.y;
      const dist = Math.hypot(dx, dy);
      const ready = (this.dropCooldowns.get(d.id) ?? 0) <= 0;
      const canFit = this.currentWeightKg() + d.unitWeightKg * d.quantity <= this.maxWeightKg() + 0.001;

      if (ready && canFit && dist < 88 && dist > 1) {
        const pull = (1 - dist / 88) * 320 + 140;
        d.x += (dx / dist) * pull * dt;
        d.y += (dy / dist) * pull * dt;
      }

      if (ready && dist < 38) {
        const added = this.addItem(d.name, d.quantity, d.unitWeightKg, d.category, d.condition);
        if (added) {
          const sparkCol =
            d.category === 'Comida y agua'
              ? '#f2be6b'
              : d.category === 'Medicina'
                ? '#7ce69a'
                : d.category === 'Armaduras'
                  ? '#b8d7f5'
                  : '#f2e8cf';
          this.spawnRing(d.x, d.y + 2, 26, sparkCol, 0.3, 1.8);
          this.spawnParticles(d.x, d.y - 4, sparkCol, 6);
          this.addFloat(d.x, d.y - 16, `+${d.quantity} ${d.name}`, '#e8dfce');
          this.audio.playPickup();
          this.groundDrops.splice(i, 1);
        }
      }
    }

    // Projectiles update
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life -= dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      let hit = false;
      for (const c of this.creatures) {
        if (Math.hypot(c.x - pr.x, c.y - pr.y) < c.radius + 10) {
          this.damageCreature(c, pr.damage, '#ffe29e');
          hit = true;
          break;
        }
      }
      if (hit || pr.life <= 0) this.projectiles.splice(i, 1);
    }

    // Nocturnal shadow & specter predator spawning
    const hasRawMeat = this.countItem('Carne cruda') > 0;
    if (night) {
      this.shadowSpawnTimer -= dt * (hasRawMeat ? 1.7 : 1);
      if (this.shadowSpawnTimer <= 0) {
        this.shadowSpawnTimer = 30 + Math.random() * 14;
        const activeShadows = this.creatures.filter((c) => c.kind === 'shadow' || c.kind === 'specter').length;
        if (activeShadows < 3) {
          const ang = Math.random() * Math.PI * 2;
          const sx = Math.max(200, Math.min(WORLD_W - 200, this.px + Math.cos(ang) * 420));
          const sy = Math.max(200, Math.min(WORLD_H - 200, this.py + Math.sin(ang) * 420));
          const isSpecter = Math.random() < 0.45;
          this.creatures.push({
            id: this.nextId(isSpecter ? 'sp' : 'sh'),
            kind: isSpecter ? 'specter' : 'shadow',
            name: isSpecter ? 'Espectro antiguo' : 'Acechador nocturno',
            x: sx,
            y: sy,
            homeX: sx,
            homeY: sy,
            vx: 0,
            vy: 0,
            radius: isSpecter ? 19 : 17,
            hp: isSpecter ? 68 : 48,
            maxHp: isSpecter ? 68 : 48,
            damage: isSpecter ? 20 : 16,
            speed: isSpecter ? 124 : 132,
            aggressive: true,
            state: 'chase',
            stateTimer: 4,
            hitFlash: 0,
            facing: 0,
          });
          this.showToast('Algo acecha en la oscuridad... usa luz o arco');
        }
      }
    }

    this.updateVillagers(dt);
    this.updateCreatures(dt, hasRawMeat);

    // Particles, rings, smoke, flares, rain splashes & volcanic embers
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      if (p.gravity) p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    for (let i = this.vfxRings.length - 1; i >= 0; i--) {
      const rg = this.vfxRings[i];
      rg.life -= dt;
      if (rg.life <= 0) {
        this.vfxRings.splice(i, 1);
        continue;
      }
      const prog = 1 - rg.life / rg.maxLife;
      rg.r = 8 + (rg.maxR - 8) * (1 - Math.pow(1 - prog, 2));
    }

    for (let i = this.smokeClouds.length - 1; i >= 0; i--) {
      const sm = this.smokeClouds[i];
      sm.life -= dt;
      if (sm.life <= 0) {
        this.smokeClouds.splice(i, 1);
        continue;
      }
      sm.r += dt * 4.5;
    }

    for (let i = this.flares.length - 1; i >= 0; i--) {
      const fl = this.flares[i];
      fl.life -= dt;
      if (fl.life <= 0) {
        this.flares.splice(i, 1);
        continue;
      }
      if (this.settings.showParticles && Math.random() < dt * 9) {
        this.particles.push({
          x: fl.x + (Math.random() - 0.5) * 8,
          y: fl.y - 12,
          vx: (Math.random() - 0.5) * 24,
          vy: -45 - Math.random() * 45,
          size: 2.5 + Math.random() * 2.5,
          color: Math.random() < 0.5 ? '#ff7c40' : '#ffe082',
          life: 0.45,
          maxLife: 0.45,
          gravity: -18,
        });
      }
    }

    if (this.settings.quality !== 'tv_low' && this.settings.showWeatherFx) {
      if (this.weather === 'Lluvia tropical' || this.weather === 'Tormenta') {
        this.splashAccum += dt;
        const rate = this.weather === 'Tormenta' ? 0.05 : 0.1;
        if (this.splashAccum >= rate && this.rainSplashes.length < 28) {
          this.splashAccum = 0;
          this.rainSplashes.push({
            x: this.camX + (Math.random() - 0.5) * this.viewW * 0.9,
            y: this.camY + (Math.random() - 0.5) * this.viewH * 0.85,
            life: 0.36,
            maxLife: 0.36,
          });
        }
      }
      for (let i = this.rainSplashes.length - 1; i >= 0; i--) {
        this.rainSplashes[i].life -= dt;
        if (this.rainSplashes[i].life <= 0) this.rainSplashes.splice(i, 1);
      }
    } else if (this.rainSplashes.length > 0) {
      this.rainSplashes.length = 0;
    }

    // Soft rising smoke wisps over campfires & volcanic ash embers in Volcán
    if (this.settings.showParticles && this.settings.quality !== 'tv_low') {
      this.smokeAccum += dt;
      if (this.smokeAccum >= 0.38) {
        this.smokeAccum = 0;
        for (const st of this.structures) {
          if (st.kind === 'campfire' && st.fuel > 0 && Math.hypot(st.x - this.px, st.y - this.py) < 760) {
            this.particles.push({
              x: st.x + (Math.random() - 0.5) * 10,
              y: st.y - 16,
              vx: 10 + (Math.random() - 0.5) * 8,
              vy: -24 - Math.random() * 14,
              size: 6 + Math.random() * 4,
              color: 'rgba(180, 184, 188, 0.34)',
              life: 1.4,
              maxLife: 1.4,
              gravity: -6,
            });
          }
        }
      }
      if (curZone === 'Volcán') {
        this.emberAccum += dt;
        if (this.emberAccum >= 0.16 && this.particles.length < 115) {
          this.emberAccum = 0;
          this.particles.push({
            x: this.camX + (Math.random() - 0.5) * this.viewW * 0.9,
            y: this.camY + this.viewH * 0.38,
            vx: -14 + Math.random() * 28,
            vy: -42 - Math.random() * 36,
            size: 2 + Math.random() * 2.4,
            color: Math.random() < 0.6 ? '#ff8238' : '#ffd26e',
            life: 1.5,
            maxLife: 1.5,
            gravity: -10,
          });
        }
      }
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const f = this.floatingTexts[i];
      f.life -= dt;
      if (f.life <= 0) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      f.y -= dt * 34;
    }

    // Smooth camera follow
    this.camX += (this.px - this.camX) * Math.min(1, dt * 8.5);
    this.camY += (this.py - this.camY) * Math.min(1, dt * 8.5);

    this.activeTarget = this.findNearestTarget(92);
    this.checkDeath();

    this.saveAccum += dt;
    if (this.saveAccum >= 18) {
      this.saveAccum = 0;
      this.saveState();
    }
  }

  private updateVillagers(dt: number) {
    for (const v of this.villagers) {
      if (v.speechTimer > 0) v.speechTimer -= dt;
      if (v.actionCooldown > 0) v.actionCooldown -= dt;
      if (!v.rescued) continue;

      const home = this.structures.find((s) => s.id === v.homeStructureId);
      const anchorX = home ? home.x : CAMP_X;
      const anchorY = home ? home.y + 72 : CAMP_Y + 40;

      // Role tasks
      v.taskTimer -= dt;
      if (v.taskTimer <= 0) {
        if (v.role === 'recolector') {
          v.taskTimer = 26;
          const loot = ['Madera', 'Fibra', 'Piedra', 'Madera seca'][Math.floor(Math.random() * 4)];
          const chest = this.structures.find((s) => s.kind === 'chest');
          if (chest && chest.chestItems && this.chestWeightKg(chest) < CHEST_MAX_WEIGHT_KG - 2) {
            const ex = chest.chestItems.find((i) => i.name === loot);
            if (ex) ex.quantity += 1;
            else {
              const meta = ITEM_META[loot];
              chest.chestItems.push({
                id: this.nextId('ci'),
                name: loot,
                quantity: 1,
                unitWeightKg: meta.unitWeightKg,
                category: meta.category,
                condition: meta.condition,
              });
            }
            v.speech = `+1 ${loot} al cofre`;
          } else {
            this.spawnDrop(v.x, v.y + 10, loot, 1);
            v.speech = `Dejé ${loot}`;
          }
          v.speechTimer = 3.2;
        } else if (v.role === 'medico') {
          v.taskTimer = 24;
          const dPlayer = Math.hypot(this.px - v.x, this.py - v.y);
          if (dPlayer < 260 && this.health < 95) {
            this.health = Math.min(100, this.health + 14);
            this.addFloat(this.px, this.py - 32, `+14 Salud (${v.name})`, '#7fd196');
            v.speech = '¡Listo, ya mejoras!';
            v.speechTimer = 3;
          } else {
            this.spawnDrop(v.x, v.y + 10, 'Hierbas medicinales', 1);
            v.speech = 'Recogí hierbas';
            v.speechTimer = 2.8;
          }
        } else if (v.role === 'cazador') {
          v.taskTimer = 22;
          const loot = Math.random() < 0.65 ? 'Carne cruda' : 'Piel';
          this.spawnDrop(v.x, v.y + 10, loot, 1);
          v.speech = `Cacé ${loot}`;
          v.speechTimer = 2.8;
        }
      }

      // Hunter shoots nearby aggressive creatures!
      if (v.role === 'cazador' && v.actionCooldown <= 0) {
        const threat = this.creatures.find(
          (c) => c.aggressive && Math.hypot(c.x - v.x, c.y - v.y) < 300,
        );
        if (threat) {
          const ang = Math.atan2(threat.y - v.y, threat.x - v.x);
          this.projectiles.push({
            id: this.nextId('pr'),
            x: v.x,
            y: v.y - 8,
            vx: Math.cos(ang) * 440,
            vy: Math.sin(ang) * 440,
            damage: 16,
            life: 0.9,
            fromPlayer: true,
            color: '#f2c779',
          });
          v.actionCooldown = 1.9;
        }
      }

      // Gentle patrol around home / camp
      const dx = anchorX - v.x;
      const dy = anchorY - v.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 140) {
        v.vx = (dx / dist) * 58;
        v.vy = (dy / dist) * 58;
      } else if (Math.random() < dt * 0.45) {
        const a = Math.random() * Math.PI * 2;
        const move = Math.random() < 0.55;
        v.vx = move ? Math.cos(a) * 34 : 0;
        v.vy = move ? Math.sin(a) * 34 : 0;
      }
      const nx = v.x + v.vx * dt;
      const ny = v.y + v.vy * dt;
      if (isWalkable(nx, v.y, this.tide)) v.x = nx;
      if (isWalkable(v.x, ny, this.tide)) v.y = ny;
      if (Math.hypot(v.vx, v.vy) > 4) {
        v.walkCycle += dt * 7;
        v.facing = Math.atan2(v.vy, v.vx);
      }
    }
  }

  private updateCreatures(dt: number, hasRawMeat: boolean) {
    const playerTorch = this.equipped === 'antorcha';

    for (let i = this.creatures.length - 1; i >= 0; i--) {
      const c = this.creatures[i];
      c.hitFlash = Math.max(0, c.hitFlash - dt);
      c.stateTimer -= dt;

      if ((c.kind === 'shadow' || c.kind === 'specter') && !this.isNight()) {
        this.creatures.splice(i, 1);
        continue;
      }

      const dx = this.px - c.x;
      const dy = this.py - c.y;
      const dist = Math.hypot(dx, dy);
      const isNightMob = c.kind === 'shadow' || c.kind === 'specter';
      // Skip detailed AI on faraway creatures in TV mode for performance!
      if (!isNightMob && dist > 1150) continue;

      const aggroRadius = isNightMob ? 430 : c.boss ? 280 : hasRawMeat ? 240 : 185;

      const fireRepel = this.structures.find(
        (s) => s.kind === 'campfire' && s.fuel > 0 && Math.hypot(c.x - s.x, c.y - s.y) < 135,
      );
      const flareRepel = this.flares.find((fl) => Math.hypot(c.x - fl.x, c.y - fl.y) < 220);
      if (isNightMob && (fireRepel || flareRepel || (playerTorch && dist < 120) || (this.hasBuff('shadow_ward') && dist < 140))) {
        const src = flareRepel ?? fireRepel;
        const rx = src ? c.x - src.x : c.x - this.px;
        const ry = src ? c.y - src.y : c.y - this.py;
        const rLen = Math.max(1, Math.hypot(rx, ry));
        c.vx = (rx / rLen) * c.speed * 1.15;
        c.vy = (ry / rLen) * c.speed * 1.15;
        c.state = 'flee';
        c.stateTimer = 1.4;
      } else if (c.state === 'flee') {
        const ang = Math.atan2(c.y - this.py, c.x - this.px);
        c.vx = Math.cos(ang) * c.speed;
        c.vy = Math.sin(ang) * c.speed;
        if (c.stateTimer <= 0 || dist > 280) c.state = 'wander';
      } else if (c.aggressive && dist < aggroRadius && c.state !== 'cooldown' && c.state !== 'windup') {
        c.state = 'chase';
      }

      if (c.state === 'chase') {
        if (dist > aggroRadius * 1.5 && !isNightMob) {
          c.state = 'wander';
        } else if (dist < c.radius + 34) {
          c.state = 'windup';
          c.stateTimer = c.boss ? 0.56 : 0.42;
          c.vx = 0;
          c.vy = 0;
          if (c.aggressive) this.audio.playGrowl();
        } else {
          c.vx = (dx / Math.max(1, dist)) * c.speed;
          c.vy = (dy / Math.max(1, dist)) * c.speed;
          c.facing = Math.atan2(dy, dx);
        }
      } else if (c.state === 'windup') {
        if (c.stateTimer <= 0) {
          if (dist < c.radius + 48 && this.dashTimer <= 0) {
            const hasShield = this.countItem('Escudo de corteza') > 0;
            let reduction = ARMOR_REDUCTION[this.armorTier] ?? 0;
            if (this.hasHelmet) reduction += 0.12;
            if (hasShield) reduction += 0.22 + this.gearLevels.escudo * 0.08;
            if (this.hasBuff('shadow_ward')) reduction += 0.25;
            reduction = Math.min(0.85, reduction);
            const dmg = Math.max(2, Math.round(c.damage * (1 - reduction)));
            this.health = Math.max(0, this.health - dmg);
            this.hurtFlash = 0.26;
            if (this.settings.cameraShake) this.shakeMag = Math.max(this.shakeMag, reduction > 0.3 ? 3.5 : 6.2);
            this.addFloat(
              this.px,
              this.py - 32,
              reduction > 0 ? `-${dmg} (Def)` : `-${dmg}`,
              reduction > 0 ? '#f2c779' : '#e06b5c',
            );
            this.audio.playHurt();
            if (this.armorTier < 3 && Math.random() < (hasShield ? 0.14 : 0.28) && this.injuries.length < 3 && !isNightMob) {
              this.injuries.push(`Mordedura de ${c.name.toLowerCase()}`);
            }
          } else if (dist < c.radius + 48 && this.dashTimer > 0) {
            this.addFloat(this.px, this.py - 34, '¡Esquivado!', '#7fd196');
          }
          c.state = 'cooldown';
          c.stateTimer = c.boss ? 1.1 : 0.9;
        }
      } else if (c.state === 'cooldown') {
        c.vx *= 0.85;
        c.vy *= 0.85;
        if (c.stateTimer <= 0) c.state = 'chase';
      } else if (c.state === 'wander') {
        if (c.stateTimer <= 0) {
          const ang = Math.random() * Math.PI * 2;
          c.facing = ang;
          const moving = Math.random() < 0.6;
          c.vx = moving ? Math.cos(ang) * c.speed * 0.42 : 0;
          c.vy = moving ? Math.sin(ang) * c.speed * 0.42 : 0;
          c.stateTimer = 1.6 + Math.random() * 2.5;
        }
        if (!c.aggressive && dist < 85 && (c.kind === 'deer' || c.kind === 'rabbit' || c.kind === 'parrot')) {
          c.state = 'flee';
          c.stateTimer = 2.0;
        }
      }

      const nx = c.x + c.vx * dt;
      const ny = c.y + c.vy * dt;
      if (isWalkable(nx, c.y, this.tide) || isNightMob) c.x = nx;
      else c.vx = -c.vx;
      if (isWalkable(c.x, ny, this.tide) || isNightMob) c.y = ny;
      else c.vy = -c.vy;
    }
  }

  private movePlayerWithCollisions(dx: number, dy: number) {
    const canStand = (tx: number, ty: number) => {
      if (!isWalkable(tx, ty, this.tide)) return false;
      for (const r of this.resources) {
        if (
          r.respawnTimer > 0 ||
          r.kind === 'herb' ||
          r.kind === 'driftwood' ||
          r.kind === 'shell_pile' ||
          r.kind === 'mushroom_patch' ||
          r.kind === 'carrot_patch'
        ) {
          continue;
        }
        if (Math.hypot(tx - r.x, ty - r.y) < r.radius + 12) return false;
      }
      return true;
    };

    if (canStand(this.px + dx, this.py)) this.px += dx;
    if (canStand(this.px, this.py + dy)) this.py += dy;
  }

  // ===== RENDERING =====

  private render() {
    const use3d = this.settings.cameraMode !== 'overhead' && this.fpRenderer !== null;
    if (use3d && this.fpRenderer) {
      this.fpRenderer.render({
        elapsed: this.elapsed,
        minutes: this.minutes,
        weather: this.weather,
        tide: this.tide,
        px: this.px,
        py: this.py,
        pFacing: this.pFacing,
        camPitch: this.camPitch,
        pWalkCycle: this.pWalkCycle,
        pSpeedCur: this.pSpeedCur,
        backpackLevel: this.backpackLevel,
        armorTier: this.armorTier,
        hasHelmet: this.hasHelmet,
        hasShield: this.countItem('Escudo de corteza') > 0,
        equipped: this.equipped,
        swingTimer: this.swingTimer,
        swingDuration: this.swingDuration,
        hurtFlash: this.hurtFlash,
        dashTimer: this.dashTimer,
        playerPosture: this.playerPosture,
        eatTimer: this.eatTimer,
        lightningAlpha: this.lightningAlpha,
        resources: this.resources,
        structures: this.structures,
        escapeSites: this.escapeSites,
        groundDrops: this.groundDrops,
        deathBags: this.deathBags,
        creatures: this.creatures,
        villagers: this.villagers,
        projectiles: this.projectiles,
        status: this.status,
        settings: this.settings,
      });
      return;
    }

    const shakeX = this.settings.cameraShake && this.shakeMag > 0 ? (Math.random() - 0.5) * this.shakeMag * 2 : 0;
    const shakeY = this.settings.cameraShake && this.shakeMag > 0 ? (Math.random() - 0.5) * this.shakeMag * 2 : 0;

    this.renderer.render(this.ctx, {
      w: this.viewW,
      h: this.viewH,
      elapsed: this.elapsed,
      minutes: this.minutes,
      weather: this.weather,
      tide: this.tide,
      camX: this.camX,
      camY: this.camY,
      shakeX,
      shakeY,
      px: this.px,
      py: this.py,
      pFacing: this.pFacing,
      pWalkCycle: this.pWalkCycle,
      pSpeedCur: this.pSpeedCur,
      backpackLevel: this.backpackLevel,
      armorTier: this.armorTier,
      hasHelmet: this.hasHelmet,
      hasShield: this.countItem('Escudo de corteza') > 0,
      hasLantern: this.countItem('Linterna') > 0,
      hasCompass: this.countItem('Brújula') > 0,
      hasSpyglass: this.countItem('Catalejo') > 0,
      activeBuffs: this.activeBuffs.map((b) => ({ ...b })),
      equipped: this.equipped,
      gearLevels: this.gearLevels,
      swingTimer: this.swingTimer,
      swingDuration: this.swingDuration,
      swingAngle: this.swingAngle,
      hurtFlash: this.hurtFlash,
      dashTimer: this.dashTimer,
      dashDuration: this.dashDuration,
      playerPosture: this.playerPosture,
      eatTimer: this.eatTimer,
      eatColor: this.eatColor,
      health: this.health,
      temperature: this.temperature,
      lightningAlpha: this.lightningAlpha,
      scarfTrail: this.scarfTrail,
      footprints: this.footprints,
      resources: this.resources,
      structures: this.structures,
      escapeSites: this.escapeSites,
      groundDrops: this.groundDrops,
      deathBags: this.deathBags,
      creatures: this.creatures,
      villagers: this.villagers,
      projectiles: this.projectiles,
      particles: this.particles,
      vfxRings: this.vfxRings,
      smokeClouds: this.smokeClouds,
      flares: this.flares,
      rainSplashes: this.rainSplashes,
      floatingTexts: this.floatingTexts,
      activeTarget: this.activeTarget,
      status: this.status,
      rainDrops: this.rainDrops,
      settings: this.settings,
    });
  }

  private emitSnapshot() {
    const h = Math.floor(this.minutes / 60) % 24;
    const m = Math.floor(this.minutes % 60);
    const clock = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;

    const escape: GameSnapshot['escape'] = {
      radio: { stage: 0, maxStage: 4, label: 'Torre de radio' },
      balsa: { stage: 0, maxStage: 4, label: 'Balsa oceánica' },
      baliza: { stage: 0, maxStage: 3, label: 'Baliza de emergencia' },
    };
    for (const s of this.escapeSites) {
      escape[s.id] = { stage: s.stage, maxStage: s.maxStage, label: s.label };
    }

    const chest = this.openChestId
      ? this.structures.find((s) => s.id === this.openChestId && s.kind === 'chest')
      : undefined;
    const missions = this.computeMissionProgress();
    const claimableMissionsCount = missions.filter((mi) => mi.completed && !mi.claimed).length;

    let nearestBag: number | null = null;
    for (const bag of this.deathBags) {
      const d = Math.round(Math.hypot(bag.x - this.px, bag.y - this.py) / 10);
      if (nearestBag === null || d < nearestBag) nearestBag = d;
    }

    this.onSnapshot({
      status: this.status,
      day: this.day,
      clock,
      minutes: this.minutes,
      weather: this.weather,
      tide: this.tide,
      zone: zoneAt(this.px, this.py),
      fps: Math.round(this.fpsSmoothed),
      health: Math.round(this.health),
      energy: Math.round(this.energy),
      hunger: Math.round(this.hunger),
      thirst: Math.round(this.thirst),
      sanity: Math.round(this.sanity),
      temperature: this.temperature,
      weightKg: this.currentWeightKg(),
      maxWeightKg: this.maxWeightKg(),
      backpackLevel: this.backpackLevel,
      armorTier: this.armorTier,
      hasHelmet: this.hasHelmet,
      hasShield: this.countItem('Escudo de corteza') > 0,
      hasLantern: this.countItem('Linterna') > 0,
      hasCompass: this.countItem('Brújula') > 0,
      hasBoots: this.countItem('Botas de explorador') > 0,
      hasGloves: this.countItem('Guantes de tala') > 0,
      hasCloak: this.countItem('Capa de piel') > 0,
      hasAmulet: this.countItem('Amuleto volcánico') > 0,
      hasSpyglass: this.countItem('Catalejo') > 0,
      hasNecklace: this.countItem('Collar de conchas') > 0,
      hasMachete: this.countItem('Machete de hierro') > 0,
      hasRawMeat: this.countItem('Carne cruda') > 0,
      hasBackpack: this.backpackLevel > 0,
      nearCampfire: this.isNearActiveCampfire(145),
      nearShelter: this.isNearStructure('shelter', 115) || this.isNearStructure('house', 140) || this.isNearStructure('big_house', 160),
      equipped: this.equipped,
      gearLevels: { ...this.gearLevels },
      activeBuffs: this.activeBuffs.map((b) => ({ ...b })),
      injuries: [...this.injuries],
      inventory: this.inventory.map((i) => ({ ...i })),
      escape,
      activePrompt: this.activeTarget ? this.activeTarget.label : null,
      canDismantleLabel: (() => {
        const rem = this.findNearestRemovableStructure(92);
        return rem ? STRUCTURE_REFUNDS[rem.kind]?.label ?? null : null;
      })(),
      playerPosture: this.playerPosture,
      nearTable: this.isNearStructure('table', 95),
      toast: this.toast,
      openChestId: chest ? chest.id : null,
      openChestLabel: chest?.label ?? 'Cofre',
      openChestItems: chest?.chestItems ? chest.chestItems.map((i) => ({ ...i })) : [],
      chestMaxWeightKg: CHEST_MAX_WEIGHT_KG,
      chestWeightKg: chest ? this.chestWeightKg(chest) : 0,
      villagers: this.villagers
        .filter((v) => v.rescued)
        .map((v) => ({
          id: v.id,
          name: v.name,
          role: v.role,
          hp: v.hp,
          maxHp: v.maxHp,
          speech: v.speechTimer > 0 ? v.speech : undefined,
        })),
      houseCount: this.getHouseCount(),
      villagerCapacity: this.getVillagerCapacity(),
      deathBagCount: this.deathBags.length,
      nearestDeathBagDist: nearestBag,
      missions,
      claimableMissionsCount,
      stats: { ...this.stats },
      endTitle: this.endTitle,
      endSummary: this.endSummary,
      escapedBy: this.escapedBy,
      audioOn: this.audio.isEnabled(),
      hasSave: this.hasSave,
      savedDay: this.savedDay,
      mapId: this.activeMapId,
      mapName: getMapById(this.activeMapId).name,
      activeSaveId: this.activeSaveId,
      savedSlots: [...this.savedSlots],
      settings: {
        ...this.settings,
        keyBindings: { ...this.settings.keyBindings },
      },
    });
  }

  private loop = (now: number) => {
    const minFrameMs = this.settings.fpsLimit === 30 ? 31 : 0;
    const elapsedSinceLogic = now - this.lastLogicFrame;
    if (elapsedSinceLogic >= minFrameMs) {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrame) / 1000));
      this.lastFrame = now;
      this.lastLogicFrame = now;
      this.fpsSmoothed = this.fpsSmoothed * 0.9 + (1 / dt) * 0.1;

      this.update(dt);
      this.render();

      const snapInterval = this.settings.quality === 'tv_low' ? 0.25 : 0.14;
      this.snapshotAccum += dt;
      if (this.snapshotAccum >= snapInterval && this.status === 'playing') {
        this.snapshotAccum = 0;
        this.emitSnapshot();
      }
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  private handleResize = () => {
    const parent = this.canvas.parentElement;
    const width = parent ? parent.clientWidth : window.innerWidth;
    const height = parent ? parent.clientHeight : window.innerHeight;
    let dpr: number;
    if (this.settings.resolutionScale === '0.75') dpr = 0.75;
    else if (this.settings.resolutionScale === '1.0') dpr = 1;
    else if (this.settings.resolutionScale === '1.25') dpr = 1.25;
    else dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.viewW = Math.max(320, width);
    this.viewH = Math.max(320, height);
    this.canvas.width = Math.round(this.viewW * dpr);
    this.canvas.height = Math.round(this.viewH * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.fpRenderer?.setSize(this.viewW, this.viewH, this.settings.quality);
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (this.modalOpen) return;
    const kb = this.settings.keyBindings;
    if (this.status !== 'playing') {
      if (
        (e.code === 'Escape' || e.code === kb.pause || e.key === 'GoBack' || e.key === 'BrowserBack') &&
        this.status === 'paused'
      ) {
        this.setPaused(false);
      }
      return;
    }

    if (
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight' ||
      e.code === 'Space' ||
      e.code === 'Enter' ||
      e.code === 'NumpadEnter'
    ) {
      e.preventDefault();
    }

    this.keys.add(e.code);

    if (e.code === kb.action || e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') {
      this.triggerAction();
    } else if (e.code === 'KeyF') {
      this.cycleCameraMode();
    } else if (e.code === 'Digit1') {
      this.equipTool('mano');
    } else if (e.code === 'Digit2') {
      this.equipTool('hacha');
    } else if (e.code === 'Digit3') {
      this.equipTool('pico');
    } else if (e.code === 'Digit4') {
      this.equipTool('lanza');
    } else if (e.code === 'Digit5') {
      this.equipTool('arco');
    } else if (e.code === 'Digit6') {
      this.equipTool('antorcha');
    } else if (e.code === kb.quickUse || e.code === 'Digit7') {
      this.quickUseFoodOrMed();
    } else if (e.code === kb.dash) {
      this.triggerDash();
    } else if (e.code === kb.sleep) {
      this.sleep();
    } else if (e.code === kb.dismantle || e.code === 'Delete') {
      this.dismantleNearestStructure();
    } else if (
      e.code === 'Escape' ||
      e.code === kb.pause ||
      e.key === 'GoBack' ||
      e.key === 'BrowserBack' ||
      e.code === 'Backspace'
    ) {
      this.setPaused(true);
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onBlur = () => {
    this.keys.clear();
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.lookDragging = false;
  };

  private onCanvasPointerDown = (e: PointerEvent) => {
    if (this.status !== 'playing' || this.modalOpen) return;
    if (this.settings.cameraMode !== 'overhead') {
      this.lookDragging = true;
      this.lookDragMoved = 0;
      this.lookLastX = e.clientX;
      this.lookLastY = e.clientY;
      return;
    }
    if (e.pointerType === 'touch') return;
    const rect = this.canvas.getBoundingClientRect();
    const wx = e.clientX - rect.left + (this.camX - this.viewW / 2);
    const wy = e.clientY - rect.top + (this.camY - this.viewH / 2);
    this.pFacing = Math.atan2(wy - this.py, wx - this.px);
    this.triggerAction();
  };

  private onWindowPointerMove = (e: PointerEvent) => {
    if (this.status !== 'playing' || this.modalOpen || this.settings.cameraMode === 'overhead') return;
    if (document.pointerLockElement && (document.pointerLockElement === this.canvas || document.pointerLockElement === this.canvas3d)) {
      this.lookBy(e.movementX, e.movementY);
      return;
    }
    if (!this.lookDragging) return;
    const dx = e.clientX - this.lookLastX;
    const dy = e.clientY - this.lookLastY;
    this.lookDragMoved += Math.hypot(dx, dy);
    this.lookLastX = e.clientX;
    this.lookLastY = e.clientY;
    this.lookBy(dx, dy);
  };

  private onWindowPointerUp = () => {
    if (this.lookDragging && this.lookDragMoved < 8 && this.status === 'playing' && !this.modalOpen) {
      this.triggerAction();
    }
    this.lookDragging = false;
  };

  private onVisibilityChange = () => {
    if (document.hidden && this.status === 'playing') this.saveState();
  };

  private bindEvents() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('pointermove', this.onWindowPointerMove);
    window.addEventListener('pointerup', this.onWindowPointerUp);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    this.canvas.addEventListener('pointerdown', this.onCanvasPointerDown);
    this.canvas3d?.addEventListener('pointerdown', this.onCanvasPointerDown);

    if (typeof ResizeObserver !== 'undefined' && this.canvas.parentElement) {
      this.resizeObserver = new ResizeObserver(this.handleResize);
      this.resizeObserver.observe(this.canvas.parentElement);
    }
  }

  public dispose() {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('pointermove', this.onWindowPointerMove);
    window.removeEventListener('pointerup', this.onWindowPointerUp);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.canvas.removeEventListener('pointerdown', this.onCanvasPointerDown);
    this.canvas3d?.removeEventListener('pointerdown', this.onCanvasPointerDown);
    if (this.resizeObserver) this.resizeObserver.disconnect();
    this.fpRenderer?.dispose();
    this.audio.dispose();
  }
}
