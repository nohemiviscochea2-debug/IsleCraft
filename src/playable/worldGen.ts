import { getMapById, type MapDefinition, type MapId } from './maps.ts';
import { ITEM_META } from './recipes.ts';
import type {
  Creature,
  EscapeSite,
  GroundDrop,
  InventoryItem,
  ResourceKind,
  ResourceNode,
  TideType,
  Villager,
  VillagerRole,
  WorldStructure,
  ZoneId,
} from './types.ts';

const VILLAGER_SKIN_TONES = ['#d9ad87', '#c28d64', '#a8744e', '#e3be9c'];
const VILLAGER_ROLE_COATS: Record<VillagerRole, string> = {
  recolector: '#6b7d48',
  cazador: '#7a3f34',
  medico: '#4d7a7d',
};

let currentMap: MapDefinition = getMapById('isla_cuervo');

// Live exported bindings kept synchronized when switching maps
export let WORLD_W = currentMap.worldW;
export let WORLD_H = currentMap.worldH;
export let CENTER_X = currentMap.centerX;
export let CENTER_Y = currentMap.centerY;
export let SPAWN_X = currentMap.spawnX;
export let SPAWN_Y = currentMap.spawnY;
export let CAMP_X = currentMap.campX;
export let CAMP_Y = currentMap.campY;

export function getActiveMap(): MapDefinition {
  return currentMap;
}

export function setActiveMap(mapId: MapId): MapDefinition {
  currentMap = getMapById(mapId);
  WORLD_W = currentMap.worldW;
  WORLD_H = currentMap.worldH;
  CENTER_X = currentMap.centerX;
  CENTER_Y = currentMap.centerY;
  SPAWN_X = currentMap.spawnX;
  SPAWN_Y = currentMap.spawnY;
  CAMP_X = currentMap.campX;
  CAMP_Y = currentMap.campY;
  return currentMap;
}

export function islandElevation(x: number, y: number): number {
  const m = currentMap;
  const dx = (x - m.centerX) / m.rx;
  const dy = (y - m.centerY) / m.ry;
  const distSq = dx * dx + dy * dy;
  const angle = Math.atan2(dy, dx);
  const [phase1, amp1, phase2, amp2, freqBias] = m.lobeParams;

  // Rich organic coastline harmonics for coves, peninsulas and bays
  const lobe =
    amp1 * Math.sin(angle * 3 + phase1) +
    amp2 * Math.cos(angle * 5 + phase2) +
    0.068 * Math.sin(angle * 7 + 1.3 * freqBias) +
    0.045 * Math.cos(angle * 11 + x * 0.00095) +
    0.03 * Math.sin(y * 0.0014 - x * 0.0008);

  // Southern shipwreck bay
  const [bx, by, brx, bry, bStr] = m.bayCenter;
  const bayDx = (x - bx) / brx;
  const bayDy = (y - by) / bry;
  const bayCut = Math.max(0, 1 - (bayDx * bayDx + bayDy * bayDy)) * bStr;

  // Northern ridge lift for Acantilado & Volcán
  const northLift = y < m.northLiftY ? ((m.northLiftY - y) / m.northLiftY) * m.northLiftStrength : 0;

  return Math.max(0, 1 - distSq + lobe - bayCut + northLift);
}

export function isWalkable(x: number, y: number, tide: TideType): boolean {
  if (x < 180 || y < 180 || x > WORLD_W - 180 || y > WORLD_H - 180) return false;
  const threshold = tide === 'Marea alta' ? 0.155 : 0.11;
  return islandElevation(x, y) >= threshold;
}

export function zoneAt(x: number, y: number): ZoneId {
  const m = currentMap;
  const campDist = Math.hypot(x - m.campX, y - m.campY);
  if (campDist < 420) return 'Campamento';

  // Ancient ruins plateau
  const [rx, ry, rr] = m.ruinsCenter;
  if (Math.hypot(x - rx, y - ry) < rr) return 'Ruinas';

  // Volcanic ridge
  const [vx, vy, vr] = m.volcanoCenter;
  if (Math.hypot(x - vx, y - vy) < vr) return 'Volcán';

  const elev = islandElevation(x, y);
  if (elev < 0.32 && y > m.worldH * 0.6 && x < m.worldW * 0.62) return 'Playa';
  if (elev < 0.28 && x < m.worldW * 0.28) return 'Playa';

  if (y < m.worldH * 0.38) {
    return x >= m.worldW * 0.54 ? 'Cueva' : 'Acantilado';
  }
  if (x > m.mangroveMinX && y >= m.mangroveMinY) return 'Manglar';
  if (elev < 0.26) return 'Playa';
  return 'Selva interior';
}

