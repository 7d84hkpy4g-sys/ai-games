// 迷宮陷阱師：深淵工坊 — 機械齒輪、巨石碾壓、深淵墜落與火藥爆破音效
window.DungeonAudio = (() => {
  let ctx = null;
  let master = null;
  let muted = false;

  const SCALE = [293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.38;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function setMuted(v) { muted = !!v; }
  function isMuted() { return muted; }

  function tone({ freq = 440, endFreq = null, type = 'sine', dur = 0.14, vol = 0.22, delay = 0 }) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(22, endFreq), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise({ dur = 0.16, vol = 0.2, freq = 800, type = 'bandpass', delay = 0 }) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t = ac.currentTime + delay;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.3);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const flt = ac.createBiquadFilter();
    flt.type = type;
    flt.frequency.setValueAtTime(freq, t);
    const g = ac.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(master);
    src.start(t);
  }

  return {
    ensure,
    setMuted,
    isMuted,
    placeStone() {
      tone({ freq: 135, endFreq: 52, type: 'triangle', dur: 0.12, vol: 0.28 });
      noise({ dur: 0.08, vol: 0.16, freq: 520, type: 'lowpass' });
    },
    rotateClick() {
      tone({ freq: 620, endFreq: 860, type: 'triangle', dur: 0.05, vol: 0.14 });
    },
    invalid() {
      tone({ freq: 165, endFreq: 120, type: 'sawtooth', dur: 0.12, vol: 0.18 });
    },
    springBoing() {
      // 超清脆機械彈射「喀噹—嘣！」
      tone({ freq: 190, endFreq: 760, type: 'triangle', dur: 0.18, vol: 0.28 });
      tone({ freq: 380, endFreq: 1120, type: 'sine', dur: 0.14, vol: 0.16, delay: 0.02 });
      noise({ dur: 0.07, vol: 0.14, freq: 2400, type: 'highpass' });
    },
    pitFall(combo = 1) {
      // 摔進深淵的滑稽下墜哨音＋深淵回音！
      const startF = 680 + Math.min(400, combo * 55);
      tone({ freq: startF, endFreq: 135, type: 'sine', dur: 0.28, vol: 0.16 });
      const chime = SCALE[Math.min(SCALE.length - 1, combo % SCALE.length)];
      tone({ freq: chime, type: 'triangle', dur: 0.18, vol: 0.18, delay: 0.14 });
    },
    lavaSplash() {
      noise({ dur: 0.24, vol: 0.22, freq: 650, type: 'bandpass' });
      tone({ freq: 210, endFreq: 68, type: 'sawtooth', dur: 0.18, vol: 0.2 });
    },
    boulderRoll() {
      noise({ dur: 0.34, vol: 0.24, freq: 280, type: 'lowpass' });
      tone({ freq: 95, endFreq: 48, type: 'sine', dur: 0.32, vol: 0.32 });
    },
    boulderSmash() {
      tone({ freq: 150, endFreq: 42, type: 'triangle', dur: 0.14, vol: 0.26 });
      noise({ dur: 0.1, vol: 0.18, freq: 720, type: 'lowpass' });
    },
    ballistaShot() {
      tone({ freq: 440, endFreq: 160, type: 'sawtooth', dur: 0.09, vol: 0.14 });
      noise({ dur: 0.06, vol: 0.12, freq: 2600, type: 'highpass' });
    },
    sawHit() {
      tone({ freq: 520 + Math.random() * 160, endFreq: 310, type: 'sawtooth', dur: 0.055, vol: 0.07 });
    },
    kegBoom() {
      noise({ dur: 0.42, vol: 0.34, freq: 380, type: 'lowpass' });
      tone({ freq: 145, endFreq: 30, type: 'sine', dur: 0.38, vol: 0.38 });
    },
    waveHorn() {
      // 低沉中世紀戰角號聲
      tone({ freq: 146.83, endFreq: 144, type: 'sawtooth', dur: 0.65, vol: 0.16 });
      tone({ freq: 220.0, endFreq: 218, type: 'triangle', dur: 0.6, vol: 0.18, delay: 0.08 });
    },
    upgrade() {
      [440, 554.37, 659.25, 880].forEach((f, i) => {
        tone({ freq: f, type: 'triangle', dur: 0.18, vol: 0.18, delay: i * 0.05 });
      });
    },
    coreHit() {
      tone({ freq: 120, endFreq: 40, type: 'sawtooth', dur: 0.26, vol: 0.3 });
    },
  };
})();
