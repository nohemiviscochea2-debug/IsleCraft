import type { CraftingRecipe, ItemCategory, ItemCondition } from './types.ts';

export interface ItemMeta {
  unitWeightKg: number;
  category: ItemCategory;
  condition: ItemCondition;
  spoilSeconds?: number;
}

export const ITEM_META: Record<string, ItemMeta> = {
  'Pedernal': { unitWeightKg: 0.25, category: 'Herramientas', condition: 'Usado' },
  'Piedra afilada': { unitWeightKg: 0.45, category: 'Herramientas', condition: 'Usado' },
  'Hacha primitiva': { unitWeightKg: 1.5, category: 'Herramientas', condition: 'Fresco' },
  'Pico de hueso': { unitWeightKg: 1.4, category: 'Herramientas', condition: 'Fresco' },
  'Lanza': { unitWeightKg: 1.2, category: 'Armas y defensa', condition: 'Fresco' },
  'Antorcha': { unitWeightKg: 0.7, category: 'Armas y defensa', condition: 'Fresco' },
  'Mochila de fibra': { unitWeightKg: 0.6, category: 'Herramientas', condition: 'Fresco' },
  'Madera': { unitWeightKg: 0.8, category: 'Materiales', condition: 'Fresco' },
  'Madera seca': { unitWeightKg: 0.6, category: 'Materiales', condition: 'Fresco' },
  'Tronco': { unitWeightKg: 2.0, category: 'Materiales', condition: 'Fresco' },
  'Fibra': { unitWeightKg: 0.2, category: 'Materiales', condition: 'Fresco' },
  'Piedra': { unitWeightKg: 0.75, category: 'Materiales', condition: 'Fresco' },
  'Resina': { unitWeightKg: 0.25, category: 'Materiales', condition: 'Fresco' },
  'Cuerda': { unitWeightKg: 0.35, category: 'Materiales', condition: 'Fresco' },
  'Hueso': { unitWeightKg: 0.35, category: 'Materiales', condition: 'Fresco' },
  'Piel': { unitWeightKg: 0.6, category: 'Materiales', condition: 'Fresco' },
  'Tela de naufragio': { unitWeightKg: 0.6, category: 'Materiales', condition: 'Usado' },
  'Bobina de cobre': { unitWeightKg: 0.4, category: 'Materiales', condition: 'Usado' },
  'Batería marina': { unitWeightKg: 1.5, category: 'Materiales', condition: 'Usado' },
  'Radio averiada': { unitWeightKg: 1.3, category: 'Herramientas', condition: 'Roto' },
  'Hierbas medicinales': { unitWeightKg: 0.15, category: 'Materiales', condition: 'Fresco' },
  'Coco': { unitWeightKg: 0.75, category: 'Comida y agua', condition: 'Fresco' },
  'Bayas rojas': { unitWeightKg: 0.2, category: 'Comida y agua', condition: 'Fresco', spoilSeconds: 180 },
  'Bayas negras': { unitWeightKg: 0.2, category: 'Comida y agua', condition: 'Fresco', spoilSeconds: 180 },
  'Carne cruda': { unitWeightKg: 0.6, category: 'Comida y agua', condition: 'Fresco', spoilSeconds: 110 },
  'Carne ahumada': { unitWeightKg: 0.45, category: 'Comida y agua', condition: 'Fresco', spoilSeconds: 420 },
  'Cangrejo': { unitWeightKg: 0.35, category: 'Comida y agua', condition: 'Fresco', spoilSeconds: 120 },
  'Agua dulce': { unitWeightKg: 0.7, category: 'Comida y agua', condition: 'Fresco' },
  'Vendaje': { unitWeightKg: 0.15, category: 'Medicina', condition: 'Fresco' },
  'Infusión herbal': { unitWeightKg: 0.3, category: 'Medicina', condition: 'Fresco' },
};