function mulberry32(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export interface InitialWorldData {
  resources: ResourceNode[];
  creatures: Creature[];
  escapeSites: EscapeSite[];
  groundDrops: GroundDrop[];
  structures: WorldStructure[];
  villagers: Villager[];
}

export function generateInitialWorld(mapId?: MapId): InitialWorldData {
  const m = mapId ? setActiveMap(mapId) : currentMap;
  const rng = mulberry32(m.seed);
  const resources: ResourceNode[] = [];
  const creatures: Creature[] = [];
  const structures: WorldStructure[] = [];
  const villagers: Villager[] = [];
  let nid = 1;
  let cid = 1;
  let sid = 1;
  let vid = 1;

  // Build pre-existing villages with houses, furniture, chests, campfires & living villagers!
  const villageClearZones: { x: number; y: number; r: number }[] = [];

  for (const village of m.villages) {
    villageClearZones.push({ x: village.x, y: village.y, r: 340 });
    const createdStructIds: string[] = [];

    for (const st of village.structures) {
      const id = `vs_${sid++}`;
      createdStructIds.push(id);
      let chestItems: InventoryItem[] | undefined;
      if (st.kind === 'chest') {
        chestItems = (st.starterChestLoot ?? []).map((loot, idx) => {
          const meta = ITEM_META[loot.name];
          return {
            id: `vci_${sid}_${idx}`,
            name: loot.name,
            quantity: loot.quantity,
            unitWeightKg: meta?.unitWeightKg ?? 0.5,
            category: meta?.category ?? 'Materiales',
            condition: meta?.condition ?? 'Fresco',
          };
        });
      }
      structures.push({
        id,
        kind: st.kind,
        x: village.x + st.dx,
        y: village.y + st.dy,
        radius: st.radius,
        fuel: st.fuel ?? (st.kind === 'campfire' ? 90 : 0),
        gardenTimer: st.kind === 'garden' ? 18 : undefined,
        gardenReady: st.kind === 'garden' ? false : undefined,
        chestItems,
        label: st.label,
        facing: st.facing ?? 0,
      });
    }

    for (const vv of village.villagers) {
      const homeId = createdStructIds[vv.homeIndex] ?? '';
      villagers.push({
        id: `v_home_${vid++}`,
        name: vv.name,
        role: vv.role,
        homeStructureId: homeId,
        x: village.x + vv.dx,
        y: village.y + vv.dy,
        vx: 0,
        vy: 0,
        facing: Math.PI / 2,
        walkCycle: rng() * 6,
        taskTimer: 16 + rng() * 14,
        actionCooldown: 0,
        hp: 100,
        maxHp: 100,
        colorCoat: VILLAGER_ROLE_COATS[vv.role],
        skinTone: VILLAGER_SKIN_TONES[vid % VILLAGER_SKIN_TONES.length],
        speech: vv.speech,
        speechTimer: 6,
        rescued: true,
      });
    }
  }

  // Wild survivors waiting to be rescued in distant areas
  for (const wv of m.wildVillagers) {
    villagers.push({
      id: `v_rescue_${vid++}`,
      name: wv.name,
      role: wv.role,
      homeStructureId: '',
      x: wv.x,
      y: wv.y,
      vx: 0,
      vy: 0,
      facing: rng() * Math.PI * 2,
      walkCycle: 0,
      taskTimer: 18,
      actionCooldown: 0,
      hp: 100,
      maxHp: 100,
      colorCoat: VILLAGER_ROLE_COATS[wv.role],
      skinTone: VILLAGER_SKIN_TONES[vid % VILLAGER_SKIN_TONES.length],
      speech: wv.speech,
      speechTimer: 5,
      rescued: false,
    });
  }

  const escapeSites: EscapeSite[] = [
    {
      id: 'balsa',
      x: m.escapeCoords.balsa[0],
      y: m.escapeCoords.balsa[1],
      radius: 58,
      stage: 0,
      maxStage: 4,
      label: 'Balsa oceánica',
    },
    {
      id: 'baliza',
      x: m.escapeCoords.baliza[0],
      y: m.escapeCoords.baliza[1],
      radius: 52,
      stage: 0,
      maxStage: 3,
      label: 'Baliza de emergencia',
    },
    {
      id: 'radio',
      x: m.escapeCoords.radio[0],
      y: m.escapeCoords.radio[1],
      radius: 50,
      stage: 0,
      maxStage: 4,
      label: 'Torre de radio',
    },
  ];

  const isClear = (x: number, y: number, pad: number): boolean => {
    if (islandElevation(x, y) < 0.19) return false;
    if (Math.hypot(x - m.spawnX, y - m.spawnY) < 160 + pad) return false;
    for (const vz of villageClearZones) {
      if (Math.hypot(x - vz.x, y - vz.y) < vz.r + pad) return false;
    }
    for (const st of structures) {
      if (Math.hypot(x - st.x, y - st.y) < st.radius + pad + 44) return false;
    }
    for (const s of escapeSites) {
      if (Math.hypot(x - s.x, y - s.y) < s.radius + 100 + pad) return false;
    }
    for (const r of resources) {
      if (Math.hypot(x - r.x, y - r.y) < r.radius + pad + 26) return false;
    }
    return true;
  };

  const addRes = (kind: ResourceKind, x: number, y: number, radius: number, hp: number) => {
    resources.push({
      id: `r_${nid++}`,
      kind,
      x,
      y,
      radius,
      hp,
      maxHp: hp,
      respawnTimer: 0,
      hitFlash: 0,
      shake: 0,
      variant: Math.floor(rng() * 4),
    });
  };

  // Guaranteed landmarks near spawn, springs, ruins & wrecks
  for (const [wx, wy] of m.shipWrecks) {
    addRes('ship_wreck', wx, wy, 62, 999);
  }
  addRes('crate', m.spawnX + 145, m.spawnY + 80, 24, 24);
  addRes('crate', m.spawnX - 150, m.spawnY + 75, 24, 24);
  addRes('driftwood', m.spawnX - 165, m.spawnY - 40, 22, 18);
  addRes('barrel', m.spawnX + 95, m.spawnY + 140, 21, 18);

  for (const [sx, sy, sr] of m.springCoords) {
    addRes('spring', sx, sy, sr, 999);
  }
  for (const [rx, ry] of m.radioWrecks) {
    addRes('radio_wreck', rx, ry, 32, 34);
  }

  // Ancient ruins pillars around ruinsCenter
  const [ruinX, ruinY] = m.ruinsCenter;
  const ruinOffsets: [number, number][] = [
    [-160, -140],
    [160, -140],
    [-180, 140],
    [180, 140],
    [0, -230],
    [0, 220],
  ];
  for (const [ox, oy] of ruinOffsets) {
    const px = ruinX + ox;
    const py = ruinY + oy;
    if (isClear(px, py, 16)) addRes('ruin_pillar', px, py, 28, 999);
  }
  if (isClear(ruinX, ruinY, 12)) addRes('crate', ruinX, ruinY, 24, 24);
  if (isClear(ruinX + 68, ruinY + 42, 10)) addRes('barrel', ruinX + 68, ruinY + 42, 21, 18);

  // Fishing spots
  for (const [fx, fy] of m.fishingCoords) {
    addRes('fishing_spot', fx, fy, 34, 999);
  }

  const tryPlace = (
    count: number,
    predicate: (zone: ZoneId, elev: number, x: number, y: number) => boolean,
    kind: ResourceKind,
    radius: number,
    hp: number,
    pad = 24,
  ) => {
    let placed = 0;
    for (let attempt = 0; attempt < count * 24 && placed < count; attempt++) {
      const x = 320 + rng() * (m.worldW - 640);
      const y = 320 + rng() * (m.worldH - 640);
      const elev = islandElevation(x, y);
      const zone = zoneAt(x, y);
      if (!predicate(zone, elev, x, y)) continue;
      if (!isClear(x, y, pad)) continue;
      addRes(kind, x, y, radius, hp);
      placed++;
    }
  };

  // Extra crates & barrels across the huge map
  tryPlace(18, (z, e) => e > 0.2 && z !== 'Campamento', 'crate', 24, 24, 28);
  tryPlace(16, (z, e) => e > 0.2 && z !== 'Campamento', 'barrel', 21, 18, 28);

  // Playa palms, banana trees, driftwood & shell piles
  tryPlace(m.resourceDensity.palms, (z, e) => z === 'Playa' && e > 0.18, 'palm', 22, 34, 30);
  tryPlace(28, (z, e) => (z === 'Playa' || z === 'Selva interior') && e > 0.24, 'banana_tree', 22, 32, 30);
  tryPlace(54, (z, e) => z === 'Playa' && e > 0.16, 'driftwood', 18, 16, 18);
  tryPlace(40, (z, e) => z === 'Playa' && e > 0.16, 'shell_pile', 18, 10, 16);
  tryPlace(34, (z, e) => z === 'Playa' && e > 0.15, 'salt_rock', 19, 18, 18);

  // Selva lush trees, apple trees, bushes, carrots, mushrooms & herbs
  tryPlace(m.resourceDensity.trees, (z) => z === 'Selva interior', 'tree', 25, 42, 34);
  tryPlace(36, (z) => z === 'Selva interior' || z === 'Ruinas', 'apple_tree', 24, 38, 32);
  tryPlace(52, (z) => z === 'Selva interior' || z === 'Playa', 'bush_red', 19, 14, 22);
  tryPlace(34, (z) => z === 'Selva interior' || z === 'Manglar', 'bush_black', 19, 14, 22);
  tryPlace(48, (z) => z === 'Selva interior' || z === 'Cueva' || z === 'Manglar' || z === 'Ruinas', 'herb', 16, 10, 16);
  tryPlace(38, (z) => z === 'Selva interior' || z === 'Ruinas', 'carrot_patch', 18, 10, 16);
  tryPlace(46, (z) => z === 'Selva interior' || z === 'Cueva' || z === 'Manglar', 'mushroom_patch', 18, 10, 16);

  // Acantilado rocks, iron ore & flint veins
  tryPlace(m.resourceDensity.rocks, (z) => z === 'Acantilado' || z === 'Selva interior', 'rock', 26, 48, 28);
  tryPlace(34, (z) => z === 'Acantilado' || z === 'Volcán', 'flint_rock', 24, 42, 26);
  tryPlace(32, (z) => z === 'Acantilado' || z === 'Cueva' || z === 'Volcán', 'iron_ore', 25, 56, 26);

  // Cueva & Volcán basalt & crystals
  tryPlace(m.resourceDensity.crystals, (z) => z === 'Volcán' || z === 'Cueva' || z === 'Ruinas', 'crystal_node', 24, 68, 26);
  tryPlace(18, (z) => z === 'Cueva', 'driftwood', 18, 16, 18);

  // Manglar trees & scrap driftwood
  tryPlace(m.resourceDensity.mangroves, (z) => z === 'Manglar', 'mangrove_tree', 27, 46, 32);
  tryPlace(36, (z) => z === 'Manglar', 'driftwood', 18, 16, 18);

  // Ash / cedar dark trees near Acantilado & Volcán
  tryPlace(m.resourceDensity.ashTrees, (z, e) => (z === 'Acantilado' || z === 'Volcán') && e > 0.24, 'ash_tree', 25, 52, 30);

  // Creatures & monsters by biome
  const spawnCreature = (
    kind: Creature['kind'],
    name: string,
    zoneMatch: (z: ZoneId, e: number) => boolean,
    hp: number,
    damage: number,
    speed: number,
    aggressive: boolean,
    radius: number,
    boss = false,
  ) => {
    for (let attempt = 0; attempt < 90; attempt++) {
      const x = 420 + rng() * (m.worldW - 840);
      const y = 420 + rng() * (m.worldH - 840);
      const elev = islandElevation(x, y);
      const z = zoneAt(x, y);
      if (elev < 0.21 || !zoneMatch(z, elev)) continue;
      if (Math.hypot(x - m.spawnX, y - m.spawnY) < 420) continue;
      if (villageClearZones.some((vz) => Math.hypot(x - vz.x, y - vz.y) < vz.r + 120)) continue;
      creatures.push({
        id: `c_${cid++}`,
        kind,
        name,
        x,
        y,
        homeX: x,
        homeY: y,
        vx: 0,
        vy: 0,
        radius,
        hp,
        maxHp: hp,
        damage,
        speed,
        aggressive,
        state: 'wander',
        stateTimer: 1 + rng() * 3,
        hitFlash: 0,
        facing: rng() * Math.PI * 2,
        boss,
      });
      return;
    }
  };

  // Passive & neutral fauna
  for (let i = 0; i < 20; i++) spawnCreature('crab', 'Cangrejo', (z) => z === 'Playa', 20, 4, 72, false, 13);
  for (let i = 0; i < 18; i++) spawnCreature('rabbit', 'Conejo', (z) => z === 'Selva interior' || z === 'Playa', 18, 0, 152, false, 11);
  for (let i = 0; i < 12; i++) spawnCreature('turtle', 'Tortuga marina', (z) => z === 'Playa' || z === 'Manglar', 46, 0, 44, false, 17);
  for (let i = 0; i < 14; i++) spawnCreature('parrot', 'Loro tropical', (z) => z === 'Selva interior' || z === 'Playa', 16, 0, 145, false, 11);
  for (let i = 0; i < 20; i++) spawnCreature('deer', 'Ciervo enano', (z) => z === 'Selva interior' || z === 'Ruinas', 40, 0, 128, false, 18);

  // Aggressive wildlife
  for (let i = 0; i < 16; i++) spawnCreature('boar', 'Jabalí salvaje', (z) => z === 'Selva interior' || z === 'Acantilado', 62, 14, 110, true, 19);
  for (let i = 0; i < 14; i++) spawnCreature('snake', 'Serpiente venenosa', (z) => z === 'Selva interior' || z === 'Manglar', 32, 12, 88, true, 12);
  for (let i = 0; i < 12; i++) spawnCreature('wolf', 'Lobo de acantilado', (z) => z === 'Acantilado' || z === 'Ruinas', 78, 18, 138, true, 19);
  for (let i = 0; i < 12; i++) spawnCreature('spider', 'Araña de cueva', (z) => z === 'Cueva' || z === 'Ruinas', 58, 16, 114, true, 16);
  for (let i = 0; i < 12; i++) spawnCreature('croc', 'Cocodrilo de manglar', (z) => z === 'Manglar', 96, 22, 92, true, 24);

  // Mini-boss volcanic golems
  for (let i = 0; i < 4; i++) spawnCreature('golem', 'Gólem volcánico', (z) => z === 'Volcán' || z === 'Cueva', 210, 32, 74, true, 30, true);

  // Starter loot around spawn
  const groundDrops: GroundDrop[] = [
    { id: 'd_init_1', name: 'Pedernal', quantity: 1, unitWeightKg: 0.25, category: 'Herramientas', condition: 'Usado', x: m.spawnX - 62, y: m.spawnY - 12, vx: 0, vy: 0, bobPhase: 0.4 },
    { id: 'd_init_2', name: 'Piedra afilada', quantity: 1, unitWeightKg: 0.45, category: 'Herramientas', condition: 'Usado', x: m.spawnX + 66, y: m.spawnY - 16, vx: 0, vy: 0, bobPhase: 1.5 },
    { id: 'd_init_3', name: 'Madera seca', quantity: 2, unitWeightKg: 0.5, category: 'Materiales', condition: 'Fresco', x: m.spawnX - 24, y: m.spawnY + 48, vx: 0, vy: 0, bobPhase: 2.3 },
    { id: 'd_init_4', name: 'Tela de naufragio', quantity: 2, unitWeightKg: 0.55, category: 'Materiales', condition: 'Usado', x: m.spawnX + 52, y: m.spawnY + 44, vx: 0, vy: 0, bobPhase: 3.1 },
    { id: 'd_init_5', name: 'Fibra', quantity: 4, unitWeightKg: 0.18, category: 'Materiales', condition: 'Fresco', x: m.spawnX - 10, y: m.spawnY - 62, vx: 0, vy: 0, bobPhase: 4.0 },
    { id: 'd_init_6', name: 'Coco', quantity: 2, unitWeightKg: 0.65, category: 'Comida y agua', condition: 'Fresco', x: m.spawnX + 94, y: m.spawnY + 18, vx: 0, vy: 0, bobPhase: 5.0 },
    { id: 'd_init_7', name: 'Madera', quantity: 3, unitWeightKg: 0.7, category: 'Materiales', condition: 'Fresco', x: m.spawnX - 92, y: m.spawnY + 26, vx: 0, vy: 0, bobPhase: 1.1 },
  ];

  return { resources, creatures, escapeSites, groundDrops, structures, villagers };
}
