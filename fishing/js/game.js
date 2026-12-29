// 深海一桿：拋天狂斬 (SUNSET CAST) - 和風浮世繪完整遊戲引擎
window.SunsetCastGame = (() => {
  const DATA = window.FishingData;
  const ART = window.FishingArt;
  const AUDIO = window.FishingAudio;
  const SAVE_KEY = 'sunset_cast_save_v1';
  const PX_PER_METER = 14;
  const MAX_DEPTH_SCALE = 950;

  const $ = (id) => document.getElementById(id);

  // 自訂和風裝備 SVG 圖示（全面取代 Emoji）
  const UPGRADE_SVGS = {
    line: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5"/><path d="M12 5V2M17 17l4 4"/></svg>`,
    drill: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.2 2.2M16.9 16.9l2.2 2.2M19.1 4.9l-2.2 2.2M7.1 16.9l-2.2 2.2"/></svg>`,
    net: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7c4-3 12-3 16 0l-3 12c-3 2-7 2-10 0L4 7z"/><path d="M6 11h12M8 15h8M12 5v15"/></svg>`,
    blade: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 4L9 15"/><path d="M20 4c-4 1-9 5-12 9l3 3c4-3 8-8 9-12z"/><path d="M7 13l4 4M4 20l4-4"/></svg>`,
    bait: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3l2.2 5.2L20 10l-4.5 3.6L17 19l-5-3-5 3 1.5-5.4L4 10l5.8-1.8L12 3z"/></svg>`,
  };

  let canvas = null;
  let ctx = null;
  let vw = 1280;
  let vh = 720;
  let currentDpr = 1;
  let surfaceY = 260;

  let save = loadSave();

  // 核心即時狀態
  let phase = 'idle'; // 'idle' | 'diving' | 'reeling' | 'sky'
  let time = 0;
  let lastTs = 0;
  let hitStop = 0;
  let shake = 0;
  let cameraY = 0;

  // 奇象、奧義與特殊狀態
  let activeEvent = null;
  let spirit = 0; // 0..100 斬意條
  let iaidoFreeze = 0; // 奧義定格時間
  let sakeSlowTimer = 0; // 時停酒壺慢動作剩餘秒數
  let pendingVictoryModal = false;
  let resetConfirmArmed = false;

  const pointer = { x: 640, y: 360, prevX: 640, prevY: 360, down: false, speed: 0 };

  const hook = {
    x: 640,
    y: 260,
    drillLeft: 0,
    maxDepthPx: 115 * PX_PER_METER,
    deepestM: 0,
    turnPause: 0,
    currentBoost: 0,
  };

  // 場上實體
  let waterFish = [];
  let currents = [];
  let pickups = [];
  let hookedFish = [];
  let hookedSakeCount = 0;
  let skyFish = [];
  let skyPickups = [];
  let slicedHalves = [];
  let coins = [];
  let particles = [];
  let bubbles = [];
  let slashTrail = [];
  let lightnings = [];
  let floatTexts = [];
  let calligraphyBursts = [];

  // 本桿統計
  let castGold = 0;
  let castSliced = 0;
  let castBestCombo = 0;
  let skyCombo = 0;
  let skyComboTimer = 0;
  let newDiscoveriesThisCast = [];
  let summaryTimer = null;
  let toastTimer = null;
  let bossWarnedIds = new Set();

  // ===== 存檔與稱號系統 =====
  function loadSave() {
    const def = {
      gold: 0,
      bestDepth: 0,
      totalSliced: 0,
      bestCombo: 0,
      bossesDefeated: 0,
      questsDone: 0,
      castsCount: 0,
      victoryShown: false,
      upgrades: { line: 0, drill: 0, net: 0, blade: 0, bait: 0 },
      dex: {},
      quest: null,
      audioPrefs: { sfxMuted: false, bgmMuted: false },
    };
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) {
        def.quest = DATA.generateQuest(def);
        return def;
      }
      const p = JSON.parse(raw);
      const merged = {
        ...def,
        ...p,
        upgrades: { ...def.upgrades, ...(p.upgrades || {}) },
        dex: { ...(p.dex || {}) },
        audioPrefs: { ...def.audioPrefs, ...(p.audioPrefs || {}) },
      };
      if (!merged.quest) merged.quest = DATA.generateQuest(merged);
      return merged;
    } catch {
      def.quest = DATA.generateQuest(def);
      return def;
    }
  }

  function persist() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch {}
  }

  function getUp(id) {
    const def = DATA.UPGRADES.find((u) => u.id === id);
    const lv = Math.min(def.levels.length - 1, save.upgrades[id] || 0);
    return def.levels[lv];
  }

  function getCurrentTitle() {
    const found = Object.keys(save.dex).length;
    let cur = DATA.TITLES[0];
    for (const t of DATA.TITLES) {
      if (found >= t.req) cur = t;
    }
    return cur;
  }

  // ===== 初始化與事件綁定 =====
  function init() {
    canvas = $('gameCanvas');
    ctx = canvas.getContext('2d');
    resize();
    window.addEventListener('resize', resize);

    AUDIO.setSfxMuted(save.audioPrefs.sfxMuted);
    AUDIO.setBgmMuted(save.audioPrefs.bgmMuted);
    syncAudioUI();

    bindEvents();
    populateOcean(140, false);
    renderUpgradeBar();
    updateTopHud();
    updateQuestUI();
    updateDepthRuler(0);

    lastTs = performance.now();
    requestAnimationFrame(loop);
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width || window.innerWidth));
    const h = Math.max(1, Math.round(rect.height || window.innerHeight));
    const targetW = Math.max(1, Math.floor(w * dpr));
    const targetH = Math.max(1, Math.floor(h * dpr));

    if (w !== vw || h !== vh || dpr !== currentDpr || canvas.width !== targetW || canvas.height !== targetH) {
      vw = w;
      vh = h;
      currentDpr = dpr;
      surfaceY = Math.round(vh * 0.36);
      canvas.width = targetW;
      canvas.height = targetH;
      if (phase === 'idle') {
        hook.x = vw * 0.5 + 56;
        hook.y = surfaceY + 28;
      }
    }
  }

  function anyModalOpen() {
    return !$('dexModal').classList.contains('hidden')
      || !$('settingsModal').classList.contains('hidden')
      || !$('victoryModal').classList.contains('hidden');
  }

  function bindEvents() {
    const setPtr = (cx, cy) => {
      pointer.prevX = pointer.x;
      pointer.prevY = pointer.y;
      pointer.x = cx;
      pointer.y = cy;
      pointer.speed = Math.hypot(cx - pointer.prevX, cy - pointer.prevY);
    };

    canvas.addEventListener('dragstart', (e) => e.preventDefault());
    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      AUDIO.ensure();
      setPtr(e.clientX, e.clientY);
      pointer.down = true;
      if (phase === 'idle' && !anyModalOpen()) {
        startCast();
      } else if (phase === 'sky' && iaidoFreeze <= 0) {
        pushSlashPoint(pointer.x - 18, pointer.y - 12);
        pushSlashPoint(pointer.x + 18, pointer.y + 12);
        checkSkySlash(pointer.x - 20, pointer.y - 14, pointer.x + 20, pointer.y + 14);
      }
    });

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && phase === 'idle' && !anyModalOpen()) {
        e.preventDefault();
        AUDIO.ensure();
        startCast();
      } else if (e.code === 'Escape') {
        $('dexModal').classList.add('hidden');
        $('settingsModal').classList.add('hidden');
        $('victoryModal').classList.add('hidden');
      }
    });

    window.addEventListener('pointermove', (e) => {
      setPtr(e.clientX, e.clientY);
      if (phase === 'sky' && iaidoFreeze <= 0) {
        if (pointer.down || pointer.speed > 4.5) {
          pushSlashPoint(pointer.x, pointer.y);
          checkSkySlash(pointer.prevX, pointer.prevY, pointer.x, pointer.y);
        }
      }
    });

    window.addEventListener('pointerup', () => {
      pointer.down = false;
    });

    $('btnMute').addEventListener('click', (e) => {
      e.stopPropagation();
      AUDIO.ensure();
      const next = !AUDIO.isMuted();
      AUDIO.setMuted(next);
      save.audioPrefs.sfxMuted = next;
      save.audioPrefs.bgmMuted = next;
      persist();
      syncAudioUI();
    });

    $('btnDex').addEventListener('click', (e) => {
      e.stopPropagation();
      openDexModal();
    });
    $('btnCloseDex').addEventListener('click', () => $('dexModal').classList.add('hidden'));
    $('dexModal').addEventListener('click', (e) => {
      if (e.target === $('dexModal')) $('dexModal').classList.add('hidden');
    });

    $('btnSettings').addEventListener('click', (e) => {
      e.stopPropagation();
      openSettingsModal();
    });
    $('btnCloseSettings').addEventListener('click', () => $('settingsModal').classList.add('hidden'));
    $('settingsModal').addEventListener('click', (e) => {
      if (e.target === $('settingsModal')) $('settingsModal').classList.add('hidden');
    });

    $('btnToggleSfx').addEventListener('click', () => {
      AUDIO.ensure();
      const next = !AUDIO.isSfxMuted();
      AUDIO.setSfxMuted(next);
      save.audioPrefs.sfxMuted = next;
      persist();
      syncAudioUI();
    });

    $('btnToggleBgm').addEventListener('click', () => {
      AUDIO.ensure();
      const next = !AUDIO.isBgmMuted();
      AUDIO.setBgmMuted(next);
      save.audioPrefs.bgmMuted = next;
      persist();
      syncAudioUI();
    });

    $('btnResetSave').addEventListener('click', () => {
      if (!resetConfirmArmed) {
        resetConfirmArmed = true;
        $('btnResetSave').textContent = '確定清除全部紀錄？再點一次確認';
        return;
      }
      localStorage.removeItem(SAVE_KEY);
      save = loadSave();
      activeEvent = null;
      resetConfirmArmed = false;
      $('btnResetSave').textContent = '重置所有存檔進度';
      $('settingsModal').classList.add('hidden');
      $('eventBanner').classList.add('hidden');
      renderUpgradeBar();
      updateTopHud();
      updateQuestUI();
      showToast('已重置所有漁師紀錄，重新啟航！');
    });

    $('btnContinueEndless').addEventListener('click', () => {
      $('victoryModal').classList.add('hidden');
    });
  }

  function syncAudioUI() {
    const allMuted = AUDIO.isMuted();
    $('iconSoundOn').classList.toggle('hidden', allMuted);
    $('iconSoundOff').classList.toggle('hidden', !allMuted);

    const sfxOn = !AUDIO.isSfxMuted();
    $('btnToggleSfx').textContent = sfxOn ? '開啟' : '關閉';
    $('btnToggleSfx').classList.toggle('on', sfxOn);

    const bgmOn = !AUDIO.isBgmMuted();
    $('btnToggleBgm').textContent = bgmOn ? '開啟' : '關閉';
    $('btnToggleBgm').classList.toggle('on', bgmOn);
  }

  // ===== 生態生成（魚群編隊、掠食魚、氣泡激流、奇物、海域霸主） =====
  function getBiomeAtDepth(depthM) {
    for (const b of DATA.BIOMES) {
      if (depthM >= b.minDepth && depthM < b.maxDepth) return b;
    }
    return DATA.BIOMES[DATA.BIOMES.length - 1];
  }

  function populateOcean(maxDepthM, includeGameplayEntities = true) {
    waterFish = [];
    currents = [];
    pickups = [];
    bossWarnedIds.clear();

    const bait = getUp('bait');
    const title = getCurrentTitle();
    const ev = activeEvent;
    const densityMult = ev ? ev.densityMult : 1.0;
    const goldChance = Math.min(0.85, bait.goldChance * (ev ? ev.goldMult : 1.0));
    const rareBoost = bait.rareBoost + title.rareBonus;
    const step = 8.4 / densityMult;

    for (let d = 12; d <= maxDepthM + 20; d += step) {
      const lookupDepth = (ev && ev.deepFloat) ? Math.min(930, d + 115) : d;
      const eligible = DATA.FISH_SPECIES.filter((s) => !s.boss && lookupDepth >= s.minD && lookupDepth <= s.maxD);
      if (eligible.length === 0) continue;

      const countHere = d < 55 ? 2 : (Math.random() < 0.65 ? 2 : 3);
      for (let i = 0; i < countHere; i++) {
        const sp = pickWeightedSpecies(eligible, rareBoost);
        const depthM = d + (Math.random() - 0.5) * 5.5;
        const dir = Math.random() < 0.5 ? 1 : -1;
        const baseX = 70 + Math.random() * (vw - 140);
        const baseY = surfaceY + depthM * PX_PER_METER;
        const isGold = sp.special !== 'zap' && sp.shape !== 'chest' && Math.random() < goldChance;

        // 魚群編隊：淺海群游魚種生成整齊游動的小魚陣！
        if (sp.school && Math.random() < 0.42) {
          const schoolSize = 3 + Math.floor(Math.random() * 2);
          const spd = sp.speed * (0.9 + Math.random() * 0.2);
          for (let k = 0; k < schoolSize; k++) {
            waterFish.push(makeWaterFish(sp, baseX - dir * k * 28, baseY + (k % 2 === 0 ? -1 : 1) * 11, dir, spd, isGold && k === 0));
          }
          break;
        } else {
          waterFish.push(makeWaterFish(sp, baseX, baseY, dir, sp.speed * (0.85 + Math.random() * 0.3), isGold));
        }
      }
    }

    if (!includeGameplayEntities) return;

    // 1. 生成五大海域霸主 Boss（每個已抵達深度的海域皆有機會出現專屬霸主！）
    for (const biome of DATA.BIOMES) {
      if (maxDepthM < biome.minDepth + 65) continue;
      const bossSp = DATA.FISH_SPECIES.find((s) => s.id === biome.bossId);
      if (!bossSp) continue;
      const spawnDepth = Math.min(maxDepthM - 10, Math.max(bossSp.minD, biome.maxDepth - 36));
      if (spawnDepth < bossSp.minD - 12) continue;

      const undiscovered = !save.dex[bossSp.id];
      const spawnChance = undiscovered ? 0.85 : 0.48;
      if (Math.random() < spawnChance) {
        const dir = Math.random() < 0.5 ? 1 : -1;
        waterFish.push(makeWaterFish(
          bossSp,
          vw * (0.28 + Math.random() * 0.44),
          surfaceY + spawnDepth * PX_PER_METER,
          dir,
          bossSp.speed,
          false
        ));
      }
    }

    // 2. 生成海底氣泡激流帶（穿過加速下潛或強化上拉吸力）
    const currentCount = Math.max(2, Math.floor(maxDepthM / 95));
    for (let i = 0; i < currentCount; i++) {
      const d = 32 + ((i + 0.5) / currentCount) * Math.max(50, maxDepthM - 55);
      currents.push({
        x: 90 + Math.random() * (vw - 180),
        y: surfaceY + d * PX_PER_METER,
        w: 58,
        h: 195,
        seed: Math.random() * 10,
      });
    }

    // 3. 生成水下奇物與寶袋（沉沒錢袋、旋鋸充能玉、時停酒壺）
    const pickupCount = Math.max(2, Math.floor(maxDepthM / 75));
    for (let i = 0; i < pickupCount; i++) {
      const d = 26 + ((i + 0.45) / pickupCount) * Math.max(40, maxDepthM - 36);
      const roll = Math.random();
      const kind = roll < 0.34 ? 'sake_gourd' : (roll < 0.65 ? 'drill_orb' : 'gold_pouch');
      pickups.push({
        kind,
        x: 80 + Math.random() * (vw - 160),
        y: surfaceY + d * PX_PER_METER,
        r: 20,
        seed: Math.random() * 10,
        collected: false,
      });
    }
  }

  function makeWaterFish(sp, x, y, dir, speed, isGold) {
    return {
      id: Math.random().toString(36).slice(2),
      species: sp,
      x: Math.max(46, Math.min(vw - 46, x)),
      y,
      baseY: y,
      dir,
      speed,
      radius: sp.radius,
      seed: Math.random() * Math.PI * 2,
      isGold,
      grazed: false,
      drilled: false,
      lungeState: 'idle', // 'idle' | 'telegraph' | 'dash'
      lungeTimer: 0,
    };
  }

  function pickWeightedSpecies(list, rareBoost) {
    const weights = list.map((s) => {
      if (s.rarity === 1) return 10;
      if (s.rarity === 2) return 5.5 + rareBoost * 2.4;
      if (s.rarity === 3) return 2.5 + rareBoost * 2.7;
      return 1.2 + rareBoost * 2.0;
    });
    const sum = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * sum;
    for (let i = 0; i < list.length; i++) {
      r -= weights[i];
      if (r <= 0) return list[i];
    }
    return list[0];
  }

  // ===== 三段循環控制 =====
  function startCast() {
    $('castPrompt').classList.add('hidden');
    $('upgradeBar').classList.add('away');
    $('castSummary').classList.add('hidden');
    $('capacityBadge').classList.add('hidden');
    $('spiritHud').classList.add('hidden');
    $('bossBar').classList.add('hidden');

    save.castsCount += 1;

    // 每 3 桿降臨一次動態海域奇象！
    if (save.castsCount >= 3 && save.castsCount % 3 === 0) {
      activeEvent = DATA.EVENTS[Math.floor(Math.random() * DATA.EVENTS.length)];
      $('uiEventBadge').textContent = activeEvent.badge;
      $('uiEventText').textContent = `【海域奇象】${activeEvent.name}・${activeEvent.desc}`;
      $('eventBanner').classList.remove('hidden');
    } else {
      activeEvent = null;
      $('eventBanner').classList.add('hidden');
    }

    const lineUp = getUp('line');
    const drillUp = getUp('drill');

    hook.x = vw * 0.5 + 52;
    hook.y = surfaceY + 8;
    hook.drillLeft = drillUp.charges;
    hook.maxDepthPx = lineUp.maxDepth * PX_PER_METER;
    hook.deepestM = 0;
    hook.turnPause = 0;
    hook.currentBoost = 0;

    hookedFish = [];
    hookedSakeCount = 0;
    skyFish = [];
    skyPickups = [];
    slicedHalves = [];
    slashTrail = [];
    calligraphyBursts = [];
    castGold = 0;
    castSliced = 0;
    castBestCombo = 0;
    skyCombo = 0;
    spirit = 0;
    iaidoFreeze = 0;
    sakeSlowTimer = 0;
    newDiscoveriesThisCast = [];
    pendingVictoryModal = false;

    populateOcean(lineUp.maxDepth, true);

    phase = 'diving';
    AUDIO.setPhase('diving');
    AUDIO.castPlop();
    spawnSplash(hook.x, surfaceY, 18, '#f7ecd5');
    showPhaseHint(drillUp.charges > 0
      ? `下潛閃魚！衝往最深處（破魚旋鋸 ×${drillUp.charges}）`
      : '左右滑動閃避魚群，穿過氣泡激流加速潛入深海！');
  }

  function startReeling() {
    if (phase === 'reeling') return;
    phase = 'reeling';
    AUDIO.setPhase('reeling');
    hook.turnPause = 0.14;
    shake = Math.max(shake, 7);
    const netUp = getUp('net');
    $('capacityBadge').classList.remove('hidden');
    updateCapacityUI();
    showPhaseHint(`衝刺收竿！左右橫掃整群魚與霸主上鉤！（魚簍上限 ${netUp.capacity}）`);
  }

  function launchToSky() {
    phase = 'sky';
    AUDIO.setPhase('sky');
    $('capacityBadge').classList.add('hidden');
    AUDIO.breachLaunch();
    spawnSplash(hook.x, surfaceY, 36, '#fef3c7');
    shake = Math.max(shake, 13);

    const bladeUp = getUp('blade');
    const total = hookedFish.length;

    if (total === 0) {
      addFloatText(hook.x, surfaceY - 36, '空手而歸！再甩一桿！', '#fff9eb', 19);
      finishCast();
      return;
    }

    $('spiritHud').classList.remove('hidden');
    updateSpiritUI();

    skyFish = hookedFish.map((f, idx) => {
      const sp = f.species;
      const isBoss = !!sp.boss;
      const spreadX = isBoss
        ? vw * (0.36 + Math.random() * 0.28)
        : vw * 0.12 + ((idx + 0.5) / Math.max(1, total)) * (vw * 0.76) + (Math.random() - 0.5) * 44;
      const targetX = Math.max(76, Math.min(vw - 76, spreadX));
      const launchDelay = isBoss ? 0.18 : Math.min(0.95, idx * (total > 22 ? 0.022 : 0.042));
      const apexHeight = vh * (isBoss ? 0.64 : (0.48 + Math.random() * 0.28)) * (sp.floatBonus || 1);
      const grav = (isBoss ? 470 : 660) * bladeUp.slowMo;
      const vy = -Math.sqrt(2 * grav * apexHeight);
      const flightTime = (-2 * vy) / grav;
      const vx = (targetX - hook.x) / Math.max(0.75, flightTime * 0.58);

      const juggleHp = isBoss
        ? (sp.bossHp || 5)
        : (sp.special === 'juggle' ? (sp.id === 'ufo' ? 6 : sp.id === 'chest' ? 5 : 4) : 1);

      return {
        species: sp,
        isGold: f.isGold,
        x: hook.x + (Math.random() - 0.5) * 24,
        y: surfaceY + 8,
        vx,
        vy,
        grav,
        rot: 0,
        vrot: (Math.random() - 0.5) * (isBoss ? 2.4 : 5),
        radius: Math.max(22, sp.radius * (isBoss ? 1.25 : 1.15)),
        delay: launchDelay,
        launched: false,
        hp: juggleHp,
        maxHp: juggleHp,
        hitCd: 0,
        sliced: false,
        dir: vx >= 0 ? 1 : -1,
        seed: f.seed,
      };
    });

    // 若上拉撿到「時停酒壺」（或單桿撈滿 10 尾魚有額外驚喜機率）一同拋上天空！
    const sakeToLaunch = hookedSakeCount + (hookedSakeCount === 0 && total >= 10 && Math.random() < 0.24 ? 1 : 0);
    skyPickups = [];
    for (let i = 0; i < sakeToLaunch; i++) {
      const grav = 560 * bladeUp.slowMo;
      const vy = -Math.sqrt(2 * grav * vh * 0.58);
      skyPickups.push({
        kind: 'sake_gourd',
        x: hook.x + (Math.random() - 0.5) * 30,
        y: surfaceY + 8,
        vx: (vw * (0.32 + Math.random() * 0.36) - hook.x) * 0.72,
        vy,
        grav,
        rot: 0,
        vrot: (Math.random() - 0.5) * 4,
        r: 25,
        delay: 0.12 + i * 0.22,
        launched: false,
        sliced: false,
        seed: Math.random() * 10,
      });
    }

    hookedFish = [];
    hookedSakeCount = 0;
    showPhaseHint('揮動滑鼠居合連斬！蓄滿斬意發動「奧義・斷海一閃」！');
  }

  function finishCast() {
    phase = 'idle';
    activeEvent = null;
    AUDIO.setPhase('idle');
    $('phaseHint').classList.add('hidden');
    $('eventBanner').classList.add('hidden');
    $('skyCombo').classList.add('hidden');
    $('spiritHud').classList.add('hidden');
    $('bossBar').classList.add('hidden');
    $('capacityBadge').classList.add('hidden');
    $('upgradeBar').classList.remove('away');
    $('discoveryToast').classList.remove('below-hint');

    const roundedDepth = Math.round(hook.deepestM);
    if (roundedDepth > save.bestDepth) save.bestDepth = roundedDepth;
    if (castBestCombo > save.bestCombo) save.bestCombo = castBestCombo;

    // 深度懸賞進度檢查
    advanceQuest('depth', roundedDepth, true);

    persist();
    renderUpgradeBar();
    updateTopHud();
    updateDepthRuler(0);

    if (castGold > 0 || castSliced > 0) {
      const seal = castBestCombo >= 15 || castGold >= 900 ? '極' : (castBestCombo >= 8 || castGold >= 250 ? '優' : (castSliced >= 4 ? '良' : '並'));
      $('summarySeal').textContent = seal;
      const bonusNote = newDiscoveriesThisCast.length > 0 ? ` ・ 新圖鑑 ×${newDiscoveriesThisCast.length}` : '';
      $('summaryText').textContent = `本桿進帳 +${castGold.toLocaleString()} 兩（斬獲 ${castSliced} 尾・最高 ${castBestCombo} 連斬・最深 ${roundedDepth}m${bonusNote}）`;
      $('castSummary').classList.remove('hidden');
      clearTimeout(summaryTimer);
      summaryTimer = setTimeout(() => $('castSummary').classList.add('hidden'), 4000);
    }

    if (pendingVictoryModal) {
      pendingVictoryModal = false;
      openVictoryModal();
    }

    populateOcean(140, false);
  }

  // ===== 空中斬擊、時停酒壺與「奧義・斷海一閃」 =====
  function pushSlashPoint(x, y) {
    slashTrail.push({ x, y, life: 0.19 });
    if (slashTrail.length > 28) slashTrail.shift();
  }

  function checkSkySlash(x1, y1, x2, y2) {
    if (phase !== 'sky' || iaidoFreeze > 0) return;
    const bladeUp = getUp('blade');
    let hitInThisSwipe = 0;

    // 檢查是否切開「時停酒壺」
    for (const sp of skyPickups) {
      if (!sp.launched || sp.sliced) continue;
      const d = distToSegment(sp.x, sp.y - cameraY, x1, y1, x2, y2);
      if (d <= sp.r + bladeUp.radius) {
        sp.sliced = true;
        sakeSlowTimer = 3.8;
        AUDIO.sakeSlowMo();
        shake = Math.max(shake, 8);
        spawnBurst(sp.x, sp.y, '#fde047', 20);
        spawnBurst(sp.x, sp.y, '#fca5a5', 14);
        addCalligraphy(sp.x, sp.y - 16, '時停酒壺！', '#fef08a', 34);
        addFloatText(sp.x, sp.y + 16, '慢動作滯空 3.8 秒！', '#fff9eb', 16);
      }
    }

    for (const f of skyFish) {
      if (!f.launched || f.sliced || f.hitCd > 0) continue;
      const d = distToSegment(f.x, f.y - cameraY, x1, y1, x2, y2);
      if (d <= f.radius + bladeUp.radius) {
        hitSkyFish(f, Math.atan2(y2 - y1, x2 - x1), false);
        hitInThisSwipe++;
      }
    }

    if (hitInThisSwipe >= 3) {
      const bonus = hitInThisSwipe * 48;
      earnGold(bonus, x2, y2 + cameraY - 24);
      const word = hitInThisSwipe >= 6 ? '天 斬 ！！' : (hitInThisSwipe >= 4 ? `${hitInThisSwipe}魚一閃！` : '三連閃！');
      addCalligraphy(x2, y2 + cameraY - 26, word, '#fde047', hitInThisSwipe >= 5 ? 42 : 34);
      addFloatText(x2, y2 + cameraY + 12, `+${bonus} 兩`, '#fff9eb', 18);
      advanceQuest('multi_slash', 1);
      shake = Math.max(shake, 11);
    }

    // 斬意滿 100% 自動釋放「奧義・斷海一閃」！
    if (spirit >= 100 && hasActiveSkyTargets()) {
      triggerIaidoUltimate();
    }
  }

  function hasActiveSkyTargets() {
    return skyFish.some((f) => f.launched && !f.sliced);
  }

  function triggerIaidoUltimate() {
    spirit = 0;
    updateSpiritUI();
    iaidoFreeze = 0.6;
    AUDIO.iaidoUltimate();
    shake = Math.max(shake, 22);
    advanceQuest('iaido', 1);

    // 對所有場上已升空的魚發動全屏雙倍金幣斬擊！
    for (const f of skyFish) {
      if (!f.launched || f.sliced) continue;
      if (f.species.boss && f.hp > 3) {
        // 霸主一次受到 3 刀重創！
        f.hp -= 3;
        f.vy = Math.min(-320, f.vy - 200);
        const dmgGold = Math.round(f.species.value * 0.85 * getGoldMultiplier());
        earnGold(dmgGold, f.x, f.y);
        spawnBurst(f.x, f.y, '#fde047', 18);
        addFloatText(f.x, f.y - 26, `奧義重創！+${dmgGold.toLocaleString()}`, '#fef08a', 20);
      } else {
        f.hp = 1;
        hitSkyFish(f, -0.32, true, 2.0);
      }
    }
  }

  function getGoldMultiplier() {
    const bladeUp = getUp('blade');
    const title = getCurrentTitle();
    return bladeUp.mult * (1 + title.goldBonus);
  }

  function hitSkyFish(f, slashAngle, fromChain = false, extraMult = 1.0) {
    if (f.sliced) return;
    const bladeUp = getUp('blade');
    const title = getCurrentTitle();

    skyCombo += 1;
    castBestCombo = Math.max(castBestCombo, skyCombo);
    skyComboTimer = 1.55;
    updateSkyComboUI();
    advanceQuest('combo', skyCombo, true);

    if (!fromChain) {
      const evSpirit = (activeEvent && activeEvent.id === 'moonlit_sea') ? 1.6 : 1.0;
      spirit = Math.min(100, spirit + 11.5 * bladeUp.spiritRate * (1 + title.spiritBonus) * evSpirit);
      updateSpiritUI();
    }

    const comboMult = 1 + Math.min(2.0, (skyCombo - 1) * 0.085);
    const goldMult = (f.isGold ? 2.5 : 1) * getGoldMultiplier() * comboMult * extraMult;
    const baseVal = f.species.value;

    // 霸主／寶箱／晶甲龜／UFO 多刀連斬彈空機制
    if (f.hp > 1 && !fromChain) {
      f.hp -= 1;
      f.hitCd = 0.11;
      f.vy = Math.min(f.species.boss ? -310 : -260, f.vy - 185);
      f.vrot = (Math.random() - 0.5) * 12;
      const hitReward = Math.round(baseVal * (f.species.boss ? 0.25 : 0.45) * goldMult);
      earnGold(hitReward, f.x, f.y);
      AUDIO.juggleHit(f.maxHp - f.hp);
      spawnBurst(f.x, f.y, f.species.boss ? '#ef4444' : '#fde047', 12);
      addFloatText(f.x, f.y - 24, `${f.species.boss ? '破防！' : '連斬！'}+${hitReward.toLocaleString()}`, '#fef08a', 18);
      hitStop = Math.max(hitStop, 0.022);
      shake = Math.max(shake, f.species.boss ? 8 : 5);
      return;
    }

    // 正式「一刀兩斷」斬開！
    f.sliced = true;
    castSliced += 1;
    save.totalSliced += 1;
    advanceQuest('slice_total', 1);
    if (f.isGold) advanceQuest('gold_fish', 1);

    const prevTitleName = getCurrentTitle().name;
    if (!save.dex[f.species.id]) {
      save.dex[f.species.id] = 1;
      newDiscoveriesThisCast.push(f.species);
      AUDIO.newDiscovery();
      showToast(`新圖鑑登錄：${f.species.name}！`);
      const nextTitle = getCurrentTitle();
      if (nextTitle.name !== prevTitleName) {
        setTimeout(() => showToast(`稱號晉升「${nextTitle.name}」！${nextTitle.perk}`), 1600);
      }
    } else {
      save.dex[f.species.id] += 1;
    }

    const reward = Math.round(baseVal * (f.species.special === 'zap' ? 2.0 : 1.0) * goldMult);
    earnGold(reward, f.x, f.y);

    if (f.species.boss) {
      save.bossesDefeated += 1;
      advanceQuest('boss', 1);
      AUDIO.bossDefeat();
      hitStop = Math.max(hitStop, 0.075);
      shake = Math.max(shake, 20);
      addCalligraphy(f.x, f.y - 24, '霸主斬破！！', '#fef08a', 46);
      particles.push({ kind: 'ring', x: f.x, y: f.y, r: 22, maxR: 290, color: '#dc2626', life: 0.45, maxLife: 0.45 });
      if (f.species.finalBoss && !save.victoryShown) {
        save.victoryShown = true;
        pendingVictoryModal = true;
      }
    } else if (!fromChain) {
      AUDIO.slash(skyCombo);
      hitStop = Math.max(hitStop, f.species.rarity >= 3 ? 0.045 : 0.015);
      shake = Math.max(shake, f.species.rarity >= 3 ? 11 : 4.5);
    }

    // 生成真實裁切「一刀兩斷」上下兩半！
    const perpX = Math.cos(slashAngle + Math.PI / 2);
    const perpY = Math.sin(slashAngle + Math.PI / 2);
    for (const side of [-1, 1]) {
      slicedHalves.push({
        species: f.species,
        isGold: f.isGold,
        x: f.x + perpX * side * 9,
        y: f.y + perpY * side * 9,
        vx: f.vx * 0.55 + perpX * side * 135,
        vy: f.vy * 0.45 - 95 + perpY * side * 65,
        rot: slashAngle,
        vrot: side * (4.5 + Math.random() * 4),
        radius: f.radius,
        side,
        life: 1.25,
      });
    }

    // 墨點飛濺＋魚色光粒
    spawnBurst(f.x, f.y, '#1c130e', 6);
    spawnBurst(f.x, f.y, f.isGold ? '#fde047' : f.species.color, f.species.rarity >= 3 ? 22 : 11);
    addFloatText(f.x, f.y - 16, `+${reward.toLocaleString()}兩`, f.isGold || f.species.rarity >= 3 ? '#fef08a' : '#fff9eb', f.species.rarity >= 3 ? 22 : 16);

    // 特殊魚種空中連鎖爆炸／閃電
    if (f.species.special === 'bomb') {
      AUDIO.pufferBoom();
      shake = Math.max(shake, 16);
      particles.push({ kind: 'ring', x: f.x, y: f.y, r: 16, maxR: 230, color: '#fbbf24', life: 0.36, maxLife: 0.36 });
      addCalligraphy(f.x, f.y - 34, '爆裂連斬！', '#fde047', 32);
      for (const o of skyFish) {
        if (!o.sliced && o.launched && Math.hypot(o.x - f.x, o.y - f.y) < 235) {
          hitSkyFish(o, Math.atan2(o.y - f.y, o.x - f.x), true);
        }
      }
    } else if (f.species.special === 'chain' || (!fromChain && bladeUp.lightning > 0)) {
      const zaps = f.species.special === 'chain' ? 3 : bladeUp.lightning;
      let count = 0;
      for (const o of skyFish) {
        if (count >= zaps) break;
        if (!o.sliced && o.launched && Math.hypot(o.x - f.x, o.y - f.y) < 275) {
          lightnings.push({ x1: f.x, y1: f.y, x2: o.x, y2: o.y, life: 0.22, maxLife: 0.22, color: '#67e8f9' });
          hitSkyFish(o, 0, true);
          count++;
        }
      }
    }
  }

  function earnGold(amount, fromX, fromY) {
    castGold += amount;
    save.gold += amount;
    updateTopHud();

    const coinCount = Math.min(6, Math.max(1, Math.ceil(amount / 75)));
    for (let i = 0; i < coinCount; i++) {
      coins.push({
        x: fromX + (Math.random() - 0.5) * 18,
        y: fromY + (Math.random() - 0.5) * 18,
        vx: (Math.random() - 0.5) * 165,
        vy: -140 - Math.random() * 110,
        life: 0.85 + Math.random() * 0.25,
      });
    }
  }

  // ===== 漁師懸賞令系統 =====
  function advanceQuest(type, amount, isHighWaterMark = false) {
    const q = save.quest;
    if (!q || q.type !== type) return;
    q.progress = isHighWaterMark ? Math.max(q.progress, amount) : (q.progress + amount);
    if (q.progress >= q.target) {
      const reward = q.reward;
      save.gold += reward;
      save.questsDone += 1;
      AUDIO.questComplete();
      showToast(`懸賞達標【${q.title}】！獲得賞金 +${reward.toLocaleString()} 兩！`);
      save.quest = DATA.generateQuest(save, q.type);
      persist();
      updateTopHud();
      renderUpgradeBar();
    }
    updateQuestUI();
  }

  function updateQuestUI() {
    const q = save.quest;
    if (!q) return;
    $('uiQuestText').textContent = `${q.title} (${Math.min(q.target, Math.floor(q.progress))}/${q.target})`;
    $('uiQuestReward').textContent = `+${q.reward}兩`;
    $('uiQuestBar').style.width = `${Math.min(100, (q.progress / q.target) * 100)}%`;
  }

  // ===== 主更新迴圈 =====
  function loop(ts) {
    requestAnimationFrame(loop);
    const dt = Math.max(0, Math.min(0.05, (ts - lastTs) / 1000));
    lastTs = ts;

    if (iaidoFreeze > 0) {
      iaidoFreeze -= dt;
      render();
      return;
    }

    if (hitStop > 0) {
      hitStop -= dt;
      render();
      return;
    }

    time += dt;
    if (shake > 0) shake = Math.max(0, shake - dt * 36);
    if (sakeSlowTimer > 0) sakeSlowTimer = Math.max(0, sakeSlowTimer - dt);

    updateWorld(dt);
    render();
  }

  function updateWorld(dt) {
    // 1. 水中魚群游動與掠食者突襲 AI
    for (const f of waterFish) {
      let spd = f.speed;
      if (phase === 'diving' && f.species.predator) {
        const dx = hook.x - f.x;
        const dy = hook.y - f.y;
        if (f.lungeState === 'idle' && Math.abs(dy) < 120 && Math.abs(dx) < 190 && dy < 70) {
          f.lungeState = 'telegraph';
          f.lungeTimer = 0.24;
          f.dir = dx >= 0 ? 1 : -1;
        } else if (f.lungeState === 'telegraph') {
          f.lungeTimer -= dt;
          spd = 12;
          if (f.lungeTimer <= 0) {
            f.lungeState = 'dash';
            f.lungeTimer = 0.65;
          }
        } else if (f.lungeState === 'dash') {
          f.lungeTimer -= dt;
          spd = f.speed * 2.15;
          if (f.lungeTimer <= 0) f.lungeState = 'idle';
        }
      }

      f.x += f.dir * spd * dt;
      f.y = f.baseY + Math.sin(time * 2.4 + f.seed) * 7;
      if (f.x < 38) { f.x = 38; f.dir = 1; }
      if (f.x > vw - 38) { f.x = vw - 38; f.dir = -1; }
    }

    if (phase === 'idle') {
      cameraY += (0 - cameraY) * Math.min(1, dt * 6);
      hook.x = vw * 0.5 + 56;
      hook.y = surfaceY + 26 + Math.sin(time * 2.6) * 6;
    } else if (phase === 'diving') {
      const targetX = Math.max(36, Math.min(vw - 56, pointer.x));
      hook.x += (targetX - hook.x) * Math.min(1, dt * 12);

      // 檢查氣泡激流加速帶
      let inCurrent = false;
      for (const c of currents) {
        if (Math.abs(hook.x - c.x) < c.w * 0.65 && Math.abs(hook.y - c.y) < c.h * 0.55) {
          inCurrent = true;
          if (hook.currentBoost <= 0) {
            AUDIO.currentBoost();
            addFloatText(hook.x, hook.y - 20, '激流加速！', '#67e8f9', 15);
          }
          hook.currentBoost = 0.45;
        }
      }
      if (hook.currentBoost > 0) hook.currentBoost = Math.max(0, hook.currentBoost - dt);

      const depthM = Math.max(0, (hook.y - surfaceY) / PX_PER_METER);
      hook.deepestM = Math.max(hook.deepestM, depthM);
      const baseDive = Math.min(920, 345 + hook.maxDepthPx * 0.055);
      hook.y += baseDive * (inCurrent || hook.currentBoost > 0 ? 1.48 : 1.0) * dt;

      if (Math.random() < 0.48) {
        bubbles.push({ x: hook.x + (Math.random() - 0.5) * 10, y: hook.y, r: 2 + Math.random() * 3.5, vy: -42 - Math.random() * 40, life: 0.9 });
      }

      const targetCam = Math.max(0, hook.y - vh * 0.42);
      cameraY += (targetCam - cameraY) * Math.min(1, dt * 10);

      // 撿取海底錢袋與旋鋸充能玉
      checkPickupCollisions(true);

      // 碰撞魚群、霸主現身警告與擦身閃避
      for (let i = waterFish.length - 1; i >= 0; i--) {
        const f = waterFish[i];
        const dist = Math.hypot(f.x - hook.x, f.y - hook.y);

        if (f.species.boss && !bossWarnedIds.has(f.id) && Math.abs(f.y - hook.y) < 220) {
          bossWarnedIds.add(f.id);
          AUDIO.bossWarning();
          showPhaseHint(`警告！海域霸主「${f.species.name}」出沒！上拉時務必鉤起牠！`);
        }

        const hitR = f.radius * 0.76 + 13;
        if (dist < hitR && !f.drilled) {
          if (hook.drillLeft > 0 && !f.species.boss) {
            hook.drillLeft -= 1;
            f.drilled = true;
            waterFish.splice(i, 1);
            AUDIO.drillCrush();
            shake = Math.max(shake, 8);
            spawnBurst(f.x, f.y, f.species.color, 12);
            addFloatText(hook.x, hook.y - 22, `旋鋸破魚！(剩 ${hook.drillLeft})`, '#fef08a', 15);
            continue;
          } else {
            waterFish.splice(i, 1);
            hookedFish.push({ species: f.species, isGold: f.isGold, seed: f.seed, offsetX: (Math.random() - 0.5) * 16, offsetY: 16 });
            AUDIO.hookCatch(1);
            spawnBurst(f.x, f.y, '#fff9eb', 8);
            if (f.species.boss) {
              addFloatText(hook.x, hook.y - 28, `鉤住霸主「${f.species.name}」！！`, '#fef08a', 20);
            }
            startReeling();
            break;
          }
        } else if (!f.grazed && dist < hitR + 28) {
          f.grazed = true;
          hook.y += 28;
          AUDIO.graze();
          addFloatText(hook.x, hook.y - 18, '擦身加速！', '#bae6fd', 13);
        }
      }

      if (hook.y >= surfaceY + hook.maxDepthPx) {
        hook.y = surfaceY + hook.maxDepthPx;
        addFloatText(hook.x, hook.y - 26, '抵達極限深度！收竿狂掃！', '#fef08a', 18);
        startReeling();
      }

      updateDepthRuler(depthM);
    } else if (phase === 'reeling') {
      if (hook.turnPause > 0) {
        hook.turnPause -= dt;
        return;
      }

      const targetX = Math.max(36, Math.min(vw - 56, pointer.x));
      hook.x += (targetX - hook.x) * Math.min(1, dt * 13.5);

      let inCurrent = false;
      for (const c of currents) {
        if (Math.abs(hook.x - c.x) < c.w * 0.65 && Math.abs(hook.y - c.y) < c.h * 0.55) {
          inCurrent = true;
        }
      }

      const reelSpeed = Math.min(1080, 445 + hook.maxDepthPx * 0.062) * (inCurrent ? 1.25 : 1.0);
      hook.y -= reelSpeed * dt;

      const targetCam = Math.max(0, hook.y - vh * 0.52);
      cameraY += (targetCam - cameraY) * Math.min(1, dt * 10);

      checkPickupCollisions(false);

      const netUp = getUp('net');
      const magnetR = netUp.grabR * (inCurrent ? 2.15 : 1.65);

      for (let i = waterFish.length - 1; i >= 0; i--) {
        const f = waterFish[i];
        const dx = hook.x - f.x;
        const dy = hook.y - f.y;
        const dist = Math.hypot(dx, dy);
        const canFit = hookedFish.length < netUp.capacity || f.species.boss;

        if (dist < magnetR && canFit && f.species.special !== 'zap') {
          f.x += (dx / Math.max(1, dist)) * 390 * dt;
          f.y += (dy / Math.max(1, dist)) * 390 * dt;
        }

        if (dist < netUp.grabR + f.radius * 0.74) {
          if (f.species.special === 'zap' && hookedFish.length >= 2) {
            waterFish.splice(i, 1);
            // 保護霸主不被電水母震飛
            let removed = 0;
            for (let k = hookedFish.length - 1; k >= 0 && removed < 2; k--) {
              if (!hookedFish[k].species.boss) {
                hookedFish.splice(k, 1);
                removed++;
              }
            }
            hookedFish.push({ species: f.species, isGold: f.isGold, seed: f.seed, offsetX: (Math.random() - 0.5) * 26, offsetY: 16 + hookedFish.length * 4 });
            AUDIO.zap();
            shake = Math.max(shake, 10);
            spawnBurst(f.x, f.y, '#e879f9', 14);
            addFloatText(hook.x, hook.y - 24, '觸電！震飛魚群！', '#f0abfc', 16);
            updateCapacityUI();
          } else if (canFit) {
            waterFish.splice(i, 1);
            const idx = hookedFish.length;
            hookedFish.push({
              species: f.species,
              isGold: f.isGold,
              seed: f.seed,
              offsetX: (Math.random() - 0.5) * Math.min(48, 16 + idx * 1.4),
              offsetY: 14 + Math.min(82, idx * 3.2),
            });
            AUDIO.hookCatch(idx);
            spawnBurst(f.x, f.y, f.isGold ? '#fde047' : '#fff9eb', 6);
            if (f.species.boss) {
              addFloatText(hook.x, hook.y - 28, `撈起霸主「${f.species.name}」！！`, '#fef08a', 20);
            } else if (f.isGold || f.species.rarity >= 3) {
              addFloatText(hook.x, hook.y - 24, `撈獲 ${f.species.name}！`, '#fef08a', 17);
            }
            updateCapacityUI();
          }
        }
      }

      const depthM = Math.max(0, (hook.y - surfaceY) / PX_PER_METER);
      updateDepthRuler(depthM);

      if (hook.y <= surfaceY) {
        hook.y = surfaceY;
        launchToSky();
      }
    } else if (phase === 'sky') {
      const skyCam = -vh * 0.24;
      cameraY += (skyCam - cameraY) * Math.min(1, dt * 6.5);

      if (skyComboTimer > 0) {
        skyComboTimer -= dt;
        if (skyComboTimer <= 0) {
          skyCombo = 0;
          $('skyCombo').classList.add('hidden');
        }
      }

      const slowFactor = sakeSlowTimer > 0 ? 0.34 : 1.0;
      let activeCount = 0;
      let activeBoss = null;

      for (const sp of skyPickups) {
        if (sp.sliced) continue;
        if (sp.delay > 0) { sp.delay -= dt; activeCount++; continue; }
        if (!sp.launched) { sp.launched = true; spawnSplash(sp.x, surfaceY, 6, '#fef08a'); }
        const apexSlow = Math.abs(sp.vy) < 140 ? 0.65 : 1.0;
        sp.x += sp.vx * dt * apexSlow * slowFactor;
        sp.y += sp.vy * dt * apexSlow * slowFactor;
        sp.vy += sp.grav * dt * apexSlow * slowFactor;
        sp.rot += sp.vrot * dt * slowFactor;
        if (sp.x < 48) { sp.x = 48; sp.vx = Math.abs(sp.vx) * 0.7; }
        if (sp.x > vw - 68) { sp.x = vw - 68; sp.vx = -Math.abs(sp.vx) * 0.7; }
        if (sp.y > surfaceY + 42) sp.sliced = true;
        else activeCount++;
      }

      for (const f of skyFish) {
        if (f.sliced) continue;
        if (f.delay > 0) {
          f.delay -= dt;
          activeCount++;
          continue;
        }
        if (!f.launched) {
          f.launched = true;
          spawnSplash(f.x, surfaceY, f.species.boss ? 22 : 6, '#f7ecd5');
          if (f.species.boss) AUDIO.bossWarning();
        }
        if (f.hitCd > 0) f.hitCd -= dt;
        if (f.species.boss) activeBoss = f;

        const apexSlow = Math.abs(f.vy) < 160 ? (f.species.boss ? 0.45 : 0.62) : 1.0;
        f.x += f.vx * dt * apexSlow * slowFactor;
        f.y += f.vy * dt * apexSlow * slowFactor;
        f.vy += f.grav * dt * apexSlow * slowFactor;
        f.rot += f.vrot * dt * slowFactor;

        if (f.x < 46) { f.x = 46; f.vx = Math.abs(f.vx) * 0.75; }
        if (f.x > vw - 68) { f.x = vw - 68; f.vx = -Math.abs(f.vx) * 0.75; }

        if (f.y > surfaceY + 45) {
          f.sliced = true;
          spawnSplash(f.x, surfaceY, 10, '#bae6fd');
        } else {
          activeCount++;
        }
      }

      // 更新空中霸主破防條（霸主出現時暫時讓出上方中央位置，不與奇象條重疊）
      if (activeBoss) {
        $('bossBar').classList.remove('hidden');
        $('eventBanner').classList.add('hidden');
        $('uiBossName').textContent = `海域霸主・${activeBoss.species.name}`;
        $('uiBossHp').textContent = `破防連斬：剩餘 ${activeBoss.hp} 刀`;
        $('uiBossFill').style.width = `${(activeBoss.hp / activeBoss.maxHp) * 100}%`;
      } else {
        $('bossBar').classList.add('hidden');
        if (activeEvent) $('eventBanner').classList.remove('hidden');
      }

      if (activeCount === 0 && coins.length === 0 && slicedHalves.length <= 2) {
        finishCast();
      }
    }

    // 粒子與特效更新
    for (let i = slicedHalves.length - 1; i >= 0; i--) {
      const h = slicedHalves[i];
      h.life -= dt;
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      h.vy += 640 * dt;
      h.rot += h.vrot * dt;
      if (h.life <= 0) slicedHalves.splice(i, 1);
    }

    const boatX = vw * 0.5;
    for (let i = coins.length - 1; i >= 0; i--) {
      const c = coins[i];
      c.life -= dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vy += 420 * dt;
      if (c.life < 0.45) {
        c.x += (boatX - c.x) * Math.min(1, dt * 10);
        c.y += (surfaceY - 12 - c.y) * Math.min(1, dt * 10);
      }
      if (c.life <= 0) {
        coins.splice(i, 1);
        AUDIO.coin();
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.kind === 'ring') {
        const t = 1 - Math.max(0, p.life / p.maxLife);
        p.r = p.maxR * (1 - Math.pow(1 - t, 3));
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += (p.grav || 0) * dt;
      }
      if (p.life <= 0) particles.splice(i, 1);
    }

    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      b.life -= dt;
      b.y += b.vy * dt;
      if (b.life <= 0 || b.y < surfaceY) bubbles.splice(i, 1);
    }

    for (let i = slashTrail.length - 1; i >= 0; i--) {
      slashTrail[i].life -= dt;
      if (slashTrail[i].life <= 0) slashTrail.splice(i, 1);
    }

    for (let i = lightnings.length - 1; i >= 0; i--) {
      lightnings[i].life -= dt;
      if (lightnings[i].life <= 0) lightnings.splice(i, 1);
    }

    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const ft = floatTexts[i];
      ft.life -= dt;
      ft.y -= 48 * dt;
      if (ft.life <= 0) floatTexts.splice(i, 1);
    }

    for (let i = calligraphyBursts.length - 1; i >= 0; i--) {
      const cb = calligraphyBursts[i];
      cb.life -= dt;
      cb.y -= 24 * dt;
      if (cb.life <= 0) calligraphyBursts.splice(i, 1);
    }
  }

  function checkPickupCollisions(isDiving) {
    const netR = isDiving ? 28 : getUp('net').grabR + 18;
    for (const p of pickups) {
      if (p.collected) continue;
      if (Math.hypot(p.x - hook.x, p.y - hook.y) < netR + p.r) {
        p.collected = true;
        AUDIO.pickup();
        spawnBurst(p.x, p.y, '#fde047', 12);
        if (p.kind === 'gold_pouch') {
          const depthBonus = Math.round((45 + Math.max(0, (p.y - surfaceY) / PX_PER_METER) * 0.75) * getGoldMultiplier());
          earnGold(depthBonus, p.x, p.y);
          addFloatText(p.x, p.y - 22, `沉沒錢袋 +${depthBonus}兩！`, '#fef08a', 17);
        } else if (p.kind === 'drill_orb') {
          hook.drillLeft += 1;
          addFloatText(p.x, p.y - 22, `旋鋸充能！(剩 ${hook.drillLeft})`, '#67e8f9', 16);
        } else if (p.kind === 'sake_gourd') {
          hookedSakeCount += 1;
          addFloatText(p.x, p.y - 22, '撈到時停酒壺！(拋天可斬)', '#fef08a', 16);
        }
      }
    }
  }

  // ===== 渲染 =====
  function render() {
    resize();
    // 先重置矩陣與所有繪圖狀態、清除整個實體緩衝區，徹底杜絕 DPI／GPU 殘影或素色閃屏
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    ctx.setLineDash([]);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(canvas.width / vw, 0, 0, canvas.height / vh, 0, 0);

    const sx = shake > 0 ? (Math.random() - 0.5) * shake : 0;
    const sy = shake > 0 ? (Math.random() - 0.5) * shake : 0;

    ctx.save();
    ctx.translate(sx, -cameraY + sy);

    const boatX = vw * 0.5;
    const tension = phase === 'reeling' ? Math.min(1, 0.25 + hookedFish.length * 0.04) : (phase === 'diving' ? 0.2 : 0);
    const title = getCurrentTitle();

    // 視窗已深入海底時自動跳過天空與船體繪製（避免離屏超大座標導致 GPU 異常），僅保留竿尖座標
    let rodTipX = boatX + 56;
    let rodTipY = surfaceY - 68 + tension * 32;
    if (cameraY < surfaceY + 260) {
      const tip = ART.drawSkyAndBoat(ctx, vw, surfaceY, time, boatX, tension, phase, {
        activeEvent,
        boatTier: title.boatTier,
        bladeLv: save.upgrades.blade || 0,
      });
      rodTipX = tip.rodTipX;
      rodTipY = tip.rodTipY;
    }

    // 分層浮世繪海洋與 5 大視差剪影
    renderOceanLayers();

    // 海底氣泡激流帶
    for (const c of currents) {
      if (c.y + c.h < cameraY - 40 || c.y - c.h > cameraY + vh + 40) continue;
      ctx.save();
      const grad = ctx.createLinearGradient(c.x - c.w * 0.5, c.y, c.x + c.w * 0.5, c.y);
      grad.addColorStop(0, 'rgba(103, 232, 249, 0)');
      grad.addColorStop(0.5, 'rgba(103, 232, 249, 0.22)');
      grad.addColorStop(1, 'rgba(103, 232, 249, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(c.x - c.w * 0.5, c.y - c.h * 0.5, c.w, c.h);
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.45)';
      ctx.lineWidth = 2;
      for (let k = -1; k <= 1; k++) {
        const offset = ((time * 130 + k * 50) % c.h) - c.h * 0.5;
        ctx.beginPath();
        ctx.moveTo(c.x + k * 14, c.y + offset);
        ctx.lineTo(c.x + k * 14, c.y + offset + 22);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 氣泡
    for (const b of bubbles) {
      ctx.strokeStyle = 'rgba(247,236,213,0.58)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 水下奇物
    for (const p of pickups) {
      if (p.collected || p.y < cameraY - 60 || p.y > cameraY + vh + 60) continue;
      ART.drawPickup(ctx, p, time);
    }

    // 水中魚群與掠食者警告標記
    for (const f of waterFish) {
      if (f.y < cameraY - 90 || f.y > cameraY + vh + 90) continue;
      ART.drawFish(ctx, f, time, 'swim');
      if (f.lungeState === 'telegraph') {
        ctx.fillStyle = '#ef4444';
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2;
        ctx.font = '900 22px serif';
        ctx.textAlign = 'center';
        ctx.strokeText('！', f.x, f.y - f.radius - 10);
        ctx.fillText('！', f.x, f.y - f.radius - 10);
      } else if (f.species.boss) {
        ctx.fillStyle = '#fef08a';
        ctx.font = '900 12px serif';
        ctx.textAlign = 'center';
        ctx.fillText(`霸主・${f.species.name}`, f.x, f.y - f.radius - 12);
      }
    }

    // 釣線、魚鉤與上鉤魚群（將超長釣線起點裁切至鏡頭上緣附近，杜絕萬像素級貝茲曲線在快速甩動時造成 GPU 渲染異常！）
    if (phase !== 'sky') {
      let lx0 = rodTipX;
      let ly0 = rodTipY;
      const clipTopY = cameraY - 80;
      if (ly0 < clipTopY && hook.y > ly0 + 1) {
        const ratio = (clipTopY - ly0) / (hook.y - ly0);
        lx0 = rodTipX + (hook.x - rodTipX) * ratio;
        ly0 = clipTopY;
      }
      ctx.strokeStyle = 'rgba(247, 236, 213, 0.88)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(lx0, ly0);
      ctx.quadraticCurveTo((lx0 + hook.x) * 0.5, (ly0 + hook.y) * 0.5 + 14, hook.x, hook.y);
      ctx.stroke();

      if (phase === 'reeling') {
        const netUp = getUp('net');
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.42)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.arc(hook.x, hook.y, netUp.grabR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      drawHook(hook.x, hook.y, phase === 'diving' && hook.drillLeft > 0);

      for (const hf of hookedFish) {
        ART.drawFish(ctx, {
          species: hf.species,
          isGold: hf.isGold,
          x: hook.x + hf.offsetX + Math.sin(time * 18 + hf.seed) * 4,
          y: hook.y + hf.offsetY,
          dir: hf.offsetX >= 0 ? 1 : -1,
          rot: Math.sin(time * 16 + hf.seed) * 0.35,
          seed: hf.seed,
        }, time, 'panic');
      }
    }

    // 浮世繪大浪表層（僅在海面可見時繪製）
    if (cameraY < surfaceY + 120) {
      ART.drawUkiyoeWaves(ctx, vw, surfaceY, time);
    }

    // 空中酒壺奇物
    for (const sp of skyPickups) {
      if (sp.sliced || !sp.launched) continue;
      ART.drawPickup(ctx, sp, time);
      ctx.fillStyle = '#fef08a';
      ctx.font = '900 13px serif';
      ctx.textAlign = 'center';
      ctx.fillText('斬！時停酒壺', sp.x, sp.y - 30);
    }

    // 空中魚群
    for (const f of skyFish) {
      if (f.sliced || !f.launched) continue;
      ART.drawFish(ctx, f, time, 'panic');
      if (f.maxHp > 1) {
        ctx.fillStyle = f.species.boss ? '#fef08a' : '#fff9eb';
        ctx.strokeStyle = '#7f1d1d';
        ctx.lineWidth = 3;
        ctx.font = `900 ${f.species.boss ? 16 : 13}px serif`;
        ctx.textAlign = 'center';
        const txt = f.species.boss ? `破防 ×${f.hp}` : `連斬 ×${f.hp}`;
        ctx.strokeText(txt, f.x, f.y - f.radius - 12);
        ctx.fillText(txt, f.x, f.y - f.radius - 12);
      }
    }

    // 真實裁切「一刀兩斷」半身魚塊
    for (const h of slicedHalves) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, h.life);
      ART.drawSlicedHalf(ctx, h, time);
      ctx.restore();
    }

    // 天雷連鎖弧
    for (const l of lightnings) {
      ctx.save();
      ctx.globalAlpha = l.life / l.maxLife;
      ctx.strokeStyle = l.color;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(l.x1, l.y1);
      ctx.lineTo((l.x1 + l.x2) * 0.5 + (Math.random() - 0.5) * 30, (l.y1 + l.y2) * 0.5 + (Math.random() - 0.5) * 30);
      ctx.lineTo(l.x2, l.y2);
      ctx.stroke();
      ctx.restore();
    }

    // 飛回木舟的小判金幣
    for (const c of coins) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#5c2414';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, 8 * Math.abs(Math.cos(time * 12 + c.x)), 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 水花與衝擊波
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      if (p.kind === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 毛筆大字爆發特效（「三連閃！」「霸主斬破！！」「時停酒壺！」）
    for (const cb of calligraphyBursts) {
      ctx.save();
      const alpha = Math.min(1, cb.life * 2.1);
      ctx.globalAlpha = alpha;
      ctx.font = `900 ${cb.size}px "Noto Serif TC", "PingFang TC", serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#1c130e';
      ctx.lineWidth = 6;
      ctx.strokeText(cb.text, cb.x, cb.y);
      ctx.fillStyle = cb.color;
      ctx.fillText(cb.text, cb.x, cb.y);
      ctx.restore();
    }

    // 飄浮得分
    for (const ft of floatTexts) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, ft.life * 1.6);
      ctx.font = `900 ${ft.size}px "Noto Serif TC", "Microsoft JhengHei", serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(28, 19, 14, 0.8)';
      ctx.fillText(ft.text, ft.x + 1.5, ft.y + 2);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    ctx.restore();

    // 時停酒壺慢動作金色和風邊暈
    if (sakeSlowTimer > 0 && phase === 'sky') {
      ctx.save();
      const vg = ctx.createRadialGradient(vw * 0.5, vh * 0.5, Math.min(vw, vh) * 0.3, vw * 0.5, vh * 0.5, Math.max(vw, vh) * 0.72);
      vg.addColorStop(0, 'rgba(254, 240, 138, 0)');
      vg.addColorStop(1, 'rgba(245, 158, 11, 0.28)');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, vw, vh);
      ctx.restore();
    }

    // 雙層和風水墨＋金箔刀光絲帶
    if (slashTrail.length >= 2) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const goldTier = getCurrentTitle().boatTier >= 4 || (save.upgrades.blade || 0) >= 3;
      // 外層濃墨
      for (let i = 1; i < slashTrail.length; i++) {
        const p0 = slashTrail[i - 1];
        const p1 = slashTrail[i];
        const a = Math.max(0, p1.life / 0.19);
        ctx.strokeStyle = `rgba(22, 14, 10, ${a * 0.86})`;
        ctx.lineWidth = (goldTier ? 20 : 15) * a;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
      // 內層金箔閃芒（純雙層向量描邊取代每段 shadowBlur，高頻揮刀極致流暢零掉幀！）
      for (let i = 1; i < slashTrail.length; i++) {
        const p0 = slashTrail[i - 1];
        const p1 = slashTrail[i];
        const a = Math.max(0, p1.life / 0.19);
        ctx.strokeStyle = `rgba(251, 191, 36, ${a * 0.42})`;
        ctx.lineWidth = (goldTier ? 16 : 12) * a;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();

        ctx.strokeStyle = goldTier ? `rgba(254, 240, 138, ${a})` : `rgba(255, 249, 232, ${a})`;
        ctx.lineWidth = (goldTier ? 7.5 : 5.5) * a;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 「奧義・斷海一閃」黑白水墨定格全屏斬擊特效！
    if (iaidoFreeze > 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(13, 9, 7, 0.86)';
      ctx.fillRect(0, 0, vw, vh);
      // 貫穿全畫面的巨型金白居合斬線
      ctx.strokeStyle = '#fff9eb';
      ctx.shadowColor = '#fbbf24';
      ctx.shadowBlur = 28;
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(vw * 0.04, vh * 0.78);
      ctx.lineTo(vw * 0.96, vh * 0.18);
      ctx.stroke();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.font = `900 ${Math.min(64, Math.round(vw * 0.06))}px "Noto Serif TC", serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#b92b27';
      ctx.lineWidth = 8;
      ctx.strokeText('奧義・斷海一閃！', vw * 0.5, vh * 0.47);
      ctx.fillStyle = '#fff9eb';
      ctx.fillText('奧義・斷海一閃！', vw * 0.5, vh * 0.47);
      ctx.font = '900 18px "Noto Serif TC", serif';
      ctx.fillStyle = '#fde047';
      ctx.fillText('全空收割 ・ 賞金 ×2.0', vw * 0.5, vh * 0.55);
      ctx.restore();
    }

    // 微妙和紙版畫質感覆蓋層
    const pat = ART.getWashiPattern(ctx);
    if (pat) {
      ctx.save();
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, vw, vh);
      ctx.restore();
    }
  }

  function renderOceanLayers() {
    const viewTop = Math.max(surfaceY, cameraY - 40);
    const viewBot = cameraY + vh + 60;
    if (viewBot < surfaceY) return;

    for (let idx = 0; idx < DATA.BIOMES.length; idx++) {
      const b = DATA.BIOMES[idx];
      const y0 = surfaceY + b.minDepth * PX_PER_METER;
      const isLast = idx === DATA.BIOMES.length - 1;
      const y1 = surfaceY + b.maxDepth * PX_PER_METER + (isLast ? vh + 600 : 0);
      if (y1 < viewTop || y0 > viewBot) continue;

      const grad = ctx.createLinearGradient(0, y0, 0, y1);
      grad.addColorStop(0, b.topColor);
      grad.addColorStop(1, b.bottomColor);
      ctx.fillStyle = grad;
      ctx.fillRect(0, y0, vw, y1 - y0 + 2);

      // 深海浮游微塵點綴（確保全速下潛時每一屏都有層次感，絕不單調素色）
      ctx.fillStyle = b.accent;
      ctx.globalAlpha = 0.18;
      const startBand = Math.max(Math.floor(y0 / 120), Math.floor(viewTop / 120));
      const endBand = Math.min(Math.ceil(y1 / 120), Math.ceil(viewBot / 120));
      for (let band = startBand; band <= endBand; band++) {
        for (let k = 0; k < 4; k++) {
          const px = ((band * 197 + k * 311) % Math.max(200, vw));
          const py = band * 120 + ((k * 37) % 100) + Math.sin(time * 1.5 + band + k) * 8;
          if (py >= y0 && py <= y1) {
            ctx.beginPath();
            ctx.arc(px, py, 1.8 + (k % 2), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      ctx.globalAlpha = 1;

      // 繪製該海域專屬浮世繪視差背景剪影（海草/沉沒鳥居/和船殘骸/熔岩山壁/龍宮）
      ART.drawBiomeScenery(ctx, b, y0, y1, vw, time);

      if (b.minDepth > 0) {
        ctx.strokeStyle = 'rgba(247, 236, 213, 0.2)';
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.moveTo(0, y0);
        ctx.lineTo(vw, y0);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = 'rgba(247, 236, 213, 0.72)';
        ctx.font = '900 13.5px "Noto Serif TC", serif';
        ctx.fillText(`▼ ${b.minDepth}m・${b.name}`, 18, y0 + 22);
      }
    }

    if (viewTop < surfaceY + 900) {
      ctx.save();
      ctx.fillStyle = 'rgba(255, 245, 215, 0.08)';
      for (let i = 0; i < 5; i++) {
        const rx = vw * (0.12 + i * 0.2) + Math.sin(time * 0.6 + i) * 24;
        ctx.beginPath();
        ctx.moveTo(rx, surfaceY);
        ctx.lineTo(rx + 65, surfaceY);
        ctx.lineTo(rx - 75, surfaceY + 720);
        ctx.lineTo(rx - 170, surfaceY + 720);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawHook(x, y, hasDrill) {
    ctx.save();
    ctx.translate(x, y);
    if (hasDrill) {
      ctx.save();
      ctx.rotate(time * 16);
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#5c2414';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI * 2) / 6;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
        ctx.lineTo(Math.cos(a + 0.25) * 21, Math.sin(a + 0.25) * 21);
        ctx.lineTo(Math.cos(a + 0.5) * 10, Math.sin(a + 0.5) * 10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.fillStyle = '#b92b27';
    ctx.strokeStyle = '#1c130e';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, -6, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#fff9eb';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -1);
    ctx.lineTo(0, 12);
    ctx.arc(-6, 12, 6, 0, Math.PI);
    ctx.stroke();
    ctx.restore();
  }

  // ===== UI 渲染與彈窗 =====
  function renderUpgradeBar() {
    const wrap = $('upgradeList');
    wrap.innerHTML = '';

    for (const up of DATA.UPGRADES) {
      const lv = save.upgrades[up.id] || 0;
      const maxLv = up.levels.length - 1;
      const maxed = lv >= maxLv;
      const next = maxed ? up.levels[lv] : up.levels[lv + 1];
      const canBuy = !maxed && save.gold >= next.cost;

      let pipsHtml = '';
      for (let i = 1; i <= maxLv; i++) {
        pipsHtml += `<span class="up-pip ${i <= lv ? 'filled' : ''}"></span>`;
      }

      const btn = document.createElement('button');
      btn.className = `up-btn ${canBuy ? 'affordable' : ''} ${maxed ? 'maxed' : ''}`;
      btn.disabled = !canBuy;
      btn.innerHTML = `
        <span class="up-icon">${UPGRADE_SVGS[up.icon] || ''}</span>
        <span class="up-name">${up.name}</span>
        <span class="up-pips">${pipsHtml}</span>
        <span class="up-sub">${maxed ? up.levels[lv].label : next.label}</span>
        <span class="up-cost">${maxed ? '極 致' : `${next.cost.toLocaleString()} 兩`}</span>
      `;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        AUDIO.ensure();
        if (!canBuy) return;
        save.gold -= next.cost;
        save.upgrades[up.id] = lv + 1;
        persist();
        AUDIO.buy();
        renderUpgradeBar();
        updateTopHud();
      });
      wrap.appendChild(btn);
    }
  }

  function updateTopHud() {
    $('uiGold').textContent = save.gold.toLocaleString();
    const discovered = Object.keys(save.dex).length;
    $('uiDexCount').textContent = `${discovered}/${DATA.FISH_SPECIES.length}`;
    const title = getCurrentTitle();
    $('uiTitleName').textContent = title.name;
    $('titlePill').title = `${title.name}：${title.perk}`;
  }

  function updateDepthRuler(depthM) {
    const pct = Math.min(100, Math.max(0, (depthM / MAX_DEPTH_SCALE) * 100));
    $('rulerFill').style.height = `${pct}%`;
    $('rulerMarker').style.top = `${pct}%`;
    const biome = getBiomeAtDepth(depthM);
    $('uiDepthTag').textContent = `${Math.round(depthM)}m・${biome.name}`;
  }

  function updateCapacityUI() {
    const netUp = getUp('net');
    $('uiCapacity').textContent = `${hookedFish.length}/${netUp.capacity}`;
  }

  function updateSpiritUI() {
    const pct = Math.min(100, Math.round(spirit));
    $('uiSpiritBar').style.width = `${pct}%`;
    $('uiSpiritLabel').textContent = pct >= 100 ? '奧義發動!' : `${pct}%`;
    $('spiritHud').classList.toggle('ready', pct >= 85);
  }

  function updateSkyComboUI() {
    if (skyCombo >= 2) {
      const box = $('skyCombo');
      $('skyComboNum').textContent = skyCombo;
      box.classList.remove('hidden');
      box.style.animation = 'none';
      void box.offsetWidth;
      box.style.animation = '';
    }
  }

  function showPhaseHint(msg) {
    const el = $('phaseHint');
    el.textContent = msg;
    el.classList.remove('hidden');
  }

  function showToast(msg) {
    const el = $('discoveryToast');
    el.textContent = msg;
    el.classList.toggle('below-hint', !$('phaseHint').classList.contains('hidden'));
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 3400);
  }

  function openDexModal() {
    const found = Object.keys(save.dex).length;
    const curTitle = getCurrentTitle();
    $('dexStats').textContent = `已登錄 ${found} / ${DATA.FISH_SPECIES.length} 種・稱號「${curTitle.name}」・最深 ${save.bestDepth}m・討伐霸主 ${save.bossesDefeated} 次`;

    // 稱號里程碑軌
    const track = $('titleTrack');
    track.innerHTML = '';
    for (const t of DATA.TITLES) {
      const unlocked = found >= t.req;
      const isCur = t.name === curTitle.name;
      const item = document.createElement('div');
      item.className = `title-step ${unlocked ? 'unlocked' : ''} ${isCur ? 'current' : ''}`;
      item.innerHTML = `
        <div class="title-step-name">${t.req}種・${t.name}</div>
        <div class="title-step-perk">${t.perk}</div>
      `;
      track.appendChild(item);
    }

    const grid = $('dexGrid');
    grid.innerHTML = '';
    for (const sp of DATA.FISH_SPECIES) {
      const count = save.dex[sp.id] || 0;
      const unlocked = count > 0;
      const biome = getBiomeAtDepth(sp.minD);

      const card = document.createElement('div');
      card.className = `dex-card ${sp.boss ? 'boss-card' : ''} ${unlocked ? '' : 'locked'}`;
      card.innerHTML = `
        ${sp.boss ? '<span class="boss-ribbon">霸主</span>' : ''}
        <canvas class="dex-canvas" width="192" height="128"></canvas>
        <div class="dex-name">${unlocked ? sp.name : '？？？'}</div>
        <div class="dex-meta">${unlocked ? `${sp.value.toLocaleString()} 兩・已斬 ${count} 尾` : `出沒：${biome.name} (${sp.minD}m+)`}</div>
        <div class="dex-desc">${unlocked ? sp.desc : '潛入更深海域並拋天斬獲即可解鎖此浮世繪圖鑑！'}</div>
      `;

      const cv = card.querySelector('.dex-canvas');
      const cctx = cv.getContext('2d');
      cctx.save();
      if (!unlocked) cctx.filter = 'brightness(0) opacity(0.32)';
      const scale = Math.min(1.55, 36 / sp.radius);
      cctx.translate(96, 66);
      cctx.scale(scale, scale);
      ART.drawFish(cctx, { species: sp, x: 0, y: 0, dir: 1, seed: 0 }, 0.5, 'swim');
      cctx.restore();

      grid.appendChild(card);
    }

    $('dexModal').classList.remove('hidden');
  }

  function openSettingsModal() {
    resetConfirmArmed = false;
    $('btnResetSave').textContent = '重置所有存檔進度';
    syncAudioUI();
    $('careerStats').innerHTML = renderStatsHtml();
    $('settingsModal').classList.remove('hidden');
  }

  function openVictoryModal() {
    $('victoryStats').innerHTML = renderStatsHtml();
    $('victoryModal').classList.remove('hidden');
  }

  function renderStatsHtml() {
    const found = Object.keys(save.dex).length;
    return `
      <div class="stat-box"><div class="stat-lbl">最深紀錄</div><div class="stat-val">${save.bestDepth} m</div></div>
      <div class="stat-box"><div class="stat-lbl">最高空中連斬</div><div class="stat-val">${save.bestCombo} 斬</div></div>
      <div class="stat-box"><div class="stat-lbl">生涯總斬魚數</div><div class="stat-val">${save.totalSliced.toLocaleString()} 尾</div></div>
      <div class="stat-box"><div class="stat-lbl">討伐海域霸主</div><div class="stat-val">${save.bossesDefeated} 頭</div></div>
      <div class="stat-box"><div class="stat-lbl">完成漁師懸賞</div><div class="stat-val">${save.questsDone} 件</div></div>
      <div class="stat-box"><div class="stat-lbl">圖鑑收集進度</div><div class="stat-val">${found} / ${DATA.FISH_SPECIES.length}</div></div>
    `;
  }

  // ===== 特效輔助 =====
  function spawnSplash(x, y, count = 12, color = '#f7ecd5') {
    for (let i = 0; i < count; i++) {
      const a = -Math.PI * (0.15 + Math.random() * 0.7);
      const spd = 90 + Math.random() * 215;
      particles.push({
        x: x + (Math.random() - 0.5) * 20,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 2.5 + Math.random() * 4,
        grav: 540,
        color,
        life: 0.45 + Math.random() * 0.3,
        maxLife: 0.75,
      });
    }
  }

  function spawnBurst(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 225;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 2.5 + Math.random() * 4,
        grav: 240,
        color,
        life: 0.32 + Math.random() * 0.32,
        maxLife: 0.64,
      });
    }
  }

  function addFloatText(x, y, text, color = '#fff9eb', size = 16) {
    let adjustedY = y;
    for (const ft of floatTexts) {
      if (Math.abs(ft.x - x) < 110 && Math.abs(ft.y - adjustedY) < 24) {
        adjustedY -= 24;
      }
    }
    floatTexts.push({ x, y: adjustedY, text, color, size, life: 0.9 });
  }

  function addCalligraphy(x, y, text, color = '#fde047', size = 34) {
    calligraphyBursts.push({ x, y, text, color, size, life: 0.75 });
  }

  function distToSegment(px, py, x1, y1, x2, y2) {
    const l2 = (x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1);
    if (l2 === 0) return Math.hypot(px - x1, py - y1);
    const t = Math.max(0, Math.min(1, ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2));
    return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1)));
  }

  window.addEventListener('DOMContentLoaded', init);

  return {
    _debug: () => ({ phase, save, hook, activeEvent, spirit, waterFish, hookedFish, skyFish, pickups, currents }),
  };
})();
