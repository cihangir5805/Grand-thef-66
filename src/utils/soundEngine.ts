type EngineAudioKind =
  | 'car_stock'
  | 'car_super'
  | 'bike'
  | 'tractor'
  | 'harvester'
  | 'bicycle'
  | 'prop_plane'
  | 'airliner'
  | 'fighter';

interface VehicleAudioNodes {
  kind: EngineAudioKind;
  masterGain: GainNode;
  osc1: OscillatorNode;
  osc2: OscillatorNode;
  subOsc: OscillatorNode;
  lfoOsc: OscillatorNode;
  lfoGain: GainNode;
  turboOsc: OscillatorNode;
  turboGain: GainNode;
  filter: BiquadFilterNode;
  noiseSource: AudioBufferSourceNode;
  noiseFilter: BiquadFilterNode;
  noiseGain: GainNode;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private ambientGain: GainNode | null = null;
  private ambientOsc1: OscillatorNode | null = null;
  private ambientOsc2: OscillatorNode | null = null;
  private vehNodes: VehicleAudioNodes | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private lastThrottle = false;
  private lastPopMs = 0;
  private lastShiftGear = 1;

  public setEnabled(val: boolean) {
    this.enabled = val;
    if (!val) {
      this.stopAmbient();
      this.stopVehicleAudio();
    }
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public startAmbient() {
    const ctx = this.getContext();
    if (!ctx || this.ambientGain) return;
    try {
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.012, ctx.currentTime);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(240, ctx.currentTime);

      const osc1 = ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(68, ctx.currentTime);

      const osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(102, ctx.currentTime);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc1.start();
      osc2.start();

      this.ambientGain = gain;
      this.ambientOsc1 = osc1;
      this.ambientOsc2 = osc2;
    } catch {
      // Ignore audio policy restrictions until user interaction
    }
  }

  public stopAmbient() {
    try {
      this.ambientOsc1?.stop();
      this.ambientOsc2?.stop();
      this.ambientGain?.disconnect();
    } catch {
      // Ignore cleanup errors
    }
    this.ambientGain = null;
    this.ambientOsc1 = null;
    this.ambientOsc2 = null;
  }

