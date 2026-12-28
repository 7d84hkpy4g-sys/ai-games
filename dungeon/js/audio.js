// Web Audio API Procedural Sound Effects & Upbeat Adventure BGM Engine
window.GameAudio = (function () {
  const STORAGE_KEY = 'dragon_dungeon_audio_v1';

  let ctx = null;
  let masterGain = null;
  let bgmGain = null;
  let sfxGain = null;

  let settings = {
    bgmVol: 0.45,
    sfxVol: 0.70,
    muted: false
  };

  let currentTrack = null; // 'adventure' | 'boss' | null
  let bgmTimer = null;
  let stepIndex = 0;

  // MIDI note to Hz
  function m2f(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const s = JSON.parse(raw);
        if (typeof s.bgmVol === 'number') settings.bgmVol = s.bgmVol;
        if (typeof s.sfxVol === 'number') settings.sfxVol = s.sfxVol;
        if (typeof s.muted === 'boolean') settings.muted = s.muted;
      }
    } catch (e) {}
  }

  function saveSettings() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch (e) {}
  }

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      bgmGain = ctx.createGain();
      sfxGain = ctx.createGain();
      bgmGain.connect(masterGain);
      sfxGain.connect(masterGain);
      masterGain.connect(ctx.destination);
      applyVolumes();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function applyVolumes() {
    if (!ctx) return;
    const now = ctx.currentTime;
    masterGain.gain.setTargetAtTime(settings.muted ? 0 : 1, now, 0.02);
    bgmGain.gain.setTargetAtTime(settings.bgmVol * 0.42, now, 0.03);
    sfxGain.gain.setTargetAtTime(settings.sfxVol * 0.65, now, 0.02);
  }

  function setBgmVolume(v) {
    settings.bgmVol = Math.max(0, Math.min(1, v));
    saveSettings();
    applyVolumes();
  }

  function setSfxVolume(v) {
    settings.sfxVol = Math.max(0, Math.min(1, v));
    saveSettings();
    applyVolumes();
  }

  function setMuted(m) {
    settings.muted = !!m;
    saveSettings();
    applyVolumes();
  }

  function toggleMute() {
    setMuted(!settings.muted);
    return settings.muted;
  }

  function getSettings() {
    return { ...settings };
  }

  // ==================== BGM COMPOSITIONS ====================
  // Bright, lively JRPG Fantasy Adventure melody in D Major (32 eighth-note steps, 136 BPM)
  const ADVENTURE_MELODY = [
    74, 0, 78, 81, 86, 0, 81, 78,   // D5 - F#5 A5 D6 - A5 F#5
    79, 0, 83, 81, 78, 0, 76, 74,   // G5 - B5 A5 F#5 - E5 D5
    71, 0, 74, 78, 81, 78, 76, 74,  // B4 - D5 F#5 A5 F#5 E5 D5
    76, 0, 78, 76, 73, 0, 69, 0,    // E5 - F#5 E5 C#5 - A4 -
    74, 76, 78, 81, 86, 83, 81, 78, // D5 E5 F#5 A5 D6 B5 A5 F#5
    79, 81, 83, 86, 88, 0, 86, 83,  // G5 A5 B5 D6 E6 - D6 B5
    81, 78, 74, 78, 76, 73, 76, 78, // A5 F#5 D5 F#5 E5 C#5 E5 F#5
    74, 0, 74, 0, 74, 0, 0, 0       // D5 - D5 - D5 - - -
  ];

  // Sparkling harp arpeggio companion (D -> G -> Bm -> A -> D -> G -> A -> D)
  const ADVENTURE_ARP = [
    62, 66, 69, 74, 62, 66, 69, 74,
    55, 59, 62, 67, 55, 59, 62, 67,
    59, 62, 66, 71, 59, 62, 66, 71,
    57, 61, 64, 69, 57, 61, 64, 69,
    62, 66, 69, 74, 62, 66, 69, 74,
    55, 59, 62, 67, 55, 59, 62, 67,
    57, 61, 64, 69, 57, 64, 69, 73,
    62, 66, 69, 74, 69, 66, 62, 0
  ];

  const ADVENTURE_BASS = [
    50, 0, 50, 57, 50, 0, 57, 0,
    43, 0, 43, 50, 43, 0, 50, 0,
    47, 0, 47, 54, 47, 0, 54, 0,
    45, 0, 45, 52, 45, 52, 49, 45,
    50, 0, 50, 57, 50, 0, 57, 0,
    43, 0, 43, 50, 43, 0, 50, 55,
    57, 0, 45, 52, 45, 0, 52, 57,
    50, 0, 57, 0, 50, 0, 0, 0
  ];

  // Lively, playful-heroic Whale Maid Boss BGM (154 BPM, bright E minor / G major adventure boss energy!)
  const BOSS_MELODY = [
    76, 79, 83, 0, 86, 83, 79, 83,
    81, 0, 79, 76, 74, 76, 79, 0,
    76, 79, 83, 86, 88, 0, 86, 83,
    81, 83, 81, 79, 78, 0, 71, 0,
    79, 83, 86, 0, 91, 88, 86, 83,
    84, 83, 81, 79, 76, 79, 83, 0,
    81, 0, 83, 81, 79, 76, 74, 78,
    76, 0, 76, 83, 76, 0, 0, 0
  ];

  const BOSS_ARP = [
    64, 67, 71, 76, 64, 67, 71, 76,
    62, 66, 69, 74, 62, 66, 69, 74,
    60, 64, 67, 72, 60, 64, 67, 72,
    59, 63, 66, 71, 59, 66, 71, 75,
    67, 71, 74, 79, 67, 71, 74, 79,
    60, 64, 67, 72, 64, 67, 71, 76,
    57, 60, 64, 69, 59, 63, 66, 71,
    64, 67, 71, 76, 71, 67, 64, 0
  ];

  const BOSS_BASS = [
    40, 52, 40, 52, 40, 52, 43, 47,
    50, 38, 50, 38, 50, 38, 45, 50,
    48, 36, 48, 36, 48, 36, 43, 48,
    47, 35, 47, 35, 47, 54, 51, 47,
    43, 55, 43, 55, 43, 55, 47, 50,
    48, 36, 48, 36, 40, 52, 47, 43,
    45, 57, 45, 57, 47, 59, 47, 54,
    40, 52, 40, 52, 40, 0, 47, 0
  ];

  function playNote(freq, startTime, duration, type, volume, dest, filterFreq) {
    if (!ctx || !freq) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    if (filterFreq) {
      const flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(filterFreq, startTime);
      osc.connect(flt);
      flt.connect(gain);
    } else {
      osc.connect(gain);
    }
    gain.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  function playDrum(isKick, startTime, volume, dest) {
    if (!ctx) return;
    if (isKick) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, startTime);
      osc.frequency.exponentialRampToValueAtTime(46, startTime + 0.11);
      gain.gain.setValueAtTime(volume, startTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.13);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(startTime);
      osc.stop(startTime + 0.14);
    } else {
      // Crisp bright hi-hat / snare shaker
      const bufSize = Math.floor(ctx.sampleRate * 0.055);
      const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.35));
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const flt = ctx.createBiquadFilter();
      flt.type = 'highpass';
      flt.frequency.setValueAtTime(4200, startTime);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(volume, startTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.055);
      noise.connect(flt);
      flt.connect(gain);
      gain.connect(dest);
      noise.start(startTime);
    }
  }

  function scheduleBgmStep() {
    if (!ctx || !currentTrack) return;
    if (ctx.state === 'suspended') return;
    const isBoss = currentTrack === 'boss';
    const mel = isBoss ? BOSS_MELODY : ADVENTURE_MELODY;
    const arp = isBoss ? BOSS_ARP : ADVENTURE_ARP;
    const bas = isBoss ? BOSS_BASS : ADVENTURE_BASS;

    const stepSec = isBoss ? (60 / 154 / 2) : (60 / 136 / 2);
    const now = ctx.currentTime + 0.02;
    const i = stepIndex % mel.length;

    // Bright flute/ocarina-like lead
    if (mel[i]) {
      playNote(m2f(mel[i]), now, stepSec * 1.45, isBoss ? 'square' : 'triangle', isBoss ? 0.14 : 0.24, bgmGain, isBoss ? 2200 : 3200);
      // Light sparkle overtone for adventure cheerfulness
      playNote(m2f(mel[i] + 12), now, stepSec * 0.7, 'sine', 0.045, bgmGain);
    }
    // Plucked harp arpeggio
    if (arp[i]) {
      playNote(m2f(arp[i]), now, stepSec * 0.85, 'triangle', 0.11, bgmGain, 2400);
    }
    // Bouncy bassline
    if (bas[i]) {
      playNote(m2f(bas[i]), now, stepSec * 0.9, 'triangle', 0.22, bgmGain, 680);
    }
    // Light upbeat percussion groove
    if (i % 4 === 0) playDrum(true, now, isBoss ? 0.22 : 0.16, bgmGain);
    if (i % 4 === 2) playDrum(false, now, isBoss ? 0.13 : 0.09, bgmGain);
    if (isBoss && i % 2 === 1) playDrum(false, now, 0.045, bgmGain);

    stepIndex = (stepIndex + 1) % mel.length;
  }

  function startBgm(track) {
    ensureContext();
    if (currentTrack === track && bgmTimer) return;
    stopBgm();
    currentTrack = track;
    stepIndex = 0;
    const intervalMs = track === 'boss' ? Math.round((60 / 154 / 2) * 1000) : Math.round((60 / 136 / 2) * 1000);
    scheduleBgmStep();
    bgmTimer = setInterval(scheduleBgmStep, intervalMs);
  }

  function stopBgm() {
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
    currentTrack = null;
  }

  // ==================== SOUND EFFECTS ====================
  function playNoiseBurst(duration, freqStart, freqEnd, volume, filterType = 'bandpass') {
    if (!ensureContext()) return;
    const now = ctx.currentTime;
    const bufSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const flt = ctx.createBiquadFilter();
    flt.type = filterType;
    flt.frequency.setValueAtTime(freqStart, now);
    flt.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    const g = ctx.createGain();
    g.gain.setValueAtTime(volume, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(flt);
    flt.connect(g);
    g.connect(sfxGain);
    src.start(now);
  }

  function sfxTailWhip() {
    if (!ensureContext()) return;
    const now = ctx.currentTime;
    playNoiseBurst(0.18, 1600, 320, 0.28, 'bandpass');
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.16);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);
    osc.connect(g); g.connect(sfxGain);
    osc.start(now); osc.stop(now + 0.18);
  }

  function sfxDashImpact() {
    if (!ensureContext()) return;
    const now = ctx.currentTime;
    playNoiseBurst(0.24, 2400, 180, 0.34, 'lowpass');
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.25);
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    osc.connect(g); g.connect(sfxGain);
    osc.start(now); osc.stop(now + 0.27);
  }

  function sfxFireBreath() {
    if (!ensureContext()) return;
    playNoiseBurst(0.48, 950, 260, 0.38, 'bandpass');
    playNoiseBurst(0.42, 2200, 500, 0.18, 'highpass');
  }

  function sfxHit(isCrit) {
    if (!ensureContext()) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = isCrit ? 'square' : 'triangle';
    osc.frequency.setValueAtTime(isCrit ? 620 : 290, now);
    osc.frequency.exponentialRampToValueAtTime(isCrit ? 190 : 90, now + 0.09);
    g.gain.setValueAtTime(isCrit ? 0.22 : 0.18, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
    osc.connect(g); g.connect(sfxGain);
    osc.start(now); osc.stop(now + 0.11);
  }

  function sfxGuardBreak() {
    if (!ensureContext()) return;
    const now = ctx.currentTime;
    [520, 780, 1040].forEach((f, idx) => {
      playNote(f, now + idx * 0.03, 0.16, 'square', 0.15, sfxGain, 2600);
    });
  }

  function sfxBoneBreak() {
    if (!ensureContext()) return;
    const now = ctx.currentTime;
    playNoiseBurst(0.11, 2400, 700, 0.18, 'bandpass');
    playNote(360 + Math.random() * 140, now, 0.07, 'triangle', 0.14, sfxGain);
  }

  function sfxXp(combo) {
    if (!ensureContext()) return;
    const now = ctx.currentTime;
    const semi = Math.min(12, Math.floor(combo / 3));
    playNote(m2f(74 + semi), now, 0.09, 'sine', 0.13, sfxGain);
  }

  function sfxLevelUp() {
    if (!ensureContext()) return;
    const now = ctx.currentTime;
    [74, 78, 81, 86, 90].forEach((m, idx) => {
      playNote(m2f(m), now + idx * 0.065, 0.26, 'triangle', 0.22, sfxGain);
    });
  }

  function sfxPlayerHurt() {
    if (!ensureContext()) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.linearRampToValueAtTime(95, now + 0.18);
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
    osc.connect(g); g.connect(sfxGain);
    osc.start(now); osc.stop(now + 0.21);
  }

  function sfxBossWarn() {
    if (!ensureContext()) return;
    const now = ctx.currentTime;
    [55, 62, 67, 74].forEach((m, i) => {
      playNote(m2f(m), now + i * 0.09, 0.35, 'sawtooth', 0.16, sfxGain, 1400);
    });
  }

  function sfxBossTailSplash() {
    if (!ensureContext()) return;
    playNoiseBurst(0.32, 1800, 260, 0.36, 'bandpass');
    const now = ctx.currentTime;
    playNote(170, now, 0.25, 'sine', 0.26, sfxGain);
  }

  function sfxBossHeadbutt() {
    if (!ensureContext()) return;
    const now = ctx.currentTime;
    // Whistle dive + comic heavy bonk
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(680, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.24);
    g.gain.setValueAtTime(0.26, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    osc.connect(g); g.connect(sfxGain);
    osc.start(now); osc.stop(now + 0.27);
  }

  function sfxRiceBowlImpact() {
    if (!ensureContext()) return;
    const now = ctx.currentTime;
    // Ceramic clack + soft fluffy rice thump!
    playNote(920 + Math.random() * 180, now, 0.06, 'triangle', 0.18, sfxGain);
    playNote(155, now, 0.14, 'sine', 0.25, sfxGain);
    playNoiseBurst(0.12, 1600, 420, 0.2, 'bandpass');
  }

  function sfxVictory() {
    if (!ensureContext()) return;
    const now = ctx.currentTime;
    [74, 78, 81, 86, 81, 86, 93].forEach((m, i) => {
      playNote(m2f(m), now + i * 0.09, 0.34, 'triangle', 0.22, sfxGain);
    });
  }

  function sfxUiClick() {
    if (!ensureContext()) return;
    const now = ctx.currentTime;
    playNote(m2f(81), now, 0.06, 'sine', 0.12, sfxGain);
  }

  loadSettings();

  return {
    ensureContext,
    startBgm,
    stopBgm,
    setBgmVolume,
    setSfxVolume,
    setMuted,
    toggleMute,
    getSettings,
    sfxTailWhip,
    sfxDashImpact,
    sfxFireBreath,
    sfxHit,
    sfxGuardBreak,
    sfxBoneBreak,
    sfxXp,
    sfxLevelUp,
    sfxPlayerHurt,
    sfxBossWarn,
    sfxBossTailSplash,
    sfxBossHeadbutt,
    sfxRiceBowlImpact,
    sfxVictory,
    sfxUiClick
  };
})();
