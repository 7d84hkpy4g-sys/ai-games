// Layered Arcade WebAudio Synthesizer — Juicy Harmonic Chain-Pop Scale, Charge Shimmer, Valve Whoosh, Dynamic World/Boss BGM
window.SFX = (() => {
  let ctx = null;
  let muted = false;
  let bgmTimer = null;
  let bgmStep = 0;
  let bgmMode = 'none'; // 'w1' | 'w2' | 'boss'

  function ensure() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, dur, type = 'triangle', vol = 0.12, slideTo = null, delay = 0) {
    const c = ensure();
    if (!c) return;
    const now = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(40, freq), now);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start(now);
    o.stop(now + dur + 0.02);
  }

  function noise(dur, vol = 0.08, delay = 0) {
    const c = ensure();
    if (!c) return;
    const now = c.currentTime + delay;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(g);
    g.connect(c.destination);
    src.start(now);
  }

  // Cheerful pentatonic major scale for rising chain pops!
  const CHAIN_SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5, 1567.98];

  const W1_MELODY = [523, 659, 784, 659, 880, 784, 659, 587, 523, 587, 659, 784, 659, 587, 523, 0];
  const W2_MELODY = [392, 466, 587, 523, 466, 392, 349, 392, 466, 587, 698, 587, 523, 466, 392, 0];
  const BOSS_MELODY = [220, 261, 311, 293, 220, 330, 311, 261, 247, 293, 349, 330, 293, 261, 247, 220];

  function startBgmLoop() {
    if (bgmTimer) clearInterval(bgmTimer);
    if (bgmMode === 'none') return;
    const tempo = bgmMode === 'boss' ? 150 : bgmMode === 'w2' ? 235 : 195;
    bgmTimer = setInterval(() => {
      if (muted || !ctx || ctx.state !== 'running') return;
      const seq = bgmMode === 'boss' ? BOSS_MELODY : bgmMode === 'w2' ? W2_MELODY : W1_MELODY;
      const f = seq[bgmStep % seq.length];
      const bass = bgmMode === 'boss' ? 110 : bgmMode === 'w2' ? 131 : 174;
      if (f > 0) {
        tone(f, 0.14, bgmMode === 'boss' ? 'sawtooth' : 'triangle', bgmMode === 'boss' ? 0.036 : 0.042);
        if (bgmStep % 4 === 0) tone(bass, 0.18, 'sine', 0.048);
        if (bgmMode === 'w1' && bgmStep % 2 === 1) tone(f * 1.5, 0.07, 'sine', 0.018);
      }
      bgmStep++;
    }, tempo);
  }

  return {
    unlock() { ensure(); startBgmLoop(); },
    toggleMute() {
      muted = !muted;
      if (!muted) { ensure(); startBgmLoop(); }
      return muted;
    },
    isMuted() { return muted; },
    setBgmMode(mode) {
      if (bgmMode === mode) return;
      bgmMode = mode;
      bgmStep = 0;
      startBgmLoop();
    },
    spit() {
      tone(340, 0.085, 'sine', 0.11, 690);
      tone(510, 0.055, 'triangle', 0.05, 860, 0.015);
    },
    megaSpit() {
      tone(220, 0.18, 'sine', 0.15, 760);
      tone(440, 0.16, 'triangle', 0.11, 1080, 0.03);
      noise(0.08, 0.05);
    },
    chargeReady() {
      tone(659, 0.09, 'sine', 0.09, 988);
      tone(988, 0.11, 'triangle', 0.08, 1318, 0.045);
    },
    jump() {
      tone(270, 0.12, 'triangle', 0.11, 560);
      tone(420, 0.07, 'sine', 0.05, 680, 0.02);
    },
    bounce() {
      tone(290, 0.16, 'sine', 0.15, 880);
      tone(580, 0.10, 'triangle', 0.07, 1120, 0.03);
    },
    trap() {
      tone(420, 0.09, 'sine', 0.11, 780);
      tone(780, 0.07, 'triangle', 0.06, 980, 0.035);
    },
    trapFire() {
      tone(520, 0.12, 'triangle', 0.14, 1140);
      tone(780, 0.10, 'sine', 0.08, 1460, 0.03);
    },
    pop(chainIndex = 0) {
      const f = CHAIN_SCALE[Math.min(CHAIN_SCALE.length - 1, chainIndex)];
      tone(f, 0.11, 'sine', 0.15, f * 1.48);
      tone(f * 1.5, 0.07, 'triangle', 0.06, f * 2.0, 0.015);
      noise(0.045, 0.06);
    },
    megaPop() {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        tone(f, 0.22, 'triangle', 0.14, f * 1.06, i * 0.045);
      });
      noise(0.12, 0.08);
    },
    ricochet() {
      tone(680, 0.07, 'triangle', 0.10, 420);
      tone(920, 0.05, 'sine', 0.06, 1280, 0.01);
    },
    valve() {
      noise(0.24, 0.12);
      tone(280, 0.18, 'sawtooth', 0.09, 640);
      tone(520, 0.14, 'triangle', 0.08, 880, 0.05);
    },
    floodWave() {
      noise(0.38, 0.14);
      tone(240, 0.30, 'sine', 0.14, 520);
      tone(360, 0.26, 'triangle', 0.09, 760, 0.06);
    },
    lightning() {
      noise(0.16, 0.14);
      tone(1200, 0.12, 'sawtooth', 0.10, 320);
      tone(880, 0.14, 'square', 0.07, 1680, 0.04);
    },
    item() {
      tone(740, 0.08, 'sine', 0.11, 988);
      tone(988, 0.10, 'triangle', 0.08, 1318, 0.045);
    },
    skillFanfare() {
      [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
        tone(f, 0.26, 'triangle', 0.14, f * 1.04, i * 0.055);
      });
    },
    secret() {
      [659, 880, 1175, 1568].forEach((f, i) => tone(f, 0.18, 'sine', 0.13, f * 1.03, i * 0.055));
    },
    hurt() {
      tone(220, 0.18, 'sawtooth', 0.14, 78);
      noise(0.10, 0.08);
    },
    bossHit() {
      tone(160, 0.22, 'sawtooth', 0.18, 56);
      tone(440, 0.14, 'triangle', 0.10, 220, 0.02);
      noise(0.12, 0.11);
    },
    bossRoar() {
      tone(140, 0.42, 'sawtooth', 0.17, 62);
      noise(0.32, 0.12);
    },
    crack() {
      noise(0.08, 0.09);
      tone(520, 0.06, 'square', 0.07, 260);
    },
    hurry() {
      [440, 523, 659, 880].forEach((f, i) => tone(f, 0.11, 'square', 0.08, f, i * 0.085));
    },
    clear() {
      [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.2, 'triangle', 0.13, f * 1.02, i * 0.085));
    }
  };
})();
