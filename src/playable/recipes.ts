import type {
  CraftingRecipe,
  ItemCategory,
  ItemCondition,
  MissionDef,
  UpgradeLevelDef,
  UpgradeTrackId,
} from './types.ts';

export interface ItemMeta {
  unitWeightKg: number;
  category: ItemCategory;
  condition: ItemCondition;
  spoilSeconds?: number;
}

export const ITEM_META: Record<string, ItemMeta> = {
  // Herramientas
  'Pedernal': { unitWeightKg: 0.25, category: 'Herramientas', condition: 'Usado' },
  'Piedra afilada': { unitWeightKg: 0.45, category: 'Herramientas', condition: 'Usado' },
  'Hacha primitiva': { unitWeightKg: 1.5, category: 'Herramientas', condition: 'Fresco' },
  'Pico de hueso': { unitWeightKg: 1.4, category: 'Herramientas', condition: 'Fresco' },
  'Caña de pescar': { unitWeightKg: 0.85, category: 'Herramientas', condition: 'Fresco' },
  'Mochila de fibra': { unitWeightKg: 0.6, category: 'Herramientas', condition: 'Fresco' },
  'Brújula': { unitWeightKg: 0.3, category: 'Herramientas', condition: 'Fresco' },
  'Linterna': { unitWeightKg: 0.65, category: 'Herramientas', condition: 'Fresco' },
  'Martillo de obra': { unitWeightKg: 1.1, category: 'Herramientas', condition: 'Fresco' },
  'Radio averiada': { unitWeightKg: 1.3, category: 'Herramientas', condition: 'Roto' },

  // Armas y defensa
  'Lanza': { unitWeightKg: 1.2, category: 'Armas y defensa', condition: 'Fresco' },
  'Arco de caza': { unitWeightKg: 1.0, category: 'Armas y defensa', condition: 'Fresco' },
  'Flecha': { unitWeightKg: 0.08, category: 'Armas y defensa', condition: 'Fresco' },
  'Antorcha': { unitWeightKg: 0.7, category: 'Armas y defensa', condition: 'Fresco' },
  'Escudo de corteza': { unitWeightKg: 1.7, category: 'Armas y defensa', condition: 'Fresco' },

  // Armaduras
  'Armadura de cuero': { unitWeightKg: 2.2, category: 'Armaduras', condition: 'Fresco' },
  'Armadura de hueso': { unitWeightKg: 2.8, category: 'Armaduras', condition: 'Fresco' },
  'Armadura de hierro': { unitWeightKg: 3.9, category: 'Armaduras', condition: 'Fresco' },
  'Casco de explorador': { unitWeightKg: 1.1, category: 'Armaduras', condition: 'Fresco' },

  // Materiales
  'Madera': { unitWeightKg: 0.7, category: 'Materiales', condition: 'Fresco' },
  'Madera seca': { unitWeightKg: 0.5, category: 'Materiales', condition: 'Fresco' },
  'Tronco': { unitWeightKg: 1.8, category: 'Materiales', condition: 'Fresco' },
  'Fibra': { unitWeightKg: 0.18, category: 'Materiales', condition: 'Fresco' },
  'Piedra': { unitWeightKg: 0.65, category: 'Materiales', condition: 'Fresco' },
  'Resina': { unitWeightKg: 0.22, category: 'Materiales', condition: 'Fresco' },
  'Cuerda': { unitWeightKg: 0.3, category: 'Materiales', condition: 'Fresco' },
  'Hueso': { unitWeightKg: 0.3, category: 'Materiales', condition: 'Fresco' },
  'Piel': { unitWeightKg: 0.5, category: 'Materiales', condition: 'Fresco' },
  'Tela de naufragio': { unitWeightKg: 0.55, category: 'Materiales', condition: 'Usado' },
  'Bobina de cobre': { unitWeightKg: 0.4, category: 'Materiales', condition: 'Usado' },
  'Batería marina': { unitWeightKg: 1.5, category: 'Materiales', condition: 'Usado' },
  'Hierbas medicinales': { unitWeightKg: 0.15, category: 'Materiales', condition: 'Fresco' },
  'Carbón vegetal': { unitWeightKg: 0.22, category: 'Materiales', condition: 'Fresco' },
  'Mineral de hierro': { unitWeightKg: 0.9, category: 'Materiales', condition: 'Fresco' },
  'Lingote de hierro': { unitWeightKg: 0.75, category: 'Materiales', condition: 'Fresco' },
  'Cristal volcánico': { unitWeightKg: 0.45, category: 'Materiales', condition: 'Fresco' },
  'Seda': { unitWeightKg: 0.12, category: 'Materiales', condition: 'Fresco' },
  'Pluma': { unitWeightKg: 0.06, category: 'Materiales', condition: 'Fresco' },
  'Colmillo': { unitWeightKg: 0.2, category: 'Materiales', condition: 'Fresco' },
  'Caparazón': { unitWeightKg: 0.65, category: 'Materiales', condition: 'Fresco' },
  'Veneno': { unitWeightKg: 0.12, category: 'Materiales', condition: 'Fresco' },
  'Madera de palma': { unitWeightKg: 0.65, category: 'Materiales', condition: 'Fresco' },
  'Madera de roble': { unitWeightKg: 0.85, category: 'Materiales', condition: 'Fresco' },
  'Madera de manglar': { unitWeightKg: 0.78, category: 'Materiales', condition: 'Fresco' },
  'Madera de ceniza': { unitWeightKg: 0.9, category: 'Materiales', condition: 'Fresco' },
  'Tablones': { unitWeightKg: 0.45, category: 'Materiales', condition: 'Fresco' },
  'Clavos de hierro': { unitWeightKg: 0.14, category: 'Materiales', condition: 'Fresco' },
  'Sal marina': { unitWeightKg: 0.18, category: 'Materiales', condition: 'Fresco' },
  'Miel silvestre': { unitWeightKg: 0.28, category: 'Comida y agua', condition: 'Fresco' },

  // Comida y agua
  'Coco': { unitWeightKg: 0.65, category: 'Comida y agua', condition: 'Fresco' },
  'Manzana': { unitWeightKg: 0.2, category: 'Comida y agua', condition: 'Fresco', spoilSeconds: 260 },
  'Plátano': { unitWeightKg: 0.18, category: 'Comida y agua', condition: 'Fresco', spoilSeconds: 220 },
  'Zanahoria': { unitWeightKg: 0.18, category: 'Comida y agua', condition: 'Fresco', spoilSeconds: 280 },
  'Bayas rojas': { unitWeightKg: 0.16, category: 'Comida y agua', condition: 'Fresco', spoilSeconds: 200 },
  'Bayas negras': { unitWeightKg: 0.16, category: 'Comida y agua', condition: 'Fresco', spoilSeconds: 200 },
  'Carne cruda': { unitWeightKg: 0.55, category: 'Comida y agua', condition: 'Fresco', spoilSeconds: 130 },
  'Carne ahumada': { unitWeightKg: 0.4, category: 'Comida y agua', condition: 'Fresco', spoilSeconds: 480 },
  'Carne estofada': { unitWeightKg: 0.45, category: 'Comida y agua', condition: 'Fresco', spoilSeconds: 460 },
  'Cangrejo': { unitWeightKg: 0.35, category: 'Comida y agua', condition: 'Fresco', spoilSeconds: 140 },
  'Agua dulce': { unitWeightKg: 0.6, category: 'Comida y agua', condition: 'Fresco' },
  'Pescado fresco': { unitWeightKg: 0.5, category: 'Comida y agua', condition: 'Fresco', spoilSeconds: 150 },
  'Pescado asado': { unitWeightKg: 0.4, category: 'Comida y agua', condition: 'Fresco', spoilSeconds: 480 },
  'Almeja': { unitWeightKg: 0.2, category: 'Comida y agua', condition: 'Fresco', spoilSeconds: 180 },
  'Seta silvestre': { unitWeightKg: 0.16, category: 'Comida y agua', condition: 'Fresco', spoilSeconds: 220 },
  'Sopa de setas': { unitWeightKg: 0.38, category: 'Comida y agua', condition: 'Fresco', spoilSeconds: 420 },
  'Ensalada tropical': { unitWeightKg: 0.32, category: 'Comida y agua', condition: 'Fresco', spoilSeconds: 360 },
  'Pescado salado': { unitWeightKg: 0.36, category: 'Comida y agua', condition: 'Fresco', spoilSeconds: 680 },
  'Cangrejo asado': { unitWeightKg: 0.32, category: 'Comida y agua', condition: 'Fresco', spoilSeconds: 440 },
  'Pan de coco': { unitWeightKg: 0.34, category: 'Comida y agua', condition: 'Fresco', spoilSeconds: 500 },
  'Bollo de miel': { unitWeightKg: 0.26, category: 'Comida y agua', condition: 'Fresco', spoilSeconds: 480 },
  'Brocheta real': { unitWeightKg: 0.44, category: 'Comida y agua', condition: 'Fresco', spoilSeconds: 460 },
  'Guiso del bosque': { unitWeightKg: 0.48, category: 'Comida y agua', condition: 'Fresco', spoilSeconds: 520 },
  'Pastel de bayas': { unitWeightKg: 0.4, category: 'Comida y agua', condition: 'Fresco', spoilSeconds: 440 },
  'Jugo tropical': { unitWeightKg: 0.35, category: 'Comida y agua', condition: 'Fresco', spoilSeconds: 380 },
  'Fruta confitada': { unitWeightKg: 0.22, category: 'Comida y agua', condition: 'Fresco', spoilSeconds: 620 },

  // Medicina
  'Vendaje': { unitWeightKg: 0.15, category: 'Medicina', condition: 'Fresco' },
  'Infusión herbal': { unitWeightKg: 0.28, category: 'Medicina', condition: 'Fresco' },
  'Té calmante': { unitWeightKg: 0.28, category: 'Medicina', condition: 'Fresco' },
  'Antiséptico': { unitWeightKg: 0.22, category: 'Medicina', condition: 'Fresco' },
  'Poción de vida': { unitWeightKg: 0.25, category: 'Medicina', condition: 'Fresco' },
  'Poción de vigor': { unitWeightKg: 0.25, category: 'Medicina', condition: 'Fresco' },
};

