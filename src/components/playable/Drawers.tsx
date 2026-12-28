import { useEffect, useState } from 'react';
import {
  ARMOR_NAMES,
  BACKPACK_NAMES,
  ESCAPE_STAGE_COSTS,
  RECIPES,
  UPGRADE_TRACKS,
} from '../../playable/recipes.ts';
import {
  ACTION_BINDING_LABELS,
  DEFAULT_KEY_BINDINGS,
  formatKeyCode,
  presetToFlags,
  type ActionBindingKey,
  type ControlScheme,
  type FpsLimit,
  type GameSettings,
  type QualityPreset,
  type ResolutionScale,
} from '../../playable/settings.ts';
import type {
  EscapeRouteId,
  GameSnapshot,
  ItemCategory,
  UpgradeTrackId,
  VillagerRole,
} from '../../playable/types.ts';
import { ItemIcon } from './ItemIcon.tsx';
import {
  Anchor,
  ArrowLeftRight,
  Award,
  Check,
  Flame,
  Hammer,
  Home,
  Keyboard,
  Package,
  Play,
  Radio,
  RotateCcw,
  Settings,
  Shield,
  Sparkles,
  Trash2,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

// ===== INVENTORY DRAWER =====

interface InventoryDrawerProps {
  snap: GameSnapshot;
  onClose: () => void;
  onUse: (id: string) => void;
  onDrop: (id: string) => void;
  onOpenUpgrade: () => void;
}

const INV_TABS: ('Todo' | ItemCategory)[] = [
  'Todo',
  'Comida y agua',
  'Materiales',
  'Herramientas',
  'Armas y defensa',
  'Armaduras',
  'Medicina',
];

export function InventoryDrawer({ snap, onClose, onUse, onDrop, onOpenUpgrade }: InventoryDrawerProps) {
  const [filter, setFilter] = useState<'Todo' | ItemCategory>('Todo');
  const pct = Math.min(100, Math.round((snap.weightKg / snap.maxWeightKg) * 100));
  const overweight = snap.weightKg > snap.maxWeightKg;

  const items = filter === 'Todo' ? snap.inventory : snap.inventory.filter((i) => i.category === filter);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0b0f0e]/82 p-3 sm:p-5">
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col rounded-xl border border-[#d98a36]/30 bg-[#141a18] text-[#e8dfce] shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-[#e8dfce]/10 px-5 py-3">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-[#f4ecdc]">
              <Package className="h-4 w-4 text-[#d98a36]" />
              Mochila
            </h2>
            <span className="font-mono text-xs text-[#b8ae9a] tabular-nums">
              {snap.weightKg.toFixed(1)} / {snap.maxWeightKg} kg · {BACKPACK_NAMES[snap.backpackLevel] ?? 'Base'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenUpgrade}
              className="flex h-9 items-center gap-1.5 rounded-lg border border-[#d98a36]/50 bg-[#241c12] px-3 text-xs font-semibold text-[#f5cfa0] hover:bg-[#332617]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Mejorar
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar mochila"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#e8dfce]/15 bg-[#0e1211] text-[#cfc4ae] hover:border-[#d98a36]/60 hover:text-[#f4ecdc]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="space-y-2.5 border-b border-[#e8dfce]/10 px-5 py-2.5">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-[#cfc4ae]">
            <span className="flex items-center gap-1">
              <Shield className="h-3.5 w-3.5 text-[#a9c8e8]" />
              {ARMOR_NAMES[snap.armorTier]}
              {snap.hasHelmet ? ' + Casco' : ''}
            </span>
            {snap.hasLantern && <span className="text-[#7be8ff]">Linterna activa</span>}
            {snap.hasCompass && <span className="text-[#f2c779]">Brújula activa</span>}
          </div>

          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0e1211]">
            <div
              className={`h-full transition-all ${overweight ? 'bg-[#c4493b]' : pct > 78 ? 'bg-[#d98a36]' : 'bg-[#5c8f6a]'}`}
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="no-scrollbar flex items-center gap-1 overflow-x-auto pb-0.5">
            {INV_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition ${
                  filter === tab ? 'bg-[#d98a36] text-[#121614]' : 'bg-[#0e1211] text-[#b8ae9a] hover:text-[#f2e8d6]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="journal-scroll flex-1 overflow-y-auto px-5 py-3.5">
          {items.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#9e9482]">No hay objetos en esta categoría.</p>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {items.map((item) => {
                const isGear =
                  item.name === 'Hacha primitiva' ||
                  item.name === 'Pico de hueso' ||
                  item.name === 'Lanza' ||
                  item.name === 'Arco de caza' ||
                  item.name === 'Antorcha' ||
                  item.category === 'Armaduras';
                const canUse = item.category === 'Comida y agua' || item.category === 'Medicina' || isGear;
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2.5 rounded-lg border border-[#e8dfce]/10 bg-[#0e1211] px-3 py-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#e8dfce]/12 bg-[#161e1c]">
                        <ItemIcon name={item.name} size={30} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2">
                          <span className="truncate text-sm font-medium text-[#f2e8d6]">{item.name}</span>
                          <span className="font-mono text-xs text-[#d98a36] tabular-nums">×{item.quantity}</span>
                        </div>
                        <div className="mt-0.5 flex flex-wrap gap-x-2 font-mono text-[11px] text-[#9e9482] tabular-nums">
                          <span>{(item.quantity * item.unitWeightKg).toFixed(2)} kg</span>
                          <span>·</span>
                          <span
                            className={
                              item.condition === 'Podrido'
                                ? 'text-[#e06b5c]'
                                : item.condition === 'Roto'
                                  ? 'text-[#d98a36]'
                                  : 'text-[#8db898]'
                            }
                          >
                            {item.condition}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {canUse && (
                        <button
                          type="button"
                          onClick={() => onUse(item.id)}
                          className="min-h-[34px] rounded-md bg-[#d98a36] px-3 text-xs font-semibold text-[#121614] hover:bg-[#e59a47]"
                        >
                          {isGear ? 'Equipar' : 'Usar'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDrop(item.id)}
                        aria-label={`Soltar ${item.name}`}
                        className="flex h-[34px] w-[34px] items-center justify-center rounded-md border border-[#e8dfce]/15 bg-[#141a18] text-[#cfc4ae] hover:border-[#c4493b]/70 hover:text-[#e06b5c]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ===== CRAFT DRAWER =====

interface CraftDrawerProps {
  snap: GameSnapshot;
  onClose: () => void;
  onCraft: (recipeId: string) => void;
}

const CRAFT_TABS = [
  'Todo',
  'Muebles',
  'Aldea',
  'Campamento',
  'Armaduras',
  'Herramientas',
  'Armas y defensa',
  'Comida y agua',
  'Medicina',
  'Materiales',
] as const;

export function CraftDrawer({ snap, onClose, onCraft }: CraftDrawerProps) {
  const [filter, setFilter] = useState<(typeof CRAFT_TABS)[number]>('Todo');
  const countOf = (name: string) =>
    snap.inventory.filter((i) => i.name === name).reduce((s, i) => s + i.quantity, 0);

  const visible = filter === 'Todo' ? RECIPES : RECIPES.filter((r) => r.category === filter);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0b0f0e]/82 p-3 sm:p-5">
      <div className="flex max-h-[88vh] w-full max-w-4xl flex-col rounded-xl border border-[#d98a36]/30 bg-[#141a18] text-[#e8dfce] shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-[#e8dfce]/10 px-5 py-3">
          <div className="flex flex-wrap items-baseline gap-x-3">
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-[#f4ecdc]">
              <Hammer className="h-4 w-4 text-[#d98a36]" />
              Crafteo y Construcción
            </h2>
            <span className="font-mono text-xs text-[#cfc4ae] tabular-nums">
              EN {snap.energy}/100 · {snap.nearCampfire ? 'Con fogata cerca' : 'Sin fogata cerca'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar crafteo"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#e8dfce]/15 bg-[#0e1211] text-[#cfc4ae] hover:border-[#d98a36]/60"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="no-scrollbar flex items-center gap-1 overflow-x-auto border-b border-[#e8dfce]/10 px-5 py-2.5">
          {CRAFT_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition ${
                filter === tab ? 'bg-[#d98a36] text-[#121614]' : 'bg-[#0e1211] text-[#b8ae9a] hover:text-[#f2e8d6]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="journal-scroll flex-1 overflow-y-auto px-5 py-3.5">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {visible.map((r) => {
              const ownedBackpack = Boolean(r.unlockBackpack && snap.backpackLevel > 0);
              const needsFire = Boolean(r.requiresCampfire && !snap.nearCampfire);
              const hasAll = r.ingredients.every((ing) => countOf(ing.name) >= ing.quantity);
              const hasEnergy = snap.energy >= r.energyCost;
              const ready = hasAll && hasEnergy && !needsFire && !ownedBackpack;

              return (
                <div key={r.id} className="flex flex-col justify-between gap-2.5 rounded-lg border border-[#e8dfce]/10 bg-[#0e1211] p-3.5">
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#e8dfce]/12 bg-[#161e1c]">
                      <ItemIcon name={r.resultItem?.name ?? r.name} size={32} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-[#f2e8d6]">{r.name}</span>
                        <span className="shrink-0 font-mono text-[10px] text-[#9e9482]">
                          {r.requiresCampfire ? 'Req. fogata' : `${r.energyCost} EN`}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-snug text-[#b8ae9a]">{r.description}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-x-2.5 gap-y-1 font-mono text-[11px] tabular-nums">
                    {r.ingredients.map((ing) => {
                      const have = countOf(ing.name);
                      return (
                        <span key={ing.name} className={have >= ing.quantity ? 'text-[#8fd19e]' : 'text-[#d98474]'}>
                          {ing.name} {have}/{ing.quantity}
                        </span>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    disabled={!ready}
                    onClick={() => onCraft(r.id)}
                    className={`min-h-[38px] w-full rounded-lg px-4 text-xs font-semibold transition ${
                      ownedBackpack
                        ? 'border border-[#5c8f6a]/40 bg-[#18241c] text-[#8fd19e]'
                        : ready
                          ? 'bg-[#d98a36] text-[#121614] hover:bg-[#e59a47] active:scale-[0.98]'
                          : 'cursor-not-allowed border border-[#e8dfce]/10 bg-[#191f1d] text-[#7a7367]'
                    }`}
                  >
                    {ownedBackpack ? 'Ya tienes mochila' : r.structureKind ? 'Colocar en mundo' : 'Fabricar'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

// ===== CHEST DRAWER =====

interface ChestDrawerProps {
  snap: GameSnapshot;
  onClose: () => void;
  onDeposit: (itemId: string, qty: number) => void;
  onWithdraw: (itemId: string, qty: number) => void;
}

export function ChestDrawer({ snap, onClose, onDeposit, onWithdraw }: ChestDrawerProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0b0f0e]/84 p-3 sm:p-5">
      <div className="flex max-h-[88vh] w-full max-w-4xl flex-col rounded-xl border border-[#d98a36]/35 bg-[#141a18] text-[#e8dfce] shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-[#e8dfce]/10 px-5 py-3">
          <div className="flex items-baseline gap-3">
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-[#f4ecdc]">
              <ArrowLeftRight className="h-4 w-4 text-[#d98a36]" />
              {snap.openChestLabel}
            </h2>
            <span className="font-mono text-xs text-[#b8ae9a] tabular-nums">
              Cofre {snap.chestWeightKg.toFixed(1)}/{snap.chestMaxWeightKg} kg · Mochila {snap.weightKg.toFixed(1)}/{snap.maxWeightKg} kg
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar cofre"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#e8dfce]/15 bg-[#0e1211] text-[#cfc4ae] hover:border-[#d98a36]/60"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="journal-scroll grid flex-1 grid-cols-1 gap-4 overflow-y-auto p-4 sm:grid-cols-2">
          {/* Mochila */}
          <div className="flex flex-col gap-2">
            <div className="font-mono text-xs uppercase tracking-wider text-[#d98a36]">Tu mochila → Guardar</div>
            {snap.inventory.length === 0 ? (
              <p className="rounded-lg border border-[#e8dfce]/10 bg-[#0e1211] p-4 text-center text-xs text-[#9e9482]">
                Mochila vacía
              </p>
            ) : (
              snap.inventory.map((it) => (
                <div key={it.id} className="flex items-center justify-between gap-2 rounded-lg border border-[#e8dfce]/10 bg-[#0e1211] px-2.5 py-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <ItemIcon name={it.name} size={26} />
                    <span className="truncate text-xs font-medium text-[#f2e8d6]">
                      {it.name} <span className="font-mono text-[#d98a36]">×{it.quantity}</span>
                    </span>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      onClick={() => onDeposit(it.id, 1)}
                      className="rounded bg-[#242e2a] px-2 py-1 text-[11px] font-semibold hover:bg-[#33423c]"
                    >
                      +1
                    </button>
                    {it.quantity > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeposit(it.id, it.quantity)}
                        className="rounded bg-[#d98a36] px-2 py-1 text-[11px] font-semibold text-[#121614] hover:bg-[#e59a47]"
                      >
                        Todo
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Cofre */}
          <div className="flex flex-col gap-2">
            <div className="font-mono text-xs uppercase tracking-wider text-[#8fd19e]">En el cofre → Sacar</div>
            {snap.openChestItems.length === 0 ? (
              <p className="rounded-lg border border-[#e8dfce]/10 bg-[#0e1211] p-4 text-center text-xs text-[#9e9482]">
                Cofre vacío
              </p>
            ) : (
              snap.openChestItems.map((it) => (
                <div key={it.id} className="flex items-center justify-between gap-2 rounded-lg border border-[#e8dfce]/10 bg-[#0e1211] px-2.5 py-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <ItemIcon name={it.name} size={26} />
                    <span className="truncate text-xs font-medium text-[#f2e8d6]">
                      {it.name} <span className="font-mono text-[#8fd19e]">×{it.quantity}</span>
                    </span>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      onClick={() => onWithdraw(it.id, 1)}
                      className="rounded bg-[#242e2a] px-2 py-1 text-[11px] font-semibold hover:bg-[#33423c]"
                    >
                      +1
                    </button>
                    {it.quantity > 1 && (
                      <button
                        type="button"
                        onClick={() => onWithdraw(it.id, it.quantity)}
                        className="rounded bg-[#5c8f6a] px-2 py-1 text-[11px] font-semibold text-[#101812] hover:bg-[#70ab80]"
                      >
                        Todo
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ===== UPGRADE DRAWER =====

interface UpgradeDrawerProps {
  snap: GameSnapshot;
  onClose: () => void;
  onUpgrade: (track: UpgradeTrackId) => void;
}

const TRACK_ORDER: UpgradeTrackId[] = ['mochila', 'hacha', 'pico', 'lanza', 'arco', 'antorcha', 'escudo'];

export function UpgradeDrawer({ snap, onClose, onUpgrade }: UpgradeDrawerProps) {
  const countOf = (name: string) =>
    snap.inventory.filter((i) => i.name === name).reduce((s, i) => s + i.quantity, 0);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0b0f0e]/82 p-3 sm:p-5">
      <div className="flex max-h-[88vh] w-full max-w-4xl flex-col rounded-xl border border-[#d98a36]/35 bg-[#141a18] text-[#e8dfce] shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-[#e8dfce]/10 px-5 py-3">
          <div className="flex flex-wrap items-baseline gap-x-3">
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-[#f4ecdc]">
              <Sparkles className="h-4 w-4 text-[#ffd275]" />
              Mejorar Equipo y Mochila
            </h2>
            <span className="font-mono text-xs text-[#cfc4ae]">
              EN {snap.energy}/100 · {snap.nearCampfire ? 'Fogata encendida cerca' : 'Algunas mejoras piden fogata'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar mejoras"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#e8dfce]/15 bg-[#0e1211] text-[#cfc4ae]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="journal-scroll flex-1 overflow-y-auto p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {TRACK_ORDER.map((track) => {
              const def = UPGRADE_TRACKS[track];
              const curLv = track === 'mochila' ? snap.backpackLevel : snap.gearLevels[track];
              const nextDef = def.levels[curLv];
              const ownsBase = !def.baseItemName || countOf(def.baseItemName) > 0;
              const isMax = !nextDef;
              const needsFire = Boolean(nextDef?.requiresCampfire && !snap.nearCampfire);
              const hasAll = Boolean(nextDef && nextDef.ingredients.every((ing) => countOf(ing.name) >= ing.quantity));
              const hasEnergy = Boolean(nextDef && snap.energy >= nextDef.energyCost);
              const ready = !isMax && ownsBase && !needsFire && hasAll && hasEnergy;

              return (
                <div key={track} className="flex flex-col justify-between gap-3 rounded-lg border border-[#e8dfce]/12 bg-[#0e1211] p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#d98a36]/30 bg-[#18201e]">
                      <ItemIcon name={def.baseItemName ?? def.title} size={32} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#f4ecdc]">{def.title}</span>
                        <div className="flex items-center gap-1">
                          {[1, 2, 3].map((pip) => (
                            <span
                              key={pip}
                              className={`h-2 w-4 rounded-sm ${pip <= curLv ? 'bg-[#ffd275]' : 'bg-[#2a302d]'}`}
                            />
                          ))}
                        </div>
                      </div>
                      <p className="mt-1 text-xs text-[#b8ae9a]">{def.description}</p>
                    </div>
                  </div>

                  {isMax ? (
                    <div className="rounded-lg border border-[#5c8f6a]/40 bg-[#18241c] py-2 text-center text-xs font-semibold text-[#8fd19e]">
                      Nivel máximo alcanzado (Nv. 3)
                    </div>
                  ) : (
                    <>
                      <div className="rounded-md bg-[#141a18] px-3 py-2 text-xs">
                        <div className="flex items-center justify-between font-semibold text-[#ffd275]">
                          <span>{nextDef.label}</span>
                          <span className="font-mono text-[10px] text-[#cfc4ae]">
                            {nextDef.requiresCampfire ? 'Req. fogata' : `${nextDef.energyCost} EN`}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#8fd19e]">{nextDef.statLabel}</div>
                        <div className="mt-1.5 flex flex-wrap gap-x-2.5 gap-y-1 font-mono text-[11px] tabular-nums">
                          {nextDef.ingredients.map((ing) => {
                            const have = countOf(ing.name);
                            return (
                              <span key={ing.name} className={have >= ing.quantity ? 'text-[#8fd19e]' : 'text-[#d98474]'}>
                                {ing.name} {have}/{ing.quantity}
                              </span>
                            );
                          })}
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!ready}
                        onClick={() => onUpgrade(track)}
                        className={`min-h-[38px] w-full rounded-lg text-xs font-semibold transition ${
                          ready
                            ? 'bg-[#d98a36] text-[#121614] hover:bg-[#e59a47]'
                            : 'cursor-not-allowed border border-[#e8dfce]/10 bg-[#191f1d] text-[#7a7367]'
                        }`}
                      >
                        {!ownsBase ? `Necesitas ${def.baseItemName}` : needsFire ? 'Acércate a una fogata' : `Mejorar a Nv. ${nextDef.level}`}
                      </button>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

// ===== MISSIONS DRAWER =====

interface MissionsDrawerProps {
  snap: GameSnapshot;
  onClose: () => void;
  onClaim: (missionId: string) => void;
}

export function MissionsDrawer({ snap, onClose, onClaim }: MissionsDrawerProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0b0f0e]/82 p-3 sm:p-5">
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col rounded-xl border border-[#d98a36]/30 bg-[#141a18] text-[#e8dfce] shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-[#e8dfce]/10 px-5 py-3">
          <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-[#f4ecdc]">
            <Award className="h-4 w-4 text-[#f2c779]" />
            Misiones de la Isla
            {snap.claimableMissionsCount > 0 && (
              <span className="rounded-md bg-[#5c8f6a] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#0e1610]">
                {snap.claimableMissionsCount} lista{snap.claimableMissionsCount > 1 ? 's' : ''}
              </span>
            )}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar misiones"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#e8dfce]/15 bg-[#0e1211] text-[#cfc4ae]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="journal-scroll flex-1 space-y-2.5 overflow-y-auto p-5">
          {snap.missions.map((m) => {
            const pct = Math.min(100, Math.round((m.current / m.goal) * 100));
            return (
              <div
                key={m.id}
                className={`flex flex-col gap-2 rounded-lg border p-3.5 sm:flex-row sm:items-center sm:justify-between ${
                  m.claimed
                    ? 'border-[#e8dfce]/8 bg-[#0e1211]/60 opacity-75'
                    : m.completed
                      ? 'border-[#5c8f6a]/60 bg-[#152019]'
                      : 'border-[#e8dfce]/12 bg-[#0e1211]'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-[#f4ecdc]">{m.title}</span>
                    <span className="font-mono text-[10px] text-[#9e9482]">{m.category}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#b8ae9a]">{m.description}</p>
                  <div className="mt-2 flex items-center gap-3">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#1f2623]">
                      <div
                        className={`h-full ${m.completed ? 'bg-[#69c983]' : 'bg-[#d98a36]'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="font-mono text-[11px] text-[#cfc4ae] tabular-nums">
                      {m.current}/{m.goal}
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-[#f2c779]">Recompensa: {m.rewardText}</div>
                </div>

                <div className="shrink-0">
                  {m.claimed ? (
                    <span className="inline-flex items-center gap-1 rounded-md border border-[#5c8f6a]/40 px-3 py-2 text-xs font-semibold text-[#8fd19e]">
                      <Check className="h-3.5 w-3.5" />
                      Reclamada
                    </span>
                  ) : m.completed ? (
                    <button
                      type="button"
                      onClick={() => onClaim(m.id)}
                      className="min-h-[38px] rounded-lg bg-[#5c8f6a] px-4 text-xs font-semibold text-[#0e1610] hover:bg-[#70ad81]"
                    >
                      Reclamar
                    </button>
                  ) : (
                    <span className="font-mono text-[11px] text-[#8a8376]">En curso</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ===== VILLAGE DRAWER =====

interface VillageDrawerProps {
  snap: GameSnapshot;
  onClose: () => void;
  onRecruit: () => void;
  onSetRole: (villagerId: string, role: VillagerRole) => void;
  onOpenCraft: () => void;
}

const ROLE_LABELS: { id: VillagerRole; label: string; desc: string }[] = [
  { id: 'recolector', label: 'Recolector', desc: 'Trae madera, fibra y piedra.' },
  { id: 'cazador', label: 'Cazador', desc: 'Ataca monstruos y caza carne.' },
  { id: 'medico', label: 'Médico', desc: 'Te cura cuando estás cerca.' },
];

export function VillageDrawer({ snap, onClose, onRecruit, onSetRole, onOpenCraft }: VillageDrawerProps) {
  const canRecruit = snap.villagers.length < snap.villagerCapacity;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0b0f0e]/82 p-3 sm:p-5">
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col rounded-xl border border-[#d98a36]/30 bg-[#141a18] text-[#e8dfce] shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-[#e8dfce]/10 px-5 py-3">
          <div className="flex flex-wrap items-baseline gap-x-3">
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-[#f4ecdc]">
              <Users className="h-4 w-4 text-[#8fd19e]" />
              Tu Aldea
            </h2>
            <span className="font-mono text-xs text-[#cfc4ae] tabular-nums">
              Casas {snap.houseCount} · Aldeanos {snap.villagers.length}/{snap.villagerCapacity}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar aldea"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#e8dfce]/15 bg-[#0e1211] text-[#cfc4ae]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="journal-scroll flex-1 space-y-4 overflow-y-auto p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#e8dfce]/12 bg-[#0e1211] p-3.5">
            <div className="text-xs text-[#cfc4ae]">
              Construye <span className="text-[#f2c779]">Casas</span> (+1 cama) o{' '}
              <span className="text-[#f2c779]">Cabañas Grandes</span> (+2 camas) para alojar más aldeanos.
              También hay 3 sobrevivientes perdidos por la isla que puedes rescatar.
            </div>
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                onClick={onOpenCraft}
                className="flex items-center gap-1.5 rounded-lg border border-[#e8dfce]/18 bg-[#18201e] px-3 py-2 text-xs font-semibold hover:border-[#d98a36]/70"
              >
                <Home className="h-3.5 w-3.5 text-[#d98a36]" />
                Construir
              </button>
              <button
                type="button"
                disabled={!canRecruit}
                onClick={onRecruit}
                className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                  canRecruit
                    ? 'bg-[#5c8f6a] text-[#0e1610] hover:bg-[#70ad81]'
                    : 'cursor-not-allowed border border-[#e8dfce]/10 bg-[#1a201e] text-[#7a7367]'
                }`}
              >
                Reclutar aldeano
              </button>
            </div>
          </div>

          {snap.villagers.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#9e9482]">
              Aún no tienes aldeanos. Construye una Casa y recluta uno, o rescata sobrevivientes explorando la isla.
            </p>
          ) : (
            <div className="space-y-2.5">
              {snap.villagers.map((v) => (
                <div key={v.id} className="rounded-lg border border-[#e8dfce]/12 bg-[#0e1211] p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-sm font-semibold text-[#f4ecdc]">{v.name}</span>
                      {v.speech && <span className="ml-2 text-xs italic text-[#f2c779]">“{v.speech}”</span>}
                    </div>
                    <span className="font-mono text-xs text-[#8fd19e] tabular-nums">
                      HP {v.hp}/{v.maxHp}
                    </span>
                  </div>
                  <div className="mt-2.5 grid grid-cols-3 gap-2">
                    {ROLE_LABELS.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => onSetRole(v.id, r.id)}
                        className={`rounded-md border px-2 py-2 text-left transition ${
                          v.role === r.id
                            ? 'border-[#d98a36] bg-[#241c12] text-[#f5cfa0]'
                            : 'border-[#e8dfce]/10 bg-[#141a18] text-[#b8ae9a] hover:border-[#e8dfce]/30'
                        }`}
                      >
                        <div className="text-xs font-semibold">{r.label}</div>
                        <div className="hidden text-[10px] opacity-80 sm:block">{r.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ===== SETTINGS DRAWER (TV Performance + Controls + Audio) =====

interface SettingsDrawerProps {
  settings: GameSettings;
  fps?: number;
  onChange: (next: GameSettings) => void;
  onTestSound: () => void;
  onClose: () => void;
}

const BINDING_KEYS: ActionBindingKey[] = [
  'moveUp',
  'moveDown',
  'moveLeft',
  'moveRight',
  'action',
  'dash',
  'sprint',
  'inventory',
  'craft',
  'upgrade',
  'missions',
  'village',
  'sleep',
  'quickUse',
  'pause',
];

export function SettingsDrawer({ settings, fps, onChange, onTestSound, onClose }: SettingsDrawerProps) {
  const [tab, setTab] = useState<'tv' | 'controls' | 'audio'>('tv');
  const [capturing, setCapturing] = useState<ActionBindingKey | null>(null);

  useEffect(() => {
    if (!capturing) return;
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') {
        setCapturing(null);
        return;
      }
      onChange({
        ...settings,
        keyBindings: {
          ...settings.keyBindings,
          [capturing]: e.code,
        },
      });
      setCapturing(null);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [capturing, settings, onChange]);

  const setQuality = (quality: QualityPreset) => {
    onChange({
      ...settings,
      quality,
      ...presetToFlags(quality),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b0f0e]/86 p-3 sm:p-5">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col rounded-xl border border-[#d98a36]/35 bg-[#141a18] text-[#e8dfce] shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-[#e8dfce]/10 px-5 py-3">
          <div className="flex items-baseline gap-3">
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-[#f4ecdc]">
              <Settings className="h-4 w-4 text-[#d98a36]" />
              Configuración
            </h2>
            {typeof fps === 'number' && (
              <span className="font-mono text-xs text-[#8fd19e] tabular-nums">{fps} FPS</span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar configuración"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#e8dfce]/15 bg-[#0e1211] text-[#cfc4ae]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-1.5 border-b border-[#e8dfce]/10 px-5 py-2.5">
          {[
            { id: 'tv' as const, label: 'Gráficos y TV' },
            { id: 'controls' as const, label: 'Controles' },
            { id: 'audio' as const, label: 'Audio' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition ${
                tab === t.id ? 'bg-[#d98a36] text-[#121614]' : 'bg-[#0e1211] text-[#b8ae9a] hover:text-[#f2e8d6]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="journal-scroll flex-1 overflow-y-auto p-5">
          {tab === 'tv' && (
            <div className="space-y-4">
              <div>
                <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#cfc4ae]">
                  Perfil de rendimiento
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {(
                    [
                      { id: 'tv_low', title: 'TV Fluido (Sin lag)', desc: '30 FPS estables, sin sombras ni partículas pesadas.' },
                      { id: 'balanced', title: 'Equilibrado', desc: '60 FPS, sombras suaves y efectos moderados.' },
                      { id: 'high', title: 'Alta calidad', desc: 'Resolución nativa, nubes, luciérnagas y clima completo.' },
                    ] as { id: QualityPreset; title: string; desc: string }[]
                  ).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setQuality(p.id)}
                      className={`rounded-lg border p-3 text-left transition ${
                        settings.quality === p.id
                          ? 'border-[#d98a36] bg-[#241c12] text-[#f5cfa0]'
                          : 'border-[#e8dfce]/12 bg-[#0e1211] text-[#cfc4ae] hover:border-[#e8dfce]/30'
                      }`}
                    >
                      <div className="text-sm font-semibold">{p.title}</div>
                      <div className="mt-1 text-[11px] opacity-80">{p.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#cfc4ae]">
                  Perspectiva de cámara (tecla F)
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {(
                    [
                      { id: 'first_person' as const, title: '1ª Persona (Ojos)', desc: 'Mira el mundo desde tu personaje.' },
                      { id: 'third_person' as const, title: '3ª Persona', desc: 'Cámara cercana tras tu espalda.' },
                      { id: 'overhead' as const, title: 'Cenital (Mapa)', desc: 'Vista clásica desde arriba.' },
                    ]
                  ).map((cam) => (
                    <button
                      key={cam.id}
                      type="button"
                      onClick={() => onChange({ ...settings, cameraMode: cam.id })}
                      className={`rounded-lg border p-2.5 text-left transition ${
                        settings.cameraMode === cam.id
                          ? 'border-[#d98a36] bg-[#241c12] text-[#f5cfa0]'
                          : 'border-[#e8dfce]/12 bg-[#0e1211] text-[#cfc4ae] hover:border-[#e8dfce]/30'
                      }`}
                    >
                      <div className="text-xs font-semibold">{cam.title}</div>
                      <div className="mt-0.5 text-[10px] opacity-80">{cam.desc}</div>
                    </button>
                  ))}
                </div>
                <div className="mt-2.5 flex items-center gap-3">
                  <span className="text-xs text-[#cfc4ae]">Sensibilidad de mirada</span>
                  <input
                    type="range"
                    min={0.4}
                    max={2.0}
                    step={0.1}
                    value={settings.lookSensitivity}
                    onChange={(e) => onChange({ ...settings, lookSensitivity: Number(e.target.value) })}
                    className="flex-1 accent-[#d98a36]"
                  />
                  <span className="w-8 text-right font-mono text-xs tabular-nums text-[#f4ecdc]">
                    {settings.lookSensitivity.toFixed(1)}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-[#e8dfce]/12 bg-[#0e1211] p-3">
                  <div className="mb-2 text-xs font-semibold text-[#f2e8d6]">Resolución interna</div>
                  <div className="flex gap-1.5">
                    {(['0.75', '1.0', '1.25', 'auto'] as ResolutionScale[]).map((sc) => (
                      <button
                        key={sc}
                        type="button"
                        onClick={() => onChange({ ...settings, resolutionScale: sc })}
                        className={`flex-1 rounded py-1.5 font-mono text-xs ${
                          settings.resolutionScale === sc ? 'bg-[#d98a36] font-semibold text-[#121614]' : 'bg-[#1a2220] text-[#b8ae9a]'
                        }`}
                      >
                        {sc === 'auto' ? 'Auto' : `${Math.round(Number(sc) * 100)}%`}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-lg border border-[#e8dfce]/12 bg-[#0e1211] p-3">
                  <div className="mb-2 text-xs font-semibold text-[#f2e8d6]">Límite de FPS</div>
                  <div className="flex gap-1.5">
                    {([30, 60] as FpsLimit[]).map((fpsOpt) => (
                      <button
                        key={fpsOpt}
                        type="button"
                        onClick={() => onChange({ ...settings, fpsLimit: fpsOpt })}
                        className={`flex-1 rounded py-1.5 font-mono text-xs ${
                          settings.fpsLimit === fpsOpt ? 'bg-[#d98a36] font-semibold text-[#121614]' : 'bg-[#1a2220] text-[#b8ae9a]'
                        }`}
                      >
                        {fpsOpt} FPS {fpsOpt === 30 ? '(TV)' : ''}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {(
                  [
                    ['showShadows', 'Sombras'],
                    ['showParticles', 'Partículas'],
                    ['showClouds', 'Nubes'],
                    ['showFireflies', 'Luciérnagas'],
                    ['showWeatherFx', 'Lluvia y niebla'],
                    ['cameraShake', 'Sacudida cámara'],
                    ['showMinimap', 'Minimapa'],
                  ] as [keyof GameSettings, string][]
                ).map(([key, label]) => {
                  const val = Boolean(settings[key]);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => onChange({ ...settings, [key]: !val })}
                      className={`flex items-center justify-between rounded-lg border px-3 py-2.5 text-xs font-medium ${
                        val ? 'border-[#5c8f6a]/55 bg-[#152019] text-[#a6e0b5]' : 'border-[#e8dfce]/10 bg-[#0e1211] text-[#8a8376]'
                      }`}
                    >
                      <span>{label}</span>
                      <span className="font-mono text-[10px]">{val ? 'ON' : 'OFF'}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'controls' && (
            <div className="space-y-4">
              <div>
                <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#cfc4ae]">
                  Esquema de interfaz
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {(
                    [
                      ['auto', 'Automático'],
                      ['tv', 'TV / Mando'],
                      ['pc', 'PC / Teclado'],
                      ['touch', 'Táctil'],
                    ] as [ControlScheme, string][]
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onChange({ ...settings, controlScheme: id })}
                      className={`rounded-lg border py-2 text-xs font-semibold ${
                        settings.controlScheme === id
                          ? 'border-[#d98a36] bg-[#241c12] text-[#f5cfa0]'
                          : 'border-[#e8dfce]/12 bg-[#0e1211] text-[#b8ae9a]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#cfc4ae]">
                  <Keyboard className="h-3.5 w-3.5" />
                  Teclas configurables
                </div>
                <button
                  type="button"
                  onClick={() => onChange({ ...settings, keyBindings: { ...DEFAULT_KEY_BINDINGS } })}
                  className="text-xs text-[#d98a36] hover:underline"
                >
                  Restablecer teclas
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {BINDING_KEYS.map((k) => {
                  const isCap = capturing === k;
                  return (
                    <div key={k} className="flex items-center justify-between rounded-lg border border-[#e8dfce]/10 bg-[#0e1211] px-3 py-2">
                      <span className="text-xs text-[#cfc4ae]">{ACTION_BINDING_LABELS[k]}</span>
                      <button
                        type="button"
                        onClick={() => setCapturing(isCap ? null : k)}
                        className={`min-w-[88px] rounded border px-2.5 py-1 font-mono text-xs font-semibold ${
                          isCap
                            ? 'border-[#ffd275] bg-[#332814] text-[#ffd275]'
                            : 'border-[#e8dfce]/18 bg-[#18201e] text-[#f2e8d6]'
                        }`}
                      >
                        {isCap ? 'Pulsa tecla...' : formatKeyCode(settings.keyBindings[k])}
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-lg border border-[#e8dfce]/10 bg-[#0e1211] p-3 font-mono text-[11px] leading-relaxed text-[#a8a08e]">
                TV / Mando: Cruceta o Stick mover · A / OK Acción · B Esquivar · X Curar · LB/RB Cambiar arma · Start Pausa
              </div>
            </div>
          )}

          {tab === 'audio' && (
            <div className="space-y-4">
              {(
                [
                  ['masterVolume', 'Volumen general'],
                  ['sfxVolume', 'Efectos de sonido (acciones, golpes, pesca)'],
                  ['ambienceVolume', 'Ambiente (mar, lluvia, fogata, grillos)'],
                ] as ['masterVolume' | 'sfxVolume' | 'ambienceVolume', string][]
              ).map(([key, label]) => (
                <div key={key} className="rounded-lg border border-[#e8dfce]/12 bg-[#0e1211] p-3.5">
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="font-medium text-[#f2e8d6]">{label}</span>
                    <span className="font-mono text-[#d98a36] tabular-nums">{Math.round(settings[key] * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(settings[key] * 100)}
                    onChange={(e) => onChange({ ...settings, [key]: Number(e.target.value) / 100 })}
                    className="w-full accent-[#d98a36]"
                  />
                </div>
              ))}

              <button
                type="button"
                onClick={onTestSound}
                className="flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-[#d98a36]/50 bg-[#241c12] px-4 text-xs font-semibold text-[#f5cfa0] hover:bg-[#332617]"
              >
                <Volume2 className="h-4 w-4" />
                Probar sonido mejorado
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ===== PAUSE DRAWER =====

interface PauseDrawerProps {
  snap: GameSnapshot;
  audioOn: boolean;
  onResume: () => void;
  onToggleAudio: () => void;
  onOpenSettings: () => void;
  onOpenUpgrade: () => void;
  onOpenMissions: () => void;
  onOpenVillage: () => void;
  onRestart: () => void;
  onReturnToTitle: () => void;
}

export function PauseDrawer({
  snap,
  audioOn,
  onResume,
  onToggleAudio,
  onOpenSettings,
  onOpenUpgrade,
  onOpenMissions,
  onOpenVillage,
  onRestart,
  onReturnToTitle,
}: PauseDrawerProps) {
  const routes: { id: EscapeRouteId; icon: React.ReactNode; color: string }[] = [
    { id: 'balsa', icon: <Anchor className="h-3.5 w-3.5 text-[#7db6db]" />, color: 'text-[#7db6db]' },
    { id: 'baliza', icon: <Flame className="h-3.5 w-3.5 text-[#e89b49]" />, color: 'text-[#e89b49]' },
    { id: 'radio', icon: <Radio className="h-3.5 w-3.5 text-[#7fd196]" />, color: 'text-[#7fd196]' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b0f0e]/84 p-3 sm:p-5">
      <div className="grid max-h-[90vh] w-full max-w-3xl grid-cols-1 gap-5 overflow-y-auto rounded-xl border border-[#d98a36]/30 bg-[#141a18] p-5 text-[#e8dfce] shadow-2xl sm:grid-cols-2 sm:p-6">
        <div className="flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#f4ecdc]">Pausa</h2>
            <p className="mt-1 font-mono text-xs text-[#9e9482] tabular-nums">
              Día {snap.day} · {snap.clock} · {snap.zone} · {snap.fps} FPS
            </p>
            {snap.deathBagCount > 0 && (
              <div className="mt-2 rounded-md border border-[#ffd275]/45 bg-[#2a2210] px-2.5 py-1.5 text-xs text-[#ffe59c]">
                Tienes {snap.deathBagCount} mochila{snap.deathBagCount > 1 ? 's' : ''} caída{snap.deathBagCount > 1 ? 's' : ''} en el mapa
                {snap.nearestDeathBagDist !== null ? ` (~${snap.nearestDeathBagDist} m)` : ''}
              </div>
            )}

            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                autoFocus
                onClick={onResume}
                className="col-span-2 flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#d98a36] px-4 text-sm font-semibold text-[#121614] hover:bg-[#e59a47]"
              >
                <Play className="h-4 w-4" />
                Reanudar
              </button>
              <button
                type="button"
                onClick={onOpenUpgrade}
                className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[#e8dfce]/16 bg-[#0e1211] px-3 text-xs font-medium hover:border-[#d98a36]/60"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#ffd275]" />
                Mejoras
              </button>
              <button
                type="button"
                onClick={onOpenMissions}
                className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[#e8dfce]/16 bg-[#0e1211] px-3 text-xs font-medium hover:border-[#d98a36]/60"
              >
                <Award className="h-3.5 w-3.5 text-[#8fd19e]" />
                Misiones
                {snap.claimableMissionsCount > 0 ? ` (${snap.claimableMissionsCount})` : ''}
              </button>
              <button
                type="button"
                onClick={onOpenVillage}
                className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[#e8dfce]/16 bg-[#0e1211] px-3 text-xs font-medium hover:border-[#d98a36]/60"
              >
                <Users className="h-3.5 w-3.5 text-[#8fd19e]" />
                Aldea ({snap.villagers.length})
              </button>
              <button
                type="button"
                onClick={onOpenSettings}
                className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[#e8dfce]/16 bg-[#0e1211] px-3 text-xs font-medium hover:border-[#d98a36]/60"
              >
                <Settings className="h-3.5 w-3.5 text-[#d98a36]" />
                Configuración
              </button>
              <button
                type="button"
                onClick={onToggleAudio}
                className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[#e8dfce]/16 bg-[#0e1211] px-3 text-xs font-medium"
              >
                {audioOn ? <Volume2 className="h-3.5 w-3.5 text-[#d98a36]" /> : <VolumeX className="h-3.5 w-3.5 text-[#9e9482]" />}
                {audioOn ? 'Audio ON' : 'Audio OFF'}
              </button>
              <button
                type="button"
                onClick={onRestart}
                className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[#c4493b]/40 bg-[#1a1312] px-3 text-xs font-medium text-[#e08b7d]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reiniciar
              </button>
              <button
                type="button"
                onClick={onReturnToTitle}
                className="col-span-2 flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[#e8dfce]/16 bg-[#0e1211] px-3 text-xs font-medium text-[#e8dfce] hover:border-[#d98a36]/70"
              >
                <Home className="h-3.5 w-3.5 text-[#d98a36]" />
                Mapas y partidas guardadas
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-[#e8dfce]/10 pt-4 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
          <div className="font-mono text-xs uppercase tracking-wider text-[#cfc4ae]">Rutas de escape</div>
          <div className="space-y-2">
            {routes.map(({ id, icon, color }) => {
              const info = snap.escape[id];
              const next = ESCAPE_STAGE_COSTS[id][info.stage];
              return (
                <div key={id} className="rounded-lg border border-[#e8dfce]/10 bg-[#0e1211] px-3 py-2">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className={`flex items-center gap-1.5 ${color}`}>
                      {icon}
                      {info.label}
                    </span>
                    <span className="font-mono text-[11px] text-[#e8dfce] tabular-nums">
                      {info.stage}/{info.maxStage}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#b8ae9a]">
                    {next ? next.name : 'Completada'}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-auto grid grid-cols-3 gap-2 pt-2 font-mono text-[11px] tabular-nums">
            <div>
              <div className="text-[#9e9482]">Recursos</div>
              <div className="text-sm font-semibold text-[#f4ecdc]">{snap.stats.resourcesGathered}</div>
            </div>
            <div>
              <div className="text-[#9e9482]">Enemigos</div>
              <div className="text-sm font-semibold text-[#f4ecdc]">{snap.stats.creaturesDefeated}</div>
            </div>
            <div>
              <div className="text-[#9e9482]">Zonas</div>
              <div className="text-sm font-semibold text-[#f4ecdc]">{snap.stats.zonesVisited}/8</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
