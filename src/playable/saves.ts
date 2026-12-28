import type { MapId } from './maps.ts';
import type { ZoneId } from './types.ts';

export const LEGACY_SAVE_KEY = 'isla_cuervo_playable_v1';
export const SAVES_INDEX_KEY = 'isla_cuervo_saves_index_v1';
export const SAVE_SLOT_PREFIX = 'isla_cuervo_save_slot_';

export interface SaveSlotMeta {
  id: string;
  mapId: MapId;
  mapName: string;
  day: number;
  clock: string;
  zone: ZoneId;
  houseCount: number;
  villagerCount: number;
  health: number;
  updatedAt: number;
}

export function listSaveSlots(): SaveSlotMeta[] {
  try {
    const raw = window.localStorage.getItem(SAVES_INDEX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SaveSlotMeta[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((s) => s && typeof s.id === 'string')
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  } catch {
    return [];
  }
}

function writeSaveIndex(list: SaveSlotMeta[]): void {
  try {
    window.localStorage.setItem(SAVES_INDEX_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

export function createSaveSlotId(mapId: MapId): string {
  return `${mapId}_${Date.now().toString(36)}_${Math.floor(Math.random() * 1e4).toString(36)}`;
}

export function writeSaveSlotData<T>(meta: SaveSlotMeta, data: T): boolean {
  try {
    window.localStorage.setItem(`${SAVE_SLOT_PREFIX}${meta.id}`, JSON.stringify(data));
    const current = listSaveSlots().filter((s) => s.id !== meta.id);
    current.unshift(meta);
    // Keep up to 24 saved runs cleanly
    const trimmed = current.slice(0, 24);
    for (const dropped of current.slice(24)) {
      try {
        window.localStorage.removeItem(`${SAVE_SLOT_PREFIX}${dropped.id}`);
      } catch {
        // ignore
      }
    }
    writeSaveIndex(trimmed);
    return true;
  } catch {
    return false;
  }
}

export function readSaveSlotData<T>(slotId: string): T | null {
  try {
    const raw = window.localStorage.getItem(`${SAVE_SLOT_PREFIX}${slotId}`);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function deleteSaveSlot(slotId: string): SaveSlotMeta[] {
  try {
    window.localStorage.removeItem(`${SAVE_SLOT_PREFIX}${slotId}`);
  } catch {
    // ignore
  }
  const next = listSaveSlots().filter((s) => s.id !== slotId);
  writeSaveIndex(next);
  return next;
}

export function migrateLegacySaveIfNeeded(): SaveSlotMeta[] {
  const existing = listSaveSlots();
  if (existing.length > 0) return existing;
  try {
    const legacyRaw = window.localStorage.getItem(LEGACY_SAVE_KEY);
    if (!legacyRaw) return existing;
    const parsed = JSON.parse(legacyRaw) as {
      day?: number;
      minutes?: number;
      health?: number;
      structures?: { kind?: string }[];
      villagers?: { rescued?: boolean }[];
    };
    if (!parsed || typeof parsed.day !== 'number') return existing;
    const mins = parsed.minutes ?? 9 * 60 + 20;
    const h = Math.floor(mins / 60) % 24;
    const m = Math.floor(mins % 60);
    const id = 'legacy_isla_cuervo';
    const meta: SaveSlotMeta = {
      id,
      mapId: 'isla_cuervo',
      mapName: 'Isla Cuervo (Anterior)',
      day: parsed.day,
      clock: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`,
      zone: 'Campamento',
      houseCount: (parsed.structures ?? []).filter((s) => s.kind === 'house' || s.kind === 'big_house').length,
      villagerCount: (parsed.villagers ?? []).filter((v) => v.rescued).length,
      health: Math.round(parsed.health ?? 100),
      updatedAt: Date.now(),
    };
    window.localStorage.setItem(`${SAVE_SLOT_PREFIX}${id}`, legacyRaw);
    writeSaveIndex([meta]);
    return [meta];
  } catch {
    return existing;
  }
}

export function formatRelativeDate(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'hace un momento';
  if (diffSec < 3600) return `hace ${Math.floor(diffSec / 60)} min`;
  if (diffSec < 86400) return `hace ${Math.floor(diffSec / 3600)} h`;
  return `hace ${Math.floor(diffSec / 86400)} d`;
}