export const BACKPACK_MAX_WEIGHT = [15, 25, 38, 55];
export const BACKPACK_NAMES = [
  'Sin mochila',
  'Mochila de fibra',
  'Mochila de cuero reforzado',
  'Mochila expedicionaria',
];

export const ARMOR_NAMES = [
  'Sin armadura',
  'Armadura de cuero',
  'Armadura de hueso',
  'Armadura de hierro',
];

export const ARMOR_REDUCTION = [0, 0.25, 0.44, 0.62];

export const UPGRADE_TRACKS: Record<
  UpgradeTrackId,
  {
    title: string;
    description: string;
    baseItemName?: string;
    levels: UpgradeLevelDef[];
  }
> = {
  mochila: {
    title: 'Mochila',
    description: 'Aumenta drásticamente el peso máximo que puedes cargar.',
    levels: [
      {
        level: 1,
        label: 'Mochila de fibra',
        statLabel: '25 kg máx.',
        energyCost: 8,
        ingredients: [
          { name: 'Fibra', quantity: 4 },
          { name: 'Cuerda', quantity: 1 },
          { name: 'Tela de naufragio', quantity: 1 },
        ],
      },
      {
        level: 2,
        label: 'Mochila de cuero reforzado',
        statLabel: '38 kg máx.',
        energyCost: 12,
        ingredients: [
          { name: 'Piel', quantity: 4 },
          { name: 'Cuerda', quantity: 2 },
          { name: 'Seda', quantity: 2 },
        ],
      },
      {
        level: 3,
        label: 'Mochila expedicionaria',
        statLabel: '55 kg máx.',
        energyCost: 16,
        ingredients: [
          { name: 'Piel', quantity: 5 },
          { name: 'Lingote de hierro', quantity: 2 },
          { name: 'Cristal volcánico', quantity: 1 },
        ],
      },
    ],
  },
  hacha: {
    title: 'Hacha',
    description: 'Tala árboles más rápido y hace más daño cuerpo a cuerpo.',
    baseItemName: 'Hacha primitiva',
    levels: [
      {
        level: 1,
        label: 'Hacha reforzada +1',
        statLabel: 'Tala 32 · Daño 26',
        energyCost: 8,
        ingredients: [
          { name: 'Piedra afilada', quantity: 2 },
          { name: 'Resina', quantity: 2 },
        ],
      },
      {
        level: 2,
        label: 'Hacha de hierro +2',
        statLabel: 'Tala 46 · Daño 36',
        energyCost: 12,
        requiresCampfire: true,
        ingredients: [
          { name: 'Lingote de hierro', quantity: 2 },
          { name: 'Madera', quantity: 3 },
          { name: 'Cuerda', quantity: 1 },
        ],
      },
      {
        level: 3,
        label: 'Hacha volcánica +3',
        statLabel: 'Tala 64 · Daño 48',
        energyCost: 16,
        requiresCampfire: true,
        ingredients: [
          { name: 'Cristal volcánico', quantity: 2 },
          { name: 'Lingote de hierro', quantity: 2 },
          { name: 'Colmillo', quantity: 2 },
        ],
      },
    ],
  },
  pico: {
    title: 'Pico',
    description: 'Extrae roca, hierro, pedernal y cristales a gran velocidad.',
    baseItemName: 'Pico de hueso',
    levels: [
      {
        level: 1,
        label: 'Pico reforzado +1',
        statLabel: 'Minería 34',
        energyCost: 8,
        ingredients: [
          { name: 'Hueso', quantity: 3 },
          { name: 'Cuerda', quantity: 2 },
        ],
      },
      {
        level: 2,
        label: 'Pico de hierro +2',
        statLabel: 'Minería 48',
        energyCost: 12,
        requiresCampfire: true,
        ingredients: [
          { name: 'Lingote de hierro', quantity: 3 },
          { name: 'Madera', quantity: 2 },
        ],
      },
      {
        level: 3,
        label: 'Pico de obsidiana +3',
        statLabel: 'Minería 68',
        energyCost: 16,
        requiresCampfire: true,
        ingredients: [
          { name: 'Cristal volcánico', quantity: 3 },
          { name: 'Lingote de hierro', quantity: 2 },
        ],
      },
    ],
  },
  lanza: {
    title: 'Lanza',
    description: 'Aumenta daño, alcance y golpe crítico contra jefes y fauna.',
    baseItemName: 'Lanza',
    levels: [
      {
        level: 1,
        label: 'Lanza reforzada +1',
        statLabel: 'Daño 36',
        energyCost: 8,
        ingredients: [
          { name: 'Colmillo', quantity: 2 },
          { name: 'Cuerda', quantity: 2 },
        ],
      },
      {
        level: 2,
        label: 'Lanza de hierro +2',
        statLabel: 'Daño 50',
        energyCost: 12,
        requiresCampfire: true,
        ingredients: [
          { name: 'Lingote de hierro', quantity: 2 },
          { name: 'Piel', quantity: 2 },
          { name: 'Madera', quantity: 2 },
        ],
      },
      {
        level: 3,
        label: 'Lanza maestra volcánica +3',
        statLabel: 'Daño 68',
        energyCost: 16,
        requiresCampfire: true,
        ingredients: [
          { name: 'Cristal volcánico', quantity: 2 },
          { name: 'Lingote de hierro', quantity: 2 },
          { name: 'Veneno', quantity: 1 },
        ],
      },
    ],
  },
  arco: {
    title: 'Arco',
    description: 'Dispara flechas más veloz y con mayor daño a distancia.',
    baseItemName: 'Arco de caza',
    levels: [
      {
        level: 1,
        label: 'Arco tensado +1',
        statLabel: 'Flecha 32 daño',
        energyCost: 8,
        ingredients: [
          { name: 'Seda', quantity: 2 },
          { name: 'Madera', quantity: 2 },
        ],
      },
      {
        level: 2,
        label: 'Arco compuesto +2',
        statLabel: 'Flecha 46 daño',
        energyCost: 12,
        ingredients: [
          { name: 'Colmillo', quantity: 2 },
          { name: 'Seda', quantity: 3 },
          { name: 'Lingote de hierro', quantity: 1 },
        ],
      },
      {
        level: 3,
        label: 'Arco volcánico +3',
        statLabel: 'Flecha 64 daño',
        energyCost: 16,
        requiresCampfire: true,
        ingredients: [
          { name: 'Cristal volcánico', quantity: 2 },
          { name: 'Lingote de hierro', quantity: 2 },
          { name: 'Pluma', quantity: 4 },
        ],
      },
    ],
  },
  antorcha: {
    title: 'Antorcha',
    description: 'Expande el halo de luz nocturna y ahuyenta espectros.',
    baseItemName: 'Antorcha',
    levels: [
      {
        level: 1,
        label: 'Antorcha de brea +1',
        statLabel: 'Luz +35% · Daño 22',
        energyCost: 6,
        ingredients: [
          { name: 'Resina', quantity: 3 },
          { name: 'Carbón vegetal', quantity: 2 },
        ],
      },
      {
        level: 2,
        label: 'Antorcha solar +2',
        statLabel: 'Luz +70% · Daño 32',
        energyCost: 10,
        ingredients: [
          { name: 'Cristal volcánico', quantity: 1 },
          { name: 'Resina', quantity: 3 },
          { name: 'Tela de naufragio', quantity: 2 },
        ],
      },
      {
        level: 3,
        label: 'Faro portátil +3',
        statLabel: 'Luz máxima · Daño 44',
        energyCost: 14,
        ingredients: [
          { name: 'Cristal volcánico', quantity: 2 },
          { name: 'Lingote de hierro', quantity: 2 },
        ],
      },
    ],
  },
  escudo: {
    title: 'Escudo',
    description: 'Bloquea mayor porcentaje de daño recibido en combate.',
    baseItemName: 'Escudo de corteza',
    levels: [
      {
        level: 1,
        label: 'Escudo de caparazón +1',
        statLabel: 'Bloqueo +18% extra',
        energyCost: 8,
        ingredients: [
          { name: 'Caparazón', quantity: 1 },
          { name: 'Cuerda', quantity: 2 },
        ],
      },
      {
        level: 2,
        label: 'Escudo herrado +2',
        statLabel: 'Bloqueo +30% extra',
        energyCost: 12,
        requiresCampfire: true,
        ingredients: [
          { name: 'Lingote de hierro', quantity: 2 },
          { name: 'Tronco', quantity: 2 },
        ],
      },
      {
        level: 3,
        label: 'Égida de basalto +3',
        statLabel: 'Bloqueo +42% extra',
        energyCost: 16,
        requiresCampfire: true,
        ingredients: [
          { name: 'Cristal volcánico', quantity: 2 },
          { name: 'Lingote de hierro', quantity: 3 },
        ],
      },
    ],
  },
};

