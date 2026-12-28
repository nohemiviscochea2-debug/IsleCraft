import type { MapId } from './maps.ts';
import type { SaveSlotMeta } from './saves.ts';
import type { GameSettings } from './settings.ts';

export type ZoneId =
  | 'Playa'
  | 'Selva interior'
  | 'Acantilado'
  | 'Cueva'
  | 'Manglar'
  | 'Volcán'
  | 'Ruinas'
  | 'Campamento';

export type WeatherType = 'Soleado' | 'Lluvia tropical' | 'Tormenta' | 'Niebla';
export type TideType = 'Marea baja' | 'Marea alta';
export type BodyTemp = 'Hipotermia' | 'Óptima' | 'Golpe de calor';

export type ItemCategory =
  | 'Herramientas'
  | 'Armas y defensa'
  | 'Armaduras'
  | 'Materiales'
  | 'Comida y agua'
  | 'Medicina';

export type ItemCondition = 'Fresco' | 'Usado' | 'Podrido' | 'Roto';

export type EscapeRouteId = 'radio' | 'balsa' | 'baliza';

export type EquippedTool = 'mano' | 'hacha' | 'pico' | 'lanza' | 'arco' | 'antorcha';

export type UpgradeTrackId = 'hacha' | 'pico' | 'lanza' | 'arco' | 'antorcha' | 'escudo' | 'mochila';

export type VillagerRole = 'recolector' | 'cazador' | 'medico';

export interface InventoryItem {
  id: string;
  name: string;
  quantity: number;
  unitWeightKg: number;
  category: ItemCategory;
  condition: ItemCondition;
  spoilSeconds?: number;
}

export type ResourceKind =
  | 'tree'
  | 'palm'
  | 'banana_tree'
  | 'apple_tree'
  | 'rock'
  | 'flint_rock'
  | 'iron_ore'
  | 'crystal_node'
  | 'driftwood'
  | 'bush_red'
  | 'bush_black'
  | 'herb'
  | 'crate'
  | 'radio_wreck'
  | 'spring'
  | 'ship_wreck'
  | 'mangrove_tree'
  | 'fishing_spot'
  | 'shell_pile'
  | 'mushroom_patch'
  | 'carrot_patch'
  | 'barrel'
  | 'ruin_pillar'
  | 'ash_tree'
  | 'salt_rock';

export interface ResourceNode {
  id: string;
  kind: ResourceKind;
  x: number;
  y: number;
  radius: number;
  hp: number;
  maxHp: number;
  respawnTimer: number;
  hitFlash: number;
  shake: number;
  variant: number;
}

export type CreatureKind =
  | 'crab'
  | 'rabbit'
  | 'turtle'
  | 'parrot'
  | 'deer'
  | 'boar'
  | 'snake'
  | 'wolf'
  | 'spider'
  | 'croc'
  | 'shadow'
  | 'specter'
  | 'golem';

export interface Creature {
  id: string;
  kind: CreatureKind;
  name: string;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  damage: number;
  speed: number;
  aggressive: boolean;
  state: 'idle' | 'wander' | 'chase' | 'windup' | 'flee' | 'cooldown';
  stateTimer: number;
  hitFlash: number;
  facing: number;
  boss?: boolean;
}

export interface Villager {
  id: string;
  name: string;
  role: VillagerRole;
  homeStructureId: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number;
  walkCycle: number;
  taskTimer: number;
  actionCooldown: number;
  hp: number;
  maxHp: number;
  colorCoat: string;
  skinTone: string;
  speech?: string;
  speechTimer: number;
  rescued: boolean; // false if waiting on island to be rescued
}

export interface Projectile {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  life: number;
  fromPlayer: boolean;
  color: string;
}

export interface GroundDrop {
  id: string;
  name: string;
  quantity: number;
  unitWeightKg: number;
  category: ItemCategory;
  condition: ItemCondition;
  x: number;
  y: number;
  vx: number;
  vy: number;
  bobPhase: number;
}

export interface DeathBag {
  id: string;
  x: number;
  y: number;
  day: number;
  zone: ZoneId;
  items: InventoryItem[];
}

export type StructureKind =
  | 'campfire'
  | 'shelter'
  | 'trap'
  | 'chest'
  | 'house'
  | 'big_house'
  | 'garden'
  | 'chair'
  | 'table'
  | 'bench'
  | 'bed'
  | 'lamp'
  | 'rug';

export interface WorldStructure {
  id: string;
  kind: StructureKind;
  x: number;
  y: number;
  radius: number;
  fuel: number; // 0-100 for campfire
  trapTimer?: number;
  trapCaught?: boolean;
  gardenTimer?: number;
  gardenReady?: boolean;
  chestItems?: InventoryItem[];
  label?: string;
  placePop?: number; // 0..1 bounce-in animation when placed
  facing?: number; // optional facing for chairs/benches/beds
}

