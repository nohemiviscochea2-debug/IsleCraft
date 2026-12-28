import type { VillagerRole, WorldStructure } from './types.ts';

export type MapId = 'isla_cuervo' | 'bahia_coral' | 'cumbre_volcanica' | 'pantano_ruinas';

export interface VillageTemplateStructure {
  kind: WorldStructure['kind'];
  dx: number;
  dy: number;
  radius: number;
  label?: string;
  facing?: number;
  fuel?: number;
  starterChestLoot?: { name: string; quantity: number }[];
}

export interface VillageTemplateVillager {
  name: string;
  role: VillagerRole;
  homeIndex: number; // index into village structures
  dx: number;
  dy: number;
  speech: string;
}

export interface VillageTemplate {
  id: string;
  name: string;
  x: number;
  y: number;
  structures: VillageTemplateStructure[];
  villagers: VillageTemplateVillager[];
}

export interface MapPalette {
  abyssSea: [number, number, number];
  deepSea: [number, number, number];
  midSea: [number, number, number];
  reefSea: [number, number, number];
  shallowFoam: [number, number, number];
  wetSand: [number, number, number];
  drySand: [number, number, number];
  duneSand: [number, number, number];
  campEarth: [number, number, number];
  campMoss: [number, number, number];
  jungleDark: [number, number, number];
  jungleMid: [number, number, number];
  jungleBright: [number, number, number];
  cliffDark: [number, number, number];
  cliffMid: [number, number, number];
  cliffMoss: [number, number, number];
  caveDark: [number, number, number];
  caveStone: [number, number, number];
  volcanoDark: [number, number, number];
  volcanoAsh: [number, number, number];
  volcanoMagma: [number, number, number];
  ruinStone: [number, number, number];
  ruinMoss: [number, number, number];
  mangroveWater: [number, number, number];
  mangroveMud: [number, number, number];
  mangroveMoss: [number, number, number];
  skyDayHex: string;
  skySunsetHex: string;
  fogDayHex: string;
}

export interface MapDefinition {
  id: MapId;
  name: string;
  subtitle: string;
  description: string;
  difficulty: 'Normal' | 'Tranquilo' | 'Desafío';
  accentHex: string;
  seed: number;
  worldW: number;
  worldH: number;
  centerX: number;
  centerY: number;
  rx: number;
  ry: number;
  spawnX: number;
  spawnY: number;
  campX: number;
  campY: number;
  bayCenter: [number, number, number, number, number]; // x, y, rx, ry, strength
  northLiftY: number;
  northLiftStrength: number;
  lobeParams: [number, number, number, number, number]; // phase1, amp1, phase2, amp2, freqBias
  ruinsCenter: [number, number, number]; // x, y, radius
  volcanoCenter: [number, number, number]; // x, y, radius
  mangroveMinX: number;
  mangroveMinY: number;
  escapeCoords: {
    balsa: [number, number];
    baliza: [number, number];
    radio: [number, number];
  };
  springCoords: [number, number, number][];
  shipWrecks: [number, number][];
  radioWrecks: [number, number][];
  fishingCoords: [number, number][];
  resourceDensity: {
    trees: number;
    palms: number;
    rocks: number;
    crystals: number;
    mangroves: number;
    ashTrees: number;
  };
  villages: VillageTemplate[];
  wildVillagers: {
    name: string;
    role: VillagerRole;
    x: number;
    y: number;
    speech: string;
  }[];
  palette: MapPalette;
}

const DEFAULT_PALETTE: MapPalette = {
  abyssSea: [9, 28, 39],
  deepSea: [14, 52, 68],
  midSea: [20, 88, 102],
  reefSea: [40, 134, 132],
  shallowFoam: [108, 178, 170],
  wetSand: [126, 110, 80],
  drySand: [194, 170, 122],
  duneSand: [210, 188, 140],
  campEarth: [110, 96, 68],
  campMoss: [74, 96, 56],
  jungleDark: [32, 62, 34],
  jungleMid: [54, 92, 46],
  jungleBright: [80, 116, 56],
  cliffDark: [62, 67, 68],
  cliffMid: [98, 102, 98],
  cliffMoss: [74, 92, 64],
  caveDark: [42, 46, 52],
  caveStone: [70, 76, 80],
  volcanoDark: [36, 30, 30],
  volcanoAsh: [66, 56, 52],
  volcanoMagma: [178, 68, 32],
  ruinStone: [126, 124, 108],
  ruinMoss: [76, 98, 66],
  mangroveWater: [34, 58, 46],
  mangroveMud: [62, 70, 48],
  mangroveMoss: [52, 82, 46],
  skyDayHex: '#7eb6d4',
  skySunsetHex: '#e08b55',
  fogDayHex: '#a3c8d4',
};

