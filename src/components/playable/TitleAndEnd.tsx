import portadaImg from '../../assets/images/isla_cuervo_portada_1797950636418.jpg';
import type { GameSnapshot } from '../../playable/types.ts';
import { Anchor, Compass, RotateCcw } from 'lucide-react';

interface TitleScreenProps {
  hasSave: boolean;
  savedDay?: number;
  onStartNew: () => void;
  onContinue: () => void;
}

export function TitleScreen({ hasSave, savedDay, onStartNew, onContinue }: TitleScreenProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0e1211] text-[#e8dfce]">
      <img
        src={portadaImg}
        alt="Isla Cuervo al amanecer"
        className="absolute inset-0 h-full w-full object-cover opacity-65"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0e1211] via-[#0e1211]/55 to-[#0e1211]/35" />

      <div className="relative z-10 flex w-full max-w-xl flex-col items-center px-6 py-4 text-center">
        {/* Emblem */}
        <svg
          width="48"
          height="48"
          viewBox="0 0 64 64"
          fill="none"
          aria-hidden="true"
          className="mb-2 text-[#d98a36] sm:h-14 sm:w-14"
        >
          <path
            d="M32 10L46 28L38 30L50 48L32 42L14 48L26 30L18 28L32 10Z"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinejoin="round"
            fill="rgba(217,138,54,0.12)"
          />
          <circle cx="32" cy="24" r="3" fill="currentColor" />
        </svg>

        <h1 className="font-display text-4xl font-semibold tracking-tight text-[#f4ecdc] sm:text-6xl">
          Isla Cuervo
        </h1>
        <p className="mt-1.5 max-w-md text-xs text-[#d6cbb6]/90 sm:mt-2 sm:text-sm">
          Sobrevive al naufragio en formato horizontal: explora, recolecta, esquiva depredadores, fabrica tu campamento y escapa.
        </p>

        <div className="mt-3.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 font-mono text-[10px] text-[#cfc4ae]/85 sm:text-[11px]">
          <span className="text-[#7db6db]">Balsa en la playa</span>
          <span aria-hidden="true">·</span>
          <span className="text-[#e89b49]">Baliza en el acantilado</span>
          <span aria-hidden="true">·</span>
          <span className="text-[#7fd196]">Radio en la cima</span>
        </div>

        <div className="mt-5 flex w-full max-w-sm flex-col gap-2.5 sm:mt-6 sm:flex-row sm:justify-center sm:gap-3">
          {hasSave && (
            <button
              type="button"
              onClick={onContinue}
              className="flex min-h-[46px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#d98a36] px-5 py-2.5 text-sm font-semibold text-[#121614] transition hover:bg-[#e59a47] active:scale-[0.98]"
            >
              <Compass className="h-4 w-4" />
              Continuar (Día {savedDay ?? 1})
            </button>
          )}
          <button
            type="button"
            onClick={onStartNew}
            className={`flex min-h-[46px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-5 py-2.5 text-sm font-semibold transition active:scale-[0.98] ${
              hasSave
                ? 'border border-[#e8dfce]/30 bg-[#141a18]/90 text-[#f2e8d6] hover:border-[#d98a36]/70'
                : 'bg-[#d98a36] text-[#121614] hover:bg-[#e59a47]'
            }`}
          >
            <Anchor className="h-4 w-4" />
            {hasSave ? 'Nueva partida' : 'Comenzar'}
          </button>
        </div>

        <p className="mt-4 font-mono text-[10px] tracking-wide text-[#cfc4ae]/75 sm:mt-5 sm:text-[11px]">
          PC: WASD · Q Esquivar · E Acción · I · C &nbsp;·&nbsp; Móvil horizontal: Joystick + Acción
        </p>
      </div>
    </div>
  );
}

interface EndScreenProps {
  snap: GameSnapshot;
  onRestart: () => void;
}

export function EndScreen({ snap, onRestart }: EndScreenProps) {
  const escaped = snap.status === 'escaped';
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0e1211]/88 px-5 text-[#e8dfce]">
      <div className="w-full max-w-md rounded-xl border border-[#d98a36]/35 bg-[#141a18] p-6 text-center shadow-2xl">
        <div
          className={`font-mono text-xs uppercase tracking-[0.2em] ${
            escaped ? 'text-[#7fd196]' : 'text-[#d9695b]'
          }`}
        >
          {escaped ? 'Rescate completado' : 'Fin de la travesía'}
        </div>
        <h2 className="mt-2 font-display text-3xl font-semibold text-[#f4ecdc]">
          {snap.endTitle ?? (escaped ? 'Has escapado' : 'Has caído')}
        </h2>
        <p className="mt-2 text-sm text-[#cfc4ae]">{snap.endSummary}</p>

        <div className="mt-5 grid grid-cols-2 gap-2.5 text-left font-mono text-xs tabular-nums">
          <div className="rounded-lg border border-[#e8dfce]/10 bg-[#0e1211] p-3">
            <div className="text-[#9e9482]">Días</div>
            <div className="mt-0.5 text-lg font-semibold text-[#f2e8d6]">{snap.day}</div>
          </div>
          <div className="rounded-lg border border-[#e8dfce]/10 bg-[#0e1211] p-3">
            <div className="text-[#9e9482]">Recursos</div>
            <div className="mt-0.5 text-lg font-semibold text-[#f2e8d6]">
              {snap.stats.resourcesGathered}
            </div>
          </div>
          <div className="rounded-lg border border-[#e8dfce]/10 bg-[#0e1211] p-3">
            <div className="text-[#9e9482]">Fauna vencida</div>
            <div className="mt-0.5 text-lg font-semibold text-[#f2e8d6]">
              {snap.stats.creaturesDefeated}
            </div>
          </div>
          <div className="rounded-lg border border-[#e8dfce]/10 bg-[#0e1211] p-3">
            <div className="text-[#9e9482]">Crafteos</div>
            <div className="mt-0.5 text-lg font-semibold text-[#f2e8d6]">
              {snap.stats.itemsCrafted}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onRestart}
          className="mt-6 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[#d98a36] px-5 py-3 text-sm font-semibold text-[#121614] transition hover:bg-[#e59a47] active:scale-[0.98]"
        >
          <RotateCcw className="h-4 w-4" />
          Volver a jugar
        </button>
      </div>
    </div>
  );
}
