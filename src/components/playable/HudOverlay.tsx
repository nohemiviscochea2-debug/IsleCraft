import { useEffect, useRef, useState } from 'react';
import { ARMOR_NAMES } from '../../playable/recipes.ts';
import { formatKeyCode } from '../../playable/settings.ts';
import type { EquippedTool, GameSnapshot } from '../../playable/types.ts';
import {
  Apple,
  Award,
  Axe,
  Crosshair,
  Eye,
  Flame,
  Hammer,
  Hand,
  Moon,
  Package,
  Pause,
  Pickaxe,
  Settings,
  Shield,
  Sparkles,
  Swords,
  Trash2,
  Users,
  UtensilsCrossed,
  Volume2,
  VolumeX,
} from 'lucide-react';

interface HudOverlayProps {
  snap: GameSnapshot;
  onMoveVector: (dx: number, dy: number) => void;
  onSprint: (active: boolean) => void;
  onDash: () => void;
  onAction: () => void;
  onEquip: (tool: EquippedTool) => void;
  onQuickUse: () => void;
  onSleep: () => void;
  onOpenInventory: () => void;
  onOpenCraft: () => void;
  onOpenUpgrade: () => void;
  onOpenMissions: () => void;
  onOpenVillage: () => void;
  onOpenSettings: () => void;
  onToggleAudio: () => void;
  onPause: () => void;
  onDismantle: () => void;
  onStandUp: () => void;
  onCycleCamera: () => void;
}