const CORAL_PALETTE: MapPalette = {
  ...DEFAULT_PALETTE,
  abyssSea: [8, 42, 58],
  deepSea: [14, 76, 98],
  midSea: [24, 124, 140],
  reefSea: [54, 172, 166],
  shallowFoam: [146, 214, 206],
  wetSand: [164, 148, 116],
  drySand: [224, 206, 162],
  duneSand: [236, 222, 182],
  jungleDark: [38, 76, 40],
  jungleMid: [66, 112, 54],
  jungleBright: [98, 142, 68],
  skyDayHex: '#76c6e0',
  skySunsetHex: '#f09c68',
  fogDayHex: '#a8dce3',
};

const VOLCANIC_PALETTE: MapPalette = {
  ...DEFAULT_PALETTE,
  abyssSea: [18, 24, 34],
  deepSea: [28, 40, 52],
  midSea: [42, 64, 74],
  reefSea: [68, 96, 98],
  shallowFoam: [128, 148, 146],
  wetSand: [84, 74, 66],
  drySand: [126, 112, 96],
  duneSand: [144, 128, 108],
  campEarth: [90, 76, 62],
  campMoss: [68, 74, 52],
  jungleDark: [34, 48, 32],
  jungleMid: [54, 72, 42],
  jungleBright: [76, 94, 50],
  cliffDark: [48, 46, 48],
  cliffMid: [82, 76, 72],
  volcanoDark: [30, 22, 22],
  volcanoAsh: [58, 46, 42],
  volcanoMagma: [226, 86, 36],
  skyDayHex: '#9c9e9b',
  skySunsetHex: '#d96e3c',
  fogDayHex: '#8d8c88',
};

const SWAMP_PALETTE: MapPalette = {
  ...DEFAULT_PALETTE,
  abyssSea: [10, 24, 24],
  deepSea: [18, 44, 40],
  midSea: [28, 72, 62],
  reefSea: [48, 98, 82],
  shallowFoam: [112, 148, 128],
  wetSand: [94, 88, 66],
  drySand: [146, 134, 98],
  jungleDark: [26, 52, 34],
  jungleMid: [44, 78, 48],
  jungleBright: [68, 106, 60],
  ruinStone: [134, 132, 114],
  ruinMoss: [66, 96, 62],
  mangroveWater: [30, 56, 46],
  mangroveMud: [56, 64, 44],
  mangroveMoss: [46, 78, 44],
  skyDayHex: '#7fa49c',
  skySunsetHex: '#cf8456',
  fogDayHex: '#8ea89c',
};