export interface EscapeSite {
  id: EscapeRouteId;
  x: number;
  y: number;
  radius: number;
  stage: number;
  maxStage: number;
  label: string;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity?: number;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export type BuffId = 'speed' | 'strength' | 'cold_resist' | 'luck_fish' | 'shadow_ward' | 'regen';

export interface ActiveBuff {
  id: BuffId;
  label: string;
  remaining: number;
  duration: number;
  color: string;
}

export interface VfxRing {
  x: number;
  y: number;
  r: number;
  maxR: number;
  color: string;
  life: number;
  maxLife: number;
  lineWidth: number;
}

export interface SmokeCloud {
  x: number;
  y: number;
  r: number;
  life: number;
  maxLife: number;
}

export interface FlareEffect {
  x: number;
  y: number;
  life: number;
  maxLife: number;
}

export interface RainSplash {
  x: number;
  y: number;
  life: number;
  maxLife: number;
}

export interface CraftingRecipe {
  id: string;
  name: string;
  category: ItemCategory | 'Campamento' | 'Aldea' | 'Muebles';
  description: string;
  energyCost: number;
  requiresCampfire?: boolean;
  ingredients: { name: string; quantity: number }[];
  resultItem?: {
    name: string;
    quantity: number;
    unitWeightKg: number;
    category: ItemCategory;
    condition: ItemCondition;
  };
  structureKind?: StructureKind;
  unlockBackpack?: boolean;
  armorTier?: number;
  unlockHelmet?: boolean;
}

export interface UpgradeLevelDef {
  level: number;
  label: string;
  statLabel: string;
  ingredients: { name: string; quantity: number }[];
  energyCost: number;
  requiresCampfire?: boolean;
}

export interface MissionDef {
  id: string;
  title: string;
  description: string;
  category: 'Supervivencia' | 'Combate' | 'Aldea' | 'Exploración' | 'Mejoras';
  goal: number;
  rewardText: string;
  rewards: { name: string; quantity: number }[];
  healBonus?: number;
}

export interface MissionProgress {
  id: string;
  title: string;
  description: string;
  category: MissionDef['category'];
  current: number;
  goal: number;
  completed: boolean;
  claimed: boolean;
  rewardText: string;
}

export interface GameSnapshot {
  status: 'title' | 'playing' | 'paused' | 'dead' | 'escaped';
  day: number;
  clock: string;
  minutes: number;
  weather: WeatherType;
  tide: TideType;
  zone: ZoneId;
  fps: number;

  health: number;
  energy: number;
  hunger: number;
  thirst: number;
  sanity: number;
  temperature: BodyTemp;
  weightKg: number;
  maxWeightKg: number;
  backpackLevel: number;
  armorTier: number;
  hasHelmet: boolean;
  hasShield: boolean;
  hasLantern: boolean;
  hasCompass: boolean;
  hasBoots: boolean;
  hasGloves: boolean;
  hasCloak: boolean;
  hasAmulet: boolean;
  hasSpyglass: boolean;
  hasNecklace: boolean;
  hasMachete: boolean;
  hasRawMeat: boolean;
  hasBackpack: boolean;
  nearCampfire: boolean;
  nearShelter: boolean;
  equipped: EquippedTool;
  gearLevels: Record<UpgradeTrackId, number>;
  activeBuffs: ActiveBuff[];

  injuries: string[];
  inventory: InventoryItem[];
  escape: Record<EscapeRouteId, { stage: number; maxStage: number; label: string }>;
  activePrompt: string | null;
  canDismantleLabel: string | null;
  playerPosture: 'stand' | 'sit' | 'lie';
  nearTable: boolean;
  toast: string | null;

  openChestId: string | null;
  openChestLabel: string;
  openChestItems: InventoryItem[];
  chestMaxWeightKg: number;
  chestWeightKg: number;

  villagers: {
    id: string;
    name: string;
    role: VillagerRole;
    hp: number;
    maxHp: number;
    speech?: string;
  }[];
  houseCount: number;
  villagerCapacity: number;
  deathBagCount: number;
  nearestDeathBagDist: number | null;
  missions: MissionProgress[];
  claimableMissionsCount: number;

  stats: {
    resourcesGathered: number;
    creaturesDefeated: number;
    itemsCrafted: number;
    housesBuilt: number;
    chestsBuilt: number;
    upgradesMade: number;
    villagersRecruited: number;
    fishCaught: number;
    zonesVisited: number;
    furnitureBuilt: number;
    elixirsUsed: number;
  };
  endTitle?: string;
  endSummary?: string;
  escapedBy?: EscapeRouteId;
  audioOn: boolean;
  hasSave: boolean;
  savedDay?: number;
  mapId: MapId;
  mapName: string;
  activeSaveId: string | null;
  savedSlots: SaveSlotMeta[];
  settings: GameSettings;
}