export const RECIPES: CraftingRecipe[] = [
  // ===== MUEBLES Y HOGAR =====
  {
    id: 'silla',
    name: 'Silla de madera',
    category: 'Muebles',
    description: 'Siéntate para descansar y come con +25% bono junto a una mesa.',
    energyCost: 5,
    ingredients: [
      { name: 'Tablones', quantity: 2 },
      { name: 'Cuerda', quantity: 1 },
    ],
    structureKind: 'chair',
  },
  {
    id: 'mesa',
    name: 'Mesa de madera',
    category: 'Muebles',
    description: 'Al sentarte cerca puedes disfrutar un banquete (+25% comida y moral).',
    energyCost: 7,
    ingredients: [
      { name: 'Tablones', quantity: 4 },
      { name: 'Madera de roble', quantity: 1 },
    ],
    structureKind: 'table',
  },
  {
    id: 'banco',
    name: 'Banco de jardín',
    category: 'Muebles',
    description: 'Banco amplio para sentarte junto a la fogata o el huerto.',
    energyCost: 6,
    ingredients: [
      { name: 'Madera de palma', quantity: 2 },
      { name: 'Tablones', quantity: 2 },
    ],
    structureKind: 'bench',
  },
  {
    id: 'cama',
    name: 'Cama artesanal',
    category: 'Muebles',
    description: 'Acuéstate para descansar o dormir. Marca tu punto de reaparición.',
    energyCost: 11,
    ingredients: [
      { name: 'Tablones', quantity: 4 },
      { name: 'Tela de naufragio', quantity: 2 },
      { name: 'Fibra', quantity: 4 },
      { name: 'Cuerda', quantity: 1 },
    ],
    structureKind: 'bed',
  },
  {
    id: 'farol',
    name: 'Farol de pie',
    category: 'Muebles',
    description: 'Luz cálida permanente para iluminar tu casa y comedor de noche.',
    energyCost: 6,
    ingredients: [
      { name: 'Madera de ceniza', quantity: 1 },
      { name: 'Resina', quantity: 2 },
      { name: 'Piedra', quantity: 2 },
    ],
    structureKind: 'lamp',
  },
  {
    id: 'alfombra',
    name: 'Alfombra tejida',
    category: 'Muebles',
    description: 'Decora tu hogar y suma comodidad al descansar cerca.',
    energyCost: 5,
    ingredients: [
      { name: 'Fibra', quantity: 4 },
      { name: 'Seda', quantity: 1 },
    ],
    structureKind: 'rug',
  },

  // ===== ALDEA Y CONSTRUCCIÓN =====
  {
    id: 'cofre',
    name: 'Colocar Cofre',
    category: 'Campamento',
    description: 'Almacena hasta 80 kg de objetos de forma permanente.',
    energyCost: 9,
    ingredients: [
      { name: 'Madera', quantity: 4 },
      { name: 'Cuerda', quantity: 1 },
      { name: 'Resina', quantity: 1 },
    ],
    structureKind: 'chest',
  },
  {
    id: 'casa',
    name: 'Construir Casa',
    category: 'Aldea',
    description: 'Cabaña de madera (+1 aldeano, punto de reaparición y abrigo total).',
    energyCost: 18,
    ingredients: [
      { name: 'Tronco', quantity: 4 },
      { name: 'Madera', quantity: 6 },
      { name: 'Cuerda', quantity: 2 },
      { name: 'Piedra', quantity: 4 },
    ],
    structureKind: 'house',
  },
  {
    id: 'casa_grande',
    name: 'Cabaña Grande',
    category: 'Aldea',
    description: 'Vivienda de piedra y madera (+2 aldeanos, calor y cura acelerada).',
    energyCost: 24,
    ingredients: [
      { name: 'Tronco', quantity: 6 },
      { name: 'Piedra', quantity: 8 },
      { name: 'Lingote de hierro', quantity: 2 },
      { name: 'Tela de naufragio', quantity: 2 },
    ],
    structureKind: 'big_house',
  },
  {
    id: 'huerto',
    name: 'Colocar Huerto',
    category: 'Aldea',
    description: 'Cultiva zanahorias, hierbas y bayas automáticamente.',
    energyCost: 10,
    ingredients: [
      { name: 'Madera', quantity: 3 },
      { name: 'Fibra', quantity: 4 },
      { name: 'Agua dulce', quantity: 1 },
    ],
    structureKind: 'garden',
  },
  {
    id: 'fogata',
    name: 'Colocar Fogata',
    category: 'Campamento',
    description: 'Calor, luz nocturna, cocina y fundición de hierro.',
    energyCost: 8,
    ingredients: [
      { name: 'Piedra', quantity: 3 },
      { name: 'Madera seca', quantity: 2 },
      { name: 'Pedernal', quantity: 1 },
    ],
    structureKind: 'campfire',
  },
  {
    id: 'refugio',
    name: 'Colocar Refugio',
    category: 'Campamento',
    description: 'Techo ligero para dormir y protegerte de la lluvia.',
    energyCost: 14,
    ingredients: [
      { name: 'Tronco', quantity: 2 },
      { name: 'Cuerda', quantity: 2 },
      { name: 'Tela de naufragio', quantity: 1 },
    ],
    structureKind: 'shelter',
  },
  {
    id: 'trampa',
    name: 'Colocar Trampa',
    category: 'Campamento',
    description: 'Atrapa cangrejos, conejos o presas automáticamente.',
    energyCost: 7,
    ingredients: [
      { name: 'Madera', quantity: 2 },
      { name: 'Cuerda', quantity: 1 },
      { name: 'Piedra', quantity: 1 },
    ],
    structureKind: 'trap',
  },

  // ===== ARMADURAS =====
  {
    id: 'armadura_cuero',
    name: 'Armadura de cuero',
    category: 'Armaduras',
    description: 'Reduce 25% el daño y te protege del frío nocturno.',
    energyCost: 10,
    ingredients: [
      { name: 'Piel', quantity: 3 },
      { name: 'Cuerda', quantity: 2 },
      { name: 'Fibra', quantity: 2 },
    ],
    armorTier: 1,
    resultItem: { name: 'Armadura de cuero', quantity: 1, unitWeightKg: 2.2, category: 'Armaduras', condition: 'Fresco' },
  },
  {
    id: 'armadura_hueso',
    name: 'Armadura de hueso',
    category: 'Armaduras',
    description: 'Reduce 44% el daño. Ideal para cazar lobos y cocodrilos.',
    energyCost: 14,
    ingredients: [
      { name: 'Hueso', quantity: 5 },
      { name: 'Piel', quantity: 3 },
      { name: 'Seda', quantity: 2 },
    ],
    armorTier: 2,
    resultItem: { name: 'Armadura de hueso', quantity: 1, unitWeightKg: 2.8, category: 'Armaduras', condition: 'Fresco' },
  },
  {
    id: 'armadura_hierro',
    name: 'Armadura de hierro',
    category: 'Armaduras',
    description: 'Reduce 62% el daño e inmuniza contra rasguños menores.',
    energyCost: 18,
    requiresCampfire: true,
    ingredients: [
      { name: 'Lingote de hierro', quantity: 5 },
      { name: 'Piel', quantity: 3 },
      { name: 'Cristal volcánico', quantity: 1 },
    ],
    armorTier: 3,
    resultItem: { name: 'Armadura de hierro', quantity: 1, unitWeightKg: 3.9, category: 'Armaduras', condition: 'Fresco' },
  },
  {
    id: 'casco_explorador',
    name: 'Casco de explorador',
    category: 'Armaduras',
    description: '+12% defensa extra y pequeña luz frontal en la noche.',
    energyCost: 11,
    ingredients: [
      { name: 'Caparazón', quantity: 1 },
      { name: 'Piel', quantity: 2 },
      { name: 'Resina', quantity: 2 },
    ],
    unlockHelmet: true,
    resultItem: { name: 'Casco de explorador', quantity: 1, unitWeightKg: 1.1, category: 'Armaduras', condition: 'Fresco' },
  },

  // ===== HERRAMIENTAS =====
  {
    id: 'mochila',
    name: 'Mochila de fibra',
    category: 'Herramientas',
    description: 'Aumenta tu carga de 15 kg a 25 kg (mejorable hasta 55 kg en Mejoras).',
    energyCost: 10,
    ingredients: [
      { name: 'Fibra', quantity: 4 },
      { name: 'Cuerda', quantity: 1 },
      { name: 'Tela de naufragio', quantity: 1 },
    ],
    unlockBackpack: true,
  },
  {
    id: 'hacha',
    name: 'Hacha primitiva',
    category: 'Herramientas',
    description: 'Corta árboles y troncos mucho más rápido.',
    energyCost: 6,
    ingredients: [
      { name: 'Madera', quantity: 2 },
      { name: 'Fibra', quantity: 2 },
      { name: 'Piedra afilada', quantity: 1 },
    ],
    resultItem: { name: 'Hacha primitiva', quantity: 1, unitWeightKg: 1.5, category: 'Herramientas', condition: 'Fresco' },
  },
  {
    id: 'pico',
    name: 'Pico de hueso',
    category: 'Herramientas',
    description: 'Extrae roca, hierro, pedernal y cristales.',
    energyCost: 7,
    ingredients: [
      { name: 'Madera', quantity: 2 },
      { name: 'Hueso', quantity: 2 },
      { name: 'Cuerda', quantity: 1 },
    ],
    resultItem: { name: 'Pico de hueso', quantity: 1, unitWeightKg: 1.4, category: 'Herramientas', condition: 'Fresco' },
  },
  {
    id: 'cana',
    name: 'Caña de pescar',
    category: 'Herramientas',
    description: 'Asegura capturas en los bancos de pesca de la costa.',
    energyCost: 6,
    ingredients: [
      { name: 'Madera', quantity: 2 },
      { name: 'Cuerda', quantity: 1 },
      { name: 'Hueso', quantity: 1 },
    ],
    resultItem: { name: 'Caña de pescar', quantity: 1, unitWeightKg: 0.85, category: 'Herramientas', condition: 'Fresco' },
  },
  {
    id: 'linterna',
    name: 'Linterna de cristal',
    category: 'Herramientas',
    description: 'Ilumina un área amplia automáticamente de noche.',
    energyCost: 10,
    ingredients: [
      { name: 'Lingote de hierro', quantity: 1 },
      { name: 'Cristal volcánico', quantity: 1 },
      { name: 'Resina', quantity: 2 },
    ],
    resultItem: { name: 'Linterna', quantity: 1, unitWeightKg: 0.65, category: 'Herramientas', condition: 'Fresco' },
  },
  {
    id: 'brujula',
    name: 'Brújula náutica',
    category: 'Herramientas',
    description: 'Muestra los puntos clave y aldeanos en el minimapa.',
    energyCost: 8,
    ingredients: [
      { name: 'Lingote de hierro', quantity: 1 },
      { name: 'Bobina de cobre', quantity: 1 },
    ],
    resultItem: { name: 'Brújula', quantity: 1, unitWeightKg: 0.3, category: 'Herramientas', condition: 'Fresco' },
  },

  // ===== ARMAS Y DEFENSA =====
  {
    id: 'lanza',
    name: 'Lanza de caza',
    category: 'Armas y defensa',
    description: 'Alto daño y alcance contra depredadores y jefes.',
    energyCost: 6,
    ingredients: [
      { name: 'Madera', quantity: 2 },
      { name: 'Piedra afilada', quantity: 1 },
      { name: 'Resina', quantity: 1 },
    ],
    resultItem: { name: 'Lanza', quantity: 1, unitWeightKg: 1.2, category: 'Armas y defensa', condition: 'Fresco' },
  },
  {
    id: 'arco',
    name: 'Arco de caza',
    category: 'Armas y defensa',
    description: 'Dispara flechas a distancia. Muy efectivo contra monstruos.',
    energyCost: 8,
    ingredients: [
      { name: 'Madera', quantity: 3 },
      { name: 'Cuerda', quantity: 2 },
      { name: 'Seda', quantity: 1 },
    ],
    resultItem: { name: 'Arco de caza', quantity: 1, unitWeightKg: 1.0, category: 'Armas y defensa', condition: 'Fresco' },
  },
  {
    id: 'flechas',
    name: 'Flechas (×6)',
    category: 'Armas y defensa',
    description: 'Munición rápida para el arco de caza.',
    energyCost: 4,
    ingredients: [
      { name: 'Madera', quantity: 2 },
      { name: 'Pluma', quantity: 2 },
      { name: 'Piedra afilada', quantity: 1 },
    ],
    resultItem: { name: 'Flecha', quantity: 6, unitWeightKg: 0.08, category: 'Armas y defensa', condition: 'Fresco' },
  },
  {
    id: 'antorcha',
    name: 'Antorcha',
    category: 'Armas y defensa',
    description: 'Ilumina la noche y ahuyenta acechadores nocturnos.',
    energyCost: 4,
    ingredients: [
      { name: 'Madera seca', quantity: 1 },
      { name: 'Tela de naufragio', quantity: 1 },
      { name: 'Resina', quantity: 1 },
    ],
    resultItem: { name: 'Antorcha', quantity: 1, unitWeightKg: 0.7, category: 'Armas y defensa', condition: 'Fresco' },
  },
  {
    id: 'escudo',
    name: 'Escudo de corteza',
    category: 'Armas y defensa',
    description: 'Reduce 28% el daño recibido (mejorable en Mejoras).',
    energyCost: 9,
    ingredients: [
      { name: 'Tronco', quantity: 1 },
      { name: 'Piel', quantity: 1 },
      { name: 'Cuerda', quantity: 1 },
    ],
    resultItem: { name: 'Escudo de corteza', quantity: 1, unitWeightKg: 1.7, category: 'Armas y defensa', condition: 'Fresco' },
  },

  // ===== MATERIALES =====
  {
    id: 'cuerda',
    name: 'Cuerda',
    category: 'Materiales',
    description: 'Trenza 3 fibras para construir, mejorar y atar la balsa.',
    energyCost: 4,
    ingredients: [{ name: 'Fibra', quantity: 3 }],
    resultItem: { name: 'Cuerda', quantity: 1, unitWeightKg: 0.3, category: 'Materiales', condition: 'Fresco' },
  },
  {
    id: 'carbon',
    name: 'Carbón vegetal',
    category: 'Materiales',
    description: 'Requiere fogata. Necesario para fundir y crear antiséptico.',
    energyCost: 2,
    requiresCampfire: true,
    ingredients: [{ name: 'Madera seca', quantity: 2 }],
    resultItem: { name: 'Carbón vegetal', quantity: 2, unitWeightKg: 0.22, category: 'Materiales', condition: 'Fresco' },
  },
  {
    id: 'lingote_hierro',
    name: 'Fundir Lingote de hierro',
    category: 'Materiales',
    description: 'Requiere fogata. Clave para armaduras, casas grandes y mejoras.',
    energyCost: 5,
    requiresCampfire: true,
    ingredients: [
      { name: 'Mineral de hierro', quantity: 2 },
      { name: 'Carbón vegetal', quantity: 1 },
    ],
    resultItem: { name: 'Lingote de hierro', quantity: 1, unitWeightKg: 0.75, category: 'Materiales', condition: 'Fresco' },
  },
  {
    id: 'tablones_madera',
    name: 'Tablones (×2)',
    category: 'Materiales',
    description: 'Corta 2 de madera común en tablones para muebles y camas.',
    energyCost: 3,
    ingredients: [{ name: 'Madera', quantity: 2 }],
    resultItem: { name: 'Tablones', quantity: 2, unitWeightKg: 0.45, category: 'Materiales', condition: 'Fresco' },
  },
  {
    id: 'tablones_roble',
    name: 'Tablones de roble (×3)',
    category: 'Materiales',
    description: 'Convierte madera fina de roble en 3 tablones resistentes.',
    energyCost: 3,
    ingredients: [{ name: 'Madera de roble', quantity: 1 }],
    resultItem: { name: 'Tablones', quantity: 3, unitWeightKg: 0.45, category: 'Materiales', condition: 'Fresco' },
  },
  {
    id: 'tablones_palma',
    name: 'Tablones de palma (×2)',
    category: 'Materiales',
    description: 'Sierra madera de palma ligera en 2 tablones útiles.',
    energyCost: 2,
    ingredients: [{ name: 'Madera de palma', quantity: 1 }],
    resultItem: { name: 'Tablones', quantity: 2, unitWeightKg: 0.45, category: 'Materiales', condition: 'Fresco' },
  },
  {
    id: 'tablones_manglar',
    name: 'Tablones de manglar (×3)',
    category: 'Materiales',
    description: 'Madera húmeda y densa rendidora para construir muebles.',
    energyCost: 3,
    ingredients: [{ name: 'Madera de manglar', quantity: 1 }],
    resultItem: { name: 'Tablones', quantity: 3, unitWeightKg: 0.45, category: 'Materiales', condition: 'Fresco' },
  },
  {
    id: 'tablones_ceniza',
    name: 'Tablones de ceniza (×4)',
    category: 'Materiales',
    description: 'Madera volcánica noble de gran rendimiento.',
    energyCost: 3,
    ingredients: [{ name: 'Madera de ceniza', quantity: 1 }],
    resultItem: { name: 'Tablones', quantity: 4, unitWeightKg: 0.45, category: 'Materiales', condition: 'Fresco' },
  },
  {
    id: 'clavos_hierro',
    name: 'Clavos de hierro (×4)',
    category: 'Materiales',
    description: 'Requiere fogata. Útiles para reforzar muebles y mejoras.',
    energyCost: 4,
    requiresCampfire: true,
    ingredients: [{ name: 'Lingote de hierro', quantity: 1 }],
    resultItem: { name: 'Clavos de hierro', quantity: 4, unitWeightKg: 0.14, category: 'Materiales', condition: 'Fresco' },
  },

  // ===== COMIDA Y AGUA =====
  {
    id: 'carne_ahumada',
    name: 'Ahumar carne',
    category: 'Comida y agua',
    description: 'Requiere fogata. Dura mucho y no atrae depredadores.',
    energyCost: 3,
    requiresCampfire: true,
    ingredients: [
      { name: 'Carne cruda', quantity: 1 },
      { name: 'Madera seca', quantity: 1 },
    ],
    resultItem: { name: 'Carne ahumada', quantity: 1, unitWeightKg: 0.4, category: 'Comida y agua', condition: 'Fresco' },
  },
  {
    id: 'pescado_asado',
    name: 'Asar pescado',
    category: 'Comida y agua',
    description: 'Requiere fogata. +38 Hambre, +22 Energía y +10 Cordura.',
    energyCost: 3,
    requiresCampfire: true,
    ingredients: [
      { name: 'Pescado fresco', quantity: 1 },
      { name: 'Madera seca', quantity: 1 },
    ],
    resultItem: { name: 'Pescado asado', quantity: 1, unitWeightKg: 0.4, category: 'Comida y agua', condition: 'Fresco' },
  },
  {
    id: 'carne_estofada',
    name: 'Carne estofada',
    category: 'Comida y agua',
    description: 'Requiere fogata. Banquete completo: +55 HAM, +25 SED, +25 EN.',
    energyCost: 4,
    requiresCampfire: true,
    ingredients: [
      { name: 'Carne cruda', quantity: 1 },
      { name: 'Zanahoria', quantity: 1 },
      { name: 'Agua dulce', quantity: 1 },
    ],
    resultItem: { name: 'Carne estofada', quantity: 1, unitWeightKg: 0.45, category: 'Comida y agua', condition: 'Fresco' },
  },
  {
    id: 'ensalada_tropical',
    name: 'Ensalada tropical',
    category: 'Comida y agua',
    description: 'Fresca y ligera: +26 HAM, +22 SED, +18 EN y +14 Cordura.',
    energyCost: 2,
    ingredients: [
      { name: 'Manzana', quantity: 1 },
      { name: 'Plátano', quantity: 1 },
      { name: 'Bayas rojas', quantity: 1 },
    ],
    resultItem: { name: 'Ensalada tropical', quantity: 1, unitWeightKg: 0.32, category: 'Comida y agua', condition: 'Fresco' },
  },
  {
    id: 'sopa_setas',
    name: 'Sopa de setas',
    category: 'Comida y agua',
    description: 'Requiere fogata. Recupera hambre, sed y salud.',
    energyCost: 4,
    requiresCampfire: true,
    ingredients: [
      { name: 'Seta silvestre', quantity: 2 },
      { name: 'Agua dulce', quantity: 1 },
    ],
    resultItem: { name: 'Sopa de setas', quantity: 1, unitWeightKg: 0.38, category: 'Comida y agua', condition: 'Fresco' },
  },
  {
    id: 'pescado_salado',
    name: 'Pescado salado',
    category: 'Comida y agua',
    description: 'Dura muchísimo sin pudrirse: +36 HAM, +14 EN y +8 Cordura.',
    energyCost: 2,
    ingredients: [
      { name: 'Pescado fresco', quantity: 1 },
      { name: 'Sal marina', quantity: 1 },
    ],
    resultItem: { name: 'Pescado salado', quantity: 1, unitWeightKg: 0.36, category: 'Comida y agua', condition: 'Fresco' },
  },
  {
    id: 'cangrejo_asado',
    name: 'Asar cangrejo',
    category: 'Comida y agua',
    description: 'Requiere fogata. +34 HAM, +16 EN y +8 Cordura.',
    energyCost: 3,
    requiresCampfire: true,
    ingredients: [
      { name: 'Cangrejo', quantity: 1 },
      { name: 'Madera seca', quantity: 1 },
    ],
    resultItem: { name: 'Cangrejo asado', quantity: 1, unitWeightKg: 0.32, category: 'Comida y agua', condition: 'Fresco' },
  },
  {
    id: 'pan_coco',
    name: 'Pan de coco',
    category: 'Comida y agua',
    description: 'Requiere fogata. Esponjoso y nutritivo: +42 HAM, +20 EN, +12 COR.',
    energyCost: 3,
    requiresCampfire: true,
    ingredients: [
      { name: 'Coco', quantity: 1 },
      { name: 'Plátano', quantity: 1 },
      { name: 'Sal marina', quantity: 1 },
    ],
    resultItem: { name: 'Pan de coco', quantity: 1, unitWeightKg: 0.34, category: 'Comida y agua', condition: 'Fresco' },
  },
  {
    id: 'bollo_miel',
    name: 'Bollo de miel',
    category: 'Comida y agua',
    description: 'Dulce energético: +30 HAM, +32 EN y +22 Cordura.',
    energyCost: 2,
    ingredients: [
      { name: 'Miel silvestre', quantity: 1 },
      { name: 'Coco', quantity: 1 },
    ],
    resultItem: { name: 'Bollo de miel', quantity: 1, unitWeightKg: 0.26, category: 'Comida y agua', condition: 'Fresco' },
  },
  {
    id: 'brocheta_real',
    name: 'Brocheta real',
    category: 'Comida y agua',
    description: 'Requiere fogata. Ideal en la mesa: +52 HAM, +22 SAL, +28 EN.',
    energyCost: 4,
    requiresCampfire: true,
    ingredients: [
      { name: 'Carne cruda', quantity: 1 },
      { name: 'Seta silvestre', quantity: 1 },
      { name: 'Sal marina', quantity: 1 },
    ],
    resultItem: { name: 'Brocheta real', quantity: 1, unitWeightKg: 0.44, category: 'Comida y agua', condition: 'Fresco' },
  },
  {
    id: 'guiso_bosque',
    name: 'Guiso del bosque',
    category: 'Comida y agua',
    description: 'Requiere fogata. Gran festín: +62 HAM, +28 SED, +24 SAL, +22 COR.',
    energyCost: 5,
    requiresCampfire: true,
    ingredients: [
      { name: 'Carne cruda', quantity: 1 },
      { name: 'Zanahoria', quantity: 1 },
      { name: 'Seta silvestre', quantity: 1 },
      { name: 'Agua dulce', quantity: 1 },
    ],
    resultItem: { name: 'Guiso del bosque', quantity: 1, unitWeightKg: 0.48, category: 'Comida y agua', condition: 'Fresco' },
  },
  {
    id: 'pastel_bayas',
    name: 'Pastel de bayas',
    category: 'Comida y agua',
    description: 'Requiere fogata. Delicioso: +44 HAM, +26 EN y +34 Cordura.',
    energyCost: 3,
    requiresCampfire: true,
    ingredients: [
      { name: 'Bayas rojas', quantity: 2 },
      { name: 'Miel silvestre', quantity: 1 },
      { name: 'Manzana', quantity: 1 },
    ],
    resultItem: { name: 'Pastel de bayas', quantity: 1, unitWeightKg: 0.4, category: 'Comida y agua', condition: 'Fresco' },
  },
  {
    id: 'jugo_tropical',
    name: 'Jugo tropical',
    category: 'Comida y agua',
    description: 'Refrescante: +46 SED, +26 EN y +18 Cordura.',
    energyCost: 2,
    ingredients: [
      { name: 'Coco', quantity: 1 },
      { name: 'Plátano', quantity: 1 },
      { name: 'Miel silvestre', quantity: 1 },
    ],
    resultItem: { name: 'Jugo tropical', quantity: 1, unitWeightKg: 0.35, category: 'Comida y agua', condition: 'Fresco' },
  },
  {
    id: 'fruta_confitada',
    name: 'Fruta confitada',
    category: 'Comida y agua',
    description: 'No se pudre rápido: +24 HAM, +28 EN y +16 Cordura.',
    energyCost: 2,
    ingredients: [
      { name: 'Manzana', quantity: 1 },
      { name: 'Miel silvestre', quantity: 1 },
    ],
    resultItem: { name: 'Fruta confitada', quantity: 1, unitWeightKg: 0.22, category: 'Comida y agua', condition: 'Fresco' },
  },

  // ===== MEDICINA =====
  {
    id: 'vendaje',
    name: 'Vendaje',
    category: 'Medicina',
    description: 'Cura heridas y recupera +26 Salud.',
    energyCost: 3,
    ingredients: [
      { name: 'Tela de naufragio', quantity: 1 },
      { name: 'Fibra', quantity: 1 },
    ],
    resultItem: { name: 'Vendaje', quantity: 1, unitWeightKg: 0.15, category: 'Medicina', condition: 'Fresco' },
  },
  {
    id: 'infusion',
    name: 'Infusión herbal',
    category: 'Medicina',
    description: 'Requiere fogata. Sana +20 Salud, +24 Cordura y +22 Sed.',
    energyCost: 3,
    requiresCampfire: true,
    ingredients: [
      { name: 'Hierbas medicinales', quantity: 2 },
      { name: 'Agua dulce', quantity: 1 },
    ],
    resultItem: { name: 'Infusión herbal', quantity: 1, unitWeightKg: 0.28, category: 'Medicina', condition: 'Fresco' },
  },
  {
    id: 'te_calmante',
    name: 'Té calmante de miel',
    category: 'Medicina',
    description: 'Requiere fogata. +30 Salud, +42 Cordura y +32 Sed.',
    energyCost: 3,
    requiresCampfire: true,
    ingredients: [
      { name: 'Hierbas medicinales', quantity: 1 },
      { name: 'Miel silvestre', quantity: 1 },
      { name: 'Agua dulce', quantity: 1 },
    ],
    resultItem: { name: 'Té calmante', quantity: 1, unitWeightKg: 0.28, category: 'Medicina', condition: 'Fresco' },
  },
  {
    id: 'antiseptico',
    name: 'Antiséptico natural',
    category: 'Medicina',
    description: 'Cura +40 Salud, cierra todas las heridas y calma la mente.',
    energyCost: 4,
    ingredients: [
      { name: 'Hierbas medicinales', quantity: 1 },
      { name: 'Resina', quantity: 1 },
      { name: 'Carbón vegetal', quantity: 1 },
    ],
    resultItem: { name: 'Antiséptico', quantity: 1, unitWeightKg: 0.22, category: 'Medicina', condition: 'Fresco' },
  },
  {
    id: 'pocion_vida',
    name: 'Poción de vida',
    category: 'Medicina',
    description: 'Elixir volcánico: +75 Salud instantánea y cura todo.',
    energyCost: 5,
    requiresCampfire: true,
    ingredients: [
      { name: 'Hierbas medicinales', quantity: 2 },
      { name: 'Cristal volcánico', quantity: 1 },
      { name: 'Agua dulce', quantity: 1 },
    ],
    resultItem: { name: 'Poción de vida', quantity: 1, unitWeightKg: 0.25, category: 'Medicina', condition: 'Fresco' },
  },
  {
    id: 'pocion_vigor',
    name: 'Poción de vigor',
    category: 'Medicina',
    description: 'Restaura +85 Energía y +35 Cordura al instante.',
    energyCost: 4,
    requiresCampfire: true,
    ingredients: [
      { name: 'Plátano', quantity: 1 },
      { name: 'Bayas rojas', quantity: 2 },
      { name: 'Agua dulce', quantity: 1 },
    ],
    resultItem: { name: 'Poción de vigor', quantity: 1, unitWeightKg: 0.25, category: 'Medicina', condition: 'Fresco' },
  },
];