export const RECIPES: CraftingRecipe[] = [
  {
    id: 'cuerda',
    name: 'Cuerda',
    category: 'Materiales',
    description: 'Trenza 3 fibras para construir y atar la balsa.',
    energyCost: 4,
    ingredients: [{ name: 'Fibra', quantity: 3 }],
    resultItem: { name: 'Cuerda', quantity: 1, unitWeightKg: 0.35, category: 'Materiales', condition: 'Fresco' },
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
    id: 'lanza',
    name: 'Lanza de caza',
    category: 'Armas y defensa',
    description: 'Alto daño y alcance contra jabalíes, cocodrilos y sombras.',
    energyCost: 6,
    ingredients: [
      { name: 'Madera', quantity: 2 },
      { name: 'Piedra afilada', quantity: 1 },
      { name: 'Resina', quantity: 1 },
    ],
    resultItem: { name: 'Lanza', quantity: 1, unitWeightKg: 1.2, category: 'Armas y defensa', condition: 'Fresco' },
  },
  {
    id: 'antorcha',
    name: 'Antorcha',
    category: 'Armas y defensa',
    description: 'Ilumina la noche y ahuyenta depredadores.',
    energyCost: 4,
    ingredients: [
      { name: 'Madera seca', quantity: 1 },
      { name: 'Tela de naufragio', quantity: 1 },
      { name: 'Resina', quantity: 1 },
    ],
    resultItem: { name: 'Antorcha', quantity: 1, unitWeightKg: 0.7, category: 'Armas y defensa', condition: 'Fresco' },
  },
  {
    id: 'fogata',
    name: 'Colocar Fogata',
    category: 'Campamento',
    description: 'Construye una fogata donde estás parado (calor, luz, cocinar).',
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
    description: 'Levanta un techo contra la lluvia y permite dormir seguro.',
    energyCost: 14,
    ingredients: [
      { name: 'Tronco', quantity: 2 },
      { name: 'Cuerda', quantity: 2 },
      { name: 'Tela de naufragio', quantity: 1 },
    ],
    structureKind: 'shelter',
  },
  {
    id: 'mochila',
    name: 'Mochila de fibra',
    category: 'Herramientas',
    description: 'Aumenta tu límite de carga de 15 kg a 23 kg.',
    energyCost: 10,
    ingredients: [
      { name: 'Fibra', quantity: 4 },
      { name: 'Cuerda', quantity: 1 },
      { name: 'Tela de naufragio', quantity: 1 },
    ],
    unlockBackpack: true,
  },
  {
    id: 'vendaje',
    name: 'Vendaje',
    category: 'Medicina',
    description: 'Cura heridas y recupera +24 Salud.',
    energyCost: 3,
    ingredients: [
      { name: 'Tela de naufragio', quantity: 1 },
      { name: 'Fibra', quantity: 1 },
    ],
    resultItem: { name: 'Vendaje', quantity: 1, unitWeightKg: 0.15, category: 'Medicina', condition: 'Fresco' },
  },
  {
    id: 'carne_ahumada',
    name: 'Ahumar carne',
    category: 'Comida y agua',
    description: 'Requiere fogata cercana. Dura más y no atrae bestias.',
    energyCost: 3,
    requiresCampfire: true,
    ingredients: [
      { name: 'Carne cruda', quantity: 1 },
      { name: 'Madera seca', quantity: 1 },
    ],
    resultItem: { name: 'Carne ahumada', quantity: 1, unitWeightKg: 0.45, category: 'Comida y agua', condition: 'Fresco' },
  },
  {
    id: 'infusion',
    name: 'Infusión herbal',
    category: 'Medicina',
    description: 'Requiere fogata cercana. Sana +18 Salud, +20 Cordura y +20 Sed.',
    energyCost: 3,
    requiresCampfire: true,
    ingredients: [
      { name: 'Hierbas medicinales', quantity: 2 },
      { name: 'Agua dulce', quantity: 1 },
    ],
    resultItem: { name: 'Infusión herbal', quantity: 1, unitWeightKg: 0.3, category: 'Medicina', condition: 'Fresco' },
  },
];

export const ESCAPE_STAGE_COSTS: Record<'radio' | 'balsa' | 'baliza', { name: string; req: { name: string; quantity: number }[] }[]> = {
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
