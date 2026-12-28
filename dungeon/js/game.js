// 龍焰地下城：GPT vs DeepSeek — Core 2.5D Arena Action Engine
(function () {
  const WORLD_W = 1280;
  const WORLD_H = 720;
  const ARENA = { left: 56, right: 1224, top: 185, bottom: 672 };
  const RECORD_KEY = 'dragon_dungeon_records_v1';

  const STAGE_W = 1280;
  const STAGE_H = 836;
  const stageWrap = document.getElementById('stage-wrap');
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  function fitStage() {
    const pad = 10;
    const scale = Math.min((window.innerWidth - pad) / STAGE_W, (window.innerHeight - pad) / STAGE_H);
    stageWrap.style.transform = `scale(${Math.max(0.25, scale)})`;
  }
  window.addEventListener('resize', fitStage);
  fitStage();

  // UI elements (strictly in top/bottom exterior bars — ZERO overlap with 1280x720 canvas!)
  const el = {
    hudLevel: document.getElementById('hud-level'),
    hudHpFill: document.getElementById('hud-hp-fill'),
    hudHpText: document.getElementById('hud-hp-text'),
    hudXpFill: document.getElementById('hud-xp-fill'),
    hudXpText: document.getElementById('hud-xp-text'),
    waveBox: document.getElementById('wave-box'),
    hudWave: document.getElementById('hud-wave'),
    hudWaveDesc: document.getElementById('hud-wave-desc'),
    hudTimer: document.getElementById('hud-timer'),
    hudScore: document.getElementById('hud-score'),
    hudCombo: document.getElementById('hud-combo'),
    hudComboNum: document.getElementById('hud-combo-num'),
    bossHud: document.getElementById('boss-hud'),
    bossName: document.getElementById('boss-name-label'),
    bossPhase: document.getElementById('boss-phase-badge'),
    bossHpDelayed: document.getElementById('boss-hp-delayed'),
    bossHpFill: document.getElementById('boss-hp-fill'),
    bossHpText: document.getElementById('boss-hp-text'),
    bannerToast: document.getElementById('banner-toast'),

    slotTail: document.getElementById('slot-tail'),
    slotDash: document.getElementById('slot-dash'),
    slotFire: document.getElementById('slot-fire'),
    slotRun: document.getElementById('slot-run'),
    cdTail: document.getElementById('cd-tail'),
    cdTailNum: document.getElementById('cd-tail-num'),
    cdDash: document.getElementById('cd-dash'),
    cdDashNum: document.getElementById('cd-dash-num'),
    cdFire: document.getElementById('cd-fire'),
    cdFireNum: document.getElementById('cd-fire-num'),
    keyTail: document.getElementById('key-tail'),
    keyDash: document.getElementById('key-dash'),
    keyFire: document.getElementById('key-fire'),
    keyRun: document.getElementById('key-run'),
    btnRange: document.getElementById('btn-range'),
    btnMute: document.getElementById('btn-mute'),

    screenLoading: document.getElementById('screen-loading'),
    loadingProgress: document.getElementById('loading-progress'),
    screenTitle: document.getElementById('screen-title'),
    titleHeroCanvas: document.getElementById('title-hero-canvas'),
    titleControlsHint: document.getElementById('title-controls-hint'),
    recScore: document.getElementById('rec-score'),
    recClear: document.getElementById('rec-clear'),
    screenPause: document.getElementById('screen-pause'),
    pauseStats: document.getElementById('pause-stats'),
    screenKeybinds: document.getElementById('screen-keybinds'),
    keybindList: document.getElementById('keybind-list'),
    keybindMsg: document.getElementById('keybind-msg'),
    screenAudio: document.getElementById('screen-audio'),
    sliderBgm: document.getElementById('slider-bgm'),
    sliderSfx: document.getElementById('slider-sfx'),
    valBgm: document.getElementById('val-bgm'),
    valSfx: document.getElementById('val-sfx'),
    chkMute: document.getElementById('chk-mute'),
    screenVictory: document.getElementById('screen-victory'),
    victoryStats: document.getElementById('victory-stats'),
    screenGameover: document.getElementById('screen-gameover'),
    gameoverTitle: document.getElementById('gameover-title'),
    gameoverSub: document.getElementById('gameover-sub'),
    gameoverStats: document.getElementById('gameover-stats')
  };

  // ==================== WAVE DEFINITIONS (HIGH-INTENSITY ACTION!) ====================
  const WAVES = [
    { name: '骸骨甦醒', totalToSpawn: 20, spawnInterval: 1.05, maxAlive: 12, eliteChance: 0, weights: { swordsman: 0.85, archer: 0.15 } },
    { name: '箭雨伏擊', totalToSpawn: 28, spawnInterval: 0.92, maxAlive: 16, eliteChance: 0.08, weights: { swordsman: 0.55, archer: 0.45 } },
    { name: '死靈秘術', totalToSpawn: 36, spawnInterval: 0.82, maxAlive: 19, eliteChance: 0.14, weights: { swordsman: 0.38, archer: 0.30, mage: 0.32 } },
    { name: '重甲骸骨軍團', totalToSpawn: 44, spawnInterval: 0.72, maxAlive: 23, eliteChance: 0.20, weights: { swordsman: 0.30, archer: 0.25, mage: 0.23, knight: 0.22 } },
    { name: 'DeepSeek 降臨！', isBossWave: true, vanguardCount: 14, spawnInterval: 0.58, maxAlive: 14, eliteChance: 0.24, weights: { swordsman: 0.30, archer: 0.26, mage: 0.24, knight: 0.20 } }
  ];

  const TORCHES = [
    { x: 255, y: 88 },
    { x: 511, y: 88 },
    { x: 766, y: 88 },
    { x: 1022, y: 88 }
  ];

  const SPAWN_POINTS = [
    { x: 382, y: 192 },
    { x: 894, y: 192 },
    { x: 72, y: 310 },
    { x: 72, y: 530 },
    { x: 1208, y: 310 },
    { x: 1208, y: 530 }
  ];

  // ==================== STATE ====================
  let appState = 'loading'; // loading | title | playing | paused | victory | gameover
  let returnStateFromModal = 'title';
  let difficulty = 'normal';
  let showRanges = true;
  let hoveredSkill = null; // 'tail' | 'dash' | 'fire' | null
  let records = { bestScore: 0, bestClearTime: null, bestEndlessWave: 0 };

  let game = null;
  let bannerTimer = 0;
  let globalTime = 0;
  let lastFrameTime = performance.now();

  const dustMotes = Array.from({ length: 30 }, () => ({
    x: Math.random() * WORLD_W,
    y: 120 + Math.random() * (WORLD_H - 140),
    r: 1.2 + Math.random() * 2.0,
    vy: -8 - Math.random() * 11,
    vx: (Math.random() - 0.5) * 14,
    phase: Math.random() * Math.PI * 2
  }));

  function loadRecords() {
    try {
      const raw = localStorage.getItem(RECORD_KEY);
      if (raw) records = Object.assign(records, JSON.parse(raw));
    } catch (e) {}
    updateRecordUI();
  }

  function saveRecords() {
    try { localStorage.setItem(RECORD_KEY, JSON.stringify(records)); } catch (e) {}
    updateRecordUI();
  }

  function updateRecordUI() {
    el.recScore.textContent = records.bestScore.toLocaleString();
    if (records.bestClearTime !== null) {
      el.recClear.textContent = formatTime(records.bestClearTime) + (records.bestEndlessWave > 5 ? `（無盡第 ${records.bestEndlessWave} 波）` : '');
    } else {
      el.recClear.textContent = '尚未通關';
    }
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function dist(x1, y1, x2, y2) { return Math.hypot(x2 - x1, y2 - y1); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function normAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  // ==================== CREATE FRESH GAME ====================
  function createGame(diff) {
    const hardMult = diff === 'hard' ? 1.55 : 1.0;
    const isHard = diff === 'hard';
    return {
      difficulty: diff,
      hardMult,
      scoreMult: isHard ? 2.0 : 1.0,
      time: 0,
      score: 0,
      kills: 0,
      combo: 0,
      maxCombo: 0,
      comboTimer: 0,
      hitStop: 0,
      shakeTime: 0,
      shakeMag: 0,
      endless: false,
      endlessBossCount: 0,
      waveIndex: 0,
      waveSpawned: 0,
      waveSpawnTimer: 0.5,
      waveClearDelay: 0,
      bossSpawnedInWave: false,
      bossDefeated: false,

      player: {
        x: WORLD_W / 2,
        y: 495,
        vx: 0,
        vy: 0,
        facing: 1,
        aimAngle: 0,
        moveDir: 'right',
        hp: isHard ? 105 : 125,
        maxHp: isHard ? 105 : 125,
        hpRegen: 0, // No free regen — dodge & grab hearts!
        xp: 0,
        xpToNext: 55,
        level: 1,
        xpMult: 1.0,
        pickupRadius: 105,
        baseWalkSpeed: 222,
        baseRunSpeed: 325,
        speedMult: 1.0,
        powerMult: 1.0,
        critChance: 0.12,
        critMult: 1.58,
        invulnTimer: 0,
        hurtFlash: 0,
        state: 'idle',
        stateTimer: 0,
        stateDuration: 0,
        animTime: 0,
        blinkTimer: 2.6,
        sx: 1,
        sy: 1,
        cdTail: 0,
        cdDash: 0,
        cdFire: 0,
        baseCdTail: 1.10,
        baseCdDash: 2.60,
        baseCdFire: 4.00,
        skillLv: { tail: 1, dash: 1, fire: 1 },
        castAngle: 0,
        dashVx: 0,
        dashVy: 0,
        dashHitIds: new Set(),
        dashTrailTick: 0,
        tailDidHit: false,
        fireTickTimer: 0,
        mods: {
          tailDmg: 1.0,
          tailRange: 1.0,
          tailCdMult: 1.0,
          tailWave: 0,
          dashDmg: 1.0,
          dashCdMult: 1.0,
          dashFireTrail: 0,
          dashNova: 0,
          fireDmg: 1.0,
          fireRange: 1.0,
          fireCdMult: 1.0,
          fireTriple: 0,
          fireExplode: 0,
          globalCdMult: 1.0
        }
      },

      enemies: [],
      boss: null,
      projectiles: [],
      groundZones: [],
      launchedBowls: [], // Rice bowls DeepSeek visibly throws UP off top of screen!
      riceBowls: [],     // Rice bowls plummeting DOWN from top of screen!
      pickups: [],       // xp | heal | orb_tail | orb_dash | orb_fire
      particles: [],
      afterimages: [],
      floatTexts: [],
      nextEntityId: 1
    };
  }

  // ==================== SKILL METRICS (HUGE RANGES & COOLDOWN REDUCIBLE ALL THE WAY TO 0.0s!) ====================
  function getTailRange() { return 195 * game.player.mods.tailRange; }
  function getTailHalfAngle() { return 1.56; } // Full 180° sweeping amethyst blade!
  function getDashDistance() { return 960 * 0.36; } // ~346px meteor dragon charge!
  function getFireRange() { return 420 * game.player.mods.fireRange; }
  function getFireHalfAngle() { return game.player.mods.fireTriple > 0 ? (0.78 + game.player.mods.fireTriple * 0.06) : 0.48; }

  // Picking up skill orbs reduces cooldown linearly ALL THE WAY DOWN TO 0.0s at Lv.6+!
  function getTailCd() {
    const lv = game.player.skillLv.tail;
    return Math.max(0, (1.10 - (lv - 1) * 0.22) * game.player.mods.globalCdMult);
  }
  function getDashCd() {
    const lv = game.player.skillLv.dash;
    return Math.max(0, (2.60 - (lv - 1) * 0.52) * game.player.mods.globalCdMult);
  }
  function getFireCd() {
    const lv = game.player.skillLv.fire;
    return Math.max(0, (4.00 - (lv - 1) * 0.80) * game.player.mods.globalCdMult);
  }

  // ==================== FLOOR-DROP SKILL UPGRADE SYSTEM (NO POPUP PAUSE!) ====================
  function spawnSkillOrb(x, y, forcedKind) {
    const kinds = ['orb_tail', 'orb_dash', 'orb_fire'];
    const kind = forcedKind || kinds[Math.floor(Math.random() * kinds.length)];
    game.pickups.push({
      type: kind,
      x: clamp(x, ARENA.left + 32, ARENA.right - 32),
      y: clamp(y, ARENA.top + 24, ARENA.bottom - 24),
      vx: (Math.random() - 0.5) * 110,
      vy: -75 - Math.random() * 55,
      bob: Math.random() * Math.PI * 2,
      age: 0
    });
  }

  function applySkillOrbPickup(kind) {
    const p = game.player;
    GameAudio.sfxLevelUp();
    p.sx = 0.85; p.sy = 1.22; // Celebratory pop!

    let msg = '';
    let col = '#fde047';

    if (kind === 'orb_tail') {
      p.skillLv.tail++;
      const lv = p.skillLv.tail;
      p.mods.tailDmg *= 1.12;
      p.mods.tailRange = Math.min(1.85, p.mods.tailRange * 1.10);
      if (lv >= 2) p.mods.tailWave = lv - 1;
      col = '#e879f9';
      msg = lv === 6
        ? `🟣 紫焰尾鞭 Lv.6！達成 0 秒無冷卻連發！`
        : (lv === 2 ? `🟣 紫焰尾鞭 Lv.2！解鎖月牙斬波・冷卻↓` : `🟣 紫焰尾鞭 Lv.${lv}（冷卻 ${getTailCd().toFixed(2)}s・範圍UP）`);
    } else if (kind === 'orb_dash') {
      p.skillLv.dash++;
      const lv = p.skillLv.dash;
      p.mods.dashDmg *= 1.14;
      if (lv >= 2) p.mods.dashFireTrail = lv - 1;
      if (lv >= 3) p.mods.dashNova = lv - 2;
      col = '#fde047';
      msg = lv === 6
        ? `⚡ 衝刺撞擊 Lv.6！達成 0 秒無限流星衝刺！`
        : (lv === 2 ? `⚡ 衝刺撞擊 Lv.2！解鎖烈焰殘跡・冷卻↓` : `⚡ 衝刺撞擊 Lv.${lv}（冷卻 ${getDashCd().toFixed(2)}s・衝擊UP）`);
    } else if (kind === 'orb_fire') {
      p.skillLv.fire++;
      const lv = p.skillLv.fire;
      p.mods.fireDmg *= 1.13;
      p.mods.fireRange = Math.min(1.75, p.mods.fireRange * 1.10);
      if (lv >= 2) p.mods.fireTriple = lv - 1;
      if (lv >= 3) p.mods.fireExplode = lv - 2;
      col = '#fb923c';
      msg = lv === 6
        ? `🔥 龍息噴火 Lv.6！達成 0 秒無限龍焰！`
        : (lv === 2 ? `🔥 龍息噴火 Lv.2！解鎖三重龍焰・冷卻↓` : `🔥 龍息噴火 Lv.${lv}（冷卻 ${getFireCd().toFixed(2)}s・射程UP）`);
    }

    game.groundZones.push({ type: 'ring_vfx', x: p.x, y: p.y - 10, r: 12, maxR: 92, color: col, life: 0.42, maxLife: 0.42 });
    spawnParticles(p.x, p.y - 44, 18, { color: [col, '#ffffff', '#fde047'], speedMin: 70, speedMax: 210, vyBias: -60 });
    addFloatText(p.x, p.y - 106, msg, col, 17, -48);
    updateSkillBarNames();
  }

  function applyAutoLevelUp() {
    const p = game.player;
    p.level++;
    p.maxHp += 6;
    p.hp = Math.min(p.maxHp, p.hp + 15);
    p.powerMult *= 1.04;
    p.speedMult = Math.min(1.36, p.speedMult * 1.018);
    p.critChance = Math.min(0.45, p.critChance + 0.015);
    p.mods.globalCdMult = Math.max(0.75, p.mods.globalCdMult * 0.985);
    p.sx = 0.84; p.sy = 1.24;

    GameAudio.sfxLevelUp();
    game.groundZones.push({ type: 'ring_vfx', x: p.x, y: p.y - 10, r: 16, maxR: 125, color: '#fde047', life: 0.5, maxLife: 0.5 });
    spawnParticles(p.x, p.y - 46, 22, { color: ['#fde047', '#ffffff', '#c084fc'], speedMin: 80, speedMax: 220, vyBias: -75 });
    addFloatText(p.x, p.y - 118, `LEVEL UP! Lv.${p.level}`, '#fde047', 19, -52);

    // Drop a Skill Relic Orb every 2 levels so progression feels earned!
    if (p.level % 2 === 0) {
      const ang = Math.random() * Math.PI * 2;
      spawnSkillOrb(p.x + Math.cos(ang) * 105, p.y + Math.sin(ang) * 75);
    }
  }

  // ==================== VFX & TEXT HELPERS ====================
  function addShake(mag, time) {
    if (!game) return;
    game.shakeMag = Math.max(game.shakeMag, mag);
    game.shakeTime = Math.max(game.shakeTime, time);
  }

  function addFloatText(x, y, text, color, size = 17, vy = -56) {
    if (!game) return;
    game.floatTexts.push({
      x: x + (Math.random() - 0.5) * 16,
      y,
      text,
      color,
      size,
      vy,
      life: 0.88,
      maxLife: 0.88
    });
  }

  function spawnParticles(x, y, count, opts) {
    if (!game) return;
    for (let i = 0; i < count; i++) {
      const ang = opts.angle !== undefined
        ? opts.angle + (Math.random() - 0.5) * (opts.spread || 0.8)
        : Math.random() * Math.PI * 2;
      const spd = (opts.speedMin || 40) + Math.random() * ((opts.speedMax || 160) - (opts.speedMin || 40));
      game.particles.push({
        x: x + (Math.random() - 0.5) * (opts.jitter || 10),
        y: y + (Math.random() - 0.5) * (opts.jitter || 10),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd + (opts.vyBias || 0),
        gravity: opts.gravity || 0,
        size: (opts.sizeMin || 3) + Math.random() * ((opts.sizeMax || 7) - (opts.sizeMin || 3)),
        color: Array.isArray(opts.color) ? opts.color[Math.floor(Math.random() * opts.color.length)] : (opts.color || '#ffffff'),
        life: (opts.lifeMin || 0.25) + Math.random() * ((opts.lifeMax || 0.55) - (opts.lifeMin || 0.25)),
        maxLife: opts.lifeMax || 0.55,
        shape: opts.shape || 'circle',
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 10
      });
    }
  }

  function showBanner(sub, title, isBoss = false, dur = 2.6) {
    // Non-blocking toast in bottom exterior bar — NEVER covers a single pixel of the game canvas!
    el.bannerToast.textContent = `${sub} · ${title}`;
    el.bannerToast.classList.toggle('boss-warn', isBoss);
    el.bannerToast.classList.remove('hidden');
    el.bannerToast.style.animation = 'none';
    void el.bannerToast.offsetWidth;
    el.bannerToast.style.animation = '';
    bannerTimer = dur;
  }

  // ==================== COMBAT DAMAGE ====================
  function rollDamage(base) {
    const p = game.player;
    const isCrit = Math.random() < p.critChance;
    const mult = (isCrit ? p.critMult : 1.0) * p.powerMult;
    const variance = 0.92 + Math.random() * 0.16;
    return { amount: Math.round(base * mult * variance), isCrit };
  }

  function registerCombo() {
    game.combo++;
    if (game.combo > game.maxCombo) game.maxCombo = game.combo;
    game.comboTimer = 3.2;
    el.hudCombo.classList.remove('hidden');
    el.hudComboNum.textContent = game.combo;
    el.hudCombo.style.animation = 'none';
    void el.hudCombo.offsetWidth;
    el.hudCombo.style.animation = '';
  }

  function damageTarget(target, rawDmg, opts = {}) {
    if (!target || target.dead) return;
    const { isCrit = false, knockX = 0, knockY = 0, isDash = false, isFire = false, isBurn = false } = opts;

    let dmg = rawDmg;
    // Boss adaptive burst armor prevents 0-CD spam from instantly deleting DeepSeek
    if (target.isBoss && !isBurn) {
      if (target.state === 'phase_shift' || target.state === 'intro') {
        dmg = Math.max(2, Math.round(dmg * 0.20));
      } else if ((target.recentHitTimer || 0) > 0) {
        dmg = Math.max(3, Math.round(dmg * 0.36));
      }
      target.recentHitTimer = 0.13;
    }

    if (target.type === 'knight' && target.shieldUp && !isBurn) {
      const fromFront = (target.facing === 1 && game.player.x > target.x) || (target.facing === -1 && game.player.x < target.x);
      if (isDash) {
        target.shieldUp = false;
        target.shieldBreakTimer = 3.5;
        dmg = Math.round(dmg * 1.45);
        GameAudio.sfxGuardBreak();
        addFloatText(target.x, target.y - 88, '破防!', '#38bdf8', 22, -70);
        spawnParticles(target.x, target.y - 40, 14, { color: ['#38bdf8', '#fde047', '#ffffff'], speedMin: 90, speedMax: 240, shape: 'shard' });
      } else if (fromFront && !isFire) {
        // Strong 70% frontal shield block!
        dmg = Math.max(3, Math.round(dmg * 0.30));
        addFloatText(target.x, target.y - 78, '鐵壁格擋', '#94a3b8', 13, -45);
      }
    }

    target.hp -= dmg;
    target.hitFlash = 0.12;
    if (target.isBoss) {
      target.hitJiggle = 0.16;
    } else {
      const kbResist = target.type === 'knight' ? 0.35 : 1.0;
      target.kx += knockX * kbResist;
      target.ky += knockY * kbResist;
    }

    if (isFire && !isBurn) {
      const burnMult = 1 + game.player.mods.fireExplode * 0.45;
      target.burnTimer = 3.2;
      target.burnDps = Math.round(15 * game.player.mods.fireDmg * burnMult);
    }

    const col = isBurn ? '#fb923c' : (isCrit ? '#fde047' : '#ffffff');
    const txt = isCrit ? `${dmg}!` : `${dmg}`;
    addFloatText(target.x, target.y - (target.isBoss ? 124 : 68), txt, col, isCrit ? 22 : (isBurn ? 14 : 16));

    if (!isBurn) {
      GameAudio.sfxHit(isCrit);
      registerCombo();
      if (isCrit) game.hitStop = Math.max(game.hitStop, 0.022);
    }

    if (target.hp <= 0) killTarget(target);
  }

  function killTarget(target) {
    if (target.dead) return;
    target.dead = true;
    if (target.isBoss) { onBossDefeated(target); return; }

    game.kills++;
    const baseScore = target.scoreVal || 100;
    const comboBonus = 1 + Math.min(2.0, game.combo * 0.03);
    game.score += Math.round(baseScore * comboBonus * game.scoreMult);

    GameAudio.sfxBoneBreak();
    spawnParticles(target.x, target.y - 34, 14, {
      color: ['#f8fafc', '#e2e8f0', '#94a3b8', '#c084fc'],
      speedMin: 60, speedMax: 210, gravity: 340, vyBias: -90, shape: 'shard', lifeMin: 0.35, lifeMax: 0.7
    });

    if (target.burnTimer > 0 && game.player.mods.fireExplode > 0) {
      const exRadius = 94 + game.player.mods.fireExplode * 16;
      const exDmg = Math.round(38 * (1 + game.player.mods.fireExplode * 0.42) * game.player.mods.fireDmg);
      spawnParticles(target.x, target.y - 24, 18, { color: ['#fb923c', '#f97316', '#fde047'], speedMin: 80, speedMax: 230, sizeMin: 4, sizeMax: 9 });
      game.groundZones.push({ type: 'ring_vfx', x: target.x, y: target.y - 16, r: 10, maxR: exRadius, color: '#fb923c', life: 0.28, maxLife: 0.28 });
      const all = game.boss && !game.boss.dead ? [...game.enemies, game.boss] : game.enemies;
      all.forEach(other => {
        if (!other.dead && other !== target && dist(target.x, target.y, other.x, other.y) <= exRadius) {
          damageTarget(other, exDmg, { isBurn: true });
        }
      });
    }

    // Drop XP Gem
    game.pickups.push({
      type: 'xp',
      x: target.x,
      y: target.y - 12,
      vx: (Math.random() - 0.5) * 90,
      vy: -60 - Math.random() * 50,
      val: target.xpVal || 15,
      bob: Math.random() * Math.PI * 2,
      age: 0
    });

    // Drop Skill Upgrade Orb (rare on regular mobs, high on Elites & Knights!)
    const orbChance = target.isElite ? 0.80 : (target.type === 'knight' ? 0.32 : (target.type === 'mage' ? 0.10 : 0.055));
    if (Math.random() < orbChance) {
      spawnSkillOrb(target.x, target.y - 10);
    }

    // Drop Healing Heart
    const healChance = target.isElite ? 0.32 : (target.type === 'knight' ? 0.16 : 0.04);
    if (Math.random() < healChance) {
      game.pickups.push({
        type: 'heal',
        x: target.x + (Math.random() - 0.5) * 26,
        y: target.y - 10,
        vx: (Math.random() - 0.5) * 70,
        vy: -70,
        val: 22,
        bob: Math.random() * Math.PI * 2,
        age: 0
      });
    }
  }

  function hurtPlayer(dmg, sourceX, sourceY) {
    const p = game.player;
    if (p.invulnTimer > 0 || appState !== 'playing') return;
    const endlessDmgMult = game.endless ? (1 + (game.waveIndex - 4) * 0.14) : 1.0;
    const finalDmg = Math.max(1, Math.round(dmg * (game.difficulty === 'hard' ? 1.38 : 1.0) * endlessDmgMult));
    p.hp = Math.max(0, p.hp - finalDmg);
    p.invulnTimer = 0.45; // Tighter action i-frames!
    p.hurtFlash = 0.25;
    p.sx = 1.22; p.sy = 0.80;
    game.combo = 0;
    el.hudCombo.classList.add('hidden');
    GameAudio.sfxPlayerHurt();
    addShake(8, 0.2);
    addFloatText(p.x, p.y - 90, `-${finalDmg}`, '#fb7185', 21, -65);
    spawnParticles(p.x, p.y - 40, 12, { color: ['#fb7185', '#f43f5e', '#ffffff'], speedMin: 70, speedMax: 200 });

    if (sourceX !== undefined) {
      const ang = Math.atan2(p.y - sourceY, p.x - sourceX);
      p.x = clamp(p.x + Math.cos(ang) * 26, ARENA.left, ARENA.right);
      p.y = clamp(p.y + Math.sin(ang) * 18, ARENA.top, ARENA.bottom);
    }
    if (p.hp <= 0) triggerGameOver();
  }

  // ==================== GPT 0ms-STARTUP HUGE-RANGE 8-WAY SKILLS ====================
  function castTailWhip() {
    const p = game.player;
    if (p.cdTail > 0) return;
    p.state = 'tail';
    p.stateDuration = 0.32;
    p.stateTimer = p.stateDuration;
    p.animTime = 0.08;
    p.castAngle = p.aimAngle;
    if (Math.abs(Math.cos(p.castAngle)) > 0.12) p.facing = Math.cos(p.castAngle) >= 0 ? 1 : -1;
    p.sx = 1.24; p.sy = 0.85;
    p.tailDidHit = true;
    p.cdTail = getTailCd();
    GameAudio.sfxTailWhip();
    executeTailWhipHit();
  }

  function executeTailWhipHit() {
    const p = game.player;
    const range = getTailRange();
    const halfAng = getTailHalfAngle();
    const ang = p.castAngle;
    const baseDmg = 38 * p.mods.tailDmg;

    // Redesigned multi-layer Amethyst Nova Crescent Slash + Shockwave Ring!
    game.groundZones.push({
      type: 'tail_arc', x: p.x, y: p.y - 16, angle: ang, halfAngle: halfAng, r: range, life: 0.30, maxLife: 0.30
    });
    game.groundZones.push({
      type: 'ring_vfx', x: p.x + Math.cos(ang) * 32, y: p.y - 14 + Math.sin(ang) * 22,
      r: 28, maxR: range * 0.96, color: '#e879f9', life: 0.26, maxLife: 0.26
    });
    spawnParticles(p.x + Math.cos(ang) * 58, p.y - 22 + Math.sin(ang) * 42, 24, {
      color: ['#f5d0fe', '#d8b4fe', '#c084fc', '#e879f9', '#ffffff'],
      angle: ang, spread: 2.5, speedMin: 120, speedMax: 340, sizeMin: 4, sizeMax: 9
    });

    const targets = game.boss && !game.boss.dead ? [...game.enemies, game.boss] : game.enemies;
    let hitAny = false;
    targets.forEach(t => {
      if (t.dead) return;
      const dx = t.x - p.x, dy = t.y - p.y, d = Math.hypot(dx, dy);
      if (d <= range + (t.radius || 28)) {
        const diff = Math.abs(normAngle(Math.atan2(dy, dx) - ang));
        if (diff <= halfAng || d < 78) {
          const roll = rollDamage(baseDmg);
          const kbAng = Math.atan2(dy, dx);
          damageTarget(t, roll.amount, { isCrit: roll.isCrit, knockX: Math.cos(kbAng) * 210, knockY: Math.sin(kbAng) * 145 });
          hitAny = true;
        }
      }
    });
    if (hitAny) addShake(5, 0.11);

    if (p.mods.tailWave > 0) {
      const lv = p.mods.tailWave;
      game.projectiles.push({
        fromPlayer: true, kind: 'tail_wave',
        x: p.x + Math.cos(ang) * 52, y: p.y - 24 + Math.sin(ang) * 34,
        vx: Math.cos(ang) * 680, vy: Math.sin(ang) * 680,
        angle: ang, radius: 52 + lv * 14,
        dmg: Math.round(32 * p.mods.tailDmg * (1 + (lv - 1) * 0.32)),
        life: 0.95, hitIds: new Set()
      });
    }
  }

  function castDashImpact(moveX, moveY) {
    const p = game.player;
    if (p.cdDash > 0) return;
    const ang = (moveX !== 0 || moveY !== 0) ? Math.atan2(moveY, moveX) : p.aimAngle;
    p.aimAngle = ang;
    p.castAngle = ang;
    const dx = Math.cos(ang), dy = Math.sin(ang);
    if (Math.abs(dx) > 0.1) p.facing = dx > 0 ? 1 : -1;

    p.state = 'dash';
    p.stateDuration = 0.36;
    p.stateTimer = p.stateDuration;
    p.animTime = 0.08;
    p.dashVx = dx * 960;
    p.dashVy = dy * 840;
    p.dashHitIds = new Set();
    p.dashTrailTick = 0;
    p.invulnTimer = Math.max(p.invulnTimer, 0.36);
    p.cdDash = getDashCd();
    p.sx = 1.28; p.sy = 0.80;

    const distDash = getDashDistance();
    game.groundZones.push({
      type: 'player_dash_lane',
      x1: p.x, y1: p.y - 8,
      x2: clamp(p.x + dx * distDash, ARENA.left, ARENA.right),
      y2: clamp(p.y + dy * distDash * 0.88, ARENA.top, ARENA.bottom),
      life: 0.36, maxLife: 0.36
    });
    game.groundZones.push({ type: 'ring_vfx', x: p.x, y: p.y - 10, r: 16, maxR: 110, color: '#fde047', life: 0.25, maxLife: 0.25 });

    GameAudio.sfxDashImpact();
    addShake(7, 0.18);
    spawnParticles(p.x, p.y - 20, 22, {
      color: ['#fef08a', '#fde047', '#fbbf24', '#ffffff'],
      angle: ang + Math.PI, spread: 1.2, speedMin: 110, speedMax: 320, sizeMin: 4, sizeMax: 9
    });
  }

  function finishDashImpact() {
    const p = game.player;
    p.sx = 0.82; p.sy = 1.20;
    const lv = p.mods.dashNova;
    const rad = 155 + lv * 38;
    const dmg = Math.round((34 + lv * 22) * p.mods.dashDmg);
    game.groundZones.push({ type: 'ring_vfx', x: p.x, y: p.y - 12, r: 22, maxR: rad, color: '#fde047', life: 0.36, maxLife: 0.36 });
    game.groundZones.push({ type: 'ring_vfx', x: p.x, y: p.y - 12, r: 10, maxR: rad * 0.72, color: '#ffffff', life: 0.26, maxLife: 0.26 });
    spawnParticles(p.x, p.y - 24, 28, { color: ['#fef08a', '#fde047', '#fbbf24', '#ffffff'], speedMin: 130, speedMax: 340, sizeMin: 4, sizeMax: 10 });
    addShake(8, 0.18);
    const targets = game.boss && !game.boss.dead ? [...game.enemies, game.boss] : game.enemies;
    targets.forEach(t => {
      if (!t.dead && dist(p.x, p.y, t.x, t.y) <= rad + (t.radius || 28)) {
        const roll = rollDamage(dmg);
        const ang = Math.atan2(t.y - p.y, t.x - p.x);
        damageTarget(t, roll.amount, { isCrit: roll.isCrit, isDash: true, knockX: Math.cos(ang) * 280, knockY: Math.sin(ang) * 180 });
      }
    });
  }

  function castFireBreath() {
    const p = game.player;
    if (p.cdFire > 0) return;
    p.state = 'fire';
    p.stateDuration = 0.54;
    p.stateTimer = p.stateDuration;
    p.animTime = 0.14;
    p.castAngle = p.aimAngle;
    if (Math.abs(Math.cos(p.castAngle)) > 0.12) p.facing = Math.cos(p.castAngle) >= 0 ? 1 : -1;
    p.fireTickTimer = 0.10;
    p.cdFire = getFireCd();
    p.sx = 1.16; p.sy = 0.88;

    game.groundZones.push({
      type: 'player_fire_cone',
      x: p.x, y: p.y - 12, angle: p.castAngle, halfAngle: getFireHalfAngle(), r: getFireRange(),
      life: 0.54, maxLife: 0.54
    });

    GameAudio.sfxFireBreath();
    addShake(6, 0.24);
    tickFireBreath();
  }

  function tickFireBreath() {
    const p = game.player;
    const range = getFireRange();
    const coneHalfAngle = getFireHalfAngle();
    const baseAngle = p.castAngle;
    const mouthX = p.x + Math.cos(baseAngle) * 32;
    const mouthY = p.y - 46 + Math.sin(baseAngle) * 22;

    const streamAngles = p.mods.fireTriple > 0 ? [-0.46, 0, 0.46] : [-0.14, 0, 0.14];
    streamAngles.forEach(off => {
      spawnParticles(mouthX, mouthY, 9, {
        color: ['#ffffff', '#fef08a', '#fbbf24', '#f97316', '#ef4444'],
        angle: baseAngle + off, spread: 0.34,
        speedMin: 420 * p.mods.fireRange, speedMax: 740 * p.mods.fireRange,
        sizeMin: 6, sizeMax: 16, lifeMin: 0.24, lifeMax: 0.48
      });
    });

    const tickDmg = 24 * p.mods.fireDmg;
    const targets = game.boss && !game.boss.dead ? [...game.enemies, game.boss] : game.enemies;
    targets.forEach(t => {
      if (t.dead) return;
      const dx = t.x - p.x, dy = t.y - p.y, d = Math.hypot(dx, dy);
      if (d <= range + (t.radius || 28)) {
        const diff = Math.abs(normAngle(Math.atan2(dy, dx) - baseAngle));
        if (diff <= coneHalfAngle || d < 72) {
          const roll = rollDamage(tickDmg);
          damageTarget(t, roll.amount, {
            isCrit: roll.isCrit, isFire: true,
            knockX: Math.cos(baseAngle) * 65, knockY: Math.sin(baseAngle) * 45
          });
        }
      }
    });
  }

  // ==================== SKELETON ENEMIES (WITH CRIMSON ELITE CHAMPIONS & EXPONENTIAL ENDLESS!) ====================
  function spawnSkeleton(type, customX, customY, forceElite = false) {
    const sp = customX !== undefined
      ? { x: customX, y: customY }
      : SPAWN_POINTS[Math.floor(Math.random() * SPAWN_POINTS.length)];
    const x = clamp(sp.x + (Math.random() - 0.5) * 50, ARENA.left + 16, ARENA.right - 16);
    const y = clamp(sp.y + (Math.random() - 0.5) * 38, ARENA.top + 8, ARENA.bottom - 12);

    const endlessDepth = Math.max(0, game.waveIndex - 4);
    // Exponential HP & speed scaling in Endless Mode so late waves become a true bullet-hell test!
    const hpScale = (1 + Math.min(4, game.waveIndex) * 0.24) * Math.pow(1.28, endlessDepth);
    const spdScale = Math.min(1.85, (1 + Math.min(4, game.waveIndex) * 0.05 + endlessDepth * 0.08)) * (game.difficulty === 'hard' ? 1.18 : 1.0);
    const eliteChance = game.endless
      ? Math.min(0.52, 0.18 + endlessDepth * 0.055)
      : (WAVES[game.waveIndex] ? (WAVES[game.waveIndex].eliteChance || 0) : 0.15);
    const isElite = forceElite || (Math.random() < eliteChance);

    const hm = game.hardMult;
    const specs = {
      swordsman: { hp: 96,  speed: 158, dmg: 18, radius: 26, size: 96,  xp: 16, score: 110, atkCd: 0.85 },
      archer:    { hp: 78,  speed: 125, dmg: 17, radius: 24, size: 94,  xp: 20, score: 145, atkCd: 1.65 },
      mage:      { hp: 96,  speed: 116, dmg: 20, radius: 25, size: 102, xp: 24, score: 180, atkCd: 1.85 },
      knight:    { hp: 295, speed: 112, dmg: 26, radius: 34, size: 120, xp: 40, score: 300, atkCd: 1.55 }
    };
    const s = specs[type] || specs.swordsman;
    const eliteHpMult = isElite ? 2.75 : 1.0;
    const eliteSpdMult = isElite ? 1.22 : 1.0;

    game.groundZones.push({ type: 'ring_vfx', x, y, r: 8, maxR: isElite ? 68 : 48, color: isElite ? '#f43f5e' : '#a855f7', life: 0.4, maxLife: 0.4 });
    game.enemies.push({
      id: game.nextEntityId++,
      type,
      isElite,
      x, y,
      kx: 0, ky: 0,
      facing: x < game.player.x ? 1 : -1,
      hp: Math.round(s.hp * hpScale * hm * eliteHpMult),
      maxHp: Math.round(s.hp * hpScale * hm * eliteHpMult),
      speed: s.speed * spdScale * eliteSpdMult,
      dmg: Math.round(s.dmg * (1 + Math.min(4, game.waveIndex) * 0.10) * (isElite ? 1.32 : 1.0)),
      radius: isElite ? Math.round(s.radius * 1.22) : s.radius,
      drawSize: isElite ? Math.round(s.size * 1.30) : s.size,
      xpVal: isElite ? Math.round(s.xp * 2.2) : s.xp,
      scoreVal: isElite ? Math.round(s.score * 2.5) : s.score,
      atkTimer: 0.45 + Math.random() * 0.6,
      atkCd: s.atkCd / (isElite ? 1.28 : 1.0) / (game.difficulty === 'hard' ? 1.18 : 1.0),
      windup: 0,
      aimX: 0, aimY: 0,
      shieldUp: type === 'knight',
      shieldBreakTimer: 0,
      hitFlash: 0,
      burnTimer: 0, burnTick: 0, burnDps: 0,
      bobPhase: Math.random() * Math.PI * 2,
      dead: false
    });
  }

  function pickEnemyType(weights) {
    const entries = Object.entries(weights);
    let r = Math.random();
    for (const [k, w] of entries) {
      r -= w;
      if (r <= 0) return k;
    }
    return entries[0][0];
  }

  // ==================== BOSS: DeepSeek (3-PHASE SUPER-BOSS!) ====================
  function spawnBoss() {
    const endlessTier = game.endless ? (++game.endlessBossCount) : 0;
    const scale = game.endless ? Math.pow(1.70, endlessTier) : 1.0;
    const maxHp = Math.round(9500 * game.hardMult * scale);

    game.boss = {
      id: game.nextEntityId++,
      isBoss: true,
      name: game.endless ? `深淵終焉 DeepSeek Ω-${endlessTier}` : 'DeepSeek',
      x: WORLD_W / 2,
      y: 340,
      vx: 0, vy: 0,
      facing: -1,
      pose: 'idle',
      hp: maxHp,
      maxHp,
      radius: 56,
      drawSize: 186,
      phase: 1, // 1 (100-65%), 2 (65-28%), 3 (28-0% FINAL AWAKENING!)
      state: 'intro', // intro | idle | tail_windup | tail_strike | headbutt_windup | headbutt_dash | headbutt_bonk | rice_windup | rice_rain | vortex_windup | vortex_cast | phase_shift
      stateTimer: 0.9,
      aiCooldown: 0.35,
      lastAttack: '',
      hitFlash: 0,
      hitJiggle: 0,
      recentHitTimer: 0,
      burnTimer: 0, burnTick: 0, burnDps: 0,
      sx: 0.6,
      sy: 1.35,
      tilt: 0,
      targetTilt: 0,
      liftY: 0,
      dashAngle: 0,
      dashTargetX: 0,
      dashTargetY: 0,
      dashComboLeft: 0,
      dashHitPlayer: false,
      tailHitPlayer: false,
      riceShotsLeft: 0,
      riceTimer: 0,
      vortexTick: 0,
      vortexAngle: 0,
      ambientShotTimer: 1.4,
      summonCooldown: game.endless ? 4.8 : 6.5,
      bobPhase: 0,
      bubbleTick: 0,
      dead: false
    };

    el.bossName.textContent = game.boss.name;
    el.bossPhase.textContent = 'PHASE 1';
    el.bossPhase.classList.remove('enraged');
    el.bossHpFill.classList.remove('enraged');
    el.waveBox.classList.add('hidden');
    el.bossHud.classList.remove('hidden');

    GameAudio.sfxBossWarn();
    GameAudio.startBgm('boss');
    showBanner('WARNING — SUPER BOSS', 'DeepSeek 登場！', true, 2.5);
    addShake(10, 0.42);
    spawnParticles(WORLD_W / 2, 340, 38, { color: ['#38bdf8', '#7dd3fc', '#ffffff', '#818cf8'], speedMin: 100, speedMax: 340, sizeMin: 4, sizeMax: 10 });
  }

  function spawnBossShockwaveRing(x, y, maxR, speed, dmg, color = '#38bdf8') {
    game.groundZones.push({
      type: 'boss_shockwave_ring',
      x, y,
      r: 36,
      maxR: maxR || 680,
      speed: speed || 340,
      dmg: dmg || 24,
      color,
      hitPlayer: false,
      life: (maxR || 680) / (speed || 340) + 0.1,
      maxLife: (maxR || 680) / (speed || 340) + 0.1
    });
  }

  function updateBoss(dt) {
    const b = game.boss;
    const p = game.player;
    if (!b || b.dead) return;

    b.bobPhase += dt * (b.phase === 3 ? 6.4 : 4.8);
    if (b.hitFlash > 0) b.hitFlash -= dt;
    if (b.hitJiggle > 0) b.hitJiggle = Math.max(0, b.hitJiggle - dt);
    if (b.recentHitTimer > 0) b.recentHitTimer = Math.max(0, b.recentHitTimer - dt);

    b.sx = lerp(b.sx, 1.0, Math.min(1, dt * 11));
    b.sy = lerp(b.sy, 1.0, Math.min(1, dt * 11));
    b.tilt = lerp(b.tilt, b.targetTilt, Math.min(1, dt * 14));
    b.liftY = lerp(b.liftY, 0, Math.min(1, dt * 9));

    // Burn DoT (capped slightly so burn alone can't trivialize Boss)
    if (b.burnTimer > 0) {
      b.burnTimer -= dt;
      b.burnTick -= dt;
      if (b.burnTick <= 0) {
        b.burnTick = 0.55;
        damageTarget(b, Math.max(4, Math.min(48, Math.round(b.burnDps * 0.45))), { isBurn: true });
        spawnParticles(b.x, b.y - 70, 3, { color: ['#fb923c', '#fde047'], speedMin: 20, speedMax: 70, vyBias: -50 });
        if (b.dead) return;
      }
    }

    // ===== PHASE 2 TRANSITION (65% HP) =====
    if (b.phase === 1 && b.hp <= b.maxHp * 0.65) {
      b.phase = 2;
      b.state = 'phase_shift';
      b.stateTimer = 0.78;
      b.pose = 'idle';
      b.targetTilt = 0;
      b.sx = 0.76; b.sy = 1.30; b.liftY = -36;
      el.bossPhase.textContent = 'PHASE 2 狂暴';
      el.bossPhase.classList.add('enraged');
      el.bossHpFill.classList.add('enraged');
      GameAudio.sfxBossWarn();
      showBanner('PHASE 2 — 潮汐封鎖', 'DeepSeek 狂暴！空心海嘯環＋三連頭槌降碗！', true, 2.5);
      addShake(12, 0.42);
      spawnBossShockwaveRing(b.x, b.y - 16, 720, 360, 24, '#38bdf8');
      spawnParticles(b.x, b.y - 70, 42, { color: ['#38bdf8', '#f472b6', '#ffffff'], speedMin: 130, speedMax: 360 });
      spawnSkeleton('knight', 382, 200, true);
      spawnSkeleton('archer', 894, 200, true);
      return;
    }

    // ===== PHASE 3 TRANSITION (28% HP — FINAL AWAKENING!) =====
    if (b.phase === 2 && b.hp <= b.maxHp * 0.28) {
      b.phase = 3;
      b.state = 'phase_shift';
      b.stateTimer = 0.85;
      b.pose = 'rice';
      b.targetTilt = 0;
      b.sx = 0.72; b.sy = 1.36; b.liftY = -44;
      el.bossPhase.textContent = 'FINAL 終極覺醒';
      el.bossPhase.classList.add('enraged');
      el.bossHpFill.classList.add('enraged');
      GameAudio.sfxBossWarn();
      showBanner('FINAL PHASE — 終極覺醒', 'DeepSeek 滿漢終焉！全彈幕漩渦＋巨碗流星雨！', true, 2.8);
      addShake(15, 0.55);
      // Double expanding tsunami shockwave rings!
      spawnBossShockwaveRing(b.x, b.y - 16, 780, 410, 28, '#f472b6');
      setTimeout(() => {
        if (game && game.boss && !game.boss.dead && appState === 'playing') {
          spawnBossShockwaveRing(game.boss.x, game.boss.y - 16, 780, 340, 28, '#38bdf8');
        }
      }, 360);
      spawnParticles(b.x, b.y - 70, 56, { color: ['#f472b6', '#38bdf8', '#fde047', '#ffffff'], speedMin: 150, speedMax: 420 });
      spawnSkeleton('knight', 382, 200, true);
      spawnSkeleton('mage', 894, 200, true);
      return;
    }

    // Continuous pressure: anti-camping aimed hydro-snipe when GPT tries to stay far away!
    if (b.state === 'idle' || b.state === 'rice_rain') {
      b.ambientShotTimer -= dt;
      if (b.ambientShotTimer <= 0) {
        b.ambientShotTimer = b.phase === 3 ? 0.68 : (b.phase === 2 ? 0.95 : 1.35);
        const leadX = p.x + p.vx * 0.22;
        const leadY = p.y - 22 + p.vy * 0.22;
        const ang = Math.atan2(leadY - (b.y - 50), leadX - b.x);
        const fan = b.phase === 3 ? [-0.24, 0, 0.24] : (b.phase === 2 ? [-0.14, 0.14] : [0]);
        fan.forEach(off => {
          const a = ang + off;
          game.projectiles.push({
            fromPlayer: false, kind: 'water_orb',
            x: b.x + Math.cos(a) * 42, y: b.y - 50 + Math.sin(a) * 28,
            vx: Math.cos(a) * 440, vy: Math.sin(a) * 400, radius: 13, dmg: 20, life: 2.5
          });
        });
      }
    }

    // Continuous reinforcement pressure in Phase 2/3 & Endless
    if ((b.phase >= 2 || game.endless) && b.state === 'idle') {
      b.summonCooldown -= dt;
      const maxMinions = b.phase === 3 ? 6 : (game.endless ? 6 : 4);
      if (b.summonCooldown <= 0 && game.enemies.length < maxMinions) {
        b.summonCooldown = b.phase === 3 ? 4.8 : (game.endless ? 5.2 : 6.8);
        const pool = ['swordsman', 'archer', 'mage', 'knight'];
        spawnSkeleton(pool[Math.floor(Math.random() * pool.length)], undefined, undefined, b.phase === 3 || Math.random() < 0.45);
      }
    }

    if (b.state === 'intro' || b.state === 'phase_shift') {
      b.stateTimer -= dt;
      b.targetTilt = 0;
      if (b.stateTimer <= 0) {
        b.state = 'idle';
        b.aiCooldown = 0.18;
      }
      return;
    }

    // ===== AGGRESSIVE 4-WAY TRACKING GLIDE =====
    if (b.state === 'idle') {
      const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy) || 1;
      b.facing = dx < 0 ? -1 : 1;

      const moveSpd = b.phase === 3 ? 275 : (b.phase === 2 ? 230 : 185);
      let mvx = 0, mvy = 0;
      if (d > 220) {
        mvx = (dx / d) * moveSpd;
        mvy = (dy / d) * moveSpd * 0.88;
      } else {
        // Fast aggressive flanking strafe!
        const strafeDir = Math.sin(globalTime * 1.4) >= 0 ? 1 : -1;
        mvx = (-dy / d) * moveSpd * 0.72 * strafeDir;
        mvy = (dx / d) * moveSpd * 0.58 * strafeDir;
      }

      b.x = clamp(b.x + mvx * dt, ARENA.left + 64, ARENA.right - 64);
      b.y = clamp(b.y + mvy * dt, ARENA.top + 48, ARENA.bottom - 35);
      b.pose = 'idle';
      b.targetTilt = clamp(mvx / 180, -0.16, 0.16);
      b.liftY = lerp(b.liftY, mvy < -15 ? -10 : (mvy > 15 ? 4 : 0), dt * 6);

      b.bubbleTick -= dt;
      if (b.bubbleTick <= 0 && Math.hypot(mvx, mvy) > 25) {
        b.bubbleTick = 0.12;
        spawnParticles(b.x - mvx * 0.1, b.y - 24, 1, {
          color: b.phase === 3 ? ['#f472b6', '#38bdf8', '#ffffff'] : ['#7dd3fc', '#bae6fd', '#ffffff'],
          speedMin: 12, speedMax: 35, vyBias: -25, sizeMin: 3, sizeMax: 6, lifeMin: 0.35, lifeMax: 0.65
        });
      }

      b.aiCooldown -= dt;
      if (b.aiCooldown <= 0) {
        const choices = b.phase >= 2 ? ['tail', 'headbutt', 'rice', 'vortex'] : ['tail', 'headbutt', 'rice'];
        const pool = choices.filter(c => c !== b.lastAttack);
        const pick = pool[Math.floor(Math.random() * pool.length)];
        b.lastAttack = pick;

        if (pick === 'tail') startBossTailWhip(b);
        else if (pick === 'headbutt') startBossHeadbutt(b, b.phase === 3 ? 4 : (b.phase === 2 ? 3 : 2));
        else if (pick === 'rice') startBossRiceRain(b);
        else startBossVortex(b);
      }
      return;
    }

    // ===== ATTACK 1: 鯨尾怒濤斬 (DOUBLE TSUNAMI RINGS + DUAL-SPEED INTERLEAVED ORB BARRAGE!) =====
    if (b.state === 'tail_windup') {
      b.stateTimer -= dt;
      b.pose = 'idle';
      b.sx = lerp(b.sx, 1.22, dt * 12);
      b.sy = lerp(b.sy, 0.80, dt * 12);
      b.targetTilt = -b.facing * 0.24;
      if (Math.random() < 0.65) {
        const a = Math.random() * Math.PI * 2;
        game.particles.push({
          x: b.x + Math.cos(a) * 145, y: b.y - 24 + Math.sin(a) * 100,
          vx: -Math.cos(a) * 280, vy: -Math.sin(a) * 200,
          gravity: 0, size: 5.5, color: b.phase === 3 ? '#f472b6' : '#7dd3fc',
          life: 0.28, maxLife: 0.28, shape: 'circle', rot: 0, vrot: 0
        });
      }
      if (b.stateTimer <= 0) {
        b.state = 'tail_strike';
        b.stateTimer = 0.42;
        b.tailHitPlayer = false;
        b.facing = -b.facing;
        b.sx = 1.32; b.sy = 0.80; b.liftY = -20;
        b.targetTilt = b.facing * 0.28;
        GameAudio.sfxBossTailSplash();
        addShake(11, 0.28);

        const rad = b.phase === 3 ? 360 : (b.phase === 2 ? 335 : 300);
        game.groundZones.push({
          type: 'boss_tail_wave', x: b.x, y: b.y - 22, r: rad,
          angle: Math.atan2(p.y - b.y, p.x - b.x), life: 0.48, maxLife: 0.48
        });
        // Expanding hollow tsunami shockwave ring across the whole arena (dash through with i-frames!)
        spawnBossShockwaveRing(b.x, b.y - 16, 740, b.phase === 3 ? 430 : 350, 26, b.phase === 3 ? '#f472b6' : '#38bdf8');
        if (b.phase >= 2) {
          setTimeout(() => {
            if (game && game.boss && !game.boss.dead && appState === 'playing') {
              spawnBossShockwaveRing(game.boss.x, game.boss.y - 16, 740, 310, 24, '#7dd3fc');
            }
          }, 260);
        }

        spawnParticles(b.x, b.y - 34, 46, {
          color: ['#0ea5e9', '#38bdf8', '#7dd3fc', '#bae6fd', '#ffffff'],
          speedMin: 200, speedMax: 480, sizeMin: 6, sizeMax: 14
        });

        // Interleaved fast & slow concentric orb rings!
        const orbCnt = b.phase === 3 ? 20 : (b.phase === 2 ? 16 : 12);
        for (let k = 0; k < orbCnt; k++) {
          const ang = (Math.PI * 2 * k) / orbCnt + (k % 2 === 0 ? 0 : 0.08);
          const spd = (k % 2 === 0) ? 450 : 300;
          game.projectiles.push({
            fromPlayer: false, kind: 'water_orb',
            x: b.x + Math.cos(ang) * 48, y: b.y - 28 + Math.sin(ang) * 32,
            vx: Math.cos(ang) * spd, vy: Math.sin(ang) * (spd * 0.85), radius: 14, dmg: 24, life: 2.8
          });
        }
      }
      return;
    }

    if (b.state === 'tail_strike') {
      b.stateTimer -= dt;
      const prog = 1 - Math.max(0, b.stateTimer / 0.42);
      b.pose = prog < 0.42 ? 'headbutt' : 'idle';
      b.targetTilt = prog < 0.42 ? (b.facing * 0.24) : 0;

      const rad = b.phase === 3 ? 360 : (b.phase === 2 ? 335 : 300);
      if (!b.tailHitPlayer && prog >= 0.02 && prog <= 0.72) {
        if (Math.hypot(p.x - b.x, (p.y - b.y) * 1.15) <= rad) { b.tailHitPlayer = true; hurtPlayer(30, b.x, b.y); }
      }
      if (b.stateTimer <= 0) {
        b.state = 'idle'; b.targetTilt = 0;
        b.aiCooldown = b.phase === 3 ? 0.12 : (b.phase === 2 ? 0.28 : 0.44);
      }
      return;
    }

    // ===== ATTACK 2: 預判彗星頭槌 (2 / 3 / 4-HIT PREDICTIVE ZIG-ZAG + SIMULTANEOUS RICE BOWLS & WATER MINES!) =====
    if (b.state === 'headbutt_windup') {
      b.stateTimer -= dt;
      b.pose = 'headbutt';
      b.facing = b.dashTargetX < b.x ? -1 : 1;
      b.sx = lerp(b.sx, 0.78, dt * 16);
      b.sy = lerp(b.sy, 1.22, dt * 16);
      b.targetTilt = -b.facing * 0.18;

      if (b.stateTimer <= 0) {
        b.state = 'headbutt_dash';
        b.stateTimer = 0.44;
        b.dashHitPlayer = false;
        const spd = b.phase === 3 ? 1320 : (b.phase === 2 ? 1200 : 1060);
        b.vx = Math.cos(b.dashAngle) * spd;
        b.vy = Math.sin(b.dashAngle) * spd;
        b.sx = 1.30; b.sy = 0.78;
        GameAudio.sfxBossHeadbutt();
        addShake(8, 0.2);

        // Phase 2 & 3 COMBO: Drop falling rice bowls SIMULTANEOUSLY every headbutt launch!
        if (b.phase >= 2) {
          const dropCnt = b.phase === 3 ? 5 : 3;
          for (let k = 0; k < dropCnt; k++) {
            const tx = k === 0
              ? clamp(p.x + p.vx * 0.35, ARENA.left + 70, ARENA.right - 70)
              : ARENA.left + 90 + Math.random() * (ARENA.right - ARENA.left - 180);
            const ty = k === 0
              ? clamp(p.y + p.vy * 0.35, ARENA.top + 45, ARENA.bottom - 45)
              : ARENA.top + 50 + Math.random() * (ARENA.bottom - ARENA.top - 95);
            spawnFallingRiceBowl(tx, ty, b.phase === 3 && k === 0);
          }
        }
      }
      return;
    }

    if (b.state === 'headbutt_dash') {
      b.stateTimer -= dt;
      b.pose = 'headbutt';
      const divePitch = Math.atan2(b.vy, Math.abs(b.vx));
      b.targetTilt = b.facing * clamp(divePitch * 0.55, -0.45, 0.45);
      b.x += b.vx * dt; b.y += b.vy * dt;

      if (Math.random() < 0.82) {
        game.afterimages.push({
          imgKey: 'boss_headbutt', x: b.x, y: b.y, facing: b.facing, isBoss: true,
          tilt: b.tilt, size: b.drawSize * 1.08, life: 0.24, maxLife: 0.24
        });
      }
      // Perpetual perpendicular water orb wake along charge!
      if (Math.random() < (b.phase === 3 ? 0.32 : 0.20)) {
        const perp = b.dashAngle + (Math.random() < 0.5 ? Math.PI / 2 : -Math.PI / 2);
        game.projectiles.push({
          fromPlayer: false, kind: 'water_orb',
          x: b.x, y: b.y - 26, vx: Math.cos(perp) * 320, vy: Math.sin(perp) * 260,
          radius: 13, dmg: 20, life: 2.2
        });
      }
      spawnParticles(b.x - Math.cos(b.dashAngle) * 38, b.y - 46, 3, { color: ['#38bdf8', '#bae6fd', '#ffffff'], speedMin: 40, speedMax: 160, sizeMin: 4, sizeMax: 9 });

      if (!b.dashHitPlayer && dist(b.x, b.y, p.x, p.y) <= 95) {
        b.dashHitPlayer = true; hurtPlayer(32, b.x, b.y);
      }

      const hitWall = (b.x <= ARENA.left + 58 || b.x >= ARENA.right - 58 || b.y <= ARENA.top + 38 || b.y >= ARENA.bottom - 26);
      b.x = clamp(b.x, ARENA.left + 58, ARENA.right - 58);
      b.y = clamp(b.y, ARENA.top + 38, ARENA.bottom - 26);

      if (hitWall || b.stateTimer <= 0) {
        b.sx = 0.70; b.sy = 1.30;
        addShake(11, 0.25);
        const crashRad = 210;
        spawnParticles(b.x, b.y - 36, 30, { color: ['#0ea5e9', '#38bdf8', '#bae6fd', '#ffffff'], speedMin: 120, speedMax: 360, sizeMin: 5, sizeMax: 12 });
        game.groundZones.push({ type: 'ring_vfx', x: b.x, y: b.y - 16, r: 22, maxR: crashRad, color: '#38bdf8', life: 0.34, maxLife: 0.34 });
        if (!b.dashHitPlayer && dist(b.x, b.y, p.x, p.y) <= crashRad) { b.dashHitPlayer = true; hurtPlayer(28, b.x, b.y); }
        // Crash burst of 8 radial water orbs!
        for (let k = 0; k < 8; k++) {
          const a = (Math.PI * 2 * k) / 8 + b.dashAngle;
          game.projectiles.push({
            fromPlayer: false, kind: 'water_orb',
            x: b.x, y: b.y - 26, vx: Math.cos(a) * 340, vy: Math.sin(a) * 280, radius: 13, dmg: 20, life: 2.2
          });
        }
        b.dashComboLeft--;
        if (b.dashComboLeft > 0) {
          startBossHeadbutt(b, b.dashComboLeft, b.phase === 3 ? 0.22 : 0.26);
        } else {
          b.state = 'headbutt_bonk'; b.stateTimer = 0.12; b.pose = 'idle'; b.targetTilt = 0;
        }
      }
      return;
    }

    if (b.state === 'headbutt_bonk') {
      b.stateTimer -= dt;
      if (b.stateTimer <= 0) {
        b.state = 'idle';
        b.aiCooldown = b.phase === 3 ? 0.10 : (b.phase === 2 ? 0.26 : 0.42);
      }
      return;
    }

    // ===== ATTACK 3: 滿漢全席・暴風巨碗雨 (EVASIVE GLIDE + ENCIRCLING BOWL FORMATIONS + SHOCKWAVE RINGS!) =====
    if (b.state === 'rice_windup') {
      b.stateTimer -= dt;
      b.pose = 'rice';
      b.liftY = -26;
      b.sx = lerp(b.sx, 0.86, dt * 16);
      b.sy = lerp(b.sy, 1.20, dt * 16);
      if (b.stateTimer <= 0) {
        b.state = 'rice_rain';
        const extra = game.endless ? Math.min(12, game.endlessBossCount * 3) : 0;
        b.riceShotsLeft = (b.phase === 3 ? 28 : (b.phase === 2 ? 22 : 14)) + extra;
        b.riceTimer = 0;
      }
      return;
    }

    if (b.state === 'rice_rain') {
      b.pose = 'rice';
      // Evasively glide away from GPT while tossing rice bowls (NO free stationary punching bag!)
      const awayAng = Math.atan2(b.y - p.y, b.x - p.x) + Math.sin(globalTime * 2.5) * 0.9;
      b.x = clamp(b.x + Math.cos(awayAng) * 165 * dt, ARENA.left + 75, ARENA.right - 75);
      b.y = clamp(b.y + Math.sin(awayAng) * 130 * dt, ARENA.top + 55, ARENA.bottom - 55);
      b.facing = p.x < b.x ? -1 : 1;

      b.riceTimer -= dt;
      if (b.riceTimer <= 0 && b.riceShotsLeft > 0) {
        b.sx = 0.84; b.sy = 1.22; b.liftY = -28;
        b.targetTilt = (b.riceShotsLeft % 2 === 0 ? 1 : -1) * 0.12;

        // In Final Phase, fire an expanding hollow shockwave ring midway through the rice rain!
        if (b.phase === 3 && (b.riceShotsLeft === 20 || b.riceShotsLeft === 10)) {
          spawnBossShockwaveRing(b.x, b.y - 16, 750, 380, 26, '#fde047');
        }

        const burst = b.phase === 3 ? 4 : (b.phase === 2 ? 3 : 2);
        for (let k = 0; k < burst && b.riceShotsLeft > 0; k++) {
          b.riceShotsLeft--;
          let tx, ty;
          if (k === 0) {
            // Direct predictive lead on GPT
            tx = clamp(p.x + p.vx * 0.42, ARENA.left + 65, ARENA.right - 65);
            ty = clamp(p.y + p.vy * 0.42, ARENA.top + 38, ARENA.bottom - 38);
          } else if (k === 1) {
            // Flanking cut-off ring around GPT!
            const ringAng = globalTime * 3.1 + b.riceShotsLeft * 1.1;
            tx = clamp(p.x + Math.cos(ringAng) * 170, ARENA.left + 65, ARENA.right - 65);
            ty = clamp(p.y + Math.sin(ringAng) * 130, ARENA.top + 38, ARENA.bottom - 38);
          } else {
            tx = ARENA.left + 80 + Math.random() * (ARENA.right - ARENA.left - 160);
            ty = ARENA.top + 42 + Math.random() * (ARENA.bottom - ARENA.top - 84);
          }
          const isGiant = (b.riceShotsLeft % 5 === 0);
          game.launchedBowls.push({
            x: b.x + (Math.random() - 0.5) * 34, y: b.y - 165,
            vx: (tx - b.x) * 0.25, vy: -1160, size: isGiant ? 108 : 72,
            rot: 0, vrot: (Math.random() < 0.5 ? -1 : 1) * 7, life: 0.45
          });
          spawnFallingRiceBowl(tx, ty, isGiant);
        }
        b.riceTimer = b.phase === 3 ? 0.14 : (b.phase === 2 ? 0.17 : 0.20);
      }

      if (b.riceShotsLeft <= 0) {
        b.state = 'idle'; b.targetTilt = 0;
        b.aiCooldown = b.phase === 3 ? 0.12 : (b.phase === 2 ? 0.28 : 0.48);
      }
      return;
    }

    // ===== ATTACK 4 (PHASE 2 & 3 SIGNATURE!): 深海絕殺漩渦 (TWIN SPIRAL BULLET-HELL + GRAVITY PULL + TAIL FINISHER!) =====
    if (b.state === 'vortex_windup') {
      b.stateTimer -= dt;
      b.pose = 'idle';
      // Glide swiftly toward arena center to unleash Abyssal Vortex!
      b.x = lerp(b.x, WORLD_W / 2, dt * 6);
      b.y = lerp(b.y, 415, dt * 6);
      b.liftY = -28;
      b.sx = lerp(b.sx, 0.84, dt * 10);
      b.sy = lerp(b.sy, 1.22, dt * 10);
      if (b.stateTimer <= 0) {
        b.state = 'vortex_cast';
        b.stateTimer = b.phase === 3 ? 2.4 : 1.85;
        b.vortexTick = 0;
        b.vortexAngle = 0;
        GameAudio.sfxBossWarn();
        spawnBossShockwaveRing(b.x, b.y - 16, 760, 360, 24, '#818cf8');
      }
      return;
    }

    if (b.state === 'vortex_cast') {
      b.stateTimer -= dt;
      b.pose = 'idle';
      b.liftY = -22 + Math.sin(globalTime * 14) * 6;
      b.targetTilt = Math.sin(globalTime * 10) * 0.14;

      // Gentle abyssal whirlpool suction toward DeepSeek (forces active movement!)
      const pullAng = Math.atan2(b.y - p.y, b.x - p.x);
      const pullStr = b.phase === 3 ? 115 : 85;
      p.x = clamp(p.x + Math.cos(pullAng) * pullStr * dt, ARENA.left, ARENA.right);
      p.y = clamp(p.y + Math.sin(pullAng) * pullStr * 0.82 * dt, ARENA.top, ARENA.bottom);

      // Rotating twin/quad spiral Touhou-style water orb curtain!
      b.vortexTick -= dt;
      if (b.vortexTick <= 0) {
        b.vortexTick = b.phase === 3 ? 0.11 : 0.14;
        b.vortexAngle += b.phase === 3 ? 0.34 : 0.38;
        const arms = b.phase === 3 ? 5 : 4;
        const spd = b.phase === 3 ? 350 : 310;
        for (let a = 0; a < arms; a++) {
          const ang = b.vortexAngle + (Math.PI * 2 * a) / arms;
          game.projectiles.push({
            fromPlayer: false, kind: 'water_orb',
            x: b.x + Math.cos(ang) * 42, y: b.y - 30 + Math.sin(ang) * 28,
            vx: Math.cos(ang) * spd, vy: Math.sin(ang) * (spd * 0.85),
            radius: 12, dmg: 20, life: 3.0
          });
        }
        // Periodically drop a giant rice bowl on GPT's head during Vortex!
        if (Math.random() < (b.phase === 3 ? 0.36 : 0.22)) {
          spawnFallingRiceBowl(clamp(p.x + p.vx * 0.3, ARENA.left + 70, ARENA.right - 70), clamp(p.y + p.vy * 0.3, ARENA.top + 45, ARENA.bottom - 45), false);
        }
      }

      if (b.stateTimer <= 0) {
        // Finisher: instant Whale Tail Tsunami explosion!
        startBossTailWhip(b);
      }
    }
  }

  function startBossVortex(b) {
    b.state = 'vortex_windup';
    b.stateTimer = 0.45;
    addFloatText(b.x, b.y - 168, '深海絕殺漩渦！🌀', '#c084fc', 19, -30);
  }

  function startBossTailWhip(b) {
    b.state = 'tail_windup';
    b.stateTimer = b.phase === 3 ? 0.28 : (b.phase === 2 ? 0.32 : 0.38);
    const rad = b.phase === 3 ? 360 : (b.phase === 2 ? 335 : 300);
    game.groundZones.push({
      type: 'telegraph_circle', x: b.x, y: b.y - 12, r: rad, color: b.phase === 3 ? '#f472b6' : '#38bdf8', life: b.stateTimer, maxLife: b.stateTimer
    });
    addFloatText(b.x, b.y - 168, '鯨尾怒濤斬！🌊', '#7dd3fc', 18, -28);
  }

  function startBossHeadbutt(b, comboCount, windupOverride) {
    const p = game.player;
    b.state = 'headbutt_windup';
    b.stateTimer = windupOverride || (b.phase === 3 ? 0.26 : (b.phase === 2 ? 0.30 : 0.36));
    b.dashComboLeft = comboCount;
    // Predictive lead aiming so walking casually won't dodge it!
    const leadX = clamp(p.x + p.vx * 0.28, ARENA.left + 60, ARENA.right - 60);
    const leadY = clamp(p.y + p.vy * 0.28, ARENA.top + 40, ARENA.bottom - 30);
    b.dashAngle = Math.atan2(leadY - b.y, leadX - b.x);
    b.dashTargetX = clamp(b.x + Math.cos(b.dashAngle) * 680, ARENA.left + 60, ARENA.right - 60);
    b.dashTargetY = clamp(b.y + Math.sin(b.dashAngle) * 520, ARENA.top + 40, ARENA.bottom - 30);

    game.groundZones.push({
      type: 'telegraph_line',
      x1: b.x, y1: b.y - 14, x2: b.dashTargetX, y2: b.dashTargetY - 14,
      width: 136, color: '#f43f5e', life: b.stateTimer, maxLife: b.stateTimer
    });
    if (!windupOverride) addFloatText(b.x, b.y - 168, '預判彗星頭槌💢', '#fda4af', 18, -28);
  }

  function startBossRiceRain(b) {
    b.state = 'rice_windup';
    b.stateTimer = 0.20;
    addFloatText(b.x, b.y - 168, '滿漢全席・暴風巨碗雨！🍚', '#fef08a', 18, -32);
  }

  function spawnFallingRiceBowl(tx, ty, isGiant) {
    const warnDur = isGiant ? 0.62 : 0.48;
    const radius = isGiant ? 142 : 88;
    game.riceBowls.push({
      tx, ty, y: -150, startY: -150, timer: warnDur, maxTimer: warnDur,
      radius, size: isGiant ? 182 : 112, dmg: isGiant ? 38 : 26, isGiant,
      rot: (Math.random() - 0.5) * 0.4, vrot: (Math.random() - 0.5) * 3.6
    });
  }

  function onBossDefeated(b) {
    GameAudio.sfxVictory();
    addShake(14, 0.65);
    game.hitStop = 0.08;
    game.score += Math.round(3500 * game.scoreMult);

    spawnParticles(b.x, b.y - 70, 56, {
      color: ['#38bdf8', '#bae6fd', '#fde047', '#ffffff', '#c084fc'],
      speedMin: 90, speedMax: 360, sizeMin: 5, sizeMax: 12, lifeMin: 0.5, lifeMax: 1.1
    });
    spawnParticles(b.x, b.y - 80, 32, {
      color: ['#ffffff', '#fef9c3'],
      speedMin: 110, speedMax: 290, gravity: 420, vyBias: -140, shape: 'rice', lifeMin: 0.6, lifeMax: 1.2
    });

    el.bossHud.classList.add('hidden');
    el.waveBox.classList.remove('hidden');
    game.boss = null;
    game.riceBowls = [];
    game.launchedBowls = [];
    game.projectiles = game.projectiles.filter(pr => pr.fromPlayer);
    game.enemies.forEach(e => { e.hp = 0; killTarget(e); });
    game.enemies = [];

    if (!game.endless) {
      game.bossDefeated = true;
      if (game.score > records.bestScore) records.bestScore = game.score;
      if (records.bestClearTime === null || game.time < records.bestClearTime) records.bestClearTime = game.time;
      saveRecords();
      setTimeout(() => { if (game && appState === 'playing') openVictoryScreen(); }, 950);
    } else {
      if (game.waveIndex + 1 > records.bestEndlessWave) records.bestEndlessWave = game.waveIndex + 1;
      if (game.score > records.bestScore) records.bestScore = game.score;
      saveRecords();
      game.player.hp = Math.min(game.player.maxHp, game.player.hp + 55);
      showBanner('BOSS DEFEATED!', '獲得 DeepSeek 的飽餐祝福 (+55 HP)', false, 2.2);
      spawnSkillOrb(WORLD_W / 2 - 70, 440, 'orb_tail');
      spawnSkillOrb(WORLD_W / 2 + 70, 440, 'orb_fire');
      GameAudio.startBgm('adventure');
      game.waveClearDelay = 2.0;
    }
  }

  // ==================== WAVE PROGRESSION ====================
  function startWave(idx) {
    game.waveIndex = idx;
    game.waveSpawned = 0;
    game.waveSpawnTimer = 0.6;
    game.bossSpawnedInWave = false;
    game.waveClearDelay = 0;

    if (idx < WAVES.length) {
      const w = WAVES[idx];
      el.hudWave.textContent = `第 ${idx + 1} 波 / 共 ${WAVES.length} 波`;
      el.hudWaveDesc.textContent = w.name;
      showBanner(`WAVE ${idx + 1}`, w.name, !!w.isBossWave, 2.0);
    } else {
      const endlessNum = idx + 1;
      const isBossRound = (endlessNum % 2 === 1); // Wave 7, 9, 11, 13... Boss returns every 2 waves!
      el.hudWave.textContent = `無盡煉獄・第 ${endlessNum} 波`;
      el.hudWaveDesc.textContent = isBossRound ? '狂暴 DeepSeek Ω 攜菁英再臨！' : '深淵骸骨地獄狂潮';
      showBanner(`ENDLESS WAVE ${endlessNum}`, isBossRound ? '狂暴 DeepSeek 再臨！' : '深淵骸骨地獄狂潮', isBossRound, 2.2);
    }
  }

  function updateWaves(dt) {
    if (game.waveClearDelay > 0) {
      game.waveClearDelay -= dt;
      if (game.waveClearDelay <= 0) startWave(game.waveIndex + 1);
      return;
    }

    const isEndless = game.endless || game.waveIndex >= WAVES.length;
    if (!isEndless) {
      const w = WAVES[game.waveIndex];
      if (!w.isBossWave) {
        if (game.waveSpawned < w.totalToSpawn) {
          game.waveSpawnTimer -= dt;
          if (game.waveSpawnTimer <= 0 && game.enemies.length < w.maxAlive) {
            const batch = game.waveIndex >= 2 ? 2 : 1;
            for (let b = 0; b < batch && game.waveSpawned < w.totalToSpawn && game.enemies.length < w.maxAlive; b++) {
              spawnSkeleton(pickEnemyType(w.weights));
              game.waveSpawned++;
            }
            game.waveSpawnTimer = w.spawnInterval / (game.difficulty === 'hard' ? 1.22 : 1.0);
          }
        } else if (game.enemies.length === 0) {
          game.player.hp = Math.min(game.player.maxHp, game.player.hp + 16);
          spawnSkillOrb(WORLD_W / 2, 420);
          addFloatText(game.player.x, game.player.y - 95, '波次突破 +16 HP・掉落強化寶珠！', '#4ade80', 16, -45);
          game.waveClearDelay = 1.45;
        }
      } else {
        if (!game.bossSpawnedInWave) {
          if (game.waveSpawned < w.vanguardCount) {
            game.waveSpawnTimer -= dt;
            if (game.waveSpawnTimer <= 0 && game.enemies.length < w.maxAlive) {
              spawnSkeleton(pickEnemyType(w.weights));
              game.waveSpawned++;
              game.waveSpawnTimer = 0.45;
            }
          } else if (game.enemies.length <= 3) {
            game.bossSpawnedInWave = true;
            spawnBoss();
          }
        }
      }
    } else {
      // Exponentially escalating Endless Hell!
      const endlessNum = game.waveIndex + 1;
      const depth = game.waveIndex - 4;
      const isBossRound = (endlessNum % 2 === 1); // Waves 7, 9, 11...
      const total = Math.round(32 + depth * 12);
      const maxAlive = Math.min(42, 22 + depth * 3);
      const batchSize = Math.min(4, 2 + Math.floor(depth / 3));
      const weights = { swordsman: 0.24, archer: 0.26, mage: 0.26, knight: 0.24 };

      if (isBossRound) {
        if (!game.bossSpawnedInWave) {
          game.bossSpawnedInWave = true;
          spawnBoss();
          // Spawn instant elite escort squad with Endless Boss!
          spawnSkeleton('knight', 382, 210, true);
          spawnSkeleton('mage', 894, 210, true);
        }
      } else {
        if (game.waveSpawned < total) {
          game.waveSpawnTimer -= dt;
          if (game.waveSpawnTimer <= 0 && game.enemies.length < maxAlive) {
            for (let b = 0; b < batchSize && game.waveSpawned < total && game.enemies.length < maxAlive; b++) {
              spawnSkeleton(pickEnemyType(weights));
              game.waveSpawned++;
            }
            game.waveSpawnTimer = Math.max(0.24, 0.72 - depth * 0.05) / (game.difficulty === 'hard' ? 1.2 : 1.0);
          }
        } else if (game.enemies.length === 0) {
          if (endlessNum > records.bestEndlessWave) records.bestEndlessWave = endlessNum;
          if (game.score > records.bestScore) records.bestScore = game.score;
          saveRecords();
          game.player.hp = Math.min(game.player.maxHp, game.player.hp + 18);
          spawnSkillOrb(WORLD_W / 2, 420);
          game.waveClearDelay = 1.25;
        }
      }
    }
  }

  // ==================== MAIN UPDATE LOOP ====================
  function updateGame(dt) {
    if (game.hitStop > 0) { game.hitStop -= dt; return; }

    game.time += dt;
    if (game.shakeTime > 0) { game.shakeTime -= dt; if (game.shakeTime <= 0) game.shakeMag = 0; }
    if (bannerTimer > 0) { bannerTimer -= dt; if (bannerTimer <= 0) el.bannerToast.classList.add('hidden'); }
    if (game.comboTimer > 0) {
      game.comboTimer -= dt;
      if (game.comboTimer <= 0) { game.combo = 0; el.hudCombo.classList.add('hidden'); }
    }

    const p = game.player;
    p.sx = lerp(p.sx, 1.0, Math.min(1, dt * 13));
    p.sy = lerp(p.sy, 1.0, Math.min(1, dt * 13));
    if (p.cdTail > 0) p.cdTail = Math.max(0, p.cdTail - dt);
    if (p.cdDash > 0) p.cdDash = Math.max(0, p.cdDash - dt);
    if (p.cdFire > 0) p.cdFire = Math.max(0, p.cdFire - dt);
    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    if (p.hurtFlash > 0) p.hurtFlash = Math.max(0, p.hurtFlash - dt);
    if (p.hp < p.maxHp && p.hpRegen > 0) p.hp = Math.min(p.maxHp, p.hp + p.hpRegen * dt);

    // Natural blink timer for idle
    p.blinkTimer -= dt;
    if (p.blinkTimer < -0.14) p.blinkTimer = 2.4 + Math.random() * 2.2;

    // 8-way input vector
    let mx = 0, my = 0;
    if (Keybinds.isDown('left')) mx -= 1;
    if (Keybinds.isDown('right')) mx += 1;
    if (Keybinds.isDown('up')) my -= 1;
    if (Keybinds.isDown('down')) my += 1;
    const isMoving = (mx !== 0 || my !== 0);
    if (isMoving) {
      const l = Math.hypot(mx, my);
      mx /= l; my /= l;
      // Update 8-way aimAngle smoothly!
      const targetAng = Math.atan2(my, mx);
      p.aimAngle = p.aimAngle + normAngle(targetAng - p.aimAngle) * Math.min(1, dt * 22);
      if (Math.abs(mx) >= Math.abs(my) * 0.65) {
        p.moveDir = mx > 0 ? 'right' : 'left';
        p.facing = mx > 0 ? 1 : -1;
      } else {
        p.moveDir = my > 0 ? 'down' : 'up';
      }
    }
    const isSprinting = Keybinds.isDown('run');

    // Trigger skills
    if (Keybinds.consumeJustPressed('dash')) castDashImpact(mx, my);
    else if (Keybinds.consumeJustPressed('fire')) castFireBreath();
    else if (Keybinds.consumeJustPressed('tail')) castTailWhip();

    // Player states
    if (p.state === 'dash') {
      p.stateTimer -= dt;
      p.animTime += dt;
      p.x = clamp(p.x + p.dashVx * dt, ARENA.left, ARENA.right);
      p.y = clamp(p.y + p.dashVy * dt, ARENA.top, ARENA.bottom);

      if (Math.random() < 0.72) {
        const frame = getActionFrame(p.animTime / p.stateDuration);
        game.afterimages.push({
          imgKey: 'dragon_dash', frame, x: p.x, y: p.y, facing: p.facing, isBoss: false, life: 0.18, maxLife: 0.18
        });
      }
      if (p.mods.dashFireTrail > 0) {
        p.dashTrailTick -= dt;
        if (p.dashTrailTick <= 0) {
          p.dashTrailTick = 0.06;
          const lv = p.mods.dashFireTrail;
          game.groundZones.push({
            type: 'player_fire_trail', x: p.x, y: p.y - 6, r: 42 + lv * 6,
            dmg: Math.round(15 * (1 + (lv - 1) * 0.4) * p.mods.dashDmg),
            tick: 0.05, life: 2.2 + lv * 0.5, maxLife: 2.2 + lv * 0.5
          });
        }
      }

      const targets = game.boss && !game.boss.dead ? [...game.enemies, game.boss] : game.enemies;
      targets.forEach(t => {
        if (t.dead || p.dashHitIds.has(t.id)) return;
        if (dist(p.x, p.y, t.x, t.y) <= 96 + (t.radius || 28)) {
          p.dashHitIds.add(t.id);
          const roll = rollDamage(52 * p.mods.dashDmg);
          damageTarget(t, roll.amount, { isCrit: roll.isCrit, isDash: true, knockX: p.dashVx * 0.28, knockY: p.dashVy * 0.20 });
          spawnParticles(t.x, t.y - 34, 16, { color: ['#fde047', '#fbbf24', '#ffffff'], speedMin: 100, speedMax: 270 });
          addShake(6, 0.14);
        }
      });

      if (p.stateTimer <= 0) { finishDashImpact(); p.state = 'idle'; p.animTime = 0; }
    } else if (p.state === 'tail') {
      p.stateTimer -= dt;
      p.animTime += dt;
      const stepSpd = p.baseWalkSpeed * 0.58 * p.speedMult;
      p.x = clamp(p.x + mx * stepSpd * dt, ARENA.left, ARENA.right);
      p.y = clamp(p.y + my * stepSpd * 0.85 * dt, ARENA.top, ARENA.bottom);
      if (p.stateTimer <= 0) { p.state = 'idle'; p.animTime = 0; }
    } else if (p.state === 'fire') {
      p.stateTimer -= dt;
      p.animTime += dt;
      const driftSpd = p.baseWalkSpeed * 0.48 * p.speedMult;
      p.x = clamp(p.x + mx * driftSpd * dt, ARENA.left, ARENA.right);
      p.y = clamp(p.y + my * driftSpd * 0.85 * dt, ARENA.top, ARENA.bottom);
      if (p.stateTimer > 0.08) {
        p.fireTickTimer -= dt;
        if (p.fireTickTimer <= 0) {
          p.fireTickTimer = 0.10;
          tickFireBreath();
        }
      }
      if (p.stateTimer <= 0) { p.state = 'idle'; p.animTime = 0; }
    } else {
      if (isMoving) {
        const useRun = isSprinting || p.speedMult >= 1.24;
        const spd = (useRun ? p.baseRunSpeed : p.baseWalkSpeed) * p.speedMult;
        p.vx = mx * spd;
        p.vy = my * spd * 0.86;
        p.x = clamp(p.x + p.vx * dt, ARENA.left, ARENA.right);
        p.y = clamp(p.y + p.vy * dt, ARENA.top, ARENA.bottom);
        p.state = useRun ? 'run' : 'walk';
        p.animTime += dt;
        if (useRun && Math.random() < 0.28) {
          spawnParticles(p.x - mx * 14, p.y - 4, 1, { color: ['#cbd5e1', '#e9d5ff'], speedMin: 15, speedMax: 45, sizeMin: 3, sizeMax: 5, lifeMin: 0.18, lifeMax: 0.32 });
        }
      } else {
        p.vx = 0; p.vy = 0;
        p.state = 'idle';
        p.animTime += dt;
      }
    }

    updateWaves(dt);
    updateBoss(dt);

    // Update Skeletons
    for (let i = game.enemies.length - 1; i >= 0; i--) {
      const e = game.enemies[i];
      if (e.dead) { game.enemies.splice(i, 1); continue; }
      e.bobPhase += dt * (e.type === 'mage' ? 4.5 : 8.5);
      if (e.hitFlash > 0) e.hitFlash -= dt;
      if (e.shieldBreakTimer > 0) {
        e.shieldBreakTimer -= dt;
        if (e.shieldBreakTimer <= 0 && e.type === 'knight') e.shieldUp = true;
      }
      if (e.burnTimer > 0) {
        e.burnTimer -= dt; e.burnTick -= dt;
        if (e.burnTick <= 0) {
          e.burnTick = 0.55;
          damageTarget(e, Math.max(3, Math.round(e.burnDps * 0.55)), { isBurn: true });
          spawnParticles(e.x, e.y - 38, 2, { color: ['#fb923c', '#fde047'], speedMin: 20, speedMax: 60, vyBias: -45 });
          if (e.dead) { game.enemies.splice(i, 1); continue; }
        }
      }
      if (Math.abs(e.kx) > 1 || Math.abs(e.ky) > 1) {
        e.x = clamp(e.x + e.kx * dt, ARENA.left, ARENA.right);
        e.y = clamp(e.y + e.ky * dt, ARENA.top, ARENA.bottom);
        e.kx *= Math.pow(0.015, dt); e.ky *= Math.pow(0.015, dt);
      }

      const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
      e.facing = dx >= 0 ? 1 : -1;

      if (e.type === 'swordsman' || e.type === 'knight') {
        const stopDist = e.type === 'knight' ? 48 : 38;
        if (d > stopDist) { e.x += (dx / d) * e.speed * dt; e.y += (dy / d) * e.speed * 0.85 * dt; }
        if (d <= stopDist + 16) {
          e.atkTimer -= dt;
          if (e.atkTimer <= 0) {
            e.atkTimer = e.atkCd;
            hurtPlayer(e.dmg, e.x, e.y);
            e.kx += (dx / d) * 120; e.ky += (dy / d) * 80;
          }
        }
      } else if (e.type === 'archer') {
        if (e.windup > 0) {
          e.windup -= dt;
          if (e.windup <= 0) {
            const ang = Math.atan2(e.aimY - (e.y - 34), e.aimX - e.x);
            const volley = (e.isElite || game.waveIndex >= 2 || game.difficulty === 'hard') ? [-0.18, 0, 0.18] : [0];
            const arrowSpd = (game.difficulty === 'hard' || e.isElite) ? 560 : 500;
            volley.forEach(off => {
              const a = ang + off;
              game.projectiles.push({
                fromPlayer: false, kind: 'arrow', x: e.x + e.facing * 24, y: e.y - 34,
                vx: Math.cos(a) * arrowSpd, vy: Math.sin(a) * arrowSpd, angle: a, radius: 10, dmg: e.dmg, life: 2.2
              });
            });
            e.atkTimer = e.atkCd;
          }
        } else {
          if (d > 380) { e.x += (dx / d) * e.speed * dt; e.y += (dy / d) * e.speed * 0.85 * dt; }
          else if (d < 220) { e.x -= (dx / d) * e.speed * 0.72 * dt; e.y -= (dy / d) * e.speed * 0.65 * dt; }
          e.atkTimer -= dt;
          if (e.atkTimer <= 0 && d < 560) { e.windup = 0.36; e.aimX = p.x + p.vx * 0.18; e.aimY = p.y - 24 + p.vy * 0.18; }
        }
      } else if (e.type === 'mage') {
        if (e.windup > 0) {
          e.windup -= dt;
          if (e.windup <= 0) {
            const baseAng = Math.atan2((p.y - 24) - (e.y - 40), p.x - e.x);
            const spread = (e.isElite || game.endless)
              ? [-0.42, -0.21, 0, 0.21, 0.42]
              : (game.difficulty === 'hard' ? [-0.28, -0.09, 0.09, 0.28] : [-0.22, 0, 0.22]);
            const orbSpd = (e.isElite || game.difficulty === 'hard') ? 365 : 325;
            spread.forEach(off => {
              const a = baseAng + off;
              game.projectiles.push({
                fromPlayer: false, kind: 'mage_orb', x: e.x + e.facing * 22, y: e.y - 40,
                vx: Math.cos(a) * orbSpd, vy: Math.sin(a) * orbSpd, radius: 13, dmg: e.dmg, life: 2.8
              });
            });
            e.atkTimer = e.atkCd;
          }
        } else {
          if (d > 370) { e.x += (dx / d) * e.speed * dt; e.y += (dy / d) * e.speed * 0.85 * dt; }
          else if (d < 210) { e.x -= (dx / d) * e.speed * 0.65 * dt; e.y -= (dy / d) * e.speed * 0.6 * dt; }
          e.atkTimer -= dt;
          if (e.atkTimer <= 0 && d < 580) {
            e.windup = 0.40;
            spawnParticles(e.x + e.facing * 20, e.y - 42, 6, { color: ['#c084fc', '#e879f9'], speedMin: 15, speedMax: 55 });
          }
        }
      }

      for (let j = i - 1; j >= 0; j--) {
        const o = game.enemies[j];
        const sx = e.x - o.x, sy = e.y - o.y, sd = Math.hypot(sx, sy), minSep = (e.radius + o.radius) * 0.88;
        if (sd > 0.1 && sd < minSep) {
          const push = (minSep - sd) * 3.0 * dt;
          e.x += (sx / sd) * push; e.y += (sy / sd) * push;
          o.x -= (sx / sd) * push; o.y -= (sy / sd) * push;
        }
      }
      e.x = clamp(e.x, ARENA.left, ARENA.right);
      e.y = clamp(e.y, ARENA.top, ARENA.bottom);
    }

    // Update Launched Rice Bowls (flying UP off top of screen from DeepSeek's hands!)
    for (let i = game.launchedBowls.length - 1; i >= 0; i--) {
      const lb = game.launchedBowls[i];
      lb.life -= dt;
      lb.x += lb.vx * dt;
      lb.y += lb.vy * dt;
      lb.rot += lb.vrot * dt;
      if (lb.life <= 0 || lb.y < -160) game.launchedBowls.splice(i, 1);
    }

    // Update Falling Rice Bowls (plummeting DOWN from top of screen!)
    for (let i = game.riceBowls.length - 1; i >= 0; i--) {
      const rb = game.riceBowls[i];
      rb.timer -= dt;
      const prog = 1 - Math.max(0, rb.timer / rb.maxTimer);
      rb.y = rb.startY + (rb.ty - rb.startY) * (prog * prog * prog);
      rb.rot += rb.vrot * dt;

      if (rb.timer <= 0) {
        GameAudio.sfxRiceBowlImpact();
        addShake(rb.isGiant ? 10 : 5, rb.isGiant ? 0.24 : 0.12);
        spawnParticles(rb.tx, rb.ty - 12, rb.isGiant ? 28 : 16, {
          color: ['#ffffff', '#fef9c3', '#f8fafc'],
          speedMin: 70, speedMax: rb.isGiant ? 260 : 190, gravity: 480, vyBias: -140,
          sizeMin: 4, sizeMax: 8, shape: 'rice', lifeMin: 0.45, lifeMax: 0.9
        });
        spawnParticles(rb.tx, rb.ty - 14, 10, {
          color: ['#1e3a8a', '#38bdf8', '#e2e8f0'],
          speedMin: 80, speedMax: 220, gravity: 420, vyBias: -100, shape: 'shard'
        });
        spawnParticles(rb.tx, rb.ty - 20, 8, {
          color: ['rgba(255,255,255,0.65)', 'rgba(226,232,240,0.55)'],
          speedMin: 15, speedMax: 55, vyBias: -65, sizeMin: 10, sizeMax: 20, lifeMin: 0.45, lifeMax: 0.85
        });
        game.groundZones.push({
          type: 'ring_vfx', x: rb.tx, y: rb.ty, r: 12, maxR: rb.radius * 1.12,
          color: rb.isGiant ? '#fde047' : '#bae6fd', life: 0.3, maxLife: 0.3
        });
        if (Math.hypot(p.x - rb.tx, (p.y - rb.ty) * 1.2) <= rb.radius) {
          hurtPlayer(rb.dmg, rb.tx, rb.ty);
        }
        game.riceBowls.splice(i, 1);
      }
    }

    // Update Projectiles
    for (let i = game.projectiles.length - 1; i >= 0; i--) {
      const pr = game.projectiles[i];
      pr.life -= dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      if (pr.life <= 0 || pr.x < -60 || pr.x > WORLD_W + 60 || pr.y < -60 || pr.y > WORLD_H + 60) {
        game.projectiles.splice(i, 1);
        continue;
      }
      if (pr.fromPlayer) {
        const targets = game.boss && !game.boss.dead ? [...game.enemies, game.boss] : game.enemies;
        targets.forEach(t => {
          if (t.dead || pr.hitIds.has(t.id)) return;
          if (dist(pr.x, pr.y, t.x, t.y - 24) <= pr.radius + (t.radius || 28)) {
            pr.hitIds.add(t.id);
            const roll = rollDamage(pr.dmg);
            damageTarget(t, roll.amount, { isCrit: roll.isCrit, knockX: Math.cos(pr.angle || 0) * 90, knockY: Math.sin(pr.angle || 0) * 65 });
            spawnParticles(t.x, t.y - 28, 7, { color: ['#e879f9', '#c084fc', '#ffffff'], speedMin: 50, speedMax: 160 });
          }
        });
      } else {
        if (dist(pr.x, pr.y, p.x, p.y - 30) <= pr.radius + 20) {
          hurtPlayer(pr.dmg, pr.x, pr.y);
          game.projectiles.splice(i, 1);
        }
      }
    }

    // Update Ground Zones (including DeepSeek's Expanding Hollow Tsunami Shockwave Rings!)
    for (let i = game.groundZones.length - 1; i >= 0; i--) {
      const z = game.groundZones[i];
      z.life -= dt;
      if (z.life <= 0) { game.groundZones.splice(i, 1); continue; }
      if (z.type === 'boss_shockwave_ring') {
        z.r += z.speed * dt;
        if (!z.hitPlayer) {
          const d = Math.hypot(p.x - z.x, (p.y - z.y) * 1.15);
          if (Math.abs(d - z.r) <= 22) {
            z.hitPlayer = true;
            hurtPlayer(z.dmg, z.x, z.y);
          }
        }
        if (z.r >= z.maxR) game.groundZones.splice(i, 1);
      } else if (z.type === 'player_fire_trail') {
        z.tick -= dt;
        if (Math.random() < 0.3) spawnParticles(z.x, z.y, 1, { color: ['#f97316', '#fde047'], speedMin: 15, speedMax: 50, vyBias: -45, sizeMin: 3, sizeMax: 6 });
        if (z.tick <= 0) {
          z.tick = 0.36;
          const targets = game.boss && !game.boss.dead ? [...game.enemies, game.boss] : game.enemies;
          targets.forEach(t => {
            if (!t.dead && dist(z.x, z.y, t.x, t.y) <= z.r + (t.radius || 26)) damageTarget(t, z.dmg, { isBurn: true });
          });
        }
      }
    }

    // Update Pickups (XP Gems, Healing Hearts & Skill Upgrade Orbs!)
    for (let i = game.pickups.length - 1; i >= 0; i--) {
      const pk = game.pickups[i];
      pk.age = (pk.age || 0) + dt;
      pk.bob += dt * 5;
      pk.x += pk.vx * dt;
      pk.y += pk.vy * dt;
      pk.vx *= Math.pow(0.03, dt);
      pk.vy *= Math.pow(0.03, dt);
      pk.x = clamp(pk.x, ARENA.left + 14, ARENA.right - 14);
      pk.y = clamp(pk.y, ARENA.top + 8, ARENA.bottom - 8);

      const isOrb = pk.type.startsWith('orb_');
      const d = dist(pk.x, pk.y, p.x, p.y - 16);
      const pullRadius = isOrb ? Math.max(135, p.pickupRadius * 1.15) : p.pickupRadius;
      if (d <= pullRadius && pk.age > 0.22) {
        const pull = 420 + (1 - d / pullRadius) * 280;
        pk.x += ((p.x - pk.x) / (d || 1)) * pull * dt;
        pk.y += (((p.y - 16) - pk.y) / (d || 1)) * pull * dt;
      }
      if (d <= 30 && pk.age > 0.16) {
        if (pk.type === 'xp') {
          p.xp += Math.round(pk.val * p.xpMult);
          game.score += Math.round(15 * game.scoreMult);
          GameAudio.sfxXp(game.combo);
          while (p.xp >= p.xpToNext) {
            p.xp -= p.xpToNext;
            p.xpToNext = Math.round(45 + (p.level + 1) * 22 + Math.pow(p.level + 1, 1.35) * 7);
            applyAutoLevelUp();
          }
        } else if (pk.type === 'heal') {
          p.hp = Math.min(p.maxHp, p.hp + pk.val);
          addFloatText(p.x, p.y - 84, `+${pk.val} HP`, '#4ade80', 18, -55);
          GameAudio.sfxXp(12);
        } else if (isOrb) {
          applySkillOrbPickup(pk.type);
        }
        game.pickups.splice(i, 1);
      }
    }

    // Update Particles, Afterimages & Floating Texts
    for (let i = game.particles.length - 1; i >= 0; i--) {
      const pt = game.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) { game.particles.splice(i, 1); continue; }
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.rot += pt.vrot * dt;
    }
    for (let i = game.afterimages.length - 1; i >= 0; i--) {
      game.afterimages[i].life -= dt;
      if (game.afterimages[i].life <= 0) game.afterimages.splice(i, 1);
    }
    for (let i = game.floatTexts.length - 1; i >= 0; i--) {
      const ft = game.floatTexts[i];
      ft.life -= dt;
      ft.y += ft.vy * dt;
      ft.vy *= Math.pow(0.18, dt);
      if (ft.life <= 0) game.floatTexts.splice(i, 1);
    }

    updateHudUI();
  }

  // Non-linear snappy action keyframe curve (fast anticipation -> punchy impact hold -> clean recovery)
  function getActionFrame(t) {
    const p = clamp(t, 0, 0.999);
    if (p < 0.12) return 0;
    if (p < 0.26) return 1;
    if (p < 0.46) return 2;
    if (p < 0.72) return 3; // Hold punchy peak frame!
    if (p < 0.87) return 4;
    return 5;
  }

  // ==================== RENDERING ====================
  function renderScene() {
    const imgs = GameAssets.images;
    ctx.save();

    if (game && game.shakeTime > 0 && appState === 'playing') {
      ctx.translate((Math.random() - 0.5) * 2 * game.shakeMag, (Math.random() - 0.5) * 2 * game.shakeMag);
    }

    // 1. Dungeon Background
    if (imgs.dungeon_bg) ctx.drawImage(imgs.dungeon_bg, 0, 0, WORLD_W, WORLD_H);
    else { ctx.fillStyle = '#151926'; ctx.fillRect(0, 0, WORLD_W, WORLD_H); }

    // 2. Dynamic Torchlight & Center Rune Glow
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    TORCHES.forEach((t, idx) => {
      const flick = 0.85 + Math.sin(globalTime * 11 + idx * 2.1) * 0.1 + Math.sin(globalTime * 23 + idx) * 0.05;
      const g = ctx.createRadialGradient(t.x, t.y + 18, 6, t.x, t.y + 42, 165 * flick);
      g.addColorStop(0, 'rgba(255, 196, 95, 0.34)');
      g.addColorStop(0.45, 'rgba(249, 115, 22, 0.14)');
      g.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(t.x, t.y + 42, 165 * flick, 0, Math.PI * 2);
      ctx.fill();
    });

    const runePulse = 0.09 + Math.sin(globalTime * 2.2) * 0.04;
    const rg = ctx.createRadialGradient(WORLD_W / 2, 415, 15, WORLD_W / 2, 415, 155);
    rg.addColorStop(0, (game && game.boss) ? `rgba(56, 189, 248, ${runePulse * 1.9})` : `rgba(168, 85, 247, ${runePulse})`);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.ellipse(WORLD_W / 2, 415, 165, 118, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (!game) { renderDustMotes(); ctx.restore(); return; }

    // 3. Player Tactical Skill Range Indicators (drawn cleanly on dungeon floor!)
    renderPlayerSkillRanges();

    // 4. Ground Zones & Telegraphs
    renderGroundZones();

    // 5. Rice Bowl Floor Target Telegraphs
    game.riceBowls.forEach(rb => {
      const prog = 1 - Math.max(0, rb.timer / rb.maxTimer);
      ctx.save();
      ctx.translate(rb.tx, rb.ty);
      ctx.scale(1, 0.72);
      ctx.strokeStyle = rb.isGiant ? 'rgba(253, 224, 71, 0.95)' : 'rgba(244, 63, 94, 0.92)';
      ctx.lineWidth = rb.isGiant ? 4 : 3;
      ctx.fillStyle = rb.isGiant ? 'rgba(245, 158, 11, 0.20)' : 'rgba(244, 63, 94, 0.18)';
      ctx.beginPath(); ctx.arc(0, 0, rb.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = rb.isGiant ? 'rgba(251, 191, 36, 0.36)' : 'rgba(244, 63, 94, 0.34)';
      ctx.beginPath(); ctx.arc(0, 0, rb.radius * prog, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgba(0, 0, 0, ${0.15 + prog * 0.45})`;
      ctx.beginPath(); ctx.arc(0, 0, rb.radius * (0.25 + prog * 0.55), 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });

    // 6. Afterimages
    game.afterimages.forEach(ai => {
      const alpha = Math.max(0, ai.life / ai.maxLife) * 0.48;
      ctx.save();
      ctx.globalAlpha = alpha;
      if (ai.isBoss) {
        const img = imgs[ai.imgKey];
        if (img) {
          ctx.translate(ai.x, ai.y - ai.size * 0.46);
          ctx.rotate(ai.tilt || 0);
          if (ai.facing === 1) ctx.scale(-1, 1);
          ctx.drawImage(img, -ai.size / 2, -ai.size / 2, ai.size, ai.size);
        }
      } else {
        const sheet = imgs[ai.imgKey];
        if (sheet) {
          const fw = GameAssets.DRAGON_FRAME_W, fh = GameAssets.DRAGON_FRAME_H;
          const drawH = 148, drawW = drawH * (fw / fh);
          ctx.translate(ai.x, ai.y);
          ctx.scale(ai.facing, 1);
          ctx.drawImage(sheet, ai.frame * fw, 0, fw, fh, -drawW / 2, -drawH + 8, drawW, drawH);
        }
      }
      ctx.restore();
    });

    // 7. Y-Sorted 2.5D Render List
    const renderables = [];
    game.pickups.forEach(pk => renderables.push({ y: pk.y, draw: () => drawPickup(pk) }));
    game.enemies.forEach(e => renderables.push({ y: e.y, draw: () => drawSkeleton(e) }));
    renderables.push({ y: game.player.y, draw: () => drawPlayer(game.player) });
    if (game.boss && !game.boss.dead) {
      renderables.push({ y: game.boss.y, draw: () => drawBoss(game.boss) });
    }
    renderables.sort((a, b) => a.y - b.y);
    renderables.forEach(r => r.draw());

    // 8. Projectiles & Aerial Rice Bowls (both launched upward & falling downward!)
    renderProjectiles();
    renderAerialRiceBowls();

    // 9. Particles, Dust Motes & Floating Texts
    renderParticles();
    renderDustMotes();
    renderFloatTexts();

    ctx.restore();
  }

  // ==================== SKILL RANGE VISUALIZATION ====================
  function renderPlayerSkillRanges() {
    const p = game.player;
    const ang = p.aimAngle;
    const ox = p.x;
    const oy = p.y - 6;

    // 1. Always show crisp glowing 8-way aim direction chevron around GPT's feet
    ctx.save();
    const chevDist = 42;
    const cx = ox + Math.cos(ang) * chevDist;
    const cy = oy + Math.sin(ang) * chevDist * 0.78;
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.fillStyle = 'rgba(233, 213, 255, 0.85)';
    ctx.shadowColor = '#c084fc';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(9, 0);
    ctx.lineTo(-5, -6);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    if (!showRanges && !hoveredSkill) return;

    const showTail = hoveredSkill === 'tail' || (showRanges && !hoveredSkill);
    const showDash = hoveredSkill === 'dash' || (showRanges && !hoveredSkill);
    const showFire = hoveredSkill === 'fire' || (showRanges && !hoveredSkill);

    // 2. Purple Tail Whip melee arc range
    if (showTail) {
      const r = getTailRange();
      const half = getTailHalfAngle();
      const strong = hoveredSkill === 'tail';
      const ready = p.cdTail <= 0.04;
      ctx.save();
      ctx.translate(ox, oy);
      ctx.strokeStyle = strong ? 'rgba(232, 121, 249, 0.85)' : (ready ? 'rgba(216, 180, 254, 0.34)' : 'rgba(148, 163, 184, 0.16)');
      ctx.fillStyle = strong ? 'rgba(192, 132, 252, 0.16)' : (ready ? 'rgba(192, 132, 252, 0.05)' : 'rgba(0,0,0,0)');
      ctx.lineWidth = strong ? 2.5 : 1.5;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r, ang - half, ang + half);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 3. Orange Fire Breath cone range
    if (showFire) {
      const r = getFireRange();
      const half = getFireHalfAngle();
      const strong = hoveredSkill === 'fire';
      const ready = p.cdFire <= 0.04;
      ctx.save();
      ctx.translate(ox, oy);
      ctx.strokeStyle = strong ? 'rgba(251, 146, 60, 0.90)' : (ready ? 'rgba(251, 146, 60, 0.30)' : 'rgba(148, 163, 184, 0.14)');
      ctx.fillStyle = strong ? 'rgba(249, 115, 22, 0.15)' : (ready ? 'rgba(249, 115, 22, 0.04)' : 'rgba(0,0,0,0)');
      ctx.lineWidth = strong ? 2.5 : 1.4;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r, ang - half, ang + half);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 4. Gold Dash Impact travel distance & landing marker
    if (showDash) {
      const dLen = getDashDistance();
      const ex = clamp(ox + Math.cos(ang) * dLen, ARENA.left, ARENA.right);
      const ey = clamp(oy + Math.sin(ang) * dLen * 0.89, ARENA.top, ARENA.bottom);
      const strong = hoveredSkill === 'dash';
      const ready = p.cdDash <= 0.04;
      ctx.save();
      ctx.strokeStyle = strong ? 'rgba(253, 224, 71, 0.92)' : (ready ? 'rgba(251, 191, 36, 0.36)' : 'rgba(148, 163, 184, 0.16)');
      ctx.lineWidth = strong ? 3 : 1.6;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.setLineDash([]);
      // Gold landing diamond marker!
      ctx.fillStyle = strong ? 'rgba(253, 224, 71, 0.85)' : (ready ? 'rgba(251, 191, 36, 0.45)' : 'rgba(148, 163, 184, 0.25)');
      ctx.beginPath();
      ctx.moveTo(ex, ey - 7);
      ctx.lineTo(ex + 7, ey);
      ctx.lineTo(ex, ey + 7);
      ctx.lineTo(ex - 7, ey);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  function renderGroundZones() {
    game.groundZones.forEach(z => {
      const ratio = Math.max(0, z.life / z.maxLife);
      ctx.save();
      if (z.type === 'boss_shockwave_ring') {
        // High-visibility expanding hollow tsunami ring (player must dash through rim!)
        ctx.translate(z.x, z.y);
        ctx.scale(1, 0.76);
        ctx.globalAlpha = Math.min(1, ratio * 2.2);
        ctx.shadowColor = z.color;
        ctx.shadowBlur = 18;
        ctx.strokeStyle = z.color;
        ctx.lineWidth = 14;
        ctx.beginPath(); ctx.arc(0, 0, z.r, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(0, 0, z.r, 0, Math.PI * 2); ctx.stroke();
      } else if (z.type === 'ring_vfx') {
        const curR = z.r + (z.maxR - z.r) * (1 - ratio);
        ctx.translate(z.x, z.y);
        ctx.scale(1, 0.72);
        ctx.strokeStyle = z.color;
        ctx.globalAlpha = ratio * 0.9;
        ctx.lineWidth = 4 * ratio + 1.5;
        ctx.beginPath(); ctx.arc(0, 0, curR, 0, Math.PI * 2); ctx.stroke();
      } else if (z.type === 'tail_arc') {
        ctx.translate(z.x, z.y);
        ctx.globalAlpha = ratio * 0.9;
        const grad = ctx.createRadialGradient(0, 0, z.r * 0.3, 0, 0, z.r);
        grad.addColorStop(0, 'rgba(192, 132, 252, 0.04)');
        grad.addColorStop(0.7, 'rgba(216, 180, 254, 0.42)');
        grad.addColorStop(1, 'rgba(232, 121, 249, 0.95)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, z.r, z.angle - z.halfAngle, z.angle + z.halfAngle);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#f5d0fe';
        ctx.lineWidth = 10 * ratio + 2;
        ctx.beginPath();
        ctx.arc(0, 0, z.r * 0.94, z.angle - z.halfAngle, z.angle + z.halfAngle);
        ctx.stroke();
      } else if (z.type === 'player_dash_lane') {
        ctx.globalAlpha = ratio * 0.65;
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 28 * ratio + 6;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(z.x1, z.y1); ctx.lineTo(z.x2, z.y2); ctx.stroke();
      } else if (z.type === 'player_fire_cone') {
        ctx.translate(z.x, z.y);
        ctx.globalAlpha = ratio * 0.45;
        const grad = ctx.createRadialGradient(0, 0, 12, 0, 0, z.r);
        grad.addColorStop(0, 'rgba(254, 240, 138, 0.75)');
        grad.addColorStop(0.55, 'rgba(249, 115, 22, 0.5)');
        grad.addColorStop(1, 'rgba(239, 68, 68, 0.08)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, z.r, z.angle - z.halfAngle, z.angle + z.halfAngle);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#fb923c';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (z.type === 'boss_tail_wave') {
        const prog = 1 - ratio;
        ctx.translate(z.x, z.y);
        ctx.scale(1, 0.76);
        ctx.globalAlpha = ratio * 0.95;
        // Layered glowing Whale-Tail Water Crescent + Expanding Shockwave Ring!
        const curR = z.r * (0.42 + prog * 0.64);
        const g = ctx.createRadialGradient(0, 0, curR * 0.3, 0, 0, curR);
        g.addColorStop(0, 'rgba(56, 189, 248, 0.04)');
        g.addColorStop(0.7, 'rgba(56, 189, 248, 0.55)');
        g.addColorStop(1, 'rgba(224, 242, 254, 0.95)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(0, 0, curR, 0, Math.PI * 2); ctx.fill();
        // Sweeping luminous water blade arc!
        const sweepStart = (z.angle || 0) - 1.5 + prog * 3.8;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 14 * ratio + 3;
        ctx.beginPath(); ctx.arc(0, 0, curR * 0.94, sweepStart, sweepStart + 2.4); ctx.stroke();
      } else if (z.type === 'player_fire_trail') {
        ctx.translate(z.x, z.y);
        ctx.scale(1, 0.68);
        const alpha = Math.min(1, ratio * 2.2) * 0.55;
        const g = ctx.createRadialGradient(0, 0, 4, 0, 0, z.r);
        g.addColorStop(0, `rgba(253, 224, 71, ${alpha})`);
        g.addColorStop(0.55, `rgba(249, 115, 22, ${alpha * 0.85})`);
        g.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(0, 0, z.r, 0, Math.PI * 2); ctx.fill();
      } else if (z.type === 'telegraph_circle') {
        const prog = 1 - ratio;
        ctx.translate(z.x, z.y);
        ctx.scale(1, 0.76);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.95)';
        ctx.lineWidth = 3.5;
        ctx.fillStyle = 'rgba(14, 165, 233, 0.16)';
        ctx.beginPath(); ctx.arc(0, 0, z.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
        ctx.beginPath(); ctx.arc(0, 0, z.r * prog, 0, Math.PI * 2); ctx.fill();
      } else if (z.type === 'telegraph_line') {
        const prog = 1 - ratio;
        const ang = Math.atan2(z.y2 - z.y1, z.x2 - z.x1);
        const len = Math.hypot(z.x2 - z.x1, z.y2 - z.y1);
        ctx.translate(z.x1, z.y1);
        ctx.rotate(ang);
        ctx.fillStyle = 'rgba(244, 63, 94, 0.18)';
        ctx.strokeStyle = 'rgba(251, 113, 133, 0.9)';
        ctx.lineWidth = 2.5;
        ctx.fillRect(0, -z.width / 2, len, z.width);
        ctx.strokeRect(0, -z.width / 2, len, z.width);
        ctx.fillStyle = 'rgba(244, 63, 94, 0.34)';
        ctx.fillRect(0, -z.width / 2, len * prog, z.width);
      }
      ctx.restore();
    });
  }

  function drawShadow(x, y, rx, ry, alpha = 0.42) {
    ctx.save();
    ctx.fillStyle = `rgba(5, 8, 18, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ==================== GPT RENDERING (ZERO-DRIFT, 8-WAY MOTION & NATURAL BLINK) ====================
  function drawPlayer(p) {
    const imgs = GameAssets.images;
    const isMovingDownOnly = (p.state === 'walk' || p.state === 'run') && p.moveDir === 'down';
    const isMovingUpOnly = (p.state === 'walk' || p.state === 'run') && p.moveDir === 'up';

    let sheet = imgs.dragon_idle;
    let frame = 0;
    let extraBobY = 0;
    let tilt = 0;
    let breathSX = 1;
    let breathSY = 1;

    if (p.state === 'idle') {
      sheet = imgs.dragon_idle;
      // Natural slow breathing + occasional cute blink (frame 3)!
      if (p.blinkTimer <= 0) {
        frame = 3;
      } else {
        const openCycle = [0, 1, 2, 4, 5];
        frame = openCycle[Math.floor(p.animTime * 4.5) % openCycle.length];
      }
      breathSY = 1 + Math.sin(globalTime * 2.8) * 0.018;
      breathSX = 1 - Math.sin(globalTime * 2.8) * 0.01;
    } else if (isMovingDownOnly) {
      // Moving DOWN toward camera: adorable front-facing bouncy stride!
      sheet = imgs.dragon_idle;
      frame = p.blinkTimer <= 0 ? 3 : (Math.floor(p.animTime * 7) % 2 === 0 ? 1 : 4);
      const strideFreq = p.state === 'run' ? 14 : 10;
      extraBobY = -Math.abs(Math.sin(p.animTime * strideFreq)) * (p.state === 'run' ? 8 : 5);
      tilt = Math.sin(p.animTime * strideFreq) * (p.state === 'run' ? 0.07 : 0.045);
    } else if (p.state === 'walk') {
      sheet = imgs.dragon_walk;
      frame = Math.floor(p.animTime * 10.5) % 6;
      tilt = isMovingUpOnly ? (-p.facing * 0.04) : (p.facing * 0.025);
    } else if (p.state === 'run') {
      sheet = imgs.dragon_run;
      frame = Math.floor(p.animTime * 14.5) % 6;
      tilt = isMovingUpOnly ? (-p.facing * 0.06) : (p.facing * 0.055);
    } else if (p.state === 'tail') {
      sheet = imgs.dragon_tail;
      frame = getActionFrame(p.animTime / Math.max(0.01, p.stateDuration));
    } else if (p.state === 'dash') {
      sheet = imgs.dragon_dash;
      frame = getActionFrame(p.animTime / Math.max(0.01, p.stateDuration));
    } else if (p.state === 'fire') {
      sheet = imgs.dragon_fire;
      frame = getActionFrame(p.animTime / Math.max(0.01, p.stateDuration));
    }

    if (!sheet) return;

    drawShadow(p.x, p.y - 2, 34, 13, 0.48);

    // Subtle lavender aura under GPT
    ctx.save();
    const ag = ctx.createRadialGradient(p.x, p.y - 6, 4, p.x, p.y - 6, 42);
    ag.addColorStop(0, 'rgba(192, 132, 252, 0.24)');
    ag.addColorStop(1, 'rgba(192, 132, 252, 0)');
    ctx.fillStyle = ag;
    ctx.beginPath(); ctx.ellipse(p.x, p.y - 6, 42, 18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.save();
    if (p.invulnTimer > 0 && p.state !== 'dash' && Math.floor(p.invulnTimer * 20) % 2 === 0) {
      ctx.globalAlpha = 0.55;
    }
    const fw = GameAssets.DRAGON_FRAME_W;
    const fh = GameAssets.DRAGON_FRAME_H;
    const drawH = 148;
    const drawW = drawH * (fw / fh);
    const footOffset = drawH * ((fh - GameAssets.DRAGON_FOOT_Y) / fh);

    ctx.translate(p.x, p.y + extraBobY);
    ctx.rotate(tilt);
    const flipX = (sheet !== imgs.dragon_idle && p.facing === -1) ? -1 : 1;
    ctx.scale(flipX * p.sx * breathSX, p.sy * breathSY);
    if (p.hurtFlash > 0) ctx.filter = 'brightness(1.85) saturate(1.4)';

    // Exact center-locked anchor (x=160 in 320px cell -> -drawW/2) across ALL 6 sheets = ZERO DRIFT!
    ctx.drawImage(sheet, frame * fw, 0, fw, fh, -drawW / 2, -drawH + footOffset, drawW, drawH);
    ctx.restore();
  }

  function drawSkeleton(e) {
    const imgs = GameAssets.images;
    const img = imgs['skel_' + e.type];
    drawShadow(e.x, e.y - 2, e.radius * 1.15, e.radius * 0.42, 0.45);

    if (e.type === 'archer' && e.windup > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 6]);
      ctx.beginPath(); ctx.moveTo(e.x + e.facing * 20, e.y - 36); ctx.lineTo(e.aimX, e.aimY); ctx.stroke();
      ctx.restore();
    }
    if (e.type === 'knight' && e.shieldUp) {
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(e.x + e.facing * 22, e.y - 44, 34, e.facing === 1 ? -1.1 : Math.PI - 1.1, e.facing === 1 ? 1.1 : Math.PI + 1.1);
      ctx.stroke();
      ctx.restore();
    }

    if (e.isElite) {
      // Menacing crimson flame aura under Crimson Elite Champions!
      ctx.save();
      const eg = ctx.createRadialGradient(e.x, e.y - 10, 6, e.x, e.y - 10, 56);
      eg.addColorStop(0, 'rgba(244, 63, 94, 0.45)');
      eg.addColorStop(1, 'rgba(244, 63, 94, 0)');
      ctx.fillStyle = eg;
      ctx.beginPath(); ctx.ellipse(e.x, e.y - 8, 56, 22, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    ctx.save();
    const bobY = e.type === 'mage' ? Math.sin(e.bobPhase) * 6 - 8 : -Math.abs(Math.sin(e.bobPhase)) * 5;
    const tilt = e.type === 'mage' ? Math.sin(e.bobPhase * 0.7) * 0.05 : Math.sin(e.bobPhase) * 0.06;
    ctx.translate(e.x, e.y + bobY);
    ctx.rotate(tilt);
    if (e.facing === -1) ctx.scale(-1, 1);
    if (e.hitFlash > 0) ctx.filter = 'brightness(2.5) contrast(1.1)';
    else if (e.burnTimer > 0) ctx.filter = 'sepia(0.35) saturate(2.1) hue-rotate(-18deg)';
    else if (e.isElite) { ctx.shadowColor = '#f43f5e'; ctx.shadowBlur = 14; }
    if (img) ctx.drawImage(img, -e.drawSize / 2, -e.drawSize + 6, e.drawSize, e.drawSize);
    ctx.restore();

    if (e.hp < e.maxHp || e.isElite) {
      const bw = e.isElite ? 74 : (e.type === 'knight' ? 62 : 44);
      const bx = e.x - bw / 2, by = e.y - e.drawSize - 4;
      ctx.fillStyle = 'rgba(10, 14, 26, 0.85)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, 7);
      ctx.fillStyle = e.isElite ? '#fb7185' : (e.type === 'knight' ? '#f59e0b' : '#f43f5e');
      ctx.fillRect(bx, by, bw * Math.max(0, e.hp / e.maxHp), 5);
    }
  }

  // ==================== DEEPSEEK RENDERING (ELASTIC SQUASH-STRETCH + HYDRO CONE) ====================
  function drawBoss(b) {
    const imgs = GameAssets.images;
    const imgKey = b.pose === 'headbutt' ? 'boss_headbutt' : (b.pose === 'rice' ? 'boss_rice' : 'boss_idle');
    const img = imgs[imgKey] || imgs.boss_idle;

    drawShadow(b.x, b.y - 2, 60, 20, 0.50);

    // Animated rotating ocean magic ring under DeepSeek!
    ctx.save();
    ctx.translate(b.x, b.y - 6);
    ctx.scale(1, 0.44);
    ctx.rotate(globalTime * (b.phase === 2 ? 1.8 : 0.9));
    ctx.strokeStyle = b.phase === 2 ? 'rgba(244, 114, 182, 0.48)' : 'rgba(56, 189, 248, 0.42)';
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 10]);
    ctx.beginPath(); ctx.arc(0, 0, 74, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();

    ctx.save();
    const bob = Math.sin(b.bobPhase) * 5;
    const breathSX = 1 - Math.sin(b.bobPhase) * 0.025;
    const breathSY = 1 + Math.sin(b.bobPhase) * 0.028;
    const jiggleX = b.hitJiggle > 0 ? Math.sin(globalTime * 90) * 6 * (b.hitJiggle / 0.16) : 0;
    const sz = b.pose === 'headbutt' ? b.drawSize * 1.06 : b.drawSize;

    // Anchor at feet so squash-and-stretch bounces cleanly off the floor!
    ctx.translate(b.x + jiggleX, b.y + b.liftY + bob);
    ctx.rotate(b.tilt);
    const flipX = (b.facing === 1) ? -1 : 1;
    ctx.scale(flipX * b.sx * breathSX, b.sy * breathSY);

    if (b.hitFlash > 0) ctx.filter = 'brightness(2.2) saturate(1.2)';
    else if (b.phase === 2) { ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 18; }

    if (img) ctx.drawImage(img, -sz / 2, -sz + 10, sz, sz);
    ctx.restore();

    // Glowing Hydro-Cone shockwave right in front of DeepSeek's forehead during Headbutt Dash!
    if (b.state === 'headbutt_dash') {
      ctx.save();
      const noseX = b.x + Math.cos(b.dashAngle) * 64;
      const noseY = b.y - 66 + Math.sin(b.dashAngle) * 44;
      ctx.translate(noseX, noseY);
      ctx.rotate(b.dashAngle);
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.92)';
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 16;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-26, -42);
      ctx.quadraticCurveTo(22, 0, -26, 42);
      ctx.stroke();
      ctx.restore();
    }

    // Angry pulsing comic vein mark during Headbutt Windup!
    if (b.state === 'headbutt_windup') {
      ctx.save();
      const pulse = 1 + Math.sin(globalTime * 28) * 0.18;
      ctx.translate(b.x + b.facing * 26, b.y - 156);
      ctx.scale(pulse, pulse);
      ctx.font = 'bold 26px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('💢', 0, 0);
      ctx.restore();
    }
  }

  function drawPickup(pk) {
    const by = Math.sin(pk.bob) * 5;
    ctx.save();
    ctx.translate(pk.x, pk.y + by);

    if (pk.type === 'xp') {
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(6, 0); ctx.lineTo(0, 8); ctx.lineTo(-6, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(3, 0); ctx.lineTo(0, 4); ctx.lineTo(-3, 0); ctx.closePath(); ctx.fill();
    } else if (pk.type === 'heal') {
      ctx.shadowColor = '#4ade80';
      ctx.shadowBlur = 12;
      ctx.font = 'bold 19px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('💖', 0, 0);
    } else if (pk.type.startsWith('orb_')) {
      // Glowing Skill Upgrade Relic Orb!
      const cfg = pk.type === 'orb_tail'
        ? { col: '#e879f9', glow: '#c084fc', icon: '🟣', tag: '尾鞭UP' }
        : pk.type === 'orb_dash'
          ? { col: '#fde047', glow: '#f59e0b', icon: '⚡', tag: '衝刺UP' }
          : { col: '#fb923c', glow: '#ea580c', icon: '🔥', tag: '龍息UP' };

      // Vertical beacon shimmer
      const bg = ctx.createLinearGradient(0, -34, 0, 12);
      bg.addColorStop(0, 'rgba(255,255,255,0)');
      bg.addColorStop(1, cfg.glow + '55');
      ctx.fillStyle = bg;
      ctx.fillRect(-10, -34, 20, 46);

      // Glowing outer orb halo
      ctx.shadowColor = cfg.glow;
      ctx.shadowBlur = 18;
      ctx.fillStyle = 'rgba(15, 20, 38, 0.85)';
      ctx.strokeStyle = cfg.col;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(cfg.icon, 0, 1);

      // Floating mini tag
      ctx.font = '900 10px "Microsoft JhengHei", sans-serif';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(8, 10, 20, 0.9)';
      ctx.strokeText(cfg.tag, 0, -20);
      ctx.fillStyle = cfg.col;
      ctx.fillText(cfg.tag, 0, -20);
    }
    ctx.restore();
  }

  function renderProjectiles() {
    game.projectiles.forEach(pr => {
      ctx.save();
      if (pr.kind === 'tail_wave') {
        ctx.translate(pr.x, pr.y);
        ctx.rotate(pr.angle || 0);
        ctx.shadowColor = '#e879f9';
        ctx.shadowBlur = 18;
        ctx.strokeStyle = '#f0abfc';
        ctx.lineWidth = 10;
        ctx.beginPath(); ctx.arc(-10, 0, pr.radius, -1.05, 1.05); ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(-6, 0, pr.radius * 0.95, -0.9, 0.9); ctx.stroke();
      } else if (pr.kind === 'arrow') {
        ctx.translate(pr.x, pr.y);
        ctx.rotate(pr.angle || Math.atan2(pr.vy, pr.vx));
        ctx.shadowColor = '#fbbf24'; ctx.shadowBlur = 8;
        ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(14, 0); ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(8, -5); ctx.lineTo(8, 5); ctx.closePath(); ctx.fill();
      } else if (pr.kind === 'mage_orb' || pr.kind === 'water_orb') {
        const c1 = pr.kind === 'mage_orb' ? '#e879f9' : '#38bdf8';
        ctx.shadowColor = c1; ctx.shadowBlur = 14;
        const g = ctx.createRadialGradient(pr.x, pr.y, 2, pr.x, pr.y, pr.radius + 4);
        g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, c1); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.radius + 4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    });
  }

  function renderAerialRiceBowls() {
    const img = GameAssets.images.rice_bowl;
    if (!img) return;
    // 1. Rice bowls launched UPWARD from DeepSeek's hands!
    game.launchedBowls.forEach(lb => {
      ctx.save();
      ctx.translate(lb.x, lb.y);
      ctx.rotate(lb.rot);
      ctx.drawImage(img, -lb.size / 2, -lb.size / 2, lb.size, lb.size);
      ctx.restore();
    });
    // 2. Rice bowls plummeting DOWN from above!
    game.riceBowls.forEach(rb => {
      if (rb.y < -160) return;
      ctx.save();
      const streakGrad = ctx.createLinearGradient(rb.tx, rb.y - 120, rb.tx, rb.y);
      streakGrad.addColorStop(0, 'rgba(255,255,255,0)');
      streakGrad.addColorStop(1, rb.isGiant ? 'rgba(253, 224, 71, 0.5)' : 'rgba(224, 242, 254, 0.42)');
      ctx.fillStyle = streakGrad;
      ctx.fillRect(rb.tx - rb.size * 0.28, rb.y - 120, rb.size * 0.56, 115);

      ctx.translate(rb.tx, rb.y - rb.size * 0.35);
      ctx.rotate(rb.rot);
      if (rb.isGiant) { ctx.shadowColor = '#fbbf24'; ctx.shadowBlur = 18; }
      ctx.drawImage(img, -rb.size / 2, -rb.size / 2, rb.size, rb.size);
      ctx.restore();
    });
  }

  function renderParticles() {
    game.particles.forEach(pt => {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot);
      if (pt.shape === 'rice') {
        ctx.beginPath(); ctx.ellipse(0, 0, pt.size * 0.9, pt.size * 0.45, 0, 0, Math.PI * 2); ctx.fill();
      } else if (pt.shape === 'shard') {
        ctx.fillRect(-pt.size / 2, -pt.size * 0.35, pt.size, pt.size * 0.7);
      } else {
        ctx.beginPath(); ctx.arc(0, 0, pt.size * (0.4 + alpha * 0.6), 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    });
  }

  function renderDustMotes() {
    ctx.save();
    dustMotes.forEach(m => {
      const a = 0.14 + Math.sin(globalTime * 2 + m.phase) * 0.1;
      ctx.fillStyle = `rgba(253, 230, 138, ${Math.max(0.03, a)})`;
      ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
  }

  function renderFloatTexts() {
    game.floatTexts.forEach(ft => {
      const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.6);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `900 ${ft.size}px "Microsoft JhengHei", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(8, 10, 20, 0.92)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    });
  }

  // ==================== HUD & MODALS ====================
  function updateSkillBarNames() {
    if (!game) return;
    const lv = game.player.skillLv;
    el.slotTail.querySelector('.skill-name').textContent = lv.tail >= 6 ? `尾鞭 0CD` : `尾鞭 Lv.${lv.tail}`;
    el.slotDash.querySelector('.skill-name').textContent = lv.dash >= 6 ? `衝刺 0CD` : `衝刺 Lv.${lv.dash}`;
    el.slotFire.querySelector('.skill-name').textContent = lv.fire >= 6 ? `龍息 0CD` : `龍息 Lv.${lv.fire}`;
  }

  function updateHudUI() {
    const p = game.player;
    el.hudLevel.textContent = `Lv.${p.level}`;
    el.hudHpFill.style.width = `${clamp((p.hp / p.maxHp) * 100, 0, 100)}%`;
    el.hudHpText.textContent = `${Math.ceil(p.hp)} / ${p.maxHp}`;
    el.hudXpFill.style.width = `${clamp((p.xp / p.xpToNext) * 100, 0, 100)}%`;
    el.hudXpText.textContent = `${p.xp} / ${p.xpToNext}`;
    el.hudTimer.textContent = formatTime(game.time);
    el.hudScore.textContent = `分數 ${game.score.toLocaleString()}`;

    updateSkillSlot(el.slotTail, el.cdTail, el.cdTailNum, p.cdTail, getTailCd(), p.state === 'tail');
    updateSkillSlot(el.slotDash, el.cdDash, el.cdDashNum, p.cdDash, getDashCd(), p.state === 'dash');
    updateSkillSlot(el.slotFire, el.cdFire, el.cdFireNum, p.cdFire, getFireCd(), p.state === 'fire');
    el.slotRun.classList.toggle('sprinting', p.state === 'run');

    if (game.boss && !game.boss.dead) {
      const pct = clamp((game.boss.hp / game.boss.maxHp) * 100, 0, 100);
      el.bossHpFill.style.width = `${pct}%`;
      el.bossHpDelayed.style.width = `${pct}%`;
      el.bossHpText.textContent = `${Math.max(0, Math.ceil(game.boss.hp))} / ${game.boss.maxHp}`;
    }
  }

  function updateSkillSlot(slotEl, maskEl, numEl, curCd, maxCd, isCasting) {
    slotEl.classList.toggle('active-cast', isCasting);
    if (curCd >= 0.05) {
      slotEl.classList.add('on-cd');
      slotEl.classList.remove('ready');
      maskEl.style.height = `${clamp((curCd / maxCd) * 100, 0, 100)}%`;
      numEl.textContent = (Math.ceil(curCd * 10) / 10).toFixed(1);
    } else {
      slotEl.classList.remove('on-cd');
      slotEl.classList.add('ready');
      maskEl.style.height = '0%';
      numEl.textContent = '';
    }
  }

  function refreshKeybindLabels() {
    el.keyTail.textContent = Keybinds.formatCode(Keybinds.bindings.tail);
    el.keyDash.textContent = Keybinds.formatCode(Keybinds.bindings.dash);
    el.keyFire.textContent = Keybinds.formatCode(Keybinds.bindings.fire);
    el.keyRun.textContent = Keybinds.formatCode(Keybinds.bindings.run);
    const b = Keybinds.bindings;
    el.titleControlsHint.textContent =
      `移動：${Keybinds.formatCode(b.up)}/${Keybinds.formatCode(b.left)}/${Keybinds.formatCode(b.down)}/${Keybinds.formatCode(b.right)}（或方向鍵） ｜ 奔跑：${Keybinds.formatCode(b.run)} ｜ 紫焰尾鞭：${Keybinds.formatCode(b.tail)} ｜ 衝刺撞擊：${Keybinds.formatCode(b.dash)} ｜ 龍息噴火：${Keybinds.formatCode(b.fire)}`;
  }

  function buildStatsHtml() {
    if (!game) return '';
    const lv = game.player.skillLv;
    const waveLabel = game.endless ? `無盡第 ${game.waveIndex + 1} 波` : `第 ${Math.min(game.waveIndex + 1, WAVES.length)} / ${WAVES.length} 波`;
    return `
      <div class="stat-card"><div class="st-label">總分數</div><div class="st-val">${game.score.toLocaleString()}</div></div>
      <div class="stat-card"><div class="st-label">存活時間</div><div class="st-val">${formatTime(game.time)}</div></div>
      <div class="stat-card"><div class="st-label">技能等級（尾/衝/火）</div><div class="st-val">Lv.${lv.tail} / Lv.${lv.dash} / Lv.${lv.fire}</div></div>
      <div class="stat-card"><div class="st-label">擊殺 / 進度</div><div class="st-val">${game.kills} 殺・${waveLabel}</div></div>
    `;
  }

  function hideAllScreens() {
    el.screenLoading.classList.add('hidden');
    el.screenTitle.classList.add('hidden');
    el.screenPause.classList.add('hidden');
    el.screenKeybinds.classList.add('hidden');
    el.screenAudio.classList.add('hidden');
    el.screenVictory.classList.add('hidden');
    el.screenGameover.classList.add('hidden');
  }

  function openTitleScreen() {
    appState = 'title';
    game = null;
    hideAllScreens();
    el.bossHud.classList.add('hidden');
    el.waveBox.classList.remove('hidden');
    el.hudCombo.classList.add('hidden');
    el.bannerToast.classList.add('hidden');
    el.screenTitle.classList.remove('hidden');
    GameAudio.stopBgm();
    updateRecordUI();
    refreshKeybindLabels();
  }

  function startNewGame() {
    GameAudio.ensureContext();
    GameAudio.sfxUiClick();
    game = createGame(difficulty);
    appState = 'playing';
    Keybinds.clearAllInputs();
    hideAllScreens();
    el.bossHud.classList.add('hidden');
    el.waveBox.classList.remove('hidden');
    el.hudCombo.classList.add('hidden');
    refreshKeybindLabels();
    updateSkillBarNames();

    const params = new URLSearchParams(window.location.search);
    if (params.get('boss') === '1') {
      game.waveIndex = 4;
      game.waveSpawned = 8;
      game.bossSpawnedInWave = true;
      el.hudWave.textContent = '第 5 波 / 共 5 波';
      el.hudWaveDesc.textContent = 'DeepSeek 降臨！';
      // Drop 3 starter Skill Orbs on the floor for fun instant Boss testing!
      spawnSkillOrb(460, 520, 'orb_tail');
      spawnSkillOrb(640, 560, 'orb_dash');
      spawnSkillOrb(820, 520, 'orb_fire');
      spawnBoss();
    } else {
      startWave(0);
      GameAudio.startBgm('adventure');
    }
    updateHudUI();
  }

  function openPauseModal() {
    if (appState !== 'playing') return;
    appState = 'paused';
    Keybinds.clearAllInputs();
    el.pauseStats.innerHTML = buildStatsHtml();
    el.screenPause.classList.remove('hidden');
  }

  function resumeGame() {
    if (!game) return;
    hideAllScreens();
    appState = 'playing';
    Keybinds.clearAllInputs();
  }

  function openVictoryScreen() {
    appState = 'victory';
    Keybinds.clearAllInputs();
    el.victoryStats.innerHTML = buildStatsHtml();
    el.screenVictory.classList.remove('hidden');
  }

  function continueEndlessMode() {
    GameAudio.sfxUiClick();
    game.endless = true;
    game.player.hp = game.player.maxHp;
    hideAllScreens();
    appState = 'playing';
    GameAudio.startBgm('adventure');
    startWave(WAVES.length);
    updateHudUI();
  }

  function triggerGameOver() {
    appState = 'gameover';
    Keybinds.clearAllInputs();
    GameAudio.stopBgm();
    if (game.score > records.bestScore) records.bestScore = game.score;
    saveRecords();
    el.gameoverTitle.textContent = game.endless ? `GPT 無盡挑戰止步第 ${game.waveIndex + 1} 波` : 'GPT 倒下了…';
    el.gameoverSub.textContent = game.boss
      ? '差一點就打贏愛丟米飯碗的 DeepSeek 了！多撿場上發光寶珠升級技能再戰！'
      : '被洶湧的地下城骷髏包圍了！多撿強化寶珠再捲土重來吧！';
    el.gameoverStats.innerHTML = buildStatsHtml();
    el.screenGameover.classList.remove('hidden');
  }

  // ==================== KEYBIND & AUDIO MODALS ====================
  function openKeybindModal(fromState) {
    returnStateFromModal = fromState;
    if (fromState === 'playing') appState = 'paused';
    Keybinds.clearAllInputs();
    hideAllScreens();
    renderKeybindRows();
    el.keybindMsg.textContent = '點擊任一動作按鈕即可重新指定按鍵，設定會自動儲存。';
    el.screenKeybinds.classList.remove('hidden');
  }

  function renderKeybindRows() {
    el.keybindList.innerHTML = '';
    Keybinds.ACTIONS.forEach(act => {
      const row = document.createElement('div');
      row.className = 'keybind-item';
      const label = document.createElement('span');
      label.className = 'keybind-label';
      label.textContent = act.label;

      const btn = document.createElement('button');
      btn.className = 'keybind-btn';
      btn.textContent = Keybinds.formatCode(Keybinds.bindings[act.id]);
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        if (Keybinds.isListening()) return;
        GameAudio.sfxUiClick();
        btn.classList.add('listening');
        btn.textContent = '請按鍵…';
        el.keybindMsg.textContent = `正在監聽「${act.label}」的新按鍵（支援鍵盤或滑鼠左／右鍵，ESC 取消）…`;
        Keybinds.startListening(
          act.id,
          (newCode, swappedLabel) => {
            renderKeybindRows();
            refreshKeybindLabels();
            el.keybindMsg.textContent = swappedLabel
              ? `已將「${act.label}」設為 ${Keybinds.formatCode(newCode)}（並與「${swappedLabel}」自動交換）。`
              : `已將「${act.label}」設為 ${Keybinds.formatCode(newCode)}！`;
          },
          () => {
            renderKeybindRows();
            el.keybindMsg.textContent = '已取消修改。';
          }
        );
      });
      row.appendChild(label); row.appendChild(btn);
      el.keybindList.appendChild(row);
    });
  }

  function closeSubModal() {
    Keybinds.cancelListening();
    hideAllScreens();
    if (returnStateFromModal === 'title') { el.screenTitle.classList.remove('hidden'); appState = 'title'; }
    else if (returnStateFromModal === 'paused') { el.pauseStats.innerHTML = buildStatsHtml(); el.screenPause.classList.remove('hidden'); appState = 'paused'; }
    else { appState = 'playing'; Keybinds.clearAllInputs(); }
  }

  function openAudioModal(fromState) {
    returnStateFromModal = fromState;
    if (fromState === 'playing') appState = 'paused';
    hideAllScreens();
    const s = GameAudio.getSettings();
    el.sliderBgm.value = Math.round(s.bgmVol * 100);
    el.sliderSfx.value = Math.round(s.sfxVol * 100);
    el.valBgm.textContent = `${el.sliderBgm.value}%`;
    el.valSfx.textContent = `${el.sliderSfx.value}%`;
    el.chkMute.checked = s.muted;
    el.screenAudio.classList.remove('hidden');
  }

  function syncMuteIcon() {
    el.btnMute.textContent = GameAudio.getSettings().muted ? '🔇' : '🔊';
  }

  function renderTitleHeroPreview() {
    if (appState !== 'title') return;
    const sheet = GameAssets.images.dragon_idle;
    if (!sheet || !el.titleHeroCanvas) return;
    const tctx = el.titleHeroCanvas.getContext('2d');
    const w = el.titleHeroCanvas.width, h = el.titleHeroCanvas.height;
    tctx.clearRect(0, 0, w, h);
    const openCycle = [0, 1, 2, 4, 5];
    const frame = (Math.floor(globalTime * 4) % 16 === 15) ? 3 : openCycle[Math.floor(globalTime * 4.5) % openCycle.length];
    const fw = GameAssets.DRAGON_FRAME_W, fh = GameAssets.DRAGON_FRAME_H;
    const drawH = 192, drawW = drawH * (fw / fh);
    tctx.save();
    tctx.filter = 'drop-shadow(0 12px 16px rgba(192,132,252,0.42))';
    tctx.drawImage(sheet, frame * fw, 0, fw, fh, (w - drawW) / 2, h - drawH + 8, drawW, drawH);
    tctx.restore();
  }

  // ==================== EVENTS ====================
  window.addEventListener('keydown', (e) => {
    if (Keybinds.handleKeyDown(e)) return;
    if (e.code === 'Escape') {
      if (!el.screenKeybinds.classList.contains('hidden') || !el.screenAudio.classList.contains('hidden')) {
        closeSubModal(); return;
      }
      if (appState === 'playing') openPauseModal();
      else if (appState === 'paused') resumeGame();
    }
  });
  window.addEventListener('keyup', (e) => Keybinds.handleKeyUp(e));
  window.addEventListener('blur', () => Keybinds.clearAllInputs());

  window.addEventListener('mousedown', (e) => {
    const onCanvas = (e.target === canvas);
    if (Keybinds.isListening()) {
      if (e.target.id === 'btn-keybind-reset' || e.target.id === 'btn-keybind-close') return;
      Keybinds.handleMouseDown(e, onCanvas);
      return;
    }
    if (appState === 'playing' && onCanvas) Keybinds.handleMouseDown(e, true);
  });
  window.addEventListener('mouseup', (e) => Keybinds.handleMouseUp(e));
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  el.screenKeybinds.addEventListener('contextmenu', (e) => e.preventDefault());

  // Hovering a skill slot highlights its exact floor range!
  [['slotTail', 'tail'], ['slotDash', 'dash'], ['slotFire', 'fire']].forEach(([k, sk]) => {
    el[k].addEventListener('mouseenter', () => { hoveredSkill = sk; });
    el[k].addEventListener('mouseleave', () => { if (hoveredSkill === sk) hoveredSkill = null; });
  });

  if (el.btnRange) {
    el.btnRange.addEventListener('click', () => {
      GameAudio.sfxUiClick();
      showRanges = !showRanges;
      el.btnRange.classList.toggle('active-toggle', showRanges);
    });
  }

  document.querySelectorAll('.diff-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      GameAudio.sfxUiClick();
      document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      difficulty = btn.dataset.diff;
    });
  });

  document.getElementById('btn-start').addEventListener('click', startNewGame);
  document.getElementById('btn-open-keybinds').addEventListener('click', () => { GameAudio.sfxUiClick(); openKeybindModal('title'); });
  document.getElementById('btn-open-audio').addEventListener('click', () => { GameAudio.sfxUiClick(); openAudioModal('title'); });
  document.getElementById('btn-pause').addEventListener('click', () => { GameAudio.sfxUiClick(); openPauseModal(); });
  document.getElementById('btn-keybinds-hud').addEventListener('click', () => { GameAudio.sfxUiClick(); openKeybindModal('playing'); });
  el.btnMute.addEventListener('click', () => { GameAudio.toggleMute(); syncMuteIcon(); });
  document.getElementById('btn-resume').addEventListener('click', () => { GameAudio.sfxUiClick(); resumeGame(); });
  document.getElementById('btn-pause-keybinds').addEventListener('click', () => { GameAudio.sfxUiClick(); openKeybindModal('paused'); });
  document.getElementById('btn-pause-audio').addEventListener('click', () => { GameAudio.sfxUiClick(); openAudioModal('paused'); });
  document.getElementById('btn-restart-pause').addEventListener('click', startNewGame);
  document.getElementById('btn-quit-title').addEventListener('click', () => { GameAudio.sfxUiClick(); openTitleScreen(); });

  document.getElementById('btn-keybind-reset').addEventListener('click', () => {
    GameAudio.sfxUiClick(); Keybinds.cancelListening(); Keybinds.resetDefaults();
    renderKeybindRows(); refreshKeybindLabels(); el.keybindMsg.textContent = '已恢復預設按鍵！';
  });
  document.getElementById('btn-keybind-close').addEventListener('click', () => { GameAudio.sfxUiClick(); closeSubModal(); });

  el.sliderBgm.addEventListener('input', () => { const v = Number(el.sliderBgm.value); el.valBgm.textContent = `${v}%`; GameAudio.setBgmVolume(v / 100); });
  el.sliderSfx.addEventListener('input', () => { const v = Number(el.sliderSfx.value); el.valSfx.textContent = `${v}%`; GameAudio.setSfxVolume(v / 100); });
  el.chkMute.addEventListener('change', () => { GameAudio.setMuted(el.chkMute.checked); syncMuteIcon(); });
  document.getElementById('btn-audio-test').addEventListener('click', () => { GameAudio.ensureContext(); GameAudio.sfxLevelUp(); });
  document.getElementById('btn-audio-close').addEventListener('click', () => { GameAudio.sfxUiClick(); closeSubModal(); });

  document.getElementById('btn-endless').addEventListener('click', continueEndlessMode);
  document.getElementById('btn-victory-restart').addEventListener('click', startNewGame);
  document.getElementById('btn-victory-title').addEventListener('click', () => { GameAudio.sfxUiClick(); openTitleScreen(); });
  document.getElementById('btn-gameover-restart').addEventListener('click', startNewGame);
  document.getElementById('btn-gameover-title').addEventListener('click', () => { GameAudio.sfxUiClick(); openTitleScreen(); });

  // ==================== MASTER LOOP ====================
  function loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
    lastFrameTime = now;
    globalTime += dt;

    dustMotes.forEach(m => {
      m.y += m.vy * dt; m.x += m.vx * dt;
      if (m.y < 100) { m.y = WORLD_H - 10; m.x = Math.random() * WORLD_W; }
      if (m.x < 0) m.x = WORLD_W;
      if (m.x > WORLD_W) m.x = 0;
    });

    if (appState === 'playing' && game) updateGame(dt);
    Keybinds.clearFrameJustPressed();

    renderScene();
    if (appState === 'title') renderTitleHeroPreview();
    requestAnimationFrame(loop);
  }

  loadRecords();
  syncMuteIcon();
  refreshKeybindLabels();

  GameAssets.loadAll((loaded, total) => {
    el.loadingProgress.textContent = `${loaded} / ${total}`;
  }).then(() => {
    openTitleScreen();
    requestAnimationFrame(loop);
  });
})();
