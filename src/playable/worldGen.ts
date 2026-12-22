import type {
  Creature,
  EscapeSite,
  GroundDrop,
  ResourceKind,
  ResourceNode,
  TideType,
  ZoneId,
} from './types.ts';

// 4x larger open-world island! (6400 x 4800)
export const WORLD_W = 6400;
export const WORLD_H = 4800;
export const CENTER_X = 3200;
export const CENTER_Y = 2440;

export const SPAWN_X = 2960;
export const SPAWN_Y = 3440;

export const CAMP_X = 2960;
export const CAMP_Y = 3160;

export function islandElevation(x: number, y: number): number {
  const dx = (x - CENTER_X) / 2420;
  const dy = (y - CENTER_Y) / 1760;
  const distSq = dx * dx + dy * dy;
  const angle = Math.atan2(dy, dx);

  // Rich organic coastline harmonics for coves, peninsulas and bays
  const lobe =
    0.16 * Math.sin(angle * 3 + 0.45) +
    0.11 * Math.cos(angle * 5 - 0.75) +
    0.065 * Math.sin(angle * 7 + 1.3) +
    0.045 * Math.cos(angle * 11 + x * 0.0012) +
    0.03 * Math.sin(y * 0.0019 - x * 0.001);

  // Southern shipwreck bay
  const bayDx = (x - 2960) / 720;
  const bayDy = (y - 4180) / 420;
  const bayCut = Math.max(0, 1 - (bayDx * bayDx + bayDy * bayDy)) * 0.22;

  // Higher northern ridge for Acantilado & Volcán
  const northLift = y < 2200 ? ((2200 - y) / 2200) * 0.17 : 0;

  return Math.max(0, 1 - distSq + lobe - bayCut + northLift);
}

export function isWalkable(x: number, y: number, tide: TideType): boolean {
  if (x < 140 || y < 140 || x > WORLD_W - 140 || y > WORLD_H - 140) return false;
  const threshold = tide === 'Marea alta' ? 0.155 : 0.11;
  return islandElevation(x, y) >= threshold;
}

export function zoneAt(x: number, y: number): ZoneId {
  const campDist = Math.hypot(x - CAMP_X, y - CAMP_Y);
  if (campDist < 340) return 'Campamento';

  // Ancient ruins plateau in mid-west interior
  if (Math.hypot(x - 1820, y - 2380) < 420) return 'Ruinas';

  // Volcanic ridge in far northeast
  if (Math.hypot(x - 4360, y - 1220) < 580) return 'Volcán';

  const elev = islandElevation(x, y);
  if (elev < 0.32 && y > 2900 && x < 3950) return 'Playa';
  if (elev < 0.28 && x < 1750) return 'Playa';

  if (y < 1820) {
    return x >= 3480 ? 'Cueva' : 'Acantilado';
  }
  if (x > 3720 && y >= 2320) return 'Manglar';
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
}