export const MISSIONS: MissionDef[] = [
  {
    id: 'm_gather_5',
    title: 'Primeros recursos',
    description: 'Recolecta 5 recursos naturales en la isla.',
    category: 'Supervivencia',
    goal: 5,
    rewardText: '+3 Madera · +3 Fibra · +2 Coco',
    rewards: [
      { name: 'Madera', quantity: 3 },
      { name: 'Fibra', quantity: 3 },
      { name: 'Coco', quantity: 2 },
    ],
  },
  {
    id: 'm_craft_3',
    title: 'Manos hábiles',
    description: 'Fabrica 3 herramientas, estructuras o suministros.',
    category: 'Supervivencia',
    goal: 3,
    rewardText: '+2 Cuerda · +2 Resina · +1 Vendaje',
    rewards: [
      { name: 'Cuerda', quantity: 2 },
      { name: 'Resina', quantity: 2 },
      { name: 'Vendaje', quantity: 1 },
    ],
  },
  {
    id: 'm_chest_1',
    title: 'Almacén seguro',
    description: 'Construye tu primer Cofre para guardar botín.',
    category: 'Aldea',
    goal: 1,
    rewardText: '+3 Madera · +2 Piedra · +1 Agua dulce',
    rewards: [
      { name: 'Madera', quantity: 3 },
      { name: 'Piedra', quantity: 2 },
      { name: 'Agua dulce', quantity: 1 },
    ],
  },
  {
    id: 'm_backpack_1',
    title: 'Carga pesada',
    description: 'Mejora tu mochila al menos al nivel 1.',
    category: 'Mejoras',
    goal: 1,
    rewardText: '+2 Piel · +2 Cuerda',
    rewards: [
      { name: 'Piel', quantity: 2 },
      { name: 'Cuerda', quantity: 2 },
    ],
  },
  {
    id: 'm_hunt_3',
    title: 'Defensor de la isla',
    description: 'Derrota a 3 animales salvajes o monstruos.',
    category: 'Combate',
    goal: 3,
    rewardText: '+2 Carne ahumada · +2 Hueso · +2 Piel',
    rewards: [
      { name: 'Carne ahumada', quantity: 2 },
      { name: 'Hueso', quantity: 2 },
      { name: 'Piel', quantity: 2 },
    ],
    healBonus: 20,
  },
  {
    id: 'm_house_1',
    title: 'Hogar en Isla Cuervo',
    description: 'Construye tu primera Casa para alojar aldeanos.',
    category: 'Aldea',
    goal: 1,
    rewardText: '+4 Madera · +2 Lingote de hierro · +1 Poción de vigor',
    rewards: [
      { name: 'Madera', quantity: 4 },
      { name: 'Lingote de hierro', quantity: 2 },
      { name: 'Poción de vigor', quantity: 1 },
    ],
  },
  {
    id: 'm_villager_1',
    title: 'Primer aldeano',
    description: 'Recluta o rescata a tu primer aldeano.',
    category: 'Aldea',
    goal: 1,
    rewardText: '+3 Carne estofada · +2 Cuerda',
    rewards: [
      { name: 'Carne estofada', quantity: 3 },
      { name: 'Cuerda', quantity: 2 },
    ],
  },
  {
    id: 'm_upgrade_2',
    title: 'Forja de mejoras',
    description: 'Realiza 2 mejoras de equipo o mochila.',
    category: 'Mejoras',
    goal: 2,
    rewardText: '+2 Mineral de hierro · +1 Cristal volcánico',
    rewards: [
      { name: 'Mineral de hierro', quantity: 2 },
      { name: 'Cristal volcánico', quantity: 1 },
    ],
  },
  {
    id: 'm_armor_1',
    title: 'Piel curtida',
    description: 'Fabrica una Armadura (cuero, hueso o hierro).',
    category: 'Combate',
    goal: 1,
    rewardText: '+1 Poción de vida · +2 Antiséptico',
    rewards: [
      { name: 'Poción de vida', quantity: 1 },
      { name: 'Antiséptico', quantity: 2 },
    ],
  },
  {
    id: 'm_explore_5',
    title: 'Cartógrafo de la isla',
    description: 'Explora 5 biomas distintos de Isla Cuervo.',
    category: 'Exploración',
    goal: 5,
    rewardText: '+1 Brújula · +2 Poción de vigor',
    rewards: [
      { name: 'Brújula', quantity: 1 },
      { name: 'Poción de vigor', quantity: 2 },
    ],
  },
  {
    id: 'm_hunt_10',
    title: 'Cazador legendario',
    description: 'Derrota a 10 criaturas o monstruos.',
    category: 'Combate',
    goal: 10,
    rewardText: '+2 Cristal volcánico · +3 Lingote de hierro',
    rewards: [
      { name: 'Cristal volcánico', quantity: 2 },
      { name: 'Lingote de hierro', quantity: 3 },
    ],
    healBonus: 35,
  },
  {
    id: 'm_village_3',
    title: 'Pueblo próspero',
    description: 'Ten al menos 3 aldeanos en tu aldea.',
    category: 'Aldea',
    goal: 3,
    rewardText: '+2 Poción de vida · +3 Carne estofada · +3 Lingote de hierro',
    rewards: [
      { name: 'Poción de vida', quantity: 2 },
      { name: 'Carne estofada', quantity: 3 },
      { name: 'Lingote de hierro', quantity: 3 },
    ],
  },
  {
    id: 'm_gather_30',
    title: 'Maestro recolector',
    description: 'Recolecta 30 recursos en la isla.',
    category: 'Supervivencia',
    goal: 30,
    rewardText: '+5 Tronco · +4 Mineral de hierro',
    rewards: [
      { name: 'Tronco', quantity: 5 },
      { name: 'Mineral de hierro', quantity: 4 },
    ],
  },
];

