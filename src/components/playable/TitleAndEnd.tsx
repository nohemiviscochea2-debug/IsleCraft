import { useState } from 'react';
import portadaImg from '../../assets/images/isla_cuervo_portada_1797950636418.jpg';
import apkIconImg from '../../assets/images/apk_icon_isla_cuervo_1797956086924.jpg';
import { MAP_CATALOG, type MapId } from '../../playable/maps.ts';
import { formatRelativeDate, type SaveSlotMeta } from '../../playable/saves.ts';
import type { GameSnapshot } from '../../playable/types.ts';
import { Anchor, Compass, Home, MapPin, Play, RotateCcw, Settings, Trash2, Users } from 'lucide-react';

interface TitleScreenProps {
  hasSave: boolean;
  savedDay?: number;
  savedSlots: SaveSlotMeta[];
  activeMapId: MapId;
  onStartNew: (mapId: MapId) => void;
  onContinue: (slotId?: string) => void;
  onDeleteSave: (slotId: string) => void;
  onOpenSettings: () => void;
}

const EMBERS = [
  { left: '12%', bottom: '8%', size: 4, dur: '6.8s', delay: '0s', color: '#f5b85b' },
  { left: '24%', bottom: '4%', size: 3, dur: '8.2s', delay: '1.4s', color: '#e87e3c' },
  { left: '38%', bottom: '12%', size: 3.5, dur: '7.4s', delay: '2.8s', color: '#f2c779' },
  { left: '54%', bottom: '6%', size: 2.5, dur: '9.1s', delay: '0.6s', color: '#d98a36' },
  { left: '68%', bottom: '10%', size: 4, dur: '7.9s', delay: '3.2s', color: '#f5b85b' },
  { left: '81%', bottom: '5%', size: 3, dur: '8.6s', delay: '1.9s', color: '#e87e3c' },
  { left: '91%', bottom: '9%', size: 3, dur: '6.5s', delay: '4.1s', color: '#f2c779' },
  { left: '46%', bottom: '2%', size: 2.5, dur: '7.2s', delay: '2.1s', color: '#f5d28e' },
];

