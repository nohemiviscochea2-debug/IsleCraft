import type { WeatherType, ZoneId } from './types.ts';

/**
 * Warm, organic procedural Web Audio engine tuned specifically for TV speakers & headphones.
 * Uses a master DynamicsCompressor + gentle high-frequency rolloff to avoid harsh buzzing/clipping.
 */
export class PlayableAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private ambBus: GainNode | null = null;
  private surfGain: GainNode | null = null;
  private surfFilter: BiquadFilterNode | null = null;
  private rainGain: GainNode | null = null;
  private fireGain: GainNode | null = null;
  private pinkNoiseBuf: AudioBuffer | null = null;
  private brownNoiseBuf: AudioBuffer | null = null;

  private enabled = false;
  private ready = false;
  private initializedOnce = false;
  private masterVol = 0.65;
  private sfxVol = 0.85;
  private ambVol = 0.5;
  private cricketTimer = 0;

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setVolumes(master: number, sfx: number, ambience: number) {
    this.masterVol = Math.max(0, Math.min(1, master));
    this.sfxVol = Math.max(0, Math.min(1, sfx));
    this.ambVol = Math.max(0, Math.min(1, ambience));
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.master) {
      this.master.gain.setTargetAtTime(this.enabled ? this.masterVol : 0, now, 0.12);
    }
    if (this.sfxBus) this.sfxBus.gain.setTargetAtTime(this.sfxVol, now, 0.08);
    if (this.ambBus) this.ambBus.gain.setTargetAtTime(this.ambVol, now, 0.12);
  }

  private init() {
    if (this.ready) return;
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;

    const ctx = new Ctx();
    this.ctx = ctx;

    // Gentle TV-speaker-safe compressor + warmth lowpass filter
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 18;
    comp.ratio.value = 5;
    comp.attack.value = 0.006;
    comp.release.value = 0.18;

    const warmth = ctx.createBiquadFilter();
    warmth.type = 'lowpass';
    warmth.frequency.value = 5400;
    warmth.Q.value = 0.5;

    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(warmth);
    warmth.connect(comp);
    comp.connect(ctx.destination);
    this.master = master;

    const sfxBus = ctx.createGain();
    sfxBus.gain.value = this.sfxVol;
    sfxBus.connect(master);
    this.sfxBus = sfxBus;

    const ambBus = ctx.createGain();
    ambBus.gain.value = this.ambVol;
    ambBus.connect(master);
    this.ambBus = ambBus;

    // Generate soft pink & warm brown noise buffers
    const sr = ctx.sampleRate;
    const len = sr * 3.5;

    const brown = ctx.createBuffer(1, len, sr);
    const bd = brown.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.025 * w) / 1.025;
      bd[i] = Math.max(-1, Math.min(1, last * 2.2));
    }
    this.brownNoiseBuf = brown;

    const pink = ctx.createBuffer(1, len, sr);
    const pd = pink.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.96900 * b2 + w * 0.1538520;
      b3 = 0.86650 * b3 + w * 0.3104856;
      b4 = 0.55000 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.0168980;
      pd[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.055;
      b6 = w * 0.115926;
    }
    this.pinkNoiseBuf = pink;

    // 1. Rolling ocean surf with slow breathing LFO
    const surf = ctx.createBufferSource();
    surf.buffer = brown;
    surf.loop = true;
    const surfFilter = ctx.createBiquadFilter();
    surfFilter.type = 'lowpass';
    surfFilter.frequency.value = 220;
    const surfLfo = ctx.createOscillator();
    surfLfo.frequency.value = 0.14;
    const surfLfoAmt = ctx.createGain();
    surfLfoAmt.gain.value = 95;
    surfLfo.connect(surfLfoAmt);
    surfLfoAmt.connect(surfFilter.frequency);
    const surfGain = ctx.createGain();
    surfGain.gain.value = 0.14;
    surf.connect(surfFilter);
    surfFilter.connect(surfGain);
    surfGain.connect(ambBus);
    surf.start();
    surfLfo.start();
    this.surfFilter = surfFilter;
    this.surfGain = surfGain;

    // 2. Soft tropical rain bed
    const rain = ctx.createBufferSource();
    rain.buffer = pink;
    rain.loop = true;
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1150;
    rainFilter.Q.value = 0.55;
    const rainGain = ctx.createGain();
    rainGain.gain.value = 0;
    rain.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(ambBus);
    rain.start();
    this.rainGain = rainGain;

    // 3. Warm campfire rumble bed (no harsh hiss)
    const fire = ctx.createBufferSource();
    fire.buffer = brown;
    fire.loop = true;
    const fireFilter = ctx.createBiquadFilter();
    fireFilter.type = 'bandpass';
    fireFilter.frequency.value = 440;
    fireFilter.Q.value = 0.85;
    const fireGain = ctx.createGain();
    fireGain.gain.value = 0;
    fire.connect(fireFilter);
    fireFilter.connect(fireGain);
    fireGain.connect(ambBus);
    fire.start();
    this.fireGain = fireGain;

    this.ready = true;
  }

  public enableOnGesture(): boolean {
    if (this.initializedOnce) {
      if (this.ctx && this.ctx.state === 'suspended' && this.enabled) {
        void this.ctx.resume();
      }
      return this.enabled;
    }
    this.initializedOnce = true;
    this.init();
    this.enabled = true;
    if (this.ctx && this.master) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      this.master.gain.setTargetAtTime(this.masterVol, this.ctx.currentTime, 0.22);
    }
    return this.enabled;
  }

  public toggle(): boolean {
    this.initializedOnce = true;
    this.init();
    this.enabled = !this.enabled;
    if (this.ctx && this.master) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      this.master.gain.setTargetAtTime(this.enabled ? this.masterVol : 0, this.ctx.currentTime, 0.16);
    }
    return this.enabled;
  }

  public syncAmbience(weather: WeatherType, fireProximity: number, isNight: boolean, nearShore: boolean) {
    if (!this.ctx || !this.rainGain || !this.surfGain || !this.fireGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const rainTarget = weather === 'Tormenta' ? 0.26 : weather === 'Lluvia tropical' ? 0.16 : 0;
    this.rainGain.gain.setTargetAtTime(rainTarget, now, 0.45);

    const surfTarget = (weather === 'Tormenta' ? 0.26 : 0.12) * (nearShore ? 1.45 : 0.48);
    this.surfGain.gain.setTargetAtTime(surfTarget, now, 0.55);
    if (this.surfFilter) {
      this.surfFilter.frequency.setTargetAtTime(weather === 'Tormenta' ? 320 : 210, now, 0.5);
    }

    this.fireGain.gain.setTargetAtTime(Math.max(0, Math.min(1, fireProximity)) * 0.24, now, 0.3);

    // Subtle intermittent campfire pop when very close
    if (fireProximity > 0.35 && Math.random() < 0.18) {
      this.noiseBurst(1600 + Math.random() * 900, 2.2, 0.032, 0.045 * fireProximity, 0, true);
    }

    // Gentle rhythmic night cricket chirps (soft marimba-like pulses, not shrill hiss!)
    if (isNight && weather !== 'Tormenta') {
      this.cricketTimer -= 0.35;
      if (this.cricketTimer <= 0) {
        this.cricketTimer = 2.4 + Math.random() * 2.8;
        this.playSoftCricket();
      }
    }
  }

  private playSoftCricket() {
    if (!this.ctx || !this.ambBus || !this.enabled) return;
    const base = 2450 + Math.random() * 240;
    for (let i = 0; i < 3; i++) {
      this.toneOnBus(this.ambBus, base, base * 0.98, 0.045, 'sine', 0.018, i * 0.075);
    }
  }

  private toneOnBus(
    bus: AudioNode,
    freq: number,
    endFreq: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    delay = 0,
  ) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(28, endFreq), now + dur);
    env.gain.setValueAtTime(0.0008, now);
    env.gain.linearRampToValueAtTime(vol, now + Math.min(0.018, dur * 0.2));
    env.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(env);
    env.connect(bus);
    osc.start(now);
    osc.stop(now + dur + 0.03);
  }

  private tone(freq: number, endFreq: number, dur: number, type: OscillatorType, vol: number, delay = 0) {
    if (!this.sfxBus) return;
    this.toneOnBus(this.sfxBus, freq, endFreq, dur, type, vol, delay);
  }

  private noiseBurst(freq: number, q: number, dur: number, vol: number, delay = 0, usePink = false) {
    if (!this.ctx || !this.sfxBus || !this.enabled) return;
    const buf = usePink ? this.pinkNoiseBuf : this.brownNoiseBuf;
    if (!buf) return;
    const now = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq, now);
    filter.Q.value = q;
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0008, now);
    env.gain.linearRampToValueAtTime(vol, now + Math.min(0.012, dur * 0.22));
    env.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    src.connect(filter);
    filter.connect(env);
    env.connect(this.sfxBus);
    src.start(now, Math.random() * 1.8, dur + 0.03);
  }

  public playFootstep(zone: ZoneId, sprinting: boolean) {
    const vol = sprinting ? 0.14 : 0.08;
    if (zone === 'Playa') {
      this.noiseBurst(680 + Math.random() * 180, 0.7, 0.075, vol * 1.05, 0, true);
    } else if (zone === 'Acantilado' || zone === 'Cueva' || zone === 'Volcán' || zone === 'Ruinas') {
      this.tone(145 + Math.random() * 25, 72, 0.045, 'triangle', vol * 0.75);
      this.noiseBurst(1100, 1.4, 0.04, vol * 0.45, 0, true);
    } else if (zone === 'Manglar') {
      this.noiseBurst(420 + Math.random() * 140, 1.0, 0.09, vol * 1.05, 0, false);
      this.tone(125, 68, 0.055, 'sine', vol * 0.45);
    } else {
      this.noiseBurst(580 + Math.random() * 170, 0.75, 0.065, vol * 0.9, 0, true);
    }
  }

  public playChop() {
    // Deep warm wood knock + fiber crunch
    this.tone(165, 64, 0.11, 'triangle', 0.22);
    this.tone(240, 110, 0.07, 'sine', 0.12);
    this.noiseBurst(560, 1.2, 0.08, 0.15, 0, false);
  }

  public playMine() {
    // Clean metallic stone clink without harsh square wave!
    this.tone(880 + Math.random() * 80, 620, 0.1, 'sine', 0.11);
    this.tone(1420 + Math.random() * 120, 1080, 0.08, 'triangle', 0.055, 0.008);
    this.noiseBurst(1600, 1.8, 0.065, 0.12, 0, true);
  }

  public playRustle() {
    this.noiseBurst(1050 + Math.random() * 260, 0.85, 0.13, 0.12, 0, true);
  }

  public playDrink() {
    this.tone(320, 480, 0.09, 'sine', 0.09);
    this.tone(380, 560, 0.1, 'sine', 0.09, 0.09);
    this.noiseBurst(920, 1.3, 0.12, 0.06, 0, true);
  }

  public playEat() {
    this.noiseBurst(540, 0.9, 0.07, 0.13, 0, true);
    this.noiseBurst(640, 1.0, 0.07, 0.11, 0.09, true);
  }

  public playEquip() {
    this.tone(380, 560, 0.065, 'triangle', 0.085);
    this.noiseBurst(1400, 2.0, 0.04, 0.04, 0, true);
  }

  public playDrop() {
    this.tone(145, 78, 0.09, 'triangle', 0.11);
    this.noiseBurst(460, 1.0, 0.05, 0.07, 0, false);
  }

  public playPickup() {
    // Pleasant soft marimba dyad
    this.tone(523.25, 659.25, 0.11, 'sine', 0.11);
    this.tone(659.25, 783.99, 0.12, 'triangle', 0.07, 0.045);
  }

  public playCraft() {
    this.tone(392, 392, 0.11, 'triangle', 0.11);
    this.tone(493.88, 523.25, 0.16, 'sine', 0.11, 0.08);
    this.tone(659.25, 659.25, 0.22, 'sine', 0.09, 0.15);
    this.noiseBurst(980, 1.5, 0.06, 0.05, 0.03, true);
  }

  public playUpgrade() {
    // Warm rising major-7th blacksmith chime
    this.tone(440, 440, 0.14, 'triangle', 0.11);
    this.tone(554.37, 554.37, 0.16, 'triangle', 0.1, 0.08);
    this.tone(659.25, 659.25, 0.22, 'sine', 0.11, 0.16);
    this.tone(880, 880, 0.34, 'sine', 0.09, 0.24);
  }

  public playBow() {
    // Soft taut string twang + air whoosh
    this.tone(240, 125, 0.13, 'triangle', 0.14);
    this.noiseBurst(1250, 1.2, 0.08, 0.09, 0, true);
  }

  public playDash() {
    this.noiseBurst(380, 0.65, 0.17, 0.16, 0, true);
    this.tone(210, 96, 0.14, 'sine', 0.085);
  }

  public playGrowl() {
    // Warm low resonant creature snarl (triangle + filtered brown noise, no harsh sawtooth!)
    this.tone(110, 62, 0.24, 'triangle', 0.16);
    this.tone(76, 48, 0.28, 'sine', 0.14);
    this.noiseBurst(280, 1.0, 0.22, 0.13, 0, false);
  }

  public playUiClick() {
    this.tone(520, 460, 0.038, 'sine', 0.055);
  }

  public playHurt() {
    this.tone(145, 58, 0.2, 'triangle', 0.2);
    this.tone(95, 42, 0.22, 'sine', 0.16);
    this.noiseBurst(320, 0.85, 0.14, 0.14, 0, false);
  }

  public playSwing() {
    this.noiseBurst(760, 0.95, 0.085, 0.1, 0, true);
    this.tone(240, 115, 0.07, 'sine', 0.06);
  }

  public playBird() {
    this.tone(1320, 1760, 0.12, 'sine', 0.025);
    this.tone(1620, 1260, 0.13, 'sine', 0.022, 0.12);
  }

  public playThunder() {
    this.tone(72, 30, 1.6, 'sine', 0.26);
    this.noiseBurst(160, 0.55, 1.35, 0.22, 0, false);
  }

  public playMissionComplete() {
    this.tone(523.25, 523.25, 0.18, 'sine', 0.11);
    this.tone(659.25, 659.25, 0.18, 'sine', 0.11, 0.11);
    this.tone(783.99, 783.99, 0.24, 'triangle', 0.11, 0.22);
    this.tone(1046.5, 1046.5, 0.42, 'sine', 0.1, 0.34);
  }

  public playVictory() {
    this.tone(329.63, 329.63, 0.24, 'triangle', 0.13);
    this.tone(440, 440, 0.24, 'triangle', 0.13, 0.14);
    this.tone(554.37, 659.25, 0.42, 'sine', 0.14, 0.28);
    this.tone(659.25, 880, 0.65, 'sine', 0.13, 0.46);
  }

  public playSit() {
    this.noiseBurst(420, 0.85, 0.11, 0.085, 0, false);
    this.tone(260, 190, 0.11, 'sine', 0.06);
  }

  public playDismantle() {
    this.tone(190, 88, 0.13, 'triangle', 0.16);
    this.noiseBurst(640, 1.1, 0.11, 0.12, 0.02, false);
    this.tone(330, 220, 0.09, 'sine', 0.08, 0.06);
  }

  public dispose() {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