function makeMainVillage(x: number, y: number, villageName: string, names: [string, string, string]): VillageTemplate {
  return {
    id: `village_main`,
    name: villageName,
    x,
    y,
    structures: [
      { kind: 'campfire', dx: 0, dy: 0, radius: 22, fuel: 95, label: 'Fogata de la aldea' },
      { kind: 'big_house', dx: -170, dy: -90, radius: 56, label: 'Casa Mayor' },
      { kind: 'house', dx: 185, dy: -70, radius: 46, label: 'Casa del Leñador' },
      { kind: 'house', dx: 150, dy: 145, radius: 46, label: 'Casa del Cazador' },
      { kind: 'bed', dx: -170, dy: -16, radius: 24, label: 'Cama de madera', facing: 0 },
      { kind: 'table', dx: 64, dy: 16, radius: 24, label: 'Mesa común' },
      { kind: 'bench', dx: 64, dy: 58, radius: 22, label: 'Banco', facing: -Math.PI / 2 },
      { kind: 'chair', dx: -56, dy: 14, radius: 18, label: 'Silla', facing: 0 },
      { kind: 'lamp', dx: -82, dy: -56, radius: 14, label: 'Farol' },
      { kind: 'lamp', dx: 96, dy: -52, radius: 14, label: 'Farol' },
      { kind: 'garden', dx: -210, dy: 118, radius: 30, label: 'Huerto comunitario' },
      { kind: 'rug', dx: 0, dy: 54, radius: 32, label: 'Alfombra tejida' },
      {
        kind: 'chest',
        dx: -92,
        dy: -115,
        radius: 22,
        label: 'Cofre de la aldea',
        starterChestLoot: [
          { name: 'Madera', quantity: 6 },
          { name: 'Fibra', quantity: 6 },
          { name: 'Coco', quantity: 3 },
          { name: 'Agua dulce', quantity: 3 },
        ],
      },
    ],
    villagers: [
      {
        name: names[0],
        role: 'recolector',
        homeIndex: 1,
        dx: -80,
        dy: 40,
        speech: '¡Bienvenido a la aldea!',
      },
      {
        name: names[1],
        role: 'cazador',
        homeIndex: 2,
        dx: 120,
        dy: 20,
        speech: 'Vigilo el perímetro.',
      },
      {
        name: names[2],
        role: 'medico',
        homeIndex: 3,
        dx: 90,
        dy: 110,
        speech: 'Si te hieres, acércate.',
      },
    ],
  };
}

function makeOutpostVillage(x: number, y: number, villageName: string, names: [string, string]): VillageTemplate {
  return {
    id: `village_outpost`,
    name: villageName,
    x,
    y,
    structures: [
      { kind: 'campfire', dx: 0, dy: 0, radius: 22, fuel: 85, label: 'Fogata del poblado' },
      { kind: 'house', dx: -140, dy: -65, radius: 46, label: 'Casa del Norte' },
      { kind: 'house', dx: 145, dy: -50, radius: 46, label: 'Casa del Taller' },
      { kind: 'lamp', dx: -52, dy: -36, radius: 14, label: 'Farol' },
      { kind: 'bench', dx: 0, dy: 58, radius: 22, label: 'Banco', facing: -Math.PI / 2 },
      { kind: 'garden', dx: 130, dy: 86, radius: 30, label: 'Huerto' },
      {
        kind: 'chest',
        dx: -62,
        dy: -92,
        radius: 22,
        label: 'Cofre del poblado',
        starterChestLoot: [
          { name: 'Pedernal', quantity: 4 },
          { name: 'Hierbas medicinales', quantity: 3 },
          { name: 'Tela de naufragio', quantity: 2 },
        ],
      },
    ],
    villagers: [
      {
        name: names[0],
        role: 'recolector',
        homeIndex: 1,
        dx: -70,
        dy: 35,
        speech: '¡Qué alegría ver visita!',
      },
      {
        name: names[1],
        role: 'medico',
        homeIndex: 2,
        dx: 85,
        dy: 30,
        speech: 'Aquí siempre hay agua fresca.',
      },
    ],
  };
}

