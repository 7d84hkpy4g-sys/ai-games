// Shared procedural Web Audio sound effects engine
window.SFX = (() => {
  let ctx = null;
  let muted = false;

  function getCtx() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function playTone(freq, dur, type = 'triangle', vol = 0.1, slide = null, delay = 0) {
    const c = getCtx();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(25, freq), t0);
    if (slide !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, slide), t0 + dur);
    }
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function playNoise(dur, vol = 0.14, delay = 0, hpFreq = 0) {
    const c = getCtx();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const bufferSize = Math.floor(c.sampleRate * dur);
    const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buffer;

    const g = c.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);

    if (hpFreq > 0) {
      const filt = c.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(hpFreq, t0);
      src.connect(filt);
      filt.connect(g);
    } else {
      src.connect(g);
    }
    g.connect(c.destination);
    src.start(t0);
  }

  return {
    toggleMute() {
      muted = !muted;
      if (!muted) this.pop();
      return muted;
    },
    isMuted: () => muted,
    pop(pitch = 1) {
      playTone(460 * pitch, 0.075, 'triangle', 0.11, 780 * pitch);
    },
    bubble(pitch = 1) {
      playTone(300 * pitch, 0.06, 'sine', 0.12, 920 * pitch);
    },
    coin(pitch = 1) {
      playTone(987 * pitch, 0.07, 'square', 0.06);
      playTone(1318 * pitch, 0.14, 'square', 0.06, null, 0.06);
    },
    cheat() {
      playTone(320, 0.06, 'sine', 0.11, 560);
      playTone(620, 0.08, 'triangle', 0.09, 880, 0.05);
    },
    dice() {
      playNoise(0.04, 0.08, 0);
      playNoise(0.04, 0.08, 0.06);
      playNoise(0.05, 0.1, 0.12);
    },
    warn() {
      playTone(660, 0.09, 'sawtooth', 0.08);
      playTone(880, 0.09, 'sawtooth', 0.08, null, 0.11);
    },
    // Shotgun rack: chk-chk!
    rack() {
      playNoise(0.055, 0.13, 0, 2200);
      playTone(190, 0.05, 'square', 0.08, 120, 0);
      playNoise(0.065, 0.15, 0.11, 2800);
      playTone(260, 0.06, 'square', 0.09, 160, 0.11);
    },
    // Harmless metallic dry click (blank shell)
    dryClick() {
      playNoise(0.025, 0.14, 0, 4200);
      playTone(1350, 0.035, 'triangle', 0.1, 400, 0);
    },
    // Heavy shotgun blast (live shell)
    blast() {
      playNoise(0.36, 0.32, 0);
      playTone(135, 0.34, 'sawtooth', 0.24, 28, 0);
      playTone(80, 0.38, 'sine', 0.25, 24, 0);
    },
    saw() {
      playTone(160, 0.12, 'sawtooth', 0.11, 280, 0);
      playTone(260, 0.14, 'sawtooth', 0.11, 140, 0.11);
    },
    cuff() {
      playTone(1800, 0.04, 'square', 0.07, 1200, 0);
      playTone(2100, 0.05, 'square', 0.07, 1500, 0.07);
    },
    heal() {
      playTone(440, 0.09, 'sine', 0.12, 660, 0);
      playTone(660, 0.16, 'sine', 0.12, 880, 0.08);
    },
    bang() {
      this.blast();
    },
    siren() {
      playTone(720, 0.18, 'sawtooth', 0.08, 440);
      playTone(440, 0.18, 'sawtooth', 0.08, 720, 0.18);
    },
    win() {
      [523, 659, 784, 1046].forEach((f, i) =>
        playTone(f, i === 3 ? 0.28 : 0.1, 'triangle', 0.13, null, i * 0.08)
      );
    },
    lose() {
      [340, 290, 220, 140].forEach((f, i) =>
        playTone(f, i === 3 ? 0.32 : 0.12, 'sawtooth', 0.1, null, i * 0.1)
      );
    },
    buy() {
      playTone(523, 0.07, 'triangle', 0.12);
      playTone(784, 0.08, 'triangle', 0.12, null, 0.06);
      playTone(1174, 0.16, 'triangle', 0.12, null, 0.12);
    }
  };
})();