export function TitleScreen({
  hasSave,
  savedDay,
  savedSlots,
  activeMapId,
  onStartNew,
  onContinue,
  onDeleteSave,
  onOpenSettings,
}: TitleScreenProps) {
  const [selectedMap, setSelectedMap] = useState<MapId>(activeMapId);
  const [rightTab, setRightTab] = useState<'maps' | 'saves'>(savedSlots.length > 0 ? 'saves' : 'maps');
  const chosenMap = MAP_CATALOG.find((m) => m.id === selectedMap) ?? MAP_CATALOG[0];

  return (
    <div className="fixed inset-0 z-40 overflow-hidden bg-[#0b0f0e] text-[#e8dfce]">
      {/* Animated panoramic artwork backdrop */}
      <img
        src={portadaImg}
        alt="Isla Cuervo al amanecer"
        referrerPolicy="no-referrer"
        className="animate-kenburns absolute inset-0 h-full w-full object-cover opacity-65 will-change-transform"
      />

      {/* Multi-layer cinematic scrims */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#090d0c]/94 via-[#0c1210]/78 to-[#0a0f0e]/74" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#090d0c] via-transparent to-[#090d0c]/55" />

      {/* Rising campfire embers */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {EMBERS.map((e, i) => (
          <span
            key={i}
            className="animate-ember absolute rounded-full opacity-0 will-change-transform"
            style={{
              left: e.left,
              bottom: e.bottom,
              width: `${e.size}px`,
              height: `${e.size}px`,
              backgroundColor: e.color,
              boxShadow: `0 0 8px ${e.color}`,
              animationDuration: e.dur,
              animationDelay: e.delay,
            }}
          />
        ))}
      </div>

      {/* Main layout */}
      <div className="pt-safe pb-safe relative z-10 flex h-full w-full flex-col justify-between px-5 py-4 sm:px-9 sm:py-5 lg:px-14 lg:py-8">
        {/* Quiet top bar */}
        <div className="flex items-center justify-between gap-4 text-[11px] font-mono text-[#cfc4ae]/80">
          <span className="whitespace-nowrap">Supervivencia 3D · 4 mapas gigantes · Aldeas habitadas</span>
          <button
            type="button"
            onClick={onOpenSettings}
            className="flex items-center gap-1.5 rounded-lg border border-[#e8dfce]/20 bg-[#0e1211]/85 px-3 py-1.5 text-xs font-sans font-medium text-[#f2e8d6] hover:border-[#d98a36]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5cfa0]"
          >
            <Settings className="h-3.5 w-3.5 text-[#d98a36]" />
            Configuración
          </button>
        </div>

        {/* Center 2-column split */}
        <div className="my-auto grid min-h-0 flex-1 grid-cols-1 items-center gap-5 py-3 md:grid-cols-[0.95fr_1.05fr] lg:gap-10">
          {/* Left hero anchor */}
          <div className="flex flex-col items-start text-left">
            <div className="mb-2.5 flex items-center gap-3">
              <img
                src={apkIconImg}
                alt="Emblema de Isla Cuervo"
                referrerPolicy="no-referrer"
                className="h-12 w-12 shrink-0 rounded-xl border border-[#d98a36]/55 object-cover shadow-lg sm:h-14 sm:w-14"
              />
              <div className="h-px w-14 bg-gradient-to-r from-[#d98a36]/80 to-transparent" />
            </div>

            <h1 className="font-display text-4xl leading-[1.02] font-semibold tracking-tight text-[#f6efe2] text-balance sm:text-5xl lg:text-6xl">
              Isla Cuervo
            </h1>

            <p className="mt-2 max-w-md text-xs leading-relaxed text-[#d9cfbb]/92 sm:text-sm">
              Vive la isla desde la perspectiva de tu personaje en 1ª persona. Elige un mapa enorme con casas ya construidas y aldeanos vivos, y guarda todas tus partidas.
            </p>

            {/* Primary CTA group */}
            <div className="mt-4 flex w-full max-w-md flex-col gap-2.5 sm:mt-5 sm:flex-row sm:gap-3">
              <button
                type="button"
                autoFocus
                onClick={() => onStartNew(selectedMap)}
                className="flex min-h-[46px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#d98a36] px-5 py-2.5 text-sm font-semibold text-[#121614] shadow-lg transition hover:bg-[#e59a47] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5cfa0] active:scale-[0.98]"
              >
                <Anchor className="h-4 w-4 shrink-0" />
                Jugar en {chosenMap.name}
              </button>
              {hasSave && (
                <button
                  type="button"
                  onClick={() => onContinue(savedSlots[0]?.id)}
                  className="flex min-h-[46px] items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#e8dfce]/30 bg-[#131917]/90 px-4 py-2.5 text-sm font-semibold text-[#f4ecdc] transition hover:border-[#d98a36]/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5cfa0] active:scale-[0.98]"
                >
                  <Compass className="h-4 w-4 shrink-0 text-[#d98a36]" />
                  Continuar (Día {savedDay ?? 1})
                </button>
              )}
            </div>
          </div>

          {/* Right: Map selector & Multi-slot saved games */}
          <div className="flex max-h-[62vh] min-h-0 flex-col overflow-hidden rounded-xl border border-[#e8dfce]/16 bg-[#101514]/92 shadow-2xl">
            <div className="flex items-center gap-1 border-b border-[#e8dfce]/12 p-2">
              <button
                type="button"
                onClick={() => setRightTab('maps')}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5cfa0] ${
                  rightTab === 'maps' ? 'bg-[#d98a36] text-[#121614]' : 'text-[#cfc4ae] hover:bg-[#1a2220]'
                }`}
              >
                <MapPin className="h-3.5 w-3.5" />
                Mapas ({MAP_CATALOG.length})
              </button>
              <button
                type="button"
                onClick={() => setRightTab('saves')}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5cfa0] ${
                  rightTab === 'saves' ? 'bg-[#d98a36] text-[#121614]' : 'text-[#cfc4ae] hover:bg-[#1a2220]'
                }`}
              >
                <Play className="h-3.5 w-3.5" />
                Partidas guardadas ({savedSlots.length})
              </button>
            </div>

            <div className="journal-scroll flex-1 overflow-y-auto p-3">
              {rightTab === 'maps' ? (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {MAP_CATALOG.map((map) => {
                    const active = map.id === selectedMap;
                    return (
                      <button
                        key={map.id}
                        type="button"
                        onClick={() => setSelectedMap(map.id)}
                        className={`flex flex-col items-start rounded-lg border p-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5cfa0] ${
                          active
                            ? 'border-[#d98a36] bg-[#221b12]'
                            : 'border-[#e8dfce]/12 bg-[#0d1110] hover:border-[#e8dfce]/35'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <span className="font-display text-sm font-semibold text-[#f4ecdc]">
                            {map.name}
                          </span>
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: map.accentHex }}
                          />
                        </div>
                        <div className="mt-0.5 font-mono text-[10px] text-[#cfc4ae]/85">
                          {map.difficulty} · {map.villages.length} aldeas
                        </div>
                        <p className="mt-1.5 text-[11px] leading-snug text-[#b8ae9a]">
                          {map.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              ) : savedSlots.length === 0 ? (
                <div className="flex h-36 flex-col items-center justify-center gap-2 text-center text-xs text-[#9e9482]">
                  <Compass className="h-6 w-6 opacity-60" />
                  <span>Aún no tienes partidas guardadas.</span>
                  <span>Elige un mapa para empezar tu aventura.</span>
                </div>
              ) : (
                <div className="space-y-2">
                  {savedSlots.map((slot) => (
                    <div
                      key={slot.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-[#e8dfce]/12 bg-[#0d1110] px-3 py-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-display text-sm font-semibold text-[#f4ecdc]">
                          {slot.mapName}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 font-mono text-[10px] text-[#cfc4ae]/85 tabular-nums">
                          <span>Día {slot.day} · {slot.clock}</span>
                          <span>·</span>
                          <span>{slot.zone}</span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1">
                            <Home className="h-3 w-3 text-[#d98a36]" />
                            {slot.houseCount}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Users className="h-3 w-3 text-[#8fd19e]" />
                            {slot.villagerCount}
                          </span>
                          <span className="text-[#8d8474]">· {formatRelativeDate(slot.updatedAt)}</span>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onContinue(slot.id)}
                          className="flex h-9 items-center gap-1.5 rounded-lg bg-[#d98a36] px-3 text-xs font-semibold text-[#121614] hover:bg-[#e59a47] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5cfa0]"
                        >
                          <Play className="h-3.5 w-3.5" />
                          Cargar
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteSave(slot.id)}
                          aria-label={`Eliminar partida ${slot.mapName}`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#e8dfce]/16 bg-[#171c1a] text-[#cfc4ae] hover:border-[#c4493b]/70 hover:text-[#f08b7d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5cfa0]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom strip */}
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t border-[#e8dfce]/12 pt-2.5 font-mono text-[10px] text-[#cfc4ae]/78 sm:text-[11px]">
          <span className="whitespace-nowrap">
            1ª Persona · 3ª Persona · Cenital · Casas hechas · Aldeanos vivos · Guardado múltiple
          </span>
          <span className="whitespace-nowrap">
            PC (WASD + ratón) · Móvil (arrastrar derecha) · TV con mando
          </span>
        </div>
      </div>
    </div>
  );
}

interface EndScreenProps {
  snap: GameSnapshot;
  onRespawn: () => void;
  onRestart: () => void;
}

export function EndScreen({ snap, onRespawn, onRestart }: EndScreenProps) {
  const escaped = snap.status === 'escaped';
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0e1211]/90 px-5 text-[#e8dfce]">
      <div className="w-full max-w-md rounded-xl border border-[#d98a36]/35 bg-[#141a18] p-6 text-center shadow-2xl">
        <div
          className={`font-mono text-xs uppercase tracking-[0.2em] ${
            escaped ? 'text-[#7fd196]' : 'text-[#f2c779]'
          }`}
        >
          {escaped ? 'Rescate completado' : 'Sin perder tus cosas'}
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
            <div className="text-[#9e9482]">Enemigos</div>
            <div className="mt-0.5 text-lg font-semibold text-[#f2e8d6]">
              {snap.stats.creaturesDefeated}
            </div>
          </div>
          <div className="rounded-lg border border-[#e8dfce]/10 bg-[#0e1211] p-3">
            <div className="text-[#9e9482]">Casas / Aldea</div>
            <div className="mt-0.5 text-lg font-semibold text-[#f2e8d6]">
              {snap.houseCount} / {snap.villagers.length}
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          {!escaped && (
            <button
              type="button"
              autoFocus
              onClick={onRespawn}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[#d98a36] px-5 py-3 text-sm font-semibold text-[#121614] transition hover:bg-[#e59a47] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5cfa0] active:scale-[0.98]"
            >
              <Compass className="h-4 w-4" />
              Reaparecer y recuperar cosas
            </button>
          )}
          <button
            type="button"
            autoFocus={escaped}
            onClick={onRestart}
            className={`flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5cfa0] active:scale-[0.98] ${
              escaped
                ? 'bg-[#d98a36] text-[#121614] hover:bg-[#e59a47]'
                : 'border border-[#e8dfce]/20 bg-[#0e1211] text-[#cfc4ae] hover:border-[#c4493b]/70 hover:text-[#f2e8d6]'
            }`}
          >
            <RotateCcw className="h-4 w-4" />
            {escaped ? 'Volver a jugar' : 'Nueva partida'}
          </button>
        </div>
      </div>
    </div>
  );
}