function VitalMini({ label, val, color }: { label: string; val: number; color: string }) {
  return (
    <div className="flex min-w-[42px] flex-col gap-0.5 sm:min-w-[50px]">
      <div className="flex justify-between font-mono text-[9px] leading-none text-[#d6cbb6] tabular-nums sm:text-[10px]">
        <span>{label}</span>
        <span>{val}</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#242c29]">
        <div className="h-full" style={{ width: `${val}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}

export function HudOverlay({
  snap,
  onMoveVector,
  onSprint,
  onDash,
  onAction,
  onEquip,
  onQuickUse,
  onSleep,
  onOpenInventory,
  onOpenCraft,
  onOpenUpgrade,
  onOpenMissions,
  onOpenVillage,
  onOpenSettings,
  onToggleAudio,
  onPause,
  onDismantle,
  onStandUp,
  onCycleCamera,
}: HudOverlayProps) {
  const stickRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [sprintHeld, setSprintHeld] = useState(false);
  const [autoTouch, setAutoTouch] = useState(false);

  useEffect(() => {
    const update = () => {
      const coarse = window.matchMedia('(pointer: coarse)').matches;
      setAutoTouch(coarse || window.innerWidth < 1024 || window.innerHeight < 520);
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  const scheme = snap.settings.controlScheme;
  const useTouchHud = scheme === 'touch' ? true : scheme === 'pc' || scheme === 'tv' ? false : autoTouch;
  const kb = snap.settings.keyBindings;

  const handleStickStart = (e: React.PointerEvent<HTMLDivElement>) => {
    pointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateStick(e.clientX, e.clientY);
  };

  const handleStickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    updateStick(e.clientX, e.clientY);
  };

  const handleStickEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    onMoveVector(0, 0);
  };

  const updateStick = (clientX: number, clientY: number) => {
    const el = stickRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const angle = Math.atan2(dy, dx);
    const kx = dist > 2 ? Math.cos(angle) * clamped : 0;
    const ky = dist > 2 ? Math.sin(angle) * clamped : 0;
    setKnob({ x: kx, y: ky });
    onMoveVector(kx / maxR, ky / maxR);
  };

  const tempColor =
    snap.temperature === 'Hipotermia'
      ? 'text-[#7db6db]'
      : snap.temperature === 'Golpe de calor'
        ? 'text-[#e06b5c]'
        : 'text-[#8fd19e]';

  const hotbarItems: {
    key: string;
    label: string;
    icon: React.ReactNode;
    active: boolean;
    onClick: () => void;
  }[] = [
    { key: '1', label: 'Mano', icon: <Hand className="h-4 w-4" />, active: snap.equipped === 'mano', onClick: () => onEquip('mano') },
    { key: '2', label: 'Hacha', icon: <Axe className="h-4 w-4" />, active: snap.equipped === 'hacha', onClick: () => onEquip('hacha') },
    { key: '3', label: 'Pico', icon: <Pickaxe className="h-4 w-4" />, active: snap.equipped === 'pico', onClick: () => onEquip('pico') },
    { key: '4', label: 'Lanza', icon: <Swords className="h-4 w-4" />, active: snap.equipped === 'lanza', onClick: () => onEquip('lanza') },
    { key: '5', label: 'Arco', icon: <Crosshair className="h-4 w-4" />, active: snap.equipped === 'arco', onClick: () => onEquip('arco') },
    { key: '6', label: 'Antorcha', icon: <Flame className="h-4 w-4" />, active: snap.equipped === 'antorcha', onClick: () => onEquip('antorcha') },
    { key: '7', label: 'Usar', icon: <Apple className="h-4 w-4" />, active: false, onClick: onQuickUse },
  ];

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between text-[#e8dfce]">
      {/* TOP BAR */}
      <header className="pt-safe flex items-start justify-between gap-2 px-3 pt-2 lg:px-4 lg:pt-2.5">
        <div className="pointer-events-auto flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg border border-[#e8dfce]/15 bg-[#0e1211]/88 px-3 py-1.5">
          <div className="flex items-baseline gap-2 font-mono text-[11px] leading-none">
            <span className="whitespace-nowrap font-semibold text-[#f4ecdc] tabular-nums">
              Día {snap.day} · {snap.clock}
            </span>
            <span className="hidden whitespace-nowrap text-[#cfc4ae] sm:inline">
              {snap.zone} · {snap.weather}
            </span>
            <span className="hidden text-[#8fd19e] tabular-nums lg:inline">{snap.fps} FPS</span>
          </div>

          <div className="hidden h-5 w-px bg-[#e8dfce]/15 md:block" />

          <div className="flex items-center gap-2">
            <VitalMini label="SAL" val={snap.health} color="#c4493b" />
            <VitalMini label="EN" val={snap.energy} color="#d98a36" />
            <VitalMini label="HAM" val={snap.hunger} color="#b8984c" />
            <VitalMini label="SED" val={snap.thirst} color="#5b89a6" />
            <VitalMini label="MOR" val={snap.sanity} color="#8c6fa8" />
          </div>

          <div className="hidden items-center gap-2.5 font-mono text-[10px] tabular-nums xl:flex">
            <span className={tempColor}>{snap.temperature}</span>
            {(snap.armorTier > 0 || snap.hasShield) && (
              <span className="flex items-center gap-1 text-[#f2c779]">
                <Shield className="h-3 w-3" />
                {snap.armorTier > 0 ? ARMOR_NAMES[snap.armorTier].replace('Armadura de ', '') : 'Escudo'}
              </span>
            )}
            <span className="text-[#cfc4ae]">
              {snap.weightKg.toFixed(1)}/{snap.maxWeightKg} kg
            </span>
          </div>
        </div>

        {/* Right: POV switch & Quick icons */}
        <div className="pointer-events-auto flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onCycleCamera}
            aria-label="Cambiar cámara"
            title="Cambiar vista (F)"
            className="flex h-9 items-center gap-1.5 rounded-lg border border-[#e8dfce]/15 bg-[#0e1211]/88 px-2.5 text-[11px] font-semibold text-[#f4ecdc] hover:border-[#d98a36]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5cfa0]"
          >
            <Eye className="h-3.5 w-3.5 text-[#d98a36]" />
            <span className="hidden sm:inline">
              {snap.settings.cameraMode === 'first_person'
                ? '1ª Persona'
                : snap.settings.cameraMode === 'third_person'
                  ? '3ª Persona'
                  : 'Cenital'}
            </span>
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Configuración"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#e8dfce]/15 bg-[#0e1211]/88 text-[#e8dfce] hover:border-[#d98a36]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5cfa0]"
          >
            <Settings className="h-4 w-4 text-[#d98a36]" />
          </button>
          <button
            type="button"
            onClick={onToggleAudio}
            aria-label="Alternar audio"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#e8dfce]/15 bg-[#0e1211]/88 text-[#e8dfce] hover:border-[#d98a36]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5cfa0]"
          >
            {snap.audioOn ? <Volume2 className="h-4 w-4 text-[#d98a36]" /> : <VolumeX className="h-4 w-4 text-[#9e9482]" />}
          </button>
          <button
            type="button"
            onClick={onPause}
            aria-label="Pausa"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#e8dfce]/15 bg-[#0e1211]/88 text-[#e8dfce] hover:border-[#d98a36]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5cfa0]"
          >
            <Pause className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Subtle center reticle in first-person character perspective */}
      {snap.status === 'playing' && snap.settings.cameraMode === 'first_person' && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        >
          <div className="h-1.5 w-1.5 rounded-full border border-[#121614]/80 bg-[#f4ecdc]/85" />
        </div>
      )}

      {/* Left status strip: escape routes + death bag alert */}
      <div className="hidden flex-col items-start gap-1.5 px-4 sm:flex">
        <div className="rounded-lg border border-[#e8dfce]/12 bg-[#0e1211]/80 px-2.5 py-1.5 font-mono text-[10px] leading-relaxed tabular-nums">
          <span className="text-[#7db6db]">Balsa {snap.escape.balsa.stage}/{snap.escape.balsa.maxStage}</span>
          <span className="mx-1.5 text-[#6b655a]">·</span>
          <span className="text-[#e89b49]">Baliza {snap.escape.baliza.stage}/{snap.escape.baliza.maxStage}</span>
          <span className="mx-1.5 text-[#6b655a]">·</span>
          <span className="text-[#7fd196]">Radio {snap.escape.radio.stage}/{snap.escape.radio.maxStage}</span>
        </div>
        {snap.deathBagCount > 0 && (
          <div className="rounded-lg border border-[#ffd275]/55 bg-[#2a2210]/90 px-2.5 py-1 font-mono text-[10px] font-semibold text-[#ffe59c]">
            Mochila caída: sigue el haz dorado
            {snap.nearestDeathBagDist !== null ? ` (~${snap.nearestDeathBagDist} m)` : ''}
          </div>
        )}
        {snap.activeBuffs.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {snap.activeBuffs.map((buff) => (
              <div
                key={buff.id}
                className="flex items-center gap-1.5 rounded-lg border bg-[#0e1211]/88 px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums"
                style={{ borderColor: `${buff.color}88`, color: buff.color }}
              >
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: buff.color }} />
                <span>{buff.label}</span>
                <span className="text-[#e8dfce]/85">{Math.ceil(buff.remaining)} s</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Transient toast & contextual cozy/dismantle actions */}
      <div className="mx-auto mb-1.5 flex max-w-[92vw] flex-col items-center gap-1.5">
        {snap.toast && (
          <div className="rounded-lg border border-[#d98a36]/45 bg-[#0e1211]/92 px-3.5 py-1.5 text-center text-xs font-medium text-[#f4ecdc]">
            {snap.toast}
          </div>
        )}
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5">
          {snap.playerPosture === 'sit' && (
            <>
              <button
                type="button"
                onClick={onQuickUse}
                className="flex h-8 items-center gap-1.5 rounded-lg border border-[#8fd19e]/65 bg-[#192b1e]/92 px-3 text-xs font-semibold text-[#d2f5d8] shadow hover:bg-[#233d2a]"
              >
                <UtensilsCrossed className="h-3.5 w-3.5 text-[#8fd19e]" />
                {snap.nearTable ? 'Comer (+25% mesa)' : 'Comer'}
              </button>
              <button
                type="button"
                onClick={onStandUp}
                className="flex h-8 items-center gap-1 rounded-lg border border-[#e8dfce]/30 bg-[#141a18]/92 px-3 text-xs font-medium text-[#e8dfce] hover:border-[#d98a36]"
              >
                Levantarse
              </button>
            </>
          )}
          {snap.playerPosture === 'lie' && (
            <>
              <button
                type="button"
                onClick={onSleep}
                className="flex h-8 items-center gap-1.5 rounded-lg border border-[#8aa9c9]/70 bg-[#162230]/92 px-3 text-xs font-semibold text-[#dcebff] shadow hover:bg-[#1f3045]"
              >
                <Moon className="h-3.5 w-3.5 text-[#8aa9c9]" />
                Dormir hasta el amanecer (+6 h)
              </button>
              <button
                type="button"
                onClick={onStandUp}
                className="flex h-8 items-center gap-1 rounded-lg border border-[#e8dfce]/30 bg-[#141a18]/92 px-3 text-xs font-medium text-[#e8dfce] hover:border-[#d98a36]"
              >
                Levantarse
              </button>
            </>
          )}
          {snap.canDismantleLabel && (
            <button
              type="button"
              onClick={onDismantle}
              className="flex h-8 items-center gap-1.5 rounded-lg border border-[#e06b5c]/55 bg-[#291614]/92 px-2.5 text-xs font-semibold text-[#f7c5be] hover:bg-[#3a1f1c]"
            >
              <Trash2 className="h-3.5 w-3.5 text-[#e06b5c]" />
              Quitar {snap.canDismantleLabel} ({formatKeyCode(kb.dismantle)})
            </button>
          )}
        </div>
      </div>

      {/* BOTTOM CONTROLS */}
      <footer className="pb-safe px-3 pb-2.5 lg:px-4 lg:pb-3.5">
        {!useTouchHud ? (
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div className="hidden font-mono text-[10px] text-[#cfc4ae]/85 2xl:block">
              {formatKeyCode(kb.moveUp)}/{formatKeyCode(kb.moveLeft)}/{formatKeyCode(kb.moveDown)}/{formatKeyCode(kb.moveRight)} Mover ·{' '}
              {formatKeyCode(kb.action)} Acción · {formatKeyCode(kb.dash)} Esquivar · {formatKeyCode(kb.inventory)} Mochila ·{' '}
              {formatKeyCode(kb.craft)} Crafteo · {formatKeyCode(kb.upgrade)} Mejoras
            </div>

            <div className="pointer-events-auto ml-auto flex flex-wrap items-center gap-1.5 rounded-xl border border-[#e8dfce]/15 bg-[#0e1211]/90 p-1.5">
              {hotbarItems.map((slot) => (
                <button
                  key={slot.key}
                  type="button"
                  onClick={slot.onClick}
                  title={`${slot.key}: ${slot.label}`}
                  className={`relative flex h-10 w-10 flex-col items-center justify-center rounded-lg border text-[#e8dfce] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5cfa0] ${
                    slot.active
                      ? 'border-[#d98a36] bg-[#d98a36]/20 text-[#f5cfa0]'
                      : 'border-[#e8dfce]/12 bg-[#141a18] hover:border-[#d98a36]/60'
                  }`}
                >
                  <span className="absolute left-1 top-0.5 font-mono text-[9px] text-[#9e9482]">{slot.key}</span>
                  {slot.icon}
                </button>
              ))}

              <div className="mx-0.5 h-7 w-px bg-[#e8dfce]/15" />

              <button
                type="button"
                onClick={onOpenInventory}
                className="flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#e8dfce]/15 bg-[#141a18] px-2.5 text-xs font-medium text-[#f2e8d6] hover:border-[#d98a36]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5cfa0]"
              >
                <Package className="h-4 w-4 text-[#d98a36]" />
                Mochila
              </button>
              <button
                type="button"
                onClick={onOpenCraft}
                className="flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#e8dfce]/15 bg-[#141a18] px-2.5 text-xs font-medium text-[#f2e8d6] hover:border-[#d98a36]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5cfa0]"
              >
                <Hammer className="h-4 w-4 text-[#d98a36]" />
                Crafteo
              </button>
              <button
                type="button"
                onClick={onOpenUpgrade}
                className="flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#e8dfce]/15 bg-[#141a18] px-2.5 text-xs font-medium text-[#f2e8d6] hover:border-[#d98a36]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5cfa0]"
              >
                <Sparkles className="h-4 w-4 text-[#ffd275]" />
                Mejoras
              </button>
              <button
                type="button"
                onClick={onOpenMissions}
                className="relative flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#e8dfce]/15 bg-[#141a18] px-2.5 text-xs font-medium text-[#f2e8d6] hover:border-[#d98a36]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5cfa0]"
              >
                <Award className="h-4 w-4 text-[#8fd19e]" />
                Misiones
                {snap.claimableMissionsCount > 0 && (
                  <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#5c8f6a] px-1 font-mono text-[9px] font-bold text-[#0e1610]">
                    {snap.claimableMissionsCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={onOpenVillage}
                className="flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#e8dfce]/15 bg-[#141a18] px-2.5 text-xs font-medium text-[#f2e8d6] hover:border-[#d98a36]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5cfa0]"
              >
                <Users className="h-4 w-4 text-[#8fd19e]" />
                Aldea
              </button>
              <button
                type="button"
                onClick={onSleep}
                className="flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#e8dfce]/15 bg-[#141a18] px-2.5 text-xs font-medium text-[#f2e8d6] hover:border-[#d98a36]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5cfa0]"
              >
                <Moon className="h-4 w-4 text-[#8aa9c9]" />
              </button>
            </div>
          </div>
        ) : (
          /* TOUCH CONTROLS */
          <div className="flex items-end justify-between gap-2">
            <div
              ref={stickRef}
              onPointerDown={handleStickStart}
              onPointerMove={handleStickMove}
              onPointerUp={handleStickEnd}
              onPointerCancel={handleStickEnd}
              style={{ touchAction: 'none' }}
              className="pointer-events-auto relative flex h-24 w-24 items-center justify-center rounded-full border border-[#e8dfce]/30 bg-[#0e1211]/68 select-none sm:h-28 sm:w-28"
              aria-label="Joystick de movimiento"
            >
              <div className="h-12 w-12 rounded-full border border-[#e8dfce]/15 sm:h-14 sm:w-14" />
              <div
                className="absolute h-10 w-10 rounded-full border border-[#f2c779]/85 bg-[#d98a36]/88 shadow-md sm:h-12 sm:w-12"
                style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
              />
            </div>

            <div className="pointer-events-auto flex items-center gap-1 rounded-xl border border-[#e8dfce]/16 bg-[#0e1211]/88 p-1">
              <button type="button" onClick={onOpenInventory} className="flex h-10 items-center gap-1 rounded-lg px-2 text-[11px]">
                <Package className="h-4 w-4 text-[#d98a36]" />
              </button>
              <button type="button" onClick={onOpenCraft} className="flex h-10 items-center gap-1 rounded-lg px-2 text-[11px]">
                <Hammer className="h-4 w-4 text-[#d98a36]" />
              </button>
              <button type="button" onClick={onOpenUpgrade} className="flex h-10 items-center gap-1 rounded-lg px-2 text-[11px]">
                <Sparkles className="h-4 w-4 text-[#ffd275]" />
              </button>
              <button type="button" onClick={onOpenMissions} className="relative flex h-10 items-center gap-1 rounded-lg px-2 text-[11px]">
                <Award className="h-4 w-4 text-[#8fd19e]" />
                {snap.claimableMissionsCount > 0 && (
                  <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-[#69c983]" />
                )}
              </button>
              <button type="button" onClick={onOpenVillage} className="flex h-10 items-center gap-1 rounded-lg px-2 text-[11px]">
                <Users className="h-4 w-4 text-[#8fd19e]" />
              </button>
              <button type="button" onClick={onQuickUse} className="flex h-10 items-center gap-1 rounded-lg px-2 text-[11px]">
                <Apple className="h-4 w-4 text-[#7fd196]" />
              </button>
              <button type="button" onClick={onSleep} className="flex h-10 items-center gap-1 rounded-lg px-2 text-[11px]">
                <Moon className="h-4 w-4 text-[#8aa9c9]" />
              </button>
            </div>

            <div className="pointer-events-auto flex items-end gap-2 select-none">
              <div className="mb-0.5 flex flex-col gap-1.5">
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    onDash();
                  }}
                  style={{ touchAction: 'none' }}
                  className="min-h-[36px] rounded-full border border-[#e8dfce]/28 bg-[#0e1211]/82 px-3 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#f2c779]"
                >
                  Esquivar
                </button>
                <button
                  type="button"
                  onPointerDown={() => {
                    setSprintHeld(true);
                    onSprint(true);
                  }}
                  onPointerUp={() => {
                    setSprintHeld(false);
                    onSprint(false);
                  }}
                  onPointerCancel={() => {
                    setSprintHeld(false);
                    onSprint(false);
                  }}
                  style={{ touchAction: 'none' }}
                  className={`min-h-[36px] rounded-full border px-3 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                    sprintHeld ? 'border-[#d98a36] bg-[#d98a36] text-[#121614]' : 'border-[#e8dfce]/28 bg-[#0e1211]/82 text-[#e8dfce]'
                  }`}
                >
                  Correr
                </button>
              </div>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  onAction();
                }}
                style={{ touchAction: 'none' }}
                className="flex h-[72px] w-[72px] flex-col items-center justify-center rounded-full border-2 border-[#f2c779]/85 bg-[#d98a36] text-center text-[#121614] shadow-lg active:scale-95 sm:h-20 sm:w-20"
              >
                <span className="text-xs font-bold uppercase tracking-wide">Acción</span>
                {snap.activePrompt && (
                  <span className="mt-0.5 max-w-[60px] truncate text-[9px] font-semibold opacity-90">
                    {snap.activePrompt.split(' ')[0]}
                  </span>
                )}
              </button>
            </div>
          </div>
        )}
      </footer>
    </div>
  );
}