  public playClick() {
    const ctx = this.getContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(280, ctx.currentTime + 0.06);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.065);
  }

  public playJump() {
    const ctx = this.getContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(210, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(420, ctx.currentTime + 0.11);
    gain.gain.setValueAtTime(0.09, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.13);
  }

  public playScanBeep() {
    const ctx = this.getContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1480, ctx.currentTime);
    gain.gain.setValueAtTime(0.09, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.095);
  }

  public playDoorOpen() {
    const ctx = this.getContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(480, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.13);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.14);
  }

  public playCarDoor() {
    const ctx = this.getContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(65, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.16, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.13);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.14);
  }

  public playToolWork() {
    const ctx = this.getContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(290, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(410, ctx.currentTime + 0.07);
    gain.gain.setValueAtTime(0.05, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.09);
  }

  public playCrash(intensity = 0.7) {
    const ctx = this.getContext();
    if (!ctx) return;
    const dur = 0.24;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, ctx.currentTime);

    const gain = ctx.createGain();
    const vol = Math.min(0.28, Math.max(0.06, intensity * 0.25));
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  }

  public playPunch() {
    const ctx = this.getContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(48, ctx.currentTime + 0.09);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.11);
  }

  public playSirenBlip() {
    const ctx = this.getContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(720, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(980, ctx.currentTime + 0.18);
    osc.frequency.linearRampToValueAtTime(720, ctx.currentTime + 0.36);
    gain.gain.setValueAtTime(0.045, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.38);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.4);
  }

  public playHorn() {
    const ctx = this.getContext();
    if (!ctx) return;
    [340, 425].forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.24);
    });
  }

  public playTrainHorn() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Deep twin-chord locomotive air horn (F#3 + A#3 + D#4)
    [185, 233, 311].forEach((freq) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(680, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.065, now + 0.08);
      gain.gain.setValueAtTime(0.06, now + 0.65);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.08);
    });
  }

  public playCashReward() {
    const ctx = this.getContext();
    if (!ctx) return;
    const notes = [587.33, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = ctx.currentTime + idx * 0.07;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.1, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.2);
    });
  }

  public playMissionSuccess() {
    this.playCashReward();
  }

  public playBatSwing() {
    const ctx = this.getContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(95, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.16, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.16);
  }

  public playReload() {
    const ctx = this.getContext();
    if (!ctx) return;
    [420, 690].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = ctx.currentTime + i * 0.11;
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.06, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.065);
    });
  }

  public playGunshot(kind: 'pistol' | 'shotgun' | 'rifle' | 'sniper') {
    const ctx = this.getContext();
    if (!ctx) return;
    const dur = kind === 'shotgun' ? 0.24 : kind === 'sniper' ? 0.28 : 0.14;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    const decay = kind === 'shotgun' ? 0.3 : kind === 'sniper' ? 0.26 : 0.2;
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * decay));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(
      kind === 'shotgun' ? 680 : kind === 'sniper' ? 1150 : kind === 'rifle' ? 980 : 1280,
      ctx.currentTime
    );
    filter.Q.setValueAtTime(0.9, ctx.currentTime);

    const gain = ctx.createGain();
    const vol = kind === 'shotgun' ? 0.32 : kind === 'sniper' ? 0.34 : 0.22;
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  }

  public playExplosion() {
    const ctx = this.getContext();
    if (!ctx) return;
    const dur = 0.52;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.32));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(290, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.36, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      // Pink-ish warm noise for realistic exhaust/jet air rush
      data[i] = (lastOut + 0.08 * white) / 1.08;
      lastOut = data[i];
      data[i] *= 2.4;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  public stopVehicleAudio() {
    if (!this.vehNodes) return;
    const n = this.vehNodes;
    this.vehNodes = null;
    try {
      n.osc1.stop();
      n.osc2.stop();
      n.subOsc.stop();
      n.lfoOsc.stop();
      n.turboOsc.stop();
      n.noiseSource.stop();
      n.masterGain.disconnect();
    } catch {
      // Ignore already-stopped nodes
    }
    this.lastThrottle = false;
  }

  private ensureVehicleNodes(ctx: AudioContext, kind: EngineAudioKind): VehicleAudioNodes {
    if (this.vehNodes && this.vehNodes.kind === kind) {
      return this.vehNodes;
    }
    this.stopVehicleAudio();

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    masterGain.connect(ctx.destination);

    const filter = ctx.createBiquadFilter();
    filter.type = kind === 'airliner' || kind === 'fighter' ? 'bandpass' : 'lowpass';
    filter.frequency.setValueAtTime(kind === 'bike' ? 1200 : kind === 'tractor' ? 280 : 520, ctx.currentTime);
    filter.Q.setValueAtTime(kind === 'tractor' || kind === 'harvester' ? 2.4 : kind === 'car_super' ? 1.8 : 1.0, ctx.currentTime);
    filter.connect(masterGain);

    const isJet = kind === 'airliner' || kind === 'fighter';
    const isProp = kind === 'prop_plane';

    const osc1 = ctx.createOscillator();
    osc1.type =
      kind === 'car_super' || kind === 'bike' || kind === 'tractor' || kind === 'harvester'
        ? 'sawtooth'
        : isProp || isJet
          ? 'sine'
          : 'triangle';
    const osc1Gain = ctx.createGain();
    osc1Gain.gain.setValueAtTime(isJet ? 0 : isProp ? 0.14 : 1.0, ctx.currentTime);

    const osc2 = ctx.createOscillator();
    osc2.type = kind === 'car_super' ? 'sawtooth' : isJet || isProp ? 'sine' : 'square';
    const osc2Gain = ctx.createGain();
    osc2Gain.gain.setValueAtTime(
      isJet || isProp
        ? 0
        : kind === 'car_super'
          ? 0.55
          : kind === 'tractor'
            ? 0.45
            : kind === 'bike'
              ? 0.42
              : 0.25,
      ctx.currentTime
    );

    const subOsc = ctx.createOscillator();
    subOsc.type = 'sine';
    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(
      isJet
        ? 0
        : isProp
          ? 0.16
          : kind === 'car_super' || kind === 'tractor' || kind === 'harvester'
            ? 0.85
            : 0.45,
      ctx.currentTime
    );

    osc1.connect(osc1Gain);
    osc1Gain.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    subOsc.connect(subGain);
    subGain.connect(masterGain);

    // LFO modulation for unmistakable diesel tractor chug / prop chop
    const lfoOsc = ctx.createOscillator();
    lfoOsc.type = 'sine';
    lfoOsc.frequency.setValueAtTime(
      kind === 'tractor' ? 7 : kind === 'harvester' ? 9 : kind === 'prop_plane' ? 22 : 1,
      ctx.currentTime
    );
    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(
      kind === 'tractor' ? 0.055 : kind === 'harvester' ? 0.04 : kind === 'prop_plane' ? 0.03 : 0,
      ctx.currentTime
    );
    lfoOsc.connect(lfoGain);
    lfoGain.connect(masterGain.gain);

    // Turbo spool / jet turbine whine oscillator
    const turboOsc = ctx.createOscillator();
    turboOsc.type = 'sine';
    const turboGain = ctx.createGain();
    turboGain.gain.setValueAtTime(0, ctx.currentTime);
    turboOsc.connect(turboGain);
    turboGain.connect(masterGain);

    // Filtered noise layer for exhaust air rush, jet afterburner, or threshing hum
    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = this.getNoiseBuffer(ctx);
    noiseSource.loop = true;
    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = kind === 'airliner' || kind === 'fighter' ? 'bandpass' : 'lowpass';
    noiseFilter.frequency.setValueAtTime(kind === 'fighter' ? 950 : kind === 'airliner' ? 580 : 340, ctx.currentTime);
    noiseFilter.Q.setValueAtTime(kind === 'fighter' ? 0.7 : 0.5, ctx.currentTime);
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.001, ctx.currentTime);
    noiseSource.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(masterGain);

    osc1.start();
    osc2.start();
    subOsc.start();
    lfoOsc.start();
    turboOsc.start();
    noiseSource.start();

    this.vehNodes = {
      kind,
      masterGain,
      osc1,
      osc2,
      subOsc,
      lfoOsc,
      lfoGain,
      turboOsc,
      turboGain,
      filter,
      noiseSource,
      noiseFilter,
      noiseGain,
    };
    return this.vehNodes;
  }

  public updateVehicleAudio(params: {
    kind: EngineAudioKind;
    speedRatio: number; // 0..1.2
    throttle: boolean;
    engineLevel: number; // 1..3
    hasTurbo?: boolean;
  }) {
    if (!this.enabled) {
      this.stopVehicleAudio();
      return;
    }
    if (params.kind === 'bicycle') {
      this.stopVehicleAudio();
      return;
    }
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const sr = Math.max(0, Math.min(1.25, params.speedRatio));
    const isModded = params.engineLevel >= 2;
    const nodes = this.ensureVehicleNodes(ctx, params.kind);

    // 6-gear RPM simulation for cars & motorcycles
    let rpmRatio = sr;
    let gear = 1;
    if (params.kind === 'car_stock' || params.kind === 'car_super' || params.kind === 'bike') {
      gear = Math.max(1, Math.min(6, Math.floor(sr * 5.6) + 1));
      const gearSpan = 1 / 5.6;
      const inGear = ((sr % gearSpan) / gearSpan);
      rpmRatio = Math.max(0.12, Math.min(1.0, 0.25 + inGear * 0.72 + (params.throttle ? 0.14 : 0)));
      if (sr < 0.03) rpmRatio = params.throttle ? 0.35 : 0.08;

      // Subtle exhaust pop on upshift for modified/super cars
      if (gear > this.lastShiftGear && (params.kind === 'car_super' || isModded)) {
        this.playExhaustPop(0.55 + params.engineLevel * 0.15);
      }
      this.lastShiftGear = gear;
    }

    // Turbo blow-off & exhaust crackle ONLY for ground vehicles (never aircraft!)
    const isGroundVehicle =
      params.kind === 'car_stock' ||
      params.kind === 'car_super' ||
      params.kind === 'bike' ||
      params.kind === 'tractor' ||
      params.kind === 'harvester';
    if (
      isGroundVehicle &&
      this.lastThrottle &&
      !params.throttle &&
      sr > 0.32 &&
      (params.kind === 'car_super' || isModded || params.hasTurbo) &&
      performance.now() - this.lastPopMs > 380
    ) {
      this.lastPopMs = performance.now();
      this.playTurboBlowOff(params.engineLevel);
      this.playExhaustPop(0.65 + params.engineLevel * 0.12);
    }
    this.lastThrottle = params.throttle;

    const throttleBoost = params.throttle ? 1.24 : 0.88;
    const levelBoost = 1 + (params.engineLevel - 1) * 0.16;

    if (params.kind === 'car_stock') {
      const f = (46 + rpmRatio * 138) * (isModded ? 1.06 : 1);
      nodes.osc1.frequency.setTargetAtTime(f, now, 0.05);
      nodes.osc2.frequency.setTargetAtTime(f * 1.5, now, 0.05);
      nodes.subOsc.frequency.setTargetAtTime(f * 0.5, now, 0.05);
      nodes.filter.frequency.setTargetAtTime(260 + rpmRatio * 740, now, 0.06);
      nodes.turboGain.gain.setTargetAtTime(isModded ? sr * 0.015 : 0, now, 0.08);
      nodes.turboOsc.frequency.setTargetAtTime(1100 + rpmRatio * 1900, now, 0.07);
      nodes.noiseGain.gain.setTargetAtTime(0.015 + sr * 0.05, now, 0.08);
      nodes.masterGain.gain.setTargetAtTime(0.058 * throttleBoost * levelBoost, now, 0.08);
    } else if (params.kind === 'car_super') {
      // Bugatti W16 / aggressive V8 growl + quad turbo spool
      const f = (58 + rpmRatio * 195) * (params.engineLevel === 3 ? 1.08 : 1);
      nodes.osc1.frequency.setTargetAtTime(f, now, 0.04);
      nodes.osc2.frequency.setTargetAtTime(f * 2.008, now, 0.04); // slight detune = exotic supercar howl
      nodes.subOsc.frequency.setTargetAtTime(f * 0.5, now, 0.04);
      nodes.filter.frequency.setTargetAtTime(420 + rpmRatio * 1350 * levelBoost, now, 0.05);
      nodes.turboOsc.frequency.setTargetAtTime(1350 + rpmRatio * 2600, now, 0.06);
      nodes.turboGain.gain.setTargetAtTime(
        (params.throttle ? 0.024 : 0.008) * Math.min(1.4, sr + 0.25) * levelBoost,
        now,
        0.06
      );
      nodes.noiseFilter.frequency.setTargetAtTime(380 + sr * 920, now, 0.08);
      nodes.noiseGain.gain.setTargetAtTime(0.025 + sr * 0.095, now, 0.06);
      nodes.masterGain.gain.setTargetAtTime(0.082 * throttleBoost * Math.min(1.3, levelBoost), now, 0.06);
    } else if (params.kind === 'bike') {
      // Screaming inline-4 superbike (S1000RR / R7 / R6)
      const f = 92 + rpmRatio * 340;
      nodes.osc1.frequency.setTargetAtTime(f, now, 0.035);
      nodes.osc2.frequency.setTargetAtTime(f * 1.498, now, 0.035);
      nodes.subOsc.frequency.setTargetAtTime(f * 0.5, now, 0.035);
      nodes.filter.frequency.setTargetAtTime(650 + rpmRatio * 2100, now, 0.04);
      nodes.turboGain.gain.setTargetAtTime(0, now, 0.05);
      nodes.noiseGain.gain.setTargetAtTime(0.015 + sr * 0.06, now, 0.06);
      nodes.masterGain.gain.setTargetAtTime(0.062 * throttleBoost, now, 0.06);
    } else if (params.kind === 'tractor' || params.kind === 'harvester') {
      // Authentic chugging diesel cylinder thump + turbo whistle on modern tractors
      const f = 32 + sr * 48;
      nodes.osc1.frequency.setTargetAtTime(f, now, 0.08);
      nodes.osc2.frequency.setTargetAtTime(f * 1.98, now, 0.08);
      nodes.subOsc.frequency.setTargetAtTime(f * 0.5, now, 0.08);
      nodes.lfoOsc.frequency.setTargetAtTime((params.kind === 'harvester' ? 8.5 : 5.8) + sr * 9.5, now, 0.08);
      nodes.lfoGain.gain.setTargetAtTime(0.042, now, 0.08);
      nodes.filter.frequency.setTargetAtTime(175 + sr * 310, now, 0.08);
      nodes.turboOsc.frequency.setTargetAtTime(980 + sr * 1450, now, 0.09);
      nodes.turboGain.gain.setTargetAtTime(params.hasTurbo ? 0.012 * (0.3 + sr) : 0, now, 0.09);
      nodes.noiseFilter.frequency.setTargetAtTime(params.kind === 'harvester' ? 620 : 280, now, 0.1);
      nodes.noiseGain.gain.setTargetAtTime(params.kind === 'harvester' ? 0.045 + sr * 0.05 : 0.02 + sr * 0.035, now, 0.09);
      nodes.masterGain.gain.setTargetAtTime(0.088 * (params.throttle ? 1.18 : 0.92), now, 0.09);
    } else if (params.kind === 'prop_plane') {
      // Clean chopping propeller blades + gentle sine radial hum + air rush (zero car sawtooth buzz)
      const f = 46 + sr * 52;
      nodes.osc1.frequency.setTargetAtTime(f, now, 0.08);
      nodes.subOsc.frequency.setTargetAtTime(f * 0.5, now, 0.08);
      nodes.lfoOsc.frequency.setTargetAtTime(14 + sr * 24, now, 0.08);
      nodes.lfoGain.gain.setTargetAtTime(0.032, now, 0.08);
      nodes.filter.frequency.setTargetAtTime(160 + sr * 280, now, 0.08);
      nodes.turboGain.gain.setTargetAtTime(0.008 * sr, now, 0.08);
      nodes.turboOsc.frequency.setTargetAtTime(520 + sr * 680, now, 0.08);
      nodes.noiseFilter.frequency.setTargetAtTime(240 + sr * 520, now, 0.08);
      nodes.noiseGain.gain.setTargetAtTime(0.075 + sr * 0.14, now, 0.08);
      nodes.masterGain.gain.setTargetAtTime(0.092 * (params.throttle ? 1.18 : 0.82), now, 0.08);
    } else if (params.kind === 'airliner') {
      // Pure widebody/narrowbody turbofan jet air roar + smooth turbine fan whistle (no car noise)
      nodes.lfoGain.gain.setTargetAtTime(0, now, 0.1);
      nodes.turboOsc.frequency.setTargetAtTime(480 + sr * 1120, now, 0.14);
      nodes.turboGain.gain.setTargetAtTime((params.throttle ? 0.022 : 0.01) + sr * 0.032, now, 0.14);
      nodes.noiseFilter.frequency.setTargetAtTime(210 + sr * 780, now, 0.12);
      nodes.noiseFilter.Q.setTargetAtTime(0.42, now, 0.12);
      nodes.noiseGain.gain.setTargetAtTime(0.18 + sr * 0.34, now, 0.12);
      nodes.masterGain.gain.setTargetAtTime(0.115 * (params.throttle ? 1.24 : 0.8), now, 0.12);
    } else if (params.kind === 'fighter') {
      // Pure supersonic jet intake howl + afterburner broadband roar (no car noise)
      nodes.lfoGain.gain.setTargetAtTime(0, now, 0.08);
      nodes.turboOsc.frequency.setTargetAtTime(760 + sr * 2200, now, 0.08);
      nodes.turboGain.gain.setTargetAtTime((params.throttle ? 0.032 : 0.014) + sr * 0.044, now, 0.08);
      nodes.noiseFilter.frequency.setTargetAtTime(320 + sr * 1650, now, 0.08);
      nodes.noiseFilter.Q.setTargetAtTime(0.55, now, 0.08);
      nodes.noiseGain.gain.setTargetAtTime((params.throttle ? 0.34 : 0.14) + sr * 0.28, now, 0.08);
      nodes.masterGain.gain.setTargetAtTime(0.13 * (params.throttle ? 1.28 : 0.84), now, 0.08);
    }
  }

  public playExhaustPop(intensity = 0.7) {
    const ctx = this.getContext();
    if (!ctx) return;
    const dur = 0.09;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.22));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(280 + Math.random() * 190, ctx.currentTime);
    filter.Q.setValueAtTime(1.4, ctx.currentTime);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(Math.min(0.24, 0.13 * intensity), ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  }

  public playTurboBlowOff(engineLevel = 2) {
    const ctx = this.getContext();
    if (!ctx) return;
    const dur = 0.26;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.sin((i / bufferSize) * Math.PI) * Math.exp(-i / (bufferSize * 0.52));
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2600, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(1250, ctx.currentTime + dur);
    filter.Q.setValueAtTime(2.6, ctx.currentTime);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(engineLevel >= 3 ? 0.11 : 0.075, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  }

  public playSpeedBump(intensity = 0.6) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Double suspension thump (front axle then rear axle!)
    [0, 0.11].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(idx === 0 ? 115 : 98, now + offset);
      osc.frequency.exponentialRampToValueAtTime(38, now + offset + 0.09);
      gain.gain.setValueAtTime(Math.min(0.22, 0.14 * intensity), now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.11);
    });
  }
}

export const soundEngine = new SoundEngine();