export const ESCAPE_STAGE_COSTS: Record<
  'radio' | 'balsa' | 'baliza',
  { name: string; req: { name: string; quantity: number }[] }[]
> = {
  balsa: [
    { name: 'Base de troncos', req: [{ name: 'Tronco', quantity: 2 }, { name: 'Cuerda', quantity: 1 }] },
    { name: 'Casco sellado', req: [{ name: 'Madera', quantity: 3 }, { name: 'Resina', quantity: 1 }] },
    { name: 'Mástil y vela', req: [{ name: 'Tela de naufragio', quantity: 2 }, { name: 'Cuerda', quantity: 1 }] },
    { name: '¡Zarpar de la isla!', req: [] },
  ],
  baliza: [
    { name: 'Pira seca', req: [{ name: 'Madera seca', quantity: 3 }, { name: 'Piedra', quantity: 2 }] },
    { name: 'Combustible y tela', req: [{ name: 'Resina', quantity: 2 }, { name: 'Tela de naufragio', quantity: 1 }] },
    { name: '¡Encender señal!', req: [{ name: 'Pedernal', quantity: 1 }] },
  ],
  radio: [
    { name: 'Hallar radio averiada', req: [{ name: 'Radio averiada', quantity: 1 }] },
    { name: 'Instalar bobina', req: [{ name: 'Bobina de cobre', quantity: 1 }, { name: 'Resina', quantity: 1 }] },
    { name: 'Conectar batería', req: [{ name: 'Batería marina', quantity: 1 }] },
    { name: '¡Emitir SOS!', req: [] },
  ],
};