export const MAP_CATALOG: MapDefinition[] = [
  {
    id: 'isla_cuervo',
    name: 'Isla Cuervo',
    subtitle: 'Selva, costa y dos aldeas',
    description: 'Archipiélago enorme con bahía del naufragio, volcán al noreste, ruinas antiguas y aldeas habitadas.',
    difficulty: 'Normal',
    accentHex: '#d98a36',
    seed: 20261222,
    worldW: 9600,
    worldH: 7200,
    centerX: 4800,
    centerY: 3660,
    rx: 3720,
    ry: 2740,
    spawnX: 4440,
    spawnY: 5020,
    campX: 4440,
    campY: 4720,
    bayCenter: [4440, 6220, 1080, 630, 0.22],
    northLiftY: 3300,
    northLiftStrength: 0.17,
    lobeParams: [0.45, 0.16, -0.75, 0.11, 1],
    ruinsCenter: [2720, 3560, 640],
    volcanoCenter: [6560, 1840, 860],
    mangroveMinX: 5620,
    mangroveMinY: 3480,
    escapeCoords: {
      balsa: [3920, 5660],
      baliza: [3060, 1920],
      radio: [4540, 1680],
    },
    springCoords: [
      [5940, 2220, 66],
      [3260, 3980, 62],
      [5180, 3620, 58],
    ],
    shipWrecks: [
      [4920, 5620],
      [1980, 4720],
    ],
    radioWrecks: [
      [6480, 4420],
      [6920, 4840],
      [5640, 2520],
    ],
    fishingCoords: [
      [3450, 5820],
      [5220, 5760],
      [6640, 5160],
      [2120, 4880],
      [1740, 3980],
      [7420, 3860],
      [3820, 1560],
    ],
    resourceDensity: {
      trees: 210,
      palms: 72,
      rocks: 96,
      crystals: 44,
      mangroves: 88,
      ashTrees: 42,
    },
    villages: [
      makeMainVillage(4440, 4720, 'Aldea del Cuervo', ['Mateo', 'Lucía', 'Elena']),
      makeOutpostVillage(3480, 3160, 'Poblado del Bosque', ['Tomás', 'Sofía']),
    ],
    wildVillagers: [
      { name: 'Diego', role: 'cazador', x: 5820, y: 4680, speech: '¡Por aquí, ayúdame!' },
      { name: 'Valeria', role: 'recolector', x: 2660, y: 3680, speech: '¡Las ruinas son peligrosas!' },
    ],
    palette: DEFAULT_PALETTE,
  },
  {
    id: 'bahia_coral',
    name: 'Bahía de Coral',
    subtitle: 'Lagunas claras y playas amplias',
    description: 'Playas doradas interminables, pesca abundante, dos pueblos costeros tranquilos y selva luminosa.',
    difficulty: 'Tranquilo',
    accentHex: '#59b5c9',
    seed: 7814209,
    worldW: 9600,
    worldH: 7200,
    centerX: 4800,
    centerY: 3660,
    rx: 3860,
    ry: 2660,
    spawnX: 4620,
    spawnY: 5140,
    campX: 4620,
    campY: 4820,
    bayCenter: [5060, 6180, 1300, 680, 0.24],
    northLiftY: 2900,
    northLiftStrength: 0.12,
    lobeParams: [1.35, 0.19, 0.55, 0.13, 0.85],
    ruinsCenter: [2480, 3840, 560],
    volcanoCenter: [6920, 2120, 680],
    mangroveMinX: 5900,
    mangroveMinY: 3620,
    escapeCoords: {
      balsa: [4180, 5780],
      baliza: [3240, 2060],
      radio: [4980, 1820],
    },
    springCoords: [
      [3520, 4120, 68],
      [6080, 2940, 62],
    ],
    shipWrecks: [
      [5120, 5760],
      [2260, 5020],
    ],
    radioWrecks: [
      [6620, 4560],
      [5840, 2720],
      [3140, 2480],
    ],
    fishingCoords: [
      [3860, 5920],
      [5480, 5880],
      [6820, 4920],
      [2240, 5120],
      [1880, 3860],
      [7560, 3720],
      [4220, 1520],
    ],
    resourceDensity: {
      trees: 170,
      palms: 115,
      rocks: 76,
      crystals: 34,
      mangroves: 70,
      ashTrees: 24,
    },
    villages: [
      makeMainVillage(4620, 4820, 'Puerto Coral', ['Bruno', 'Clara', 'Sofía']),
      makeOutpostVillage(6060, 3440, 'Aldea Turquesa', ['Marco', 'Valeria']),
    ],
    wildVillagers: [
      { name: 'Lucía', role: 'recolector', x: 2560, y: 3920, speech: '¡Aquí cerca del arrecife!' },
      { name: 'Diego', role: 'cazador', x: 3820, y: 2380, speech: '¡Necesito un refugio!' },
    ],
    palette: CORAL_PALETTE,
  },
  {
    id: 'cumbre_volcanica',
    name: 'Cumbre Volcánica',
    subtitle: 'Hierro, cristales y risco alto',
    description: 'Tierras oscuras ricas en minerales y cristales volcánicos, con aldeas fortificadas en la ladera.',
    difficulty: 'Desafío',
    accentHex: '#e06c43',
    seed: 9931047,
    worldW: 9600,
    worldH: 7200,
    centerX: 4800,
    centerY: 3640,
    rx: 3640,
    ry: 2820,
    spawnX: 4320,
    spawnY: 4920,
    campX: 4320,
    campY: 4620,
    bayCenter: [4120, 6180, 920, 560, 0.2],
    northLiftY: 4000,
    northLiftStrength: 0.24,
    lobeParams: [2.1, 0.14, -1.4, 0.12, 1.2],
    ruinsCenter: [3160, 3180, 560],
    volcanoCenter: [5640, 2120, 1180],
    mangroveMinX: 6080,
    mangroveMinY: 3960,
    escapeCoords: {
      balsa: [3820, 5620],
      baliza: [2940, 1860],
      radio: [4460, 1620],
    },
    springCoords: [
      [3380, 3680, 64],
      [6260, 3040, 58],
    ],
    shipWrecks: [
      [4820, 5580],
      [2140, 4660],
    ],
    radioWrecks: [
      [6220, 4340],
      [5480, 2860],
      [3360, 2240],
    ],
    fishingCoords: [
      [3480, 5760],
      [5080, 5660],
      [6720, 4980],
      [2080, 4620],
      [7260, 3540],
    ],
    resourceDensity: {
      trees: 165,
      palms: 48,
      rocks: 145,
      crystals: 78,
      mangroves: 44,
      ashTrees: 92,
    },
    villages: [
      makeMainVillage(4320, 4620, 'Bastión de Ceniza', ['Tomás', 'Elena', 'Marco']),
      makeOutpostVillage(3480, 2880, 'Refugio del Risco', ['Mateo', 'Clara']),
    ],
    wildVillagers: [
      { name: 'Valeria', role: 'medico', x: 5620, y: 3120, speech: '¡El volcán rugió anoche!' },
      { name: 'Bruno', role: 'cazador', x: 2480, y: 3920, speech: '¡Ayúdame a volver!' },
    ],
    palette: VOLCANIC_PALETTE,
  },
  {
    id: 'pantano_ruinas',
    name: 'Manglar de Ruinas',
    subtitle: 'Canales, templos y niebla antigua',
    description: 'Extenso laberinto verde lleno de templos perdidos, árboles gigantes y poblados sobre tierra firme.',
    difficulty: 'Desafío',
    accentHex: '#79be88',
    seed: 5128891,
    worldW: 9600,
    worldH: 7200,
    centerX: 4800,
    centerY: 3680,
    rx: 3820,
    ry: 2780,
    spawnX: 4520,
    spawnY: 4960,
    campX: 4520,
    campY: 4660,
    bayCenter: [4520, 6240, 1020, 590, 0.19],
    northLiftY: 3000,
    northLiftStrength: 0.13,
    lobeParams: [0.9, 0.18, 1.85, 0.14, 1.15],
    ruinsCenter: [3480, 3540, 920],
    volcanoCenter: [6840, 1780, 680],
    mangroveMinX: 5180,
    mangroveMinY: 3180,
    escapeCoords: {
      balsa: [3960, 5680],
      baliza: [3140, 1980],
      radio: [4780, 1680],
    },
    springCoords: [
      [3920, 3620, 64],
      [6020, 2680, 62],
    ],
    shipWrecks: [
      [5060, 5640],
      [2080, 4820],
    ],
    radioWrecks: [
      [6120, 4420],
      [6680, 4920],
      [5380, 2580],
    ],
    fishingCoords: [
      [3520, 5860],
      [5340, 5820],
      [6780, 5020],
      [2060, 4960],
      [7380, 3920],
    ],
    resourceDensity: {
      trees: 195,
      palms: 56,
      rocks: 84,
      crystals: 56,
      mangroves: 145,
      ashTrees: 36,
    },
    villages: [
      makeMainVillage(4520, 4660, 'Aldea del Sauce', ['Elena', 'Diego', 'Mateo']),
      makeOutpostVillage(3480, 3440, 'Aldea del Templo', ['Lucía', 'Bruno']),
    ],
    wildVillagers: [
      { name: 'Sofía', role: 'recolector', x: 6040, y: 4240, speech: '¡No te pierdas en el manglar!' },
      { name: 'Marco', role: 'cazador', x: 2560, y: 2940, speech: '¡Hay lobos cerca!' },
    ],
    palette: SWAMP_PALETTE,
  },
];

export function getMapById(id?: string): MapDefinition {
  return MAP_CATALOG.find((m) => m.id === id) ?? MAP_CATALOG[0];
}
