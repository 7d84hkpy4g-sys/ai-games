// 深海一桿：拋天狂斬 - 和風浮世繪 Web Audio 音景引擎
// 包含：柔和海浪環境音（下潛自動低通悶音）、日本五聲音階古箏動態配樂、居合拔刀＆太鼓音效
window.FishingAudio = (() => {
  let ctx = null;
  let sfxMaster = null;
  let bgmMaster = null;
  let waveFilter = null;
  let waveGain = null;

  let sfxMuted = false;
  let bgmMuted = false;
  let currentPhase = 'idle';
  let currentRealm = 'bamboo';
  let bgmTimer = null;
  let bgmStep = 0;

  // 各秘境專屬五聲／奇幻音階，讓 5 座秘境連聽覺氛圍都截然不同！
  const REALM_SCALES = {
    bamboo: [293.66, 329.63, 392.0, 440.0, 493.88, 587.33, 659.25, 783.99, 880.0, 987.77, 1174.66], // Yo 和風陽音階
    forest: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5],  // 溫暖大五聲
    ruins:  [293.66, 329.63, 349.23, 440.0, 466.16, 587.33, 659.25, 698.46, 880.0, 932.33, 1174.66], // 平調子神祕深海
    lava:   [220.0,  246.94, 261.63, 329.63, 349.23, 440.0, 493.88, 523.25, 659.25, 698.46, 880.0], // 陰音階熾烈戰意
    void:   [293.66, 369.99, 440.0, 523.25, 554.37, 659.25, 739.99, 880.0, 1046.5, 1108.73, 1318.5], // 夢幻星海音階
  };
  const YO_SCALE = REALM_SCALES.bamboo;
  // 優雅的古箏循環樂句索引
  const IDLE_MELODY = [5, 7, 6, 5, 3, 5, 7, 8, 7, 5, 3, 2, 3, 5, 6, 5];
  const ACTION_MELODY = [5, 8, 7, 9, 8, 7, 5, 7, 8, 10, 9, 8, 7, 5, 6, 8];

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();

      sfxMaster = ctx.createGain();
      sfxMaster.gain.value = sfxMuted ? 0 : 0.4;
      sfxMaster.connect(ctx.destination);

      bgmMaster = ctx.createGain();
      bgmMaster.gain.value = bgmMuted ? 0 : 0.24;
      bgmMaster.connect(ctx.destination);

      startOceanAmbience();
      startKotoLoop();
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function startOceanAmbience() {
    if (!ctx) return;
    // 循環柔浪白噪音（經低通濾波器＋極緩 LFO 模擬潮汐呼吸）
    const dur = 4.0;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.04 * white) / 1.04; // 柔和棕噪音
      data[i] = last * 3.2;
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    waveFilter = ctx.createBiquadFilter();
    waveFilter.type = 'lowpass';
    waveFilter.frequency.value = 620;

    waveGain = ctx.createGain();
    waveGain.gain.value = 0.24;

    // 潮浪緩慢起伏 LFO
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.16;
    lfoGain.gain.value = 0.09;
    lfo.connect(lfoGain);
    lfoGain.connect(waveGain.gain);
    lfo.start();

    src.connect(waveFilter);
    waveFilter.connect(waveGain);
    waveGain.connect(bgmMaster);
    src.start();
  }

  function startKotoLoop() {
    if (bgmTimer) return;
    const tick = () => {
      if (ctx && ctx.state === 'running' && !bgmMuted) {
        const isSky = currentPhase === 'sky';
        const isWater = currentPhase === 'diving' || currentPhase === 'reeling';
        const mel = isSky ? ACTION_MELODY : IDLE_MELODY;
        const scale = REALM_SCALES[currentRealm] || YO_SCALE;
        const noteIdx = mel[bgmStep % mel.length];
        const freq = scale[noteIdx % scale.length];

        // 休止留白，保持和風古箏的餘韻而非吵雜連彈
        if (isSky || bgmStep % 2 === 0 || Math.random() < 0.65) {
          pluckKoto(freq, isWater ? 0.065 : isSky ? 0.14 : 0.095, isWater ? 520 : 2800);
        }
        // 低音三味線／太鼓穩定拍點
        if (bgmStep % 4 === 0) {
          const bassFreq = scale[bgmStep % 8 === 0 ? 0 : 3] * 0.5;
          pluckKoto(bassFreq, isWater ? 0.05 : 0.09, isWater ? 340 : 1200);
          if (isSky) taikoHit(0.11);
        }
        bgmStep++;
      }
      const interval = currentPhase === 'sky' ? 235 : (currentPhase === 'idle' ? 540 : 360);
      bgmTimer = setTimeout(tick, interval);
    };
    bgmTimer = setTimeout(tick, 450);
  }

  function pluckKoto(freq, vol = 0.1, cutoff = 2400) {
    if (!ctx || bgmMuted) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const flt = ctx.createBiquadFilter();
    const g = ctx.createGain();

    osc.type = 'triangle';
    osc2.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    osc2.frequency.setValueAtTime(freq * 2, t);

    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(cutoff, t);
    flt.frequency.exponentialRampToValueAtTime(Math.max(180, cutoff * 0.25), t + 0.55);

    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.62);

    osc.connect(flt);
    osc2.connect(flt);
    flt.connect(g);
    g.connect(bgmMaster);

    osc.start(t);
    osc2.start(t);
    osc.stop(t + 0.65);
    osc2.stop(t + 0.65);
  }

  function taikoHit(vol = 0.18, delay = 0) {
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(135, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + 0.22);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    osc.connect(g);
    g.connect(bgmMaster);
    osc.start(t);
    osc.stop(t + 0.3);
  }

  function setPhase(phase) {
    currentPhase = phase;
    if (!ctx || !waveFilter) return;
    const t = ctx.currentTime;
    // 下潛／上拉時將海浪音壓低成深海悶音，衝破水面立刻清亮！
    const targetFreq = (phase === 'diving' || phase === 'reeling') ? 190 : (phase === 'sky' ? 980 : 620);
    waveFilter.frequency.cancelScheduledValues(t);
    waveFilter.frequency.setTargetAtTime(targetFreq, t, 0.22);
  }

  function setSfxMuted(v) {
    sfxMuted = !!v;
    if (sfxMaster && ctx) sfxMaster.gain.setTargetAtTime(sfxMuted ? 0 : 0.4, ctx.currentTime, 0.04);
  }

  function setBgmMuted(v) {
    bgmMuted = !!v;
    if (bgmMaster && ctx) bgmMaster.gain.setTargetAtTime(bgmMuted ? 0 : 0.24, ctx.currentTime, 0.08);
  }

  function setMuted(v) {
    setSfxMuted(v);
    setBgmMuted(v);
  }

  function isMuted() {
    return sfxMuted && bgmMuted;
  }

  function isSfxMuted() { return sfxMuted; }
  function isBgmMuted() { return bgmMuted; }

  function tone({ freq = 440, endFreq = null, type = 'sine', dur = 0.14, vol = 0.22, delay = 0 }) {
    if (sfxMuted) return;
    try {
      const ac = ensure();
      if (!ac) return;
      const t = ac.currentTime + delay;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (endFreq !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      g.connect(sfxMaster);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch {}
  }

  function noise({ dur = 0.16, vol = 0.18, freq = 1000, type = 'bandpass', delay = 0 }) {
    if (sfxMuted) return;
    try {
      const ac = ensure();
      if (!ac) return;
      const t = ac.currentTime + delay;
      const len = Math.floor(ac.sampleRate * dur);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.3);
      }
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
      g.connect(sfxMaster);
      src.start(t);
    } catch {}
  }

  return {
    ensure,
    setPhase,
    setRealm(realmId) {
      if (REALM_SCALES[realmId]) currentRealm = realmId;
    },
    setMuted,
    isMuted,
    setSfxMuted,
    setBgmMuted,
    isSfxMuted,
    isBgmMuted,
    castPlop() {
      tone({ freq: 520, endFreq: 185, type: 'sine', dur: 0.09, vol: 0.22 });
      tone({ freq: 240, endFreq: 680, type: 'sine', dur: 0.12, vol: 0.24, delay: 0.05 });
      noise({ dur: 0.16, vol: 0.14, freq: 1100, type: 'bandpass', delay: 0.03 });
    },
    graze() {
      tone({ freq: 880, endFreq: 1320, type: 'triangle', dur: 0.08, vol: 0.14 });
    },
    pickup() {
      tone({ freq: 587.33, type: 'triangle', dur: 0.09, vol: 0.2 });
      tone({ freq: 880.0, type: 'triangle', dur: 0.12, vol: 0.22, delay: 0.05 });
      tone({ freq: 1174.66, type: 'sine', dur: 0.18, vol: 0.18, delay: 0.1 });
    },
    currentBoost() {
      noise({ dur: 0.22, vol: 0.14, freq: 720, type: 'bandpass' });
      tone({ freq: 392, endFreq: 784, type: 'sine', dur: 0.18, vol: 0.14 });
    },
    drillCrush() {
      noise({ dur: 0.12, vol: 0.22, freq: 920, type: 'bandpass' });
      tone({ freq: 270, endFreq: 88, type: 'sawtooth', dur: 0.11, vol: 0.2 });
    },
    hookCatch(count = 0) {
      const f = YO_SCALE[count % YO_SCALE.length];
      tone({ freq: f * 0.94, endFreq: f * 1.04, type: 'triangle', dur: 0.11, vol: 0.2 });
      tone({ freq: f * 1.5, type: 'sine', dur: 0.07, vol: 0.08, delay: 0.02 });
    },
    zap() {
      tone({ freq: 185, endFreq: 68, type: 'sawtooth', dur: 0.18, vol: 0.24 });
      noise({ dur: 0.12, vol: 0.16, freq: 2800, type: 'highpass' });
    },
    breachLaunch() {
      noise({ dur: 0.36, vol: 0.28, freq: 900, type: 'lowpass' });
      [392, 493.88, 587.33, 783.99].forEach((f, i) => {
        tone({ freq: f, type: 'triangle', dur: 0.22, vol: 0.19, delay: i * 0.045 });
      });
    },
    slash(combo = 1) {
      const f = YO_SCALE[Math.min(YO_SCALE.length - 1, 4 + (combo % 7))];
      noise({ dur: 0.075, vol: 0.18, freq: 3800, type: 'highpass' });
      tone({ freq: f * 1.4, endFreq: f, type: 'triangle', dur: 0.12, vol: 0.22 });
    },
    iaidoUltimate() {
      // 居合拔刀「鏘！！！」＋和風太鼓重擊＋斬空破風！
      tone({ freq: 2400, endFreq: 4200, type: 'sine', dur: 0.28, vol: 0.24 });
      tone({ freq: 3200, endFreq: 1800, type: 'triangle', dur: 0.36, vol: 0.16, delay: 0.02 });
      noise({ dur: 0.28, vol: 0.26, freq: 2200, type: 'bandpass', delay: 0.05 });
      tone({ freq: 150, endFreq: 42, type: 'sine', dur: 0.42, vol: 0.36, delay: 0.04 });
      [587.33, 783.99, 880, 1174.66].forEach((f, i) => {
        tone({ freq: f, type: 'triangle', dur: 0.32, vol: 0.16, delay: 0.12 + i * 0.05 });
      });
    },
    sakeSlowMo() {
      // 時停酒壺破開：空靈和風風鈴聲
      [1174.66, 987.77, 880, 1318.51].forEach((f, i) => {
        tone({ freq: f, type: 'sine', dur: 0.45, vol: 0.16, delay: i * 0.055 });
      });
      tone({ freq: 293.66, endFreq: 146.83, type: 'sine', dur: 0.4, vol: 0.2 });
    },
    bossWarning() {
      // 霸主現身：低沉雙太鼓「咚、咚！」＋尺八長鳴
      tone({ freq: 120, endFreq: 46, type: 'sine', dur: 0.3, vol: 0.32 });
      tone({ freq: 120, endFreq: 44, type: 'sine', dur: 0.38, vol: 0.36, delay: 0.22 });
      tone({ freq: 440, endFreq: 415, type: 'triangle', dur: 0.55, vol: 0.15, delay: 0.18 });
    },
    bossDefeat() {
      // 霸主斬破：華麗五聲大勝號角＋太鼓齊鳴
      tone({ freq: 140, endFreq: 45, type: 'sine', dur: 0.45, vol: 0.35 });
      [440, 587.33, 659.25, 880, 1174.66].forEach((f, i) => {
        tone({ freq: f, type: 'triangle', dur: 0.34, vol: 0.2, delay: i * 0.065 });
      });
    },
    pufferBoom() {
      noise({ dur: 0.32, vol: 0.3, freq: 420, type: 'lowpass' });
      tone({ freq: 165, endFreq: 42, type: 'sine', dur: 0.28, vol: 0.32 });
      tone({ freq: 784, endFreq: 1568, type: 'triangle', dur: 0.18, vol: 0.14, delay: 0.05 });
    },
    juggleHit(hits = 1) {
      const f = YO_SCALE[Math.min(YO_SCALE.length - 1, 4 + hits)];
      tone({ freq: f, type: 'triangle', dur: 0.12, vol: 0.24 });
      tone({ freq: f * 1.5, type: 'sine', dur: 0.14, vol: 0.14, delay: 0.03 });
    },
    coin() {
      tone({ freq: 1174.66, type: 'sine', dur: 0.07, vol: 0.1 });
      tone({ freq: 1567.98, type: 'sine', dur: 0.1, vol: 0.1, delay: 0.04 });
    },
    buy() {
      [440, 587.33, 783.99, 1174.66].forEach((f, i) => {
        tone({ freq: f, type: 'triangle', dur: 0.18, vol: 0.18, delay: i * 0.045 });
      });
    },
    questComplete() {
      // 紅印落款「咚！」＋清亮鈴聲
      tone({ freq: 145, endFreq: 65, type: 'sine', dur: 0.14, vol: 0.28 });
      [587.33, 880, 1174.66].forEach((f, i) => {
        tone({ freq: f, type: 'triangle', dur: 0.24, vol: 0.2, delay: 0.06 + i * 0.06 });
      });
    },
    newDiscovery() {
      [587.33, 659.25, 783.99, 987.77, 1174.66].forEach((f, i) => {
        tone({ freq: f, type: 'triangle', dur: 0.26, vol: 0.2, delay: i * 0.06 });
      });
    },
    sealUnlock() {
      tone({ freq: 130, endFreq: 42, type: 'sine', dur: 0.5, vol: 0.36 });
      [392.0, 493.88, 587.33, 783.99, 987.77, 1174.66].forEach((f, i) => {
        tone({ freq: f, type: 'triangle', dur: 0.38, vol: 0.2, delay: 0.08 + i * 0.075 });
      });
    },
  };
})();