export const STRUCTURE_REFUNDS: Record<
  import('./types.ts').StructureKind,
  { label: string; items: { name: string; quantity: number }[] }
> = {
  campfire: {
    label: 'fogata',
    items: [
      { name: 'Piedra', quantity: 3 },
      { name: 'Madera seca', quantity: 1 },
      { name: 'Pedernal', quantity: 1 },
    ],
  },
  shelter: {
    label: 'refugio',
    items: [
      { name: 'Tronco', quantity: 2 },
      { name: 'Cuerda', quantity: 1 },
      { name: 'Tela de naufragio', quantity: 1 },
    ],
  },
  trap: {
    label: 'trampa',
    items: [
      { name: 'Madera', quantity: 2 },
      { name: 'Cuerda', quantity: 1 },
    ],
  },
  chest: {
    label: 'cofre',
    items: [
      { name: 'Madera', quantity: 4 },
      { name: 'Cuerda', quantity: 1 },
    ],
  },
  house: {
    label: 'casa',
    items: [
      { name: 'Tronco', quantity: 3 },
      { name: 'Madera', quantity: 4 },
      { name: 'Piedra', quantity: 3 },
    ],
  },
  big_house: {
    label: 'cabaña grande',
    items: [
      { name: 'Tronco', quantity: 4 },
      { name: 'Piedra', quantity: 6 },
      { name: 'Lingote de hierro', quantity: 1 },
    ],
  },
  garden: {
    label: 'huerto',
    items: [
      { name: 'Madera', quantity: 2 },
      { name: 'Fibra', quantity: 3 },
    ],
  },
  chair: {
    label: 'silla',
    items: [
      { name: 'Tablones', quantity: 2 },
      { name: 'Cuerda', quantity: 1 },
    ],
  },
  table: {
    label: 'mesa',
    items: [
      { name: 'Tablones', quantity: 4 },
      { name: 'Madera de roble', quantity: 1 },
    ],
  },
  bench: {
    label: 'banco',
    items: [
      { name: 'Madera de palma', quantity: 2 },
      { name: 'Tablones', quantity: 2 },
    ],
  },
  bed: {
    label: 'cama',
    items: [
      { name: 'Tablones', quantity: 4 },
      { name: 'Tela de naufragio', quantity: 2 },
      { name: 'Fibra', quantity: 3 },
    ],
  },
  lamp: {
    label: 'farol',
    items: [
      { name: 'Madera de ceniza', quantity: 1 },
      { name: 'Resina', quantity: 2 },
      { name: 'Piedra', quantity: 2 },
    ],
  },
  rug: {
    label: 'alfombra',
    items: [
      { name: 'Fibra', quantity: 4 },
      { name: 'Seda', quantity: 1 },
    ],
  },
};