export function generateInitialWorld(): InitialWorldData {
  const rng = mulberry32(20261222);
  const resources: ResourceNode[] = [];
  const creatures: Creature[] = [];
  let nid = 1;
  let cid = 1;

  const escapeSites: EscapeSite[] = [
    {
      id: 'balsa',
      x: 2620,
      y: 3780,
      radius: 58,
      stage: 0,
      maxStage: 4,
      label: 'Balsa oceánica',
    },
    {
      id: 'baliza',
      x: 2040,
      y: 1280,
      radius: 52,
      stage: 0,
      maxStage: 3,
      label: 'Baliza de emergencia',
    },
    {
      id: 'radio',
      x: 3020,
      y: 1120,
      radius: 50,
      stage: 0,
      maxStage: 4,
      label: 'Torre de radio',
    },
  ];

  const isClear = (x: number, y: number, pad: number): boolean => {
    if (islandElevation(x, y) < 0.19) return false;
    if (Math.hypot(x - SPAWN_X, y - SPAWN_Y) < 150 + pad) return false;
    if (Math.hypot(x - CAMP_X, y - CAMP_Y) < 220 + pad) return false;
    for (const s of escapeSites) {
      if (Math.hypot(x - s.x, y - s.y) < s.radius + 95 + pad) return false;
    }
    for (const r of resources) {
      if (Math.hypot(x - r.x, y - r.y) < r.radius + pad + 20) return false;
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

  // Guaranteed landmarks near spawn, cave, volcano, ruins & mangrove
  addRes('ship_wreck', 3280, 3760, 62, 999);
  addRes('ship_wreck', 1320, 3140, 60, 999);
  addRes('crate', 3110, 3560, 24, 24);
  addRes('crate', 2820, 3540, 24, 24);
  addRes('driftwood', 2780, 3380, 22, 18);
  addRes('barrel', 3040, 3690, 21, 18);
  addRes('spring', 3960, 1480, 58, 999);
  addRes('spring', 2180, 2660, 54, 999);

  // Guaranteed radio wreckage pieces
  addRes('radio_wreck', 4320, 2940, 32, 34);
  addRes('radio_wreck', 4620, 3220, 32, 34);
  addRes('radio_wreck', 3760, 1680, 32, 34);

  // Ancient ruins pillars
  const ruinPillars: [number, number][] = [
    [1680, 2260],
    [1940, 2260],
    [1660, 2500],
    [1960, 2500],
    [1810, 2180],
  ];
  for (const [rx, ry] of ruinPillars) {
    addRes('ruin_pillar', rx, ry, 28, 999);
  }
  addRes('crate', 1810, 2380, 24, 24);
  addRes('barrel', 1875, 2420, 21, 18);

  // Extra crates & barrels across the huge island
  const extraCrates: [number, number][] = [
    [2320, 3620],
    [3540, 3520],
    [4120, 3320],
    [4740, 2720],
    [1520, 2840],
    [2580, 1440],
    [3620, 1280],
    [4480, 1980],
    [2060, 2480],
  ];
  for (const [cx, cy] of extraCrates) {
    if (isClear(cx, cy, 12)) addRes('crate', cx, cy, 24, 24);
  }

  const barrelCoords: [number, number][] = [
    [2740, 3660],
    [3880, 3440],
    [4380, 2780],
    [1840, 3140],
    [3860, 1460],
    [1440, 2940],
    [4680, 2220],
    [2480, 2180],
  ];
  for (const [bx, by] of barrelCoords) {
    if (isClear(bx, by, 10)) addRes('barrel', bx, by, 21, 18);
  }

  // Fishing spots around the entire island shoreline
  const fishingCoords: [number, number][] = [
    [2300, 3880],
    [3480, 3840],
    [4420, 3440],
    [1420, 3260],
    [1160, 2660],
    [4960, 2580],
    [2540, 1040],
  ];
  for (const [fx, fy] of fishingCoords) {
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
    for (let attempt = 0; attempt < count * 22 && placed < count; attempt++) {
      const x = 260 + rng() * (WORLD_W - 520);
      const y = 260 + rng() * (WORLD_H - 520);
      const elev = islandElevation(x, y);
      const zone = zoneAt(x, y);
      if (!predicate(zone, elev, x, y)) continue;
      if (!isClear(x, y, pad)) continue;
      addRes(kind, x, y, radius, hp);
      placed++;
    }
  };

  // Playa palms, banana trees, driftwood & shell piles
  tryPlace(46, (z, e) => z === 'Playa' && e > 0.18, 'palm', 22, 34, 28);
  tryPlace(18, (z, e) => (z === 'Playa' || z === 'Selva interior') && e > 0.24, 'banana_tree', 22, 32, 30);
  tryPlace(36, (z, e) => z === 'Playa' && e > 0.16, 'driftwood', 18, 16, 18);
  tryPlace(28, (z, e) => z === 'Playa' && e > 0.16, 'shell_pile', 18, 10, 16);
  tryPlace(24, (z, e) => z === 'Playa' && e > 0.15, 'salt_rock', 19, 18, 18);

  // Selva lush trees, apple trees, bushes, carrots, mushrooms & herbs
  tryPlace(130, (z) => z === 'Selva interior', 'tree', 25, 42, 30);
  tryPlace(24, (z) => z === 'Selva interior' || z === 'Ruinas', 'apple_tree', 24, 38, 30);
  tryPlace(34, (z) => z === 'Selva interior' || z === 'Playa', 'bush_red', 19, 14, 20);
  tryPlace(22, (z) => z === 'Selva interior' || z === 'Manglar', 'bush_black', 19, 14, 20);
  tryPlace(32, (z) => z === 'Selva interior' || z === 'Cueva' || z === 'Manglar' || z === 'Ruinas', 'herb', 16, 10, 16);
  tryPlace(24, (z) => z === 'Selva interior' || z === 'Ruinas', 'carrot_patch', 18, 10, 16);
  tryPlace(30, (z) => z === 'Selva interior' || z === 'Cueva' || z === 'Manglar', 'mushroom_patch', 18, 10, 16);

  // Acantilado rocks, iron ore & flint veins
  tryPlace(48, (z) => z === 'Acantilado', 'rock', 26, 48, 26);
  tryPlace(22, (z) => z === 'Acantilado', 'flint_rock', 24, 42, 26);
  tryPlace(20, (z) => z === 'Acantilado' || z === 'Cueva', 'iron_ore', 25, 56, 26);
  tryPlace(26, (z) => z === 'Selva interior', 'rock', 24, 42, 28);

  // Cueva & Volcán basalt, iron ore & volcanic crystals!
  tryPlace(34, (z) => z === 'Cueva' || z === 'Volcán', 'rock', 25, 50, 26);
  tryPlace(24, (z) => z === 'Cueva' || z === 'Volcán', 'flint_rock', 24, 42, 26);
  tryPlace(18, (z) => z === 'Volcán', 'iron_ore', 26, 62, 26);
  tryPlace(22, (z) => z === 'Volcán' || z === 'Cueva', 'crystal_node', 24, 68, 26);
  tryPlace(14, (z) => z === 'Ruinas', 'crystal_node', 22, 62, 28);
  tryPlace(10, (z) => z === 'Cueva', 'driftwood', 18, 16, 18);

  // Manglar trees & scrap driftwood
  tryPlace(58, (z) => z === 'Manglar', 'mangrove_tree', 27, 46, 30);
  tryPlace(24, (z) => z === 'Manglar', 'driftwood', 18, 16, 18);

  // Ash / cedar dark trees near Acantilado & Volcán (Madera de ceniza)
  tryPlace(26, (z, e) => (z === 'Acantilado' || z === 'Volcán') && e > 0.24, 'ash_tree', 25, 52, 28);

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
      const x = 320 + rng() * (WORLD_W - 640);
      const y = 320 + rng() * (WORLD_H - 640);
      const elev = islandElevation(x, y);
      const z = zoneAt(x, y);
      if (elev < 0.21 || !zoneMatch(z, elev)) continue;
      if (Math.hypot(x - SPAWN_X, y - SPAWN_Y) < 340) continue;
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
  for (let i = 0; i < 14; i++) spawnCreature('crab', 'Cangrejo', (z) => z === 'Playa', 20, 4, 72, false, 13);
  for (let i = 0; i < 12; i++) spawnCreature('rabbit', 'Conejo', (z) => z === 'Selva interior' || z === 'Playa', 18, 0, 152, false, 11);
  for (let i = 0; i < 9; i++) spawnCreature('turtle', 'Tortuga marina', (z) => z === 'Playa' || z === 'Manglar', 46, 0, 44, false, 17);
  for (let i = 0; i < 10; i++) spawnCreature('parrot', 'Loro tropical', (z) => z === 'Selva interior' || z === 'Playa', 16, 0, 145, false, 11);
  for (let i = 0; i < 14; i++) spawnCreature('deer', 'Ciervo enano', (z) => z === 'Selva interior' || z === 'Ruinas', 40, 0, 128, false, 18);

  // Aggressive wildlife
  for (let i = 0; i < 12; i++) spawnCreature('boar', 'Jabalí salvaje', (z) => z === 'Selva interior' || z === 'Acantilado', 62, 14, 110, true, 19);
  for (let i = 0; i < 11; i++) spawnCreature('snake', 'Serpiente venenosa', (z) => z === 'Selva interior' || z === 'Manglar', 32, 12, 88, true, 12);
  for (let i = 0; i < 9; i++) spawnCreature('wolf', 'Lobo de acantilado', (z) => z === 'Acantilado' || z === 'Ruinas', 78, 18, 138, true, 19);
  for (let i = 0; i < 9; i++) spawnCreature('spider', 'Araña de cueva', (z) => z === 'Cueva' || z === 'Ruinas', 58, 16, 114, true, 16);
  for (let i = 0; i < 9; i++) spawnCreature('croc', 'Cocodrilo de manglar', (z) => z === 'Manglar', 96, 22, 92, true, 24);

  // Mini-boss volcanic golems in Volcán & Cueva
  for (let i = 0; i < 3; i++) spawnCreature('golem', 'Gólem volcánico', (z) => z === 'Volcán' || z === 'Cueva', 210, 32, 74, true, 30, true);

  // Starter loot around spawn
  const groundDrops: GroundDrop[] = [
    { id: 'd_init_1', name: 'Pedernal', quantity: 1, unitWeightKg: 0.25, category: 'Herramientas', condition: 'Usado', x: SPAWN_X - 62, y: SPAWN_Y - 12, vx: 0, vy: 0, bobPhase: 0.4 },
    { id: 'd_init_2', name: 'Piedra afilada', quantity: 1, unitWeightKg: 0.45, category: 'Herramientas', condition: 'Usado', x: SPAWN_X + 66, y: SPAWN_Y - 16, vx: 0, vy: 0, bobPhase: 1.5 },
    { id: 'd_init_3', name: 'Madera seca', quantity: 2, unitWeightKg: 0.5, category: 'Materiales', condition: 'Fresco', x: SPAWN_X - 24, y: SPAWN_Y + 48, vx: 0, vy: 0, bobPhase: 2.3 },
    { id: 'd_init_4', name: 'Tela de naufragio', quantity: 2, unitWeightKg: 0.55, category: 'Materiales', condition: 'Usado', x: SPAWN_X + 52, y: SPAWN_Y + 44, vx: 0, vy: 0, bobPhase: 3.1 },
    { id: 'd_init_5', name: 'Fibra', quantity: 4, unitWeightKg: 0.18, category: 'Materiales', condition: 'Fresco', x: SPAWN_X - 10, y: SPAWN_Y - 62, vx: 0, vy: 0, bobPhase: 4.0 },
    { id: 'd_init_6', name: 'Coco', quantity: 2, unitWeightKg: 0.65, category: 'Comida y agua', condition: 'Fresco', x: SPAWN_X + 94, y: SPAWN_Y + 18, vx: 0, vy: 0, bobPhase: 5.0 },
    { id: 'd_init_7', name: 'Madera', quantity: 3, unitWeightKg: 0.7, category: 'Materiales', condition: 'Fresco', x: SPAWN_X - 92, y: SPAWN_Y + 26, vx: 0, vy: 0, bobPhase: 1.1 },
  ];

  return { resources, creatures, escapeSites, groundDrops };
}
