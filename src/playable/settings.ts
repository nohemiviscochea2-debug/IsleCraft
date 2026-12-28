export type QualityPreset = 'tv_low' | 'balanced' | 'high';
export type ControlScheme = 'auto' | 'pc' | 'touch' | 'tv';
export type ResolutionScale = '0.75' | '1.0' | '1.25' | 'auto';
export type FpsLimit = 30 | 60;
export type CameraMode = 'first_person' | 'third_person' | 'overhead';

export type ActionBindingKey =
  | 'moveUp'
  | 'moveDown'
  | 'moveLeft'
  | 'moveRight'
  | 'action'
  | 'dash'
  | 'sprint'
  | 'inventory'
  | 'craft'
  | 'upgrade'
  | 'missions'
  | 'village'
  | 'sleep'
  | 'quickUse'
  | 'dismantle'
  | 'pause';

export type KeyBindings = Record<ActionBindingKey, string>;

export interface GameSettings {
  quality: QualityPreset;
  cameraMode: CameraMode;
  lookSensitivity: number; // 0.4..2.0
  resolutionScale: ResolutionScale;
  fpsLimit: FpsLimit;
  showShadows: boolean;
  showParticles: boolean;
  showClouds: boolean;
  showFireflies: boolean;
  showMinimap: boolean;
  showWeatherFx: boolean;
  cameraShake: boolean;
  controlScheme: ControlScheme;
  masterVolume: number; // 0..1
  sfxVolume: number; // 0..1
  ambienceVolume: number; // 0..1
  keyBindings: KeyBindings;
}

export const SETTINGS_STORAGE_KEY = 'isla_cuervo_settings_v1';

export const DEFAULT_KEY_BINDINGS: KeyBindings = {
  moveUp: 'KeyW',
  moveDown: 'KeyS',
  moveLeft: 'KeyA',
  moveRight: 'KeyD',
  action: 'KeyE',
  dash: 'KeyQ',
  sprint: 'ShiftLeft',
  inventory: 'KeyI',
  craft: 'KeyC',
  upgrade: 'KeyU',
  missions: 'KeyM',
  village: 'KeyV',
  sleep: 'KeyR',
  quickUse: 'Digit7',
  dismantle: 'KeyX',
  pause: 'KeyP',
};

export const ACTION_BINDING_LABELS: Record<ActionBindingKey, string> = {
  moveUp: 'Mover arriba',
  moveDown: 'Mover abajo',
  moveLeft: 'Mover izquierda',
  moveRight: 'Mover derecha',
  action: 'Acción / Recolectar / Atacar',
  dash: 'Esquivar (dash)',
  sprint: 'Correr',
  inventory: 'Abrir Mochila',
  craft: 'Abrir Crafteo',
  upgrade: 'Abrir Mejoras',
  missions: 'Abrir Misiones',
  village: 'Abrir Aldea / Casas',
  sleep: 'Dormir',
  quickUse: 'Comida / Cura rápida',
  dismantle: 'Quitar / Desmontar estructura',
  pause: 'Pausa',
};

export function detectIsTvDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  if (/Android TV|GoogleTV|SMART-TV|SmartTV|Tizen|Web0S|webOS|NetCast|BRAVIA|AppleTV|AFT[A-Z0-9]+|MiTV|Shield|HbbTV|Viera|Roku/i.test(ua)) {
    return true;
  }
  return false;
}

export function presetToFlags(quality: QualityPreset): Pick<
  GameSettings,
  'resolutionScale' | 'fpsLimit' | 'showShadows' | 'showParticles' | 'showClouds' | 'showFireflies' | 'showWeatherFx' | 'cameraShake'
> {
  if (quality === 'tv_low') {
    return {
      resolutionScale: '1.0',
      fpsLimit: 30,
      showShadows: false,
      showParticles: false,
      showClouds: false,
      showFireflies: false,
      showWeatherFx: false,
      cameraShake: false,
    };
  }
  if (quality === 'balanced') {
    return {
      resolutionScale: '1.0',
      fpsLimit: 60,
      showShadows: true,
      showParticles: true,
      showClouds: false,
      showFireflies: true,
      showWeatherFx: true,
      cameraShake: true,
    };
  }
  return {
    resolutionScale: 'auto',
    fpsLimit: 60,
    showShadows: true,
    showParticles: true,
    showClouds: true,
    showFireflies: true,
    showWeatherFx: true,
    cameraShake: true,
  };
}

export function getDefaultSettings(): GameSettings {
  const isTv = detectIsTvDevice();
  const quality: QualityPreset = isTv ? 'tv_low' : 'balanced';
  return {
    quality,
    cameraMode: 'first_person',
    lookSensitivity: 1.0,
    ...presetToFlags(quality),
    showMinimap: true,
    controlScheme: isTv ? 'tv' : 'auto',
    masterVolume: 0.65,
    sfxVolume: 0.85,
    ambienceVolume: 0.5,
    keyBindings: { ...DEFAULT_KEY_BINDINGS },
  };
}

export function loadSettings(): GameSettings {
  const base = getDefaultSettings();
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      ...base,
      ...parsed,
      keyBindings: {
        ...DEFAULT_KEY_BINDINGS,
        ...(parsed.keyBindings ?? {}),
      },
    };
  } catch {
    return base;
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

export function formatKeyCode(code: string): string {
  if (!code) return '—';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code === 'ShiftLeft') return 'Shift Izq';
  if (code === 'ShiftRight') return 'Shift Der';
  if (code === 'Space') return 'Espacio';
  if (code === 'ArrowUp') return '↑';
  if (code === 'ArrowDown') return '↓';
  if (code === 'ArrowLeft') return '←';
  if (code === 'ArrowRight') return '→';
  if (code === 'Enter') return 'Enter';
  if (code === 'Tab') return 'Tab';
  if (code === 'Escape') return 'Esc';
  return code;
}
