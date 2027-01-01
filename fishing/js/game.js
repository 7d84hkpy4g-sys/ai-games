// 深海一桿：秘境居合錄 — 一桿 0m → 1200m 五層光影異界連續深潛引擎
window.SunsetCastGame = (() => {
  const DATA = window.FishingData;
  const ART = window.FishingArt;
  const AUDIO = window.FishingAudio;
  const SAVE_KEY = 'sunset_cast_chronicles_v3';
  const PX_PER_METER = 14.2;

  const $ = (id) => document.getElementById(id);
  const cleanCm = (v) => Math.max(1, Math.round(Number(v) || 0));

  const UPGRADE_SVGS = {
    line: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5"/><path d="M12 5V2M17 17l4 4"/></svg>`,
    drill: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.2 2.2M16.9 16.9l2.2 2.2M19.1 4.9l-2.2 2.2M7.1 16.9l-2.2 2.2"/></svg>`,
    net: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7c4-3 12-3 16 0l-3 12c-3 2-7 2-10 0L4 7z"/><path d="M6 11h12M8 15h8M12 5v15"/></svg>`,
    blade: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 4L9 15"/><path d="M20 4c-4 1-9 5-12 9l3 3c4-3 8-8 9-12z"/><path d="M7 13l4 4M4 20l4-4"/></svg>`,
    bait: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3l2.2 5.2L20 10l-4.5 3.6L17 19l-5-3-5 3 1.5-5.4L4 10l5.8-1.8L12 3z"/></svg>`,
  };

  let canvas = null;
  let ctx = null;
  let vw = 1280;
  let vh = 720;
  let currentDpr = 1;
  let surfaceY = 345;

  let save = loadSave();
  let surfaceBiome = DATA.getBiome(save.surfaceBiome || 'bamboo');
  let activeBiome = surfaceBiome;
  let activeDexTab = surfaceBiome.id;

  let phase = 'idle'; // 'idle' | 'diving' | 'reeling' | 'sky'
  let time = 0;
  let lastTs = 0;
  let hitStop = 0;
  let shake = 0;
  let cameraY = 0;

  let activeEvent = null;
  let spirit = 0;
  let iaidoFreeze = 0;
  let sakeSlowTimer = 0;
  let pendingVictoryModal = false;
  let resetConfirmArmed = false;

  // 單桿累積的跨層秘境環境增益（可同時疊加多個異界祝福！）
  let fireflyBonus = false;
  let leafWindBonus = false;
  let lavaVentBoost = false;
  let ruinsSpiritBuff = false;
  let voidZeroGBuff = false;

  const pointer = { x: 640, y: 360, prevX: 640, prevY: 360, down: false, speed: 0 };

  const hook = {
    x: 640,
    y: 345,
    drillLeft: 0,
    maxDepthPx: 195 * PX_PER_METER,
    deepestM: 0,
    turnPause: 0,
    currentBoost: 0,
  };

  let waterFish = [];
  let abyssZones = [];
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

  let castGold = 0;
  let castSliced = 0;
  let castBestCombo = 0;
  let skyCombo = 0;
  let skyComboTimer = 0;
  let swipeBurstCount = 0;
  let swipeBurstTimer = 0;
  let swipeBurstAwarded = false;
  let newDiscoveriesThisCast = [];
  let summaryTimer = null;
  let toastTimer = null;
  let bossWarnedIds = new Set();
  let enteredBiomesThisCast = new Set();

  // ===== 存檔系統 =====
  function loadSave() {
    const def = {
      gold: 0,
      surfaceBiome: 'bamboo',
      seals: [],
      style: 'gale',
      showcaseAll: false,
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
        seals: Array.isArray(p.seals) ? p.seals : [],
        upgrades: { ...def.upgrades, ...(p.upgrades || {}) },
        dex: { ...(p.dex || {}) },
        audioPrefs: { ...def.audioPrefs, ...(p.audioPrefs || {}) },
      };
      if (!merged.quest) merged.quest = DATA.generateQuest(merged);
      else {
        // 校正舊存檔中可能超出目前裝備能力上限的懸賞目標
        const netCap = DATA.UPGRADES[2].levels[Math.min(DATA.UPGRADES[2].levels.length - 1, merged.upgrades.net || 0)].capacity;
        const maxD = DATA.UPGRADES[0].levels[Math.min(DATA.UPGRADES[0].levels.length - 1, merged.upgrades.line || 0)].maxDepth;
        if ((merged.quest.type === 'combo' && merged.quest.target > netCap - 2) ||
            (merged.quest.type === 'depth' && merged.quest.target > maxD - 10)) {
          merged.quest = DATA.generateQuest(merged);
        }
      }
      return merged;
    } catch {
      def.quest = DATA.generateQuest(def);
      return def;
    }
  }

  function persist() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {}
  }

  function getUp(id) {
    const def = DATA.UPGRADES.find((u) => u.id === id);
    const lv = Math.min(def.levels.length - 1, save.upgrades[id] || 0);
    return def.levels[lv];
  }

  function getEffectiveMaxDepth() {
    return save.showcaseAll ? DATA.MAX_DEPTH : getUp('line').maxDepth;
  }

  function getActiveStyle() { return DATA.getStyle(save.style); }

  function getCurrentTitle() {
    const found = Object.keys(save.dex).length;
    let cur = DATA.TITLES[0];
    for (const t of DATA.TITLES) { if (found >= t.req) cur = t; }
    return cur;
  }

  function isBiomeReached(biome) {
    return save.showcaseAll || biome.index === 0 || save.bestDepth >= biome.minDepth;
  }

  function isStyleUnlocked(styleDef) {
    return save.showcaseAll || styleDef.unlockCheck(save);
  }

  function getBiomeDexCount(biomeId) {
    return DATA.getBiomeSpecies(biomeId).filter((sp) => !!save.dex[sp.id]).length;
  }

  // ===== 初始化 =====
  function init() {
    canvas = $('gameCanvas');
    ctx = canvas.getContext('2d');
    ART.preloadAll(DATA);
    resize();
    window.addEventListener('resize', resize);

    AUDIO.setSfxMuted(save.audioPrefs.sfxMuted);
    AUDIO.setBgmMuted(save.audioPrefs.bgmMuted);
    syncAudioUI();

    setActiveTheme(surfaceBiome);
    bindEvents();
    populateOcean(Math.max(220, getEffectiveMaxDepth()), false);
    updateAllHud();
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
      vw = w; vh = h; currentDpr = dpr;
      // 48% 水面位置：上方留出寬敞開闊天空（標題＋拋天狂斬絕不擠壓），下方完整展現手繪水底！
      surfaceY = Math.round(vh * 0.48);
      canvas.width = targetW;
      canvas.height = targetH;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (phase === 'idle') {
        hook.x = vw * 0.5;
        hook.y = surfaceY;
      }
    }
  }

  function setActiveTheme(biome) {
    activeBiome = biome;
    document.body.dataset.realm = biome.id;
    AUDIO.setRealm(biome.id);
    $('uiRealmName').textContent = biome.name;
  }

  function setSurfaceBiome(biomeId) {
    const b = DATA.getBiome(biomeId);
    if (!isBiomeReached(b)) return;
    surfaceBiome = b;
    save.surfaceBiome = b.id;
    activeDexTab = b.id;
    setActiveTheme(b);
    persist();
    updateAllHud();
    closeAllModals();
    showToast(b.name, 1800);
    AUDIO.pickup();
  }

  // ===== 彈窗與事件綁定 =====
  function anyModalOpen() {
    return ['atlasModal', 'stylesModal', 'dexModal', 'trophyModal', 'settingsModal', 'victoryModal']
      .some((id) => !$(id).classList.contains('hidden'));
  }

  function closeAllModals() {
    for (const id of ['atlasModal', 'stylesModal', 'dexModal', 'trophyModal', 'settingsModal', 'victoryModal']) {
      $(id).classList.add('hidden');
    }
    resetConfirmArmed = false;
    const rb = $('btnResetSave');
    if (rb) rb.textContent = '重置存檔';
  }

  function openModal(id, renderFn) {
    closeAllModals();
    if (renderFn) renderFn();
    $(id).classList.remove('hidden');
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }

  function bindEvents() {
    const updatePtr = (e) => {
      const rect = canvas.getBoundingClientRect();
      pointer.prevX = pointer.x;
      pointer.prevY = pointer.y;
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.speed = Math.hypot(pointer.x - pointer.prevX, pointer.y - pointer.prevY);
    };

    canvas.addEventListener('dragstart', (e) => e.preventDefault());
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    canvas.addEventListener('pointerdown', (e) => {
      if (anyModalOpen()) return;
      e.preventDefault();
      AUDIO.ensure();
      updatePtr(e);
      pointer.down = true;
      if (phase === 'idle') {
        startCast();
      } else if (phase === 'sky') {
        slashTrail.push({ x: pointer.x, y: pointer.y, life: 0.24, newStroke: true });
        performSlash(pointer.x, pointer.y, pointer.x + 1, pointer.y + 1);
      }
    });

    // 全視窗追蹤指標移動：滑鼠移過頂欄、深度尺或邊緣絕不卡住魚鉤！
    window.addEventListener('pointermove', (e) => {
      if (anyModalOpen()) return;
      updatePtr(e);
      if (phase === 'sky' && (pointer.down || pointer.speed > 2.2)) {
        const last = slashTrail[slashTrail.length - 1];
        const jumped = !last || Math.hypot(pointer.x - last.x, pointer.y - last.y) > 220;
        slashTrail.push({ x: pointer.x, y: pointer.y, life: 0.24, newStroke: jumped });
        if (slashTrail.length > 28) slashTrail.shift();
        performSlash(pointer.prevX, pointer.prevY, pointer.x, pointer.y);
      }
    });

    window.addEventListener('pointerup', () => { pointer.down = false; });
    window.addEventListener('pointercancel', () => { pointer.down = false; });
    window.addEventListener('blur', () => { pointer.down = false; });

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape' && anyModalOpen()) { closeAllModals(); return; }
      if ((e.code === 'Space' || e.code === 'Enter') && phase === 'idle' && !anyModalOpen()) {
        e.preventDefault();
        AUDIO.ensure();
        startCast();
      }
    });

    $('btnRealmPill').addEventListener('click', () => openModal('atlasModal', renderAtlasModal));
    $('questPill').style.cursor = 'pointer';
    $('questPill').addEventListener('click', () => {
      if (phase !== 'idle') return;
      AUDIO.ensure();
      save.quest = DATA.generateQuest(save, save.quest ? save.quest.type : null);
      persist();
      updateQuestUI();
      AUDIO.pickup();
    });
    $('btnStyleQuick').addEventListener('click', () => openModal('stylesModal', renderStylesModal));
    $('btnDex').addEventListener('click', () => openModal('dexModal', renderDexModal));
    $('btnTrophy').addEventListener('click', () => openModal('trophyModal', renderTrophyModal));
    $('btnSettings').addEventListener('click', () => openModal('settingsModal', renderSettingsModal));

    $('btnMute').addEventListener('click', () => {
      AUDIO.ensure();
      const next = !(AUDIO.isSfxMuted() && AUDIO.isBgmMuted());
      AUDIO.setMuted(next);
      save.audioPrefs.sfxMuted = next;
      save.audioPrefs.bgmMuted = next;
      persist();
      syncAudioUI();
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

    $('btnToggleShowcase').addEventListener('click', () => {
      AUDIO.ensure();
      save.showcaseAll = !save.showcaseAll;
      persist();
      renderSettingsModal();
      updateAllHud();
      updateDepthRuler(0);
      showToast(save.showcaseAll ? '鑑賞模式：開' : '鑑賞模式：關', 1800);
      AUDIO.pickup();
    });

    $('btnResetSave').addEventListener('click', () => {
      if (!resetConfirmArmed) {
        resetConfirmArmed = true;
        $('btnResetSave').textContent = '再點一次確認重置';
        return;
      }
      localStorage.removeItem(SAVE_KEY);
      save = loadSave();
      surfaceBiome = DATA.getBiome('bamboo');
      setActiveTheme(surfaceBiome);
      persist();
      populateOcean(getEffectiveMaxDepth(), false);
      updateAllHud();
      updateDepthRuler(0);
      closeAllModals();
      $('castPrompt').classList.remove('faded');
      showToast('存檔已重置', 1800);
    });

    $('btnContinueEndless').addEventListener('click', () => closeAllModals());

    document.querySelectorAll('.modal-close').forEach((btn) => btn.addEventListener('click', closeAllModals));
    document.querySelectorAll('.modal-backdrop').forEach((bd) => {
      bd.addEventListener('click', (e) => { if (e.target === bd) closeAllModals(); });
    });
  }

  function syncAudioUI() {
    const allMuted = AUDIO.isSfxMuted() && AUDIO.isBgmMuted();
    $('iconSoundOn').classList.toggle('hidden', allMuted);
    $('iconSoundOff').classList.toggle('hidden', !allMuted);
    const sfxBtn = $('btnToggleSfx');
    const bgmBtn = $('btnToggleBgm');
    if (sfxBtn) { sfxBtn.textContent = AUDIO.isSfxMuted() ? '靜音' : '開啟'; sfxBtn.classList.toggle('on', !AUDIO.isSfxMuted()); }
    if (bgmBtn) { bgmBtn.textContent = AUDIO.isBgmMuted() ? '靜音' : '開啟'; bgmBtn.classList.toggle('on', !AUDIO.isBgmMuted()); }
  }

  // ===== 動態生成 0m → 1200m 連續五層深淵生態 =====
  function rollFishSize(sp, crownBonus, isGold) {
    const luck = Math.random() + crownBonus * 0.28 + (isGold ? 0.12 : 0);
    const mult = 0.8 + Math.min(0.68, luck * 0.56);
    const cm = cleanCm(sp.baseCm * mult);
    const crown = mult >= 1.34 ? 'gold' : (mult >= 1.2 ? 'silver' : null);
    return { cm, crown, sizeScale: Math.min(1.18, Math.max(0.88, 0.9 + (mult - 0.8) * 0.42)) };
  }

  function populateOcean(targetDepthM, withEvent = true) {
    waterFish = [];
    abyssZones = [];
    pickups = [];
    bossWarnedIds = new Set();

    const baitUp = getUp('bait');
    const title = getCurrentTitle();
    const ev = withEvent ? activeEvent : null;
    const densityMult = ev ? ev.densityMult : 1.0;
    const goldChance = Math.min(0.75, baitUp.goldChance * (ev ? ev.goldMult : 1.0));
    const rareBoost = baitUp.rareBoost + title.rareBonus;
    const crownBonus = (baitUp.crownBonus || 0) + (ev && ev.id === 'golden_tide' ? 0.25 : 0);

    const maxD = Math.min(DATA.MAX_DEPTH, Math.max(200, targetDepthM + 45));
    const stepM = Math.max(6.2, 9.2 / densityMult);

    for (let d = 18; d <= maxD - 14; d += stepM) {
      const lookupD = ev && ev.deepFloat ? Math.min(DATA.MAX_DEPTH, d + 115) : d;
      const pool = DATA.FISH_SPECIES.filter((sp) => !sp.boss && lookupD >= sp.minD && lookupD <= sp.maxD);
      if (!pool.length) continue;

      const weighted = pool.map((sp) => ({
        sp,
        w: sp.rarity === 1 ? 4.3 : sp.rarity === 2 ? 2.4 + rareBoost * 0.85 : 1.15 + rareBoost * 0.95,
      }));
      const totalW = weighted.reduce((a, b) => a + b.w, 0);
      let roll = Math.random() * totalW;
      let chosen = weighted[0].sp;
      for (const item of weighted) { roll -= item.w; if (roll <= 0) { chosen = item.sp; break; } }

      const count = chosen.school ? (Math.random() < 0.6 ? 3 : 2) : 1;
      const baseDir = Math.random() < 0.5 ? 1 : -1;
      const baseX = 95 + Math.random() * Math.max(120, vw - 190);
      const baseY = surfaceY + d * PX_PER_METER;

      for (let k = 0; k < count; k++) {
        const isGold = Math.random() < goldChance;
        const { cm, crown, sizeScale } = rollFishSize(chosen, crownBonus, isGold);
        waterFish.push({
          id: Math.random().toString(36).slice(2),
          species: chosen,
          x: Math.max(60, Math.min(vw - 60, baseX + k * 42 * -baseDir)),
          y: baseY + (k - 0.5) * 20,
          vx: baseDir * chosen.speed * (0.88 + Math.random() * 0.28),
          dir: baseDir,
          radius: Math.round(chosen.radius * sizeScale),
          cm, crown, isGold,
          seed: Math.random() * 100,
          grazed: false, lungeTimer: 0,
        });
      }
    }

    // 5 大海域霸主鎮守各自異界最深處（有霸主懸賞時必定現身！）
    const wantBoss = save.quest && save.quest.type === 'boss';
    for (const b of DATA.BIOMES) {
      const bossSp = DATA.getSpecies(b.bossId);
      if (!bossSp || maxD < bossSp.minD) continue;
      const spawnChance = wantBoss ? 1.0 : (save.seals.includes(b.id) ? 0.55 : 0.85);
      if (Math.random() < spawnChance) {
        const bd = Math.min(maxD - 18, bossSp.minD + 16 + Math.random() * Math.max(10, bossSp.maxD - bossSp.minD - 28));
        const bDir = Math.random() < 0.5 ? 1 : -1;
        const isGold = Math.random() < goldChance * 0.35;
        const { cm, crown } = rollFishSize(bossSp, crownBonus + 0.15, isGold);
        waterFish.push({
          id: 'boss_' + bossSp.id,
          species: bossSp,
          x: vw * (0.28 + Math.random() * 0.44),
          y: surfaceY + bd * PX_PER_METER,
          vx: bDir * bossSp.speed,
          dir: bDir,
          radius: bossSp.radius,
          cm, crown, isGold,
          seed: Math.random() * 100,
          grazed: false, lungeTimer: 0,
        });
      }
    }

    // 依深度層佈置各異界專屬互動環境機關！
    for (const b of DATA.BIOMES) {
      if (b.minDepth > maxD) break;
      const topD = Math.max(36, b.minDepth + 28);
      const botD = Math.min(maxD - 24, b.maxDepth - 24);
      if (botD <= topD) continue;
      const zCount = 2;
      for (let i = 0; i < zCount; i++) {
        const zd = topD + ((i + 0.5) / zCount) * (botD - topD);
        abyssZones.push({
          biomeId: b.id,
          mechanicId: b.mechanicId,
          x: 140 + Math.random() * Math.max(140, vw - 280),
          y: surfaceY + zd * PX_PER_METER,
          w: b.mechanicId === 'leaf_wind' ? Math.min(380, vw * 0.42) : 78,
          h: b.mechanicId === 'leaf_wind' ? 68 : 190,
          r: 72,
          dir: i % 2 === 0 ? 1 : -1,
          used: false,
          seed: Math.random() * 50,
        });
      }
    }

    // 漂浮奇物（小判福袋、時停神酒壺）
    const pickupCount = Math.max(2, Math.floor(maxD / 115));
    for (let i = 0; i < pickupCount; i++) {
      const pd = 52 + (i + 0.4) * ((maxD - 75) / pickupCount);
      pickups.push({
        id: Math.random().toString(36).slice(2),
        kind: i % 2 === 1 ? 'sake' : 'goldbag',
        x: 110 + Math.random() * Math.max(120, vw - 220),
        y: surfaceY + pd * PX_PER_METER,
        radius: 22, seed: Math.random() * 30, collected: false,
      });
    }
  }

  // ===== 揮桿開釣 =====
  function startCast() {
    save.castsCount = (save.castsCount || 0) + 1;

    if (save.castsCount >= 3 && save.castsCount % 4 === 0) {
      activeEvent = DATA.EVENTS[Math.floor(Math.random() * DATA.EVENTS.length)];
      $('uiEventBadge').textContent = activeEvent.badge;
      $('uiEventText').textContent = activeEvent.name;
      $('eventBanner').classList.remove('hidden');
    } else {
      activeEvent = null;
      $('eventBanner').classList.add('hidden');
    }

    const maxD = getEffectiveMaxDepth();
    const drillUp = getUp('drill');

    hook.x = vw * 0.5;
    hook.y = surfaceY + 10;
    hook.drillLeft = drillUp.charges;
    hook.maxDepthPx = maxD * PX_PER_METER;
    hook.deepestM = 0;
    hook.turnPause = 0;
    hook.currentBoost = 0;

    fireflyBonus = false;
    leafWindBonus = false;
    lavaVentBoost = false;
    ruinsSpiritBuff = false;
    voidZeroGBuff = false;
    enteredBiomesThisCast = new Set(['bamboo']);

    hookedFish = [];
    hookedSakeCount = 0;
    skyFish = [];
    skyPickups = [];
    slicedHalves = [];
    coins = [];
    slashTrail = [];
    lightnings = [];
    castGold = 0;
    castSliced = 0;
    castBestCombo = 0;
    skyCombo = 0;
    skyComboTimer = 0;
    spirit = 0;
    iaidoFreeze = 0;
    sakeSlowTimer = 0;
    newDiscoveriesThisCast = [];

    setActiveTheme(surfaceBiome);
    populateOcean(maxD, true);

    phase = 'diving';
    AUDIO.setPhase('diving');
    AUDIO.castPlop();
    spawnSplash(hook.x, surfaceY, 20, activeBiome.palette.accentBright);

    $('castPrompt').classList.add('faded');
    $('upgradeBar').classList.add('diving-hide');
    $('castSummary').classList.add('hidden');
    $('bossBar').classList.add('hidden');
    $('spiritHud').classList.add('hidden');
    $('capacityBadge').classList.add('hidden');
    $('mechanicBuffBadge').classList.add('hidden');
    persist();
  }

  function showPhaseHint() {}
  function hidePhaseHint() {}

  function showToast(text, dur = 2800) {
    const el = $('discoveryToast');
    el.textContent = text;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), dur);
  }

  function pushCalligraphy(text, x, y, color, life = 1.25) {
    let ty = Math.max(145, Math.min(surfaceY - 36, y));
    for (let tries = 0; tries < 4; tries++) {
      if (!calligraphyBursts.some((c) => Math.abs(c.y - ty) < 48)) break;
      ty = ty + 54 <= surfaceY - 30 ? ty + 54 : Math.max(145, ty - 54);
    }
    calligraphyBursts.push({ text, x: Math.max(180, Math.min(vw - 180, x)), y: ty, color, life, maxLife: life });
  }

  function updateMechanicBadge() {
    const badge = $('mechanicBuffBadge');
    const tags = [];
    if (fireflyBonus) tags.push('螢火');
    if (leafWindBonus) tags.push('月風');
    if (ruinsSpiritBuff) tags.push('聖光');
    if (lavaVentBoost) tags.push('熱流');
    if (voidZeroGBuff) tags.push('星海');
    if (tags.length) { badge.textContent = tags.join('·'); badge.classList.remove('hidden'); }
    else badge.classList.add('hidden');
  }

  // ===== 主循環 =====
  function loop(ts) {
    const rawDt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    resize();

    // 開啟彈窗時安全暫停物理更新，避免中途中斷或錯過階段
    if (anyModalOpen() && phase !== 'idle') {
      render();
      requestAnimationFrame(loop);
      return;
    }

    if (hitStop > 0) {
      hitStop = Math.max(0, Math.min(0.16, hitStop) - rawDt);
      render();
      requestAnimationFrame(loop);
      return;
    }

    let dt = rawDt;
    if (iaidoFreeze > 0) {
      iaidoFreeze -= rawDt;
      dt = rawDt * 0.12;
    } else if (phase === 'sky') {
      const style = getActiveStyle();
      const bladeUp = getUp('blade');
      const sakeFactor = sakeSlowTimer > 0 ? 0.48 : 1.0;
      const zeroGFactor = voidZeroGBuff ? 0.78 : 1.0;
      dt = rawDt * Math.max(0.36, bladeUp.slowMo * style.slowMoMult * sakeFactor * zeroGFactor);
      if (sakeSlowTimer > 0) sakeSlowTimer = Math.max(0, sakeSlowTimer - rawDt);
    }

    time += dt;
    update(dt, rawDt);
    render();
    requestAnimationFrame(loop);
  }

  function update(dt, rawDt) {
    if (shake > 0) shake = Math.max(0, shake - rawDt * 34);

    if (phase === 'idle' || phase === 'diving' || phase === 'reeling') {
      for (const f of waterFish) {
        if (f.species.predator && phase === 'diving') {
          const dy = Math.abs(f.y - hook.y);
          const dx = hook.x - f.x;
          if (dy < 58 && Math.abs(dx) < 260 && f.lungeTimer <= 0) {
            f.dir = dx >= 0 ? 1 : -1;
            f.vx = f.dir * f.species.speed * 1.95;
            f.lungeTimer = 1.6;
            spawnFloatText(f.x, f.y - f.radius - 10, '!', '#ff5964', true);
          }
        }
        if (f.lungeTimer > 0) {
          f.lungeTimer -= dt;
          if (f.lungeTimer <= 0) f.vx = f.dir * f.species.speed;
        }
        f.x += f.vx * dt;
        if (f.x < 52) { f.x = 52; f.vx = Math.abs(f.vx); f.dir = 1; }
        if (f.x > vw - 52) { f.x = vw - 52; f.vx = -Math.abs(f.vx); f.dir = -1; }

        if (f.species.boss && phase === 'diving' && !bossWarnedIds.has(f.id) && Math.abs(f.y - hook.y) < 340) {
          bossWarnedIds.add(f.id);
          AUDIO.bossWarning();
          shake = Math.max(shake, 8);
          showToast(`⚠ ${f.species.name}`, 2400);
        }
      }
    }

    if (phase === 'idle') {
      cameraY += (0 - cameraY) * Math.min(1, rawDt * 6);
      updateDepthRuler(0);
    } else if (phase === 'diving') {
      updateDiving(dt);
    } else if (phase === 'reeling') {
      updateReeling(dt);
    } else if (phase === 'sky') {
      updateSky(dt, rawDt);
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * rawDt; p.y += p.vy * rawDt;
      if (p.grav) p.vy += p.grav * rawDt;
      p.life -= rawDt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      b.y -= b.vy * rawDt; b.x += Math.sin(time * 4 + b.seed) * 14 * rawDt; b.life -= rawDt;
      if (b.life <= 0) bubbles.splice(i, 1);
    }
    for (let i = slashTrail.length - 1; i >= 0; i--) {
      slashTrail[i].life -= rawDt;
      if (slashTrail[i].life <= 0) slashTrail.splice(i, 1);
    }
    for (let i = lightnings.length - 1; i >= 0; i--) {
      lightnings[i].life -= rawDt;
      if (lightnings[i].life <= 0) lightnings.splice(i, 1);
    }
    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const ft = floatTexts[i]; ft.y -= 48 * rawDt; ft.life -= rawDt;
      if (ft.life <= 0) floatTexts.splice(i, 1);
    }
    for (let i = calligraphyBursts.length - 1; i >= 0; i--) {
      calligraphyBursts[i].life -= rawDt;
      if (calligraphyBursts[i].life <= 0) calligraphyBursts.splice(i, 1);
    }
    for (let i = coins.length - 1; i >= 0; i--) {
      const c = coins[i]; c.x += c.vx * rawDt; c.y += c.vy * rawDt; c.vy += 420 * rawDt; c.life -= rawDt;
      if (c.life <= 0) coins.splice(i, 1);
    }
  }

  function updateDiving(dt) {
    const lineUp = getUp('line');
    const targetX = Math.max(46, Math.min(vw - 46, pointer.x));
    hook.x += (targetX - hook.x) * Math.min(1, dt * 13);

    let diveSpeed = (345 + hook.deepestM * 0.42) * (lineUp.diveMult || 1.0);
    if (hook.currentBoost > 0) { diveSpeed *= 1.48; hook.currentBoost -= dt; }
    hook.y += diveSpeed * dt;

    const depthM = Math.max(0, (hook.y - surfaceY) / PX_PER_METER);
    hook.deepestM = Math.max(hook.deepestM, depthM);
    if (depthM > save.bestDepth) save.bestDepth = Math.round(depthM);

    // 即時跨界偵測：隨深度無縫變換光影色調、古箏音階與深度宣告！
    const depthBiome = DATA.getBiomeAtDepth(depthM);
    if (depthBiome.id !== activeBiome.id) {
      setActiveTheme(depthBiome);
      if (!enteredBiomesThisCast.has(depthBiome.id)) {
        enteredBiomesThisCast.add(depthBiome.id);
        if (depthBiome.id === 'ruins') { ruinsSpiritBuff = true; updateMechanicBadge(); }
        if (depthBiome.id === 'void') { voidZeroGBuff = true; updateMechanicBadge(); }
        showToast(depthBiome.name, 2000);
      }
    }

    const targetCam = Math.max(0, hook.y - vh * 0.44);
    cameraY += (targetCam - cameraY) * Math.min(1, dt * 10);
    updateDepthRuler(depthM);

    if (Math.random() < 0.35) {
      bubbles.push({ x: hook.x + (Math.random() - 0.5) * 14, y: hook.y, r: 2 + Math.random() * 3.5, vy: 55 + Math.random() * 45, life: 1.1, seed: Math.random() * 10 });
    }

    // 五層異界專屬水下互動機關
    for (const z of abyssZones) {
      if (z.mechanicId === 'leaf_wind') {
        if (Math.abs(hook.x - z.x) < z.w * 0.5 && Math.abs(hook.y - z.y) < z.h * 0.5) {
          hook.x = Math.max(46, Math.min(vw - 46, hook.x + z.dir * 135 * dt));
          hook.currentBoost = 0.25;
          if (!leafWindBonus) {
            leafWindBonus = true; updateMechanicBadge(); AUDIO.currentBoost();
            spawnFloatText(hook.x, hook.y - 24, '月風', '#f4f1de', false);
          }
        }
      } else if (z.mechanicId === 'fireflies') {
        if (!z.used && Math.hypot(hook.x - z.x, hook.y - z.y) < (z.r || 68)) {
          z.used = true; fireflyBonus = true; updateMechanicBadge(); AUDIO.pickup();
          spawnBurst(z.x, z.y, '#fde047', 16);
          spawnFloatText(z.x, z.y - 18, '螢火 +35%', '#fde047', true);
        }
      } else if (z.mechanicId === 'caustic_beams') {
        if (!z.used && Math.abs(hook.x - z.x) < (z.w || 76) * 0.5 && Math.abs(hook.y - z.y) < (z.h || 190) * 0.5) {
          z.used = true; hook.drillLeft += 1; spirit = Math.min(100, spirit + 18); ruinsSpiritBuff = true;
          updateMechanicBadge(); AUDIO.pickup(); spawnBurst(hook.x, hook.y, '#72efdd', 16);
          spawnFloatText(hook.x, hook.y - 22, '+1 鋸', '#72efdd', true);
        }
      } else if (z.mechanicId === 'lava_vents') {
        if (!z.used && Math.abs(hook.x - z.x) < (z.w || 68) * 0.5 && Math.abs(hook.y - z.y) < (z.h || 200) * 0.5) {
          z.used = true; lavaVentBoost = true; updateMechanicBadge(); AUDIO.currentBoost();
          spawnBurst(hook.x, hook.y, '#ff9f1c', 18);
          spawnFloatText(hook.x, hook.y - 22, '熱流', '#ffd166', true);
        }
      } else if (z.mechanicId === 'zero_g') {
        if (!z.used && Math.hypot(hook.x - z.x, hook.y - z.y) < 54) {
          z.used = true; hook.currentBoost = 0.65; spirit = Math.min(100, spirit + 15); voidZeroGBuff = true;
          updateMechanicBadge(); AUDIO.currentBoost(); spawnBurst(z.x, z.y, '#e0aaff', 14);
          spawnFloatText(z.x, z.y - 18, '零重力', '#e0aaff', false);
        }
      }
    }

    for (const item of pickups) {
      if (item.collected) continue;
      if (Math.hypot(hook.x - item.x, hook.y - item.y) < item.radius + 20) {
        item.collected = true;
        if (item.kind === 'goldbag') {
          const bonus = Math.round(35 + hook.deepestM * 0.45 + Math.random() * 35);
          save.gold += bonus; castGold += bonus; AUDIO.pickup();
          spawnBurst(item.x, item.y, '#fde047', 14);
          spawnFloatText(item.x, item.y - 16, `+${bonus}兩`, '#fde047', true);
          updateTopHud();
        } else {
          hookedSakeCount++; AUDIO.pickup(); spawnBurst(item.x, item.y, '#72efdd', 14);
          spawnFloatText(item.x, item.y - 16, '時停酒壺', '#72efdd', true);
        }
      }
    }

    for (let i = waterFish.length - 1; i >= 0; i--) {
      const f = waterFish[i];
      const d = Math.hypot(hook.x - f.x, hook.y - f.y);
      if (d < f.radius + 14) {
        if (hook.drillLeft > 0 && !f.species.boss) {
          hook.drillLeft--; waterFish.splice(i, 1); AUDIO.drillCrush(); shake = Math.max(shake, 6);
          spawnBurst(f.x, f.y, '#fbbf24', 14);
          spawnFloatText(f.x, f.y - 18, `×${hook.drillLeft}`, '#fde047', false);
        } else {
          waterFish.splice(i, 1); hookedFish.push(f); AUDIO.hookCatch(1);
          beginReeling(); return;
        }
      } else if (!f.grazed && d < f.radius + 46) {
        f.grazed = true; spirit = Math.min(100, spirit + 8); AUDIO.graze();
        spawnFloatText(hook.x + 22, hook.y - 10, '+8%', '#e0fbfc', false);
      }
    }

    if (hook.y - surfaceY >= hook.maxDepthPx) {
      hook.y = surfaceY + hook.maxDepthPx;
      beginReeling();
    }
  }

  function beginReeling() {
    phase = 'reeling';
    hook.turnPause = 0.18;
    AUDIO.setPhase('reeling');
    const netUp = getUp('net');
    $('capacityBadge').classList.remove('hidden');
    $('uiCapacity').textContent = `${hookedFish.length}/${netUp.capacity}`;
    updateMechanicBadge();
    showPhaseHint(`快速收竿！左右滑動「納海靈網」沿途收滿魚群（上限 ${netUp.capacity} 尾）`);
  }

  function updateReeling(dt) {
    if (hook.turnPause > 0) { hook.turnPause = Math.max(0, hook.turnPause - dt); return; }

    const netUp = getUp('net');
    const targetX = Math.max(46, Math.min(vw - 46, pointer.x));
    hook.x += (targetX - hook.x) * Math.min(1, dt * 15);

    // 依深度流暢提速收竿（按住滑鼠/觸控更可 1.35× 加速拉竿，1200m 亦能在 ~4 秒內爽快拉出水面！）
    const baseReel = Math.max(600, Math.min(3600, 560 + hook.deepestM * 2.25));
    const reelSpeed = baseReel * (pointer.down ? 1.35 : 1.0);
    hook.y -= reelSpeed * dt;

    const depthM = Math.max(0, (hook.y - surfaceY) / PX_PER_METER);
    const depthBiome = depthM <= 30 ? surfaceBiome : DATA.getBiomeAtDepth(depthM);
    if (depthBiome.id !== activeBiome.id) setActiveTheme(depthBiome);

    const targetCam = Math.max(0, hook.y - vh * 0.56);
    cameraY += (targetCam - cameraY) * Math.min(1, dt * 12);
    updateDepthRuler(depthM);

    for (const z of abyssZones) {
      if (z.mechanicId === 'fireflies' && !z.used && Math.hypot(hook.x - z.x, hook.y - z.y) < (z.r || 68)) {
        z.used = true; fireflyBonus = true; updateMechanicBadge(); AUDIO.pickup();
        spawnBurst(z.x, z.y, '#fde047', 16);
        spawnFloatText(z.x, z.y - 18, '螢火 +35%', '#fde047', true);
      }
    }

    for (const item of pickups) {
      if (item.collected) continue;
      if (Math.hypot(hook.x - item.x, hook.y - item.y) < netUp.grabR + 18) {
        item.collected = true;
        if (item.kind === 'goldbag') {
          const bonus = Math.round(40 + depthM * 0.45 + Math.random() * 30);
          save.gold += bonus; castGold += bonus; AUDIO.pickup();
          spawnFloatText(item.x, item.y - 16, `+${bonus}兩`, '#fde047', true);
          updateTopHud();
        } else {
          hookedSakeCount++; AUDIO.pickup();
          spawnFloatText(item.x, item.y - 16, '時停酒壺', '#72efdd', true);
        }
      }
    }

    for (let i = waterFish.length - 1; i >= 0; i--) {
      const f = waterFish[i];
      const d = Math.hypot(hook.x - f.x, hook.y - f.y);
      if (d < netUp.grabR + f.radius) {
        if (f.species.special === 'zap' && hookedFish.length > 0 && Math.random() < 0.65) {
          const dropN = Math.min(2, hookedFish.length);
          for (let k = 0; k < dropN; k++) {
            const lost = hookedFish.pop();
            if (lost && lost.species.boss) hookedFish.push(lost);
          }
          AUDIO.zap(); shake = Math.max(shake, 8);
          spawnBurst(f.x, f.y, '#c084fc', 16);
          spawnFloatText(f.x, f.y - 20, '觸電!', '#e879f9', true);
        }
        if (hookedFish.length < netUp.capacity || f.species.boss) {
          waterFish.splice(i, 1);
          hookedFish.push(f);
          AUDIO.hookCatch(hookedFish.length);
          $('uiCapacity').textContent = `${hookedFish.length}/${netUp.capacity}`;
          spawnBurst(f.x, f.y, f.isGold ? '#fde047' : activeBiome.palette.accentBright, 8);
          if (f.species.boss) spawnFloatText(f.x, f.y - 32, f.species.name, '#fde047', true);
        }
      }
    }

    if (!Number.isFinite(hook.y) || hook.y <= surfaceY) {
      hook.y = surfaceY;
      setActiveTheme(surfaceBiome);
      beginSkyPhase();
    }
  }

  // ===== 物理反推拋天狂斬（絕不撞頂藏在血條後方，滿天手繪魚華麗展開！） =====
  function beginSkyPhase() {
    phase = 'sky';
    cameraY = 0;
    hook.y = surfaceY;
    setActiveTheme(surfaceBiome);
    updateDepthRuler(0);
    AUDIO.setPhase('sky');
    AUDIO.breachLaunch();
    spawnSplash(hook.x, surfaceY, 34, activeBiome.palette.accentBright);
    shake = 10;

    $('upgradeBar').classList.add('diving-hide');
    $('castPrompt').classList.add('faded');
    $('castSummary').classList.add('hidden');
    $('capacityBadge').classList.add('hidden');

    if (hookedFish.length === 0 && hookedSakeCount === 0) {
      finishCast();
      return;
    }

    const style = getActiveStyle();
    $('uiSpiritUlt').textContent = style.ultName;
    $('uiSpiritSeal').textContent = style.seal;
    $('spiritHud').classList.remove('hidden');
    updateSpiritUI();

    // 天空安全舞台區：天花板在 y = 138px（完整低於 #bossBar 底部 ~116px！），起點在 surfaceY - 12px
    const SKY_TOP_SAFE = 138;
    const availRise = Math.max(105, surfaceY - SKY_TOP_SAFE - 18);
    const launchX = Math.max(vw * 0.25, Math.min(vw * 0.75, hook.x));
    const n = hookedFish.length;

    hookedFish.forEach((f, idx) => {
      const sp = f.species;
      const floatMult = (sp.floatBonus || 1.0) * (leafWindBonus ? 1.15 : 1.0) * (lavaVentBoost ? 1.12 : 1.0);
      const grav = (sp.boss ? 215 : 325 / floatMult) * (voidZeroGBuff ? 0.75 : 1.0);
      const targetRise = sp.boss
        ? availRise * 0.84
        : availRise * (0.48 + ((idx % 5) * 0.1) + Math.random() * 0.14);
      const vy = -Math.sqrt(2 * grav * Math.min(availRise * 0.96, targetRise));
      // 均勻扇形橫向鋪滿整個天空，不重疊在中央一條線上！
      const fanFrac = n > 1 ? (idx / (n - 1) - 0.5) : 0;
      const spreadX = sp.boss ? (Math.random() - 0.5) * 90 : fanFrac * Math.min(vw * 0.56, 460) + (Math.random() - 0.5) * 70;

      skyFish.push({
        id: f.id, species: sp,
        x: Math.max(84, Math.min(vw - 84, launchX + fanFrac * 70)),
        y: surfaceY - 14 - (idx % 4) * 10,
        vx: spreadX * 0.55,
        vy, grav,
        radius: f.radius, cm: cleanCm(f.cm), crown: f.crown, isGold: f.isGold,
        rot: 0, vRot: (Math.random() - 0.5) * 3.0,
        hp: sp.boss ? sp.bossHp : (sp.special === 'juggle' ? (sp.id === 'astral_relic' ? 6 : 5) : 1),
        maxHp: sp.boss ? sp.bossHp : (sp.special === 'juggle' ? (sp.id === 'astral_relic' ? 6 : 5) : 1),
        hitCd: 0, bossHitFlash: 0, sliced: false,
      });
    });

    for (let k = 0; k < hookedSakeCount; k++) {
      const grav = 280;
      skyPickups.push({
        kind: 'sake',
        x: launchX + (Math.random() - 0.5) * 120,
        y: surfaceY - 20,
        vx: (Math.random() - 0.5) * 150,
        vy: -Math.sqrt(2 * grav * availRise * 0.78),
        grav, radius: 26, rot: 0, vRot: 2.5, seed: k * 7,
      });
    }

    swipeBurstCount = 0;
    swipeBurstTimer = 0;
    swipeBurstAwarded = false;
    const activeBoss = skyFish.find((f) => f.species.boss);
    if (activeBoss) {
      $('uiBossImg').src = activeBoss.species.img;
      $('uiBossName').textContent = activeBoss.species.name;
      $('uiBossHp').textContent = `${activeBoss.hp} 刀`;
      $('uiBossFill').style.width = '100%';
      $('bossBar').classList.remove('hidden');
    }
  }

  function updateSky(dt, rawDt) {
    if (skyComboTimer > 0) {
      skyComboTimer -= rawDt;
      if (skyComboTimer <= 0) { skyCombo = 0; $('skyCombo').classList.add('hidden'); }
    }
    if (swipeBurstTimer > 0) {
      swipeBurstTimer -= rawDt;
      if (swipeBurstTimer <= 0) { swipeBurstCount = 0; swipeBurstAwarded = false; }
    }

    const SKY_CEIL = 132;
    for (let i = skyFish.length - 1; i >= 0; i--) {
      const f = skyFish[i];
      f.age = (f.age || 0) + rawDt;
      if (f.hitCd > 0) f.hitCd -= rawDt;
      if (f.bossHitFlash > 0) f.bossHitFlash -= rawDt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vy += f.grav * dt;
      f.rot += f.vRot * dt;

      if (f.x < 56) { f.x = 56; f.vx = Math.abs(f.vx) * 0.85; }
      if (f.x > vw - 56) { f.x = vw - 56; f.vx = -Math.abs(f.vx) * 0.85; }
      if (f.y < SKY_CEIL && f.vy < 0) { f.y = SKY_CEIL; f.vy = Math.abs(f.vy) * 0.2; }

      if (!Number.isFinite(f.y) || f.age > 14 || (f.y > surfaceY + 42 && f.vy > 0)) {
        spawnSplash(Number.isFinite(f.x) ? f.x : vw * 0.5, surfaceY, 10, activeBiome.palette.accentBright);
        skyFish.splice(i, 1);
      }
    }

    for (let i = skyPickups.length - 1; i >= 0; i--) {
      const p = skyPickups[i];
      p.age = (p.age || 0) + rawDt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.grav * dt; p.rot += p.vRot * dt;
      if (p.y < SKY_CEIL && p.vy < 0) { p.y = SKY_CEIL; p.vy = 20; }
      if (!Number.isFinite(p.y) || p.age > 14 || (p.y > surfaceY + 42 && p.vy > 0)) skyPickups.splice(i, 1);
    }

    for (let i = slicedHalves.length - 1; i >= 0; i--) {
      const h = slicedHalves[i];
      h.x += h.vx * rawDt; h.y += h.vy * rawDt; h.vy += 480 * rawDt; h.rot += h.vRot * rawDt; h.life -= rawDt;
      if (h.life <= 0) slicedHalves.splice(i, 1);
    }

    const activeBoss = skyFish.find((f) => f.species.boss);
    if (!activeBoss) $('bossBar').classList.add('hidden');

    if (skyFish.length === 0 && skyPickups.length === 0 && slicedHalves.length === 0) {
      finishCast();
    }
  }

  function segDist(x1, y1, x2, y2, px, py) {
    const dx = x2 - x1, dy = y2 - y1;
    const len2 = dx * dx + dy * dy;
    if (len2 < 0.001) return Math.hypot(px - x1, py - y1);
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function performSlash(x1, y1, x2, y2) {
    const bladeUp = getUp('blade');
    const style = getActiveStyle();
    const slashR = bladeUp.radius * style.slashRadiusMult;

    for (let i = skyPickups.length - 1; i >= 0; i--) {
      const p = skyPickups[i];
      if (segDist(x1, y1, x2, y2, p.x, p.y) <= slashR + p.radius) {
        skyPickups.splice(i, 1);
        sakeSlowTimer = 4.2;
        AUDIO.sakeSlowMo();
        spawnBurst(p.x, p.y, '#72efdd', 24);
        pushCalligraphy('時停・醉月', p.x, p.y, '#72efdd', 1.0);
      }
    }

    for (const f of [...skyFish]) {
      if (!f || !skyFish.includes(f) || f.hitCd > 0) continue;
      if (segDist(x1, y1, x2, y2, f.x, f.y) <= slashR + f.radius + 10) {
        swipeBurstTimer = 0.28;
        damageSkyFish(f, skyFish.indexOf(f), Math.atan2(y2 - y1, x2 - x1), 1);
      }
    }
  }

  function damageSkyFish(f, idx, slashAngle, dmg = 1, fromSpecial = false) {
    if (!f || !skyFish.includes(f)) return;
    const bladeUp = getUp('blade');
    const style = getActiveStyle();
    const title = getCurrentTitle();

    // 同一刀（含連鎖天雷／河豚爆彈／觸發奧義）在 0.28s 內連破 3 尾以上即穩定計入「一閃連破」！
    if (swipeBurstTimer > 0) {
      swipeBurstCount++;
      if (swipeBurstCount >= 3 && !swipeBurstAwarded) {
        swipeBurstAwarded = true;
        progressQuest('multi_slash', 1);
        pushCalligraphy(`一閃・${swipeBurstCount}連破`, f.x, Math.max(155, f.y - 24), style.color, 0.9);
      }
    }

    f.hp -= dmg;
    f.hitCd = 0.12;
    f.bossHitFlash = 0.14;
    skyCombo++;
    skyComboTimer = 2.0;
    castBestCombo = Math.max(castBestCombo, skyCombo);
    if (skyCombo > save.bestCombo) save.bestCombo = skyCombo;

    $('skyComboNum').textContent = String(skyCombo);
    $('skyCombo').classList.remove('hidden');

    // 修正深海遺跡「焦散聖光柱」×1.65 斬意充能！並提高單尾斬意至 14% 確保前期也能爽開奧義
    const ruinsBoost = (ruinsSpiritBuff || activeBiome.mechanicId === 'caustic_beams') ? 1.65 : 1.0;
    const evBoost = activeEvent && activeEvent.id === 'moonlit_sea' ? 1.8 : 1.0;
    const gain = (f.species.boss ? 20 : 14) * bladeUp.spiritRate * (1 + title.spiritBonus) * ruinsBoost * evBoost;
    spirit = Math.min(100, spirit + gain);
    updateSpiritUI();

    if (f.hp > 0) {
      // 安全中空挑飛（精準反推速度，絕不撞進 #bossBar 後方！）
      const roomUp = Math.max(48, f.y - 160);
      f.vy = -Math.sqrt(2 * f.grav * Math.min(roomUp, 115));
      f.vx = (f.x < vw * 0.5 ? 1 : -1) * (45 + Math.random() * 65);
      const chipGold = Math.round(f.species.value * 0.22 * bladeUp.mult * (1 + title.goldBonus));
      save.gold += chipGold; castGold += chipGold;
      AUDIO.juggleHit(f.maxHp - f.hp);
      shake = Math.max(shake, 7); hitStop = 0.03;
      spawnBurst(f.x, f.y, '#fde047', 16); spawnCoins(f.x, f.y, 4);
      spawnFloatText(f.x, f.y - 24, `+${chipGold}兩`, '#fde047', false);
      if (f.species.boss) {
        $('uiBossHp').textContent = `${f.hp} 刀`;
        $('uiBossFill').style.width = `${(f.hp / f.maxHp) * 100}%`;
      }
      updateTopHud();
      if (spirit >= 100 && !fromSpecial) triggerIaidoUltimate();
      return;
    }

    const realIdx = skyFish.indexOf(f);
    if (realIdx !== -1) skyFish.splice(realIdx, 1);

    castSliced++;
    save.totalSliced++;
    recordCatchInDex(f);

    const comboMult = (1 + Math.min(2.2, skyCombo * 0.06)) * style.comboGoldMult;
    const goldMult = f.isGold ? 2.6 : 1.0;
    const crownMult = f.crown === 'gold' ? 1.5 : (f.crown === 'silver' ? 1.2 : 1.0);
    const fireflyMult = fireflyBonus ? 1.35 : 1.0;
    const zapMult = f.species.special === 'zap' ? 2.0 : 1.0;
    const earned = Math.max(1, Math.round(
      f.species.value * bladeUp.mult * (1 + title.goldBonus) * comboMult * goldMult * crownMult * fireflyMult * zapMult
    ));
    save.gold += earned; castGold += earned;

    progressQuest('slice_total', 1);
    progressQuest('combo', skyCombo, true);
    if (f.isGold) progressQuest('gold_fish', 1);
    if (f.crown) progressQuest('crown_fish', 1);

    const nx = -Math.sin(slashAngle), ny = Math.cos(slashAngle);
    for (const side of [-1, 1]) {
      slicedHalves.push({
        species: f.species, radius: f.radius, isGold: f.isGold,
        x: f.x + nx * side * 8, y: f.y + ny * side * 8,
        vx: f.vx * 0.4 + nx * side * 115, vy: -95 + ny * side * 75,
        rot: slashAngle, vRot: side * (3.0 + Math.random() * 2.0), side, life: 0.78,
      });
    }

    spawnBurst(f.x, f.y, f.isGold ? '#fde047' : style.color, f.species.boss ? 42 : 18);
    spawnCoins(f.x, f.y, f.species.boss ? 22 : (f.isGold ? 10 : 5));
    const crownTag = f.crown === 'gold' ? '👑金冠 ' : (f.crown === 'silver' ? '🥈銀冠 ' : '');
    spawnFloatText(f.x, f.y - 26, `${crownTag}+${earned}兩`, f.isGold || f.species.boss ? '#fde047' : '#fffaf0', f.isGold || f.species.boss);

    if (f.species.boss) {
      AUDIO.bossDefeat(); hitStop = 0.14; shake = 18;
      save.bossesDefeated++;
      progressQuest('boss', 1);
      $('bossBar').classList.add('hidden');
      const b = DATA.getBiome(f.species.realmId);
      pushCalligraphy(`霸主斬破・${b.sealName}`, vw * 0.5, Math.max(155, vh * 0.24), '#fde047', 1.45);
      if (!save.seals.includes(b.id)) {
        save.seals.push(b.id);
        AUDIO.sealUnlock();
        showToast(`獲得【${b.sealName}】`, 3000);
      }
      if (f.species.finalBoss && !save.victoryShown) {
        save.victoryShown = true;
        pendingVictoryModal = true;
      }
    } else {
      AUDIO.slash(skyCombo);
      hitStop = Math.max(hitStop, 0.022);
      shake = Math.max(shake, 5);
    }

    if (!fromSpecial) {
      if (f.species.special === 'bomb') {
        AUDIO.pufferBoom(); shake = Math.max(shake, 14);
        spawnBurst(f.x, f.y, '#ff9f1c', 36);
        const blastR = f.species.boss ? 340 : 210;
        for (const t of skyFish.filter((o) => Math.hypot(o.x - f.x, o.y - f.y) <= blastR)) {
          const ti = skyFish.indexOf(t);
          if (ti !== -1) damageSkyFish(t, ti, 0, 2, true);
        }
      }
      const totalChain = (f.species.special === 'chain' ? 3 : 0) + bladeUp.lightning + style.extraLightning;
      if (totalChain > 0 && skyFish.length > 0) triggerChainLightning(f.x, f.y, totalChain, style.color);
    }

    updateTopHud();
    if (spirit >= 100 && !fromSpecial) triggerIaidoUltimate();
  }

  function triggerChainLightning(ox, oy, count, color) {
    const sorted = [...skyFish].sort((a, b) => Math.hypot(a.x - ox, a.y - oy) - Math.hypot(b.x - ox, b.y - oy));
    let cx = ox, cy = oy;
    for (let k = 0; k < Math.min(count, sorted.length); k++) {
      const target = sorted[k];
      if (!skyFish.includes(target)) continue;
      lightnings.push({ x1: cx, y1: cy, x2: target.x, y2: target.y, color: color || '#72efdd', life: 0.34 });
      cx = target.x; cy = target.y;
      const ti = skyFish.indexOf(target);
      if (ti !== -1) damageSkyFish(target, ti, Math.atan2(target.y - oy, target.x - ox), 1, true);
    }
  }

  function triggerIaidoUltimate() {
    spirit = 0; updateSpiritUI();
    iaidoFreeze = 0.62; shake = 16;
    const style = getActiveStyle();
    AUDIO.iaidoUltimate();
    progressQuest('iaido', 1);
    pushCalligraphy(style.ultName, vw * 0.5, Math.max(155, vh * 0.22), style.color, 1.3);

    // 上限 7 道錯落斜角居合光弧（華麗爽快絕不疊成實心長方塊遮住主角！）
    const visualBolts = Math.min(7, Math.max(4, skyFish.length));
    for (let k = 0; k < visualBolts; k++) {
      const yBase = 148 + (k / Math.max(1, visualBolts - 1)) * Math.max(80, surfaceY - 178);
      const tiltY = (k % 2 === 0 ? -1 : 1) * (32 + (k % 3) * 18);
      lightnings.push({ x1: vw * 0.08, y1: yBase - tiltY, x2: vw * 0.92, y2: yBase + tiltY, color: style.color, life: 0.38 });
    }

    const bossDmg = style.id === 'shigure' ? 4 : 3;
    for (const f of [...skyFish]) {
      if (!skyFish.includes(f)) continue;
      const ti = skyFish.indexOf(f);
      if (ti !== -1) damageSkyFish(f, ti, -0.25, f.species.boss ? bossDmg : f.hp, true);
    }
  }

  function recordCatchInDex(f) {
    const id = f.species.id;
    const prev = save.dex[id];
    const crownRank = { none: 0, silver: 1, gold: 2 };
    const newCrown = f.crown || 'none';
    const cmVal = cleanCm(f.cm);
    if (!prev) {
      save.dex[id] = { count: 1, maxCm: cmVal, crown: newCrown, goldFound: !!f.isGold };
      newDiscoveriesThisCast.push(f.species.name);
      AUDIO.newDiscovery();
    } else {
      prev.count = (prev.count || 0) + 1;
      prev.maxCm = Math.max(cleanCm(prev.maxCm), cmVal);
      if (crownRank[newCrown] > crownRank[prev.crown || 'none']) prev.crown = newCrown;
      if (f.isGold) prev.goldFound = true;
    }
  }

  function progressQuest(type, amount, isMax = false) {
    const q = save.quest;
    if (!q || q.type !== type) return;
    q.progress = isMax ? Math.max(q.progress || 0, amount) : (q.progress || 0) + amount;
    if (q.progress >= q.target) {
      save.gold += q.reward;
      save.questsDone = (save.questsDone || 0) + 1;
      AUDIO.questComplete();
      showToast(`${q.title} +${q.reward}兩`, 2400);
      save.quest = DATA.generateQuest(save, q.type);
      updateQuestUI();
    } else {
      updateQuestUI();
    }
  }

  function finishCast() {
    phase = 'idle';
    AUDIO.setPhase('idle');
    setActiveTheme(surfaceBiome);
    hidePhaseHint();
    $('spiritHud').classList.add('hidden');
    $('bossBar').classList.add('hidden');
    $('skyCombo').classList.add('hidden');
    $('capacityBadge').classList.add('hidden');
    $('mechanicBuffBadge').classList.add('hidden');
    $('upgradeBar').classList.remove('diving-hide');

    progressQuest('depth', Math.round(hook.deepestM), true);
    persist();
    updateAllHud();

    if (castSliced > 0 || castGold > 0) {
      const seal = castBestCombo >= 14 || castGold >= 600 ? '極' : (castBestCombo >= 7 ? '優' : '良');
      $('summarySeal').textContent = seal;
      const discText = newDiscoveriesThisCast.length ? `・新圖鑑 ${newDiscoveriesThisCast.length} 種` : '';
      $('summaryText').textContent = `最深 ${Math.round(hook.deepestM)}m・斬獲 ${castSliced} 尾・最高 ${castBestCombo} 連斬・進帳 +${castGold} 兩${discText}`;
      $('castSummary').classList.remove('hidden');
      clearTimeout(summaryTimer);
      summaryTimer = setTimeout(() => $('castSummary').classList.add('hidden'), 4400);
    }

    if (pendingVictoryModal) {
      pendingVictoryModal = false;
      openModal('victoryModal', renderVictoryModal);
    }
  }

  // ===== HUD 與即時底欄渲染 =====
  function updateAllHud() {
    updateTopHud();
    updateQuestUI();
    renderUpgradeBar();
  }

  function updateTopHud() {
    $('uiGold').textContent = save.gold.toLocaleString();
    $('uiDexCount').textContent = `${Object.keys(save.dex).length}/${DATA.FISH_SPECIES.length}`;
    $('uiSealCount').textContent = `${save.seals.length}/5`;
    const style = getActiveStyle();
    $('uiStyleName').textContent = style.name;
    document.querySelector('.style-dot').style.background = style.color;
    document.querySelector('.style-dot').style.boxShadow = `0 0 8px ${style.color}`;
  }

  function updateQuestUI() {
    const q = save.quest || DATA.generateQuest(save);
    save.quest = q;
    const pct = Math.min(100, Math.round(((q.progress || 0) / Math.max(1, q.target)) * 100));
    $('uiQuestText').textContent = `${q.title}（${Math.min(q.target, q.progress || 0)}/${q.target}）`;
    $('uiQuestReward').textContent = `+${q.reward}兩`;
    $('uiQuestBar').style.width = `${pct}%`;
  }

  function renderUpgradeBar() {
    const list = $('upgradeList');
    list.innerHTML = '';
    for (const u of DATA.UPGRADES) {
      const lv = save.upgrades[u.id] || 0;
      const cur = u.levels[lv];
      const next = u.levels[lv + 1];
      const canBuy = next && save.gold >= next.cost;
      const pips = u.levels.slice(1).map((_, i) => `<span class="up-pip${i < lv ? ' on' : ''}"></span>`).join('');

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `up-card${canBuy ? ' can-buy' : ''}${!next ? ' maxed' : ''}`;
      btn.disabled = !next || !canBuy;
      btn.innerHTML = `
        <div class="up-top">
          <span class="up-icon">${UPGRADE_SVGS[u.icon] || ''}</span>
          <span class="up-name">${u.name}</span>
          <span class="up-lv">Lv.${lv + 1}</span>
        </div>
        <div class="up-pips">${pips}</div>
        <div class="up-desc">${next ? next.label : cur.label}</div>
        <div class="up-cost">${next ? `${next.cost.toLocaleString()} 兩` : '★ 極境滿級'}</div>
      `;
      if (next && canBuy) {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          AUDIO.ensure();
          save.gold -= next.cost;
          save.upgrades[u.id] = lv + 1;
          AUDIO.buy();
          persist();
          updateAllHud();
          updateDepthRuler(0);
        });
      }
      list.appendChild(btn);
    }
  }

  function updateDepthRuler(depthM) {
    const pct = Math.max(0, Math.min(100, (depthM / DATA.MAX_DEPTH) * 100));
    $('rulerFill').style.height = `${pct}%`;
    $('rulerMarker').style.top = `${pct}%`;
    const limitPct = Math.min(100, (getEffectiveMaxDepth() / DATA.MAX_DEPTH) * 100);
    $('rulerLimitLine').style.top = `${limitPct}%`;
    $('uiDepthTag').textContent = `${Math.round(depthM)}m`;
  }

  function updateSpiritUI() {
    const pct = Math.round(spirit);
    $('uiSpiritBar').style.width = `${pct}%`;
    $('uiSpiritLabel').textContent = `${pct}%`;
    $('spiritHud').classList.toggle('ready', pct >= 85);
  }

  // ===== 五大功能面板渲染 =====
  function renderAtlasModal() {
    const grid = $('atlasGrid');
    grid.innerHTML = '';
    DATA.BIOMES.forEach((b) => {
      const reached = isBiomeReached(b);
      const isSurf = surfaceBiome.id === b.id;
      const sealed = save.seals.includes(b.id);
      const localDex = getBiomeDexCount(b.id);
      const swatches = [b.palette.hero, b.palette.sky, b.palette.mid, b.palette.ground, b.palette.accent]
        .map((c) => `<span class="realm-swatch" style="background:${c}"></span>`).join('');

      const card = document.createElement('div');
      card.className = `realm-card${isSurf ? ' current' : ''}${!reached ? ' locked' : ''}`;
      const statusText = isSurf ? '目前水面' : (sealed ? `★ ${b.sealName}` : (reached ? '已探索' : '未知領域'));
      const statusCls = isSurf ? 'active' : (sealed ? 'sealed' : '');

      card.innerHTML = reached ? `
        <div class="realm-card-art">
          <img src="${b.bg}" alt="${b.name}" />
          <span class="realm-status-chip ${statusCls}">${statusText}</span>
          <div class="realm-swatches">${swatches}</div>
        </div>
        <div class="realm-card-body">
          <div class="realm-card-title">
            <h3>${b.name}</h3>
            <span>${b.subName}</span>
          </div>
          <div class="realm-card-foot">
            <span class="realm-dex-mini">圖鑑 ${localDex}/6</span>
            <button class="primary-action-btn" ${isSurf ? 'disabled' : ''}>${isSurf ? '使用中' : '切換水面'}</button>
          </div>
        </div>
      ` : `
        <div class="realm-card-art">
          <img src="${b.bg}" alt="未知深淵" style="filter:brightness(0.12) blur(5px);" />
        </div>
        <div class="realm-card-body">
          <div class="realm-card-title">
            <h3>？？？</h3>
          </div>
          <div class="realm-card-foot">
            <span class="realm-dex-mini">0/6</span>
            <button class="primary-action-btn" disabled>未探索</button>
          </div>
        </div>
      `;
      const btn = card.querySelector('button');
      if (reached && !isSurf) btn.addEventListener('click', () => setSurfaceBiome(b.id));
      grid.appendChild(card);
    });
  }

  function renderStylesModal() {
    const grid = $('stylesGrid');
    grid.innerHTML = '';
    for (const s of DATA.STYLES) {
      const unlocked = isStyleUnlocked(s);
      const equipped = save.style === s.id;
      const card = document.createElement('div');
      card.className = `style-card${equipped ? ' equipped' : ''}${!unlocked ? ' locked' : ''}`;
      card.innerHTML = `
        <div class="style-card-head">
          <span class="style-seal" style="background:${unlocked ? s.color : '#475569'}">${unlocked ? s.seal : '？'}</span>
          <span style="font-size:11px;font-family:var(--font-sans);color:${equipped ? '#fde047' : 'var(--text-dim)'};font-weight:900;">
            ${equipped ? '裝備中' : (unlocked ? '已領悟' : '未解鎖')}
          </span>
        </div>
        <h3>${unlocked ? s.name : '？？？'}</h3>
        ${unlocked ? `<div class="style-ult">${s.ultName}</div><p class="style-desc">${s.desc}</p>` : '<p class="style-desc">尚未領悟。</p>'}
        <button class="primary-action-btn" ${(!unlocked || equipped) ? 'disabled' : ''}>
          ${equipped ? '裝備中' : (unlocked ? '裝備' : '未解鎖')}
        </button>
      `;
      const btn = card.querySelector('button');
      if (unlocked && !equipped) {
        btn.addEventListener('click', () => {
          save.style = s.id; AUDIO.buy(); persist(); updateAllHud(); renderStylesModal();
          showToast(s.name, 1800);
        });
      }
      grid.appendChild(card);
    }
  }

  function renderDexModal() {
    const foundTotal = Object.keys(save.dex).length;
    const goldCrowns = Object.values(save.dex).filter((d) => d.crown === 'gold').length;
    $('dexStats').textContent = `${foundTotal} / ${DATA.FISH_SPECIES.length}・金冠 ${goldCrowns}・最深 ${save.bestDepth}m`;

    $('titleTrack').innerHTML = DATA.TITLES.map((t) => {
      const ok = foundTotal >= t.req;
      return `
        <div class="title-step${ok ? ' unlocked' : ''}">
          <strong>${ok ? t.name : '？？？'}</strong>
          <span>${ok ? t.perk : `${t.req} 種`}</span>
        </div>
      `;
    }).join('');

    const tabsEl = $('dexTabs');
    tabsEl.innerHTML = '';
    for (const b of DATA.BIOMES) {
      const reached = isBiomeReached(b);
      const btn = document.createElement('button');
      btn.className = `dex-tab${activeDexTab === b.id ? ' active' : ''}`;
      btn.textContent = `${reached ? b.name : '？？？'} (${getBiomeDexCount(b.id)}/6)`;
      btn.addEventListener('click', () => { activeDexTab = b.id; renderDexModal(); });
      tabsEl.appendChild(btn);
    }

    const grid = $('dexGrid');
    grid.innerHTML = '';
    for (const sp of DATA.getBiomeSpecies(activeDexTab)) {
      const rec = save.dex[sp.id];
      const known = !!rec;
      const card = document.createElement('div');
      card.className = `dex-card${known ? '' : ' unknown'}${sp.boss ? ' boss-card' : ''}`;
      const badges = [];
      if (known && sp.boss) badges.push('<span class="dex-pill boss">霸主</span>');
      if (known && rec.crown === 'gold') badges.push('<span class="dex-pill gold">👑 金冠</span>');
      else if (known && rec.crown === 'silver') badges.push('<span class="dex-pill">🥈 銀冠</span>');
      if (known && rec.goldFound) badges.push('<span class="dex-pill gold">✦ 黃金</span>');

      card.innerHTML = `
        <div class="dex-card-top">
          <div class="dex-art-box"><img src="${sp.img}" alt="${known ? sp.name : '？？？'}" /></div>
          <div class="dex-meta">
            <h4>${known ? sp.name : '？？？'}</h4>
            <div class="dex-badges">${badges.join('')}</div>
            ${known ? `<div class="dex-stats-line">${cleanCm(rec.maxCm)} cm・×${rec.count}・${sp.value}兩</div>` : ''}
          </div>
        </div>
        ${known ? `<p class="dex-desc">${sp.desc}</p>` : ''}
      `;
      grid.appendChild(card);
    }
  }

  function renderTrophyModal() {
    $('sealRack').innerHTML = DATA.BIOMES.map((b) => {
      const earned = save.seals.includes(b.id);
      const boss = DATA.getSpecies(b.bossId);
      return `
        <div class="seal-plaque${earned ? ' earned' : ''}">
          <img src="${boss.img}" alt="${earned ? boss.name : '未知印璽'}" />
          <strong>${earned ? b.sealName : '？？？'}</strong>
          <span>${earned ? b.name : '未取得'}</span>
        </div>
      `;
    }).join('');

    const wall = $('trophyWall');
    const records = Object.entries(save.dex)
      .map(([id, rec]) => ({ sp: DATA.getSpecies(id), rec }))
      .sort((a, b) => cleanCm(b.rec.maxCm) - cleanCm(a.rec.maxCm))
      .slice(0, 8);

    if (!records.length) {
      wall.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:24px;color:var(--text-dim);font-family:var(--font-sans);">尚無標本紀錄</div>`;
      return;
    }
    wall.innerHTML = records.map(({ sp, rec }) => `
      <div class="trophy-mount">
        <img src="${sp.img}" alt="${sp.name}" />
        <h4>${sp.name}</h4>
        <div class="tm-cm">${cleanCm(rec.maxCm)} cm ${rec.crown === 'gold' ? '👑' : rec.crown === 'silver' ? '🥈' : ''}</div>
        <div class="tm-sub">${DATA.getBiome(sp.realmId).name}・斬獲 ${rec.count} 尾</div>
      </div>
    `).join('');
  }

  function renderSettingsModal() {
    syncAudioUI();
    const scBtn = $('btnToggleShowcase');
    scBtn.textContent = save.showcaseAll ? '開啟中' : '關閉';
    scBtn.classList.toggle('on', !!save.showcaseAll);
    $('careerStats').innerHTML = `
      <div class="stat-box"><span>最深深淵紀錄</span><strong>${save.bestDepth}m</strong></div>
      <div class="stat-box"><span>累計斬獲魚數</span><strong>${save.totalSliced}</strong></div>
      <div class="stat-box"><span>歷史最高連斬</span><strong>${save.bestCombo}</strong></div>
      <div class="stat-box"><span>斬破深淵霸主</span><strong>${save.bossesDefeated}</strong></div>
    `;
  }

  function renderVictoryModal() {
    $('victoryStats').innerHTML = `
      <div class="stat-box"><span>奪得深淵印璽</span><strong>${save.seals.length}/5</strong></div>
      <div class="stat-box"><span>圖鑑登錄</span><strong>${Object.keys(save.dex).length}/30</strong></div>
      <div class="stat-box"><span>最深紀錄</span><strong>${save.bestDepth}m</strong></div>
      <div class="stat-box"><span>歷史最高連斬</span><strong>${save.bestCombo}</strong></div>
    `;
  }

  // ===== 特效輔助 =====
  function spawnSplash(x, y, count, color) {
    for (let i = 0; i < count; i++) {
      const a = -Math.PI * (0.1 + Math.random() * 0.8);
      const sp = 110 + Math.random() * 240;
      particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 2.5 + Math.random() * 4, color, grav: 520, life: 0.55 + Math.random() * 0.35, maxLife: 0.9 });
    }
  }
  function spawnBurst(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 80 + Math.random() * 240;
      particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 2.2 + Math.random() * 4.2, color, grav: 240, life: 0.4 + Math.random() * 0.4, maxLife: 0.8 });
    }
  }
  function spawnCoins(x, y, count) {
    for (let i = 0; i < count; i++) {
      coins.push({ x, y, vx: (Math.random() - 0.5) * 260, vy: -140 - Math.random() * 220, life: 0.85 + Math.random() * 0.35 });
    }
  }
  function spawnFloatText(x, y, text, color = '#fde047', big = false) {
    floatTexts.push({ x: Math.max(100, Math.min(vw - 100, x)), y, text, color, big, life: 1.05, maxLife: 1.05 });
  }

  // ===== 主畫面繪製 =====
  function render() {
    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

    const style = getActiveStyle();
    const title = getCurrentTitle();

    // 1. 0m → 1200m 連續五層手繪異界深淵全景
    ART.drawContinuousAbyss(ctx, DATA, surfaceBiome, activeBiome, vw, vh, surfaceY, cameraY, PX_PER_METER, time, activeEvent);

    // 2. 五層水下專屬環境機關
    ART.drawAbyssZones(ctx, abyssZones, cameraY, vw, vh, time);

    // 3. 手繪月影斗笠釣客與紅燈漁舟（精準鎖定竿尖像素！）
    const boatScreenY = surfaceY - cameraY;
    let rodTip = { rodTipX: vw * 0.5 + 78, rodTipY: boatScreenY - 115 };
    if (boatScreenY > -220 && boatScreenY < vh + 160) {
      const tension = phase === 'reeling' ? Math.min(1, 0.35 + hookedFish.length * 0.04) : (phase === 'diving' ? 0.16 : 0);
      rodTip = ART.drawHeroAndSkiff(ctx, surfaceBiome, vw * 0.5, boatScreenY, time, phase, tension, title.boatTier, style.color);
      ART.drawWaterSurface(ctx, surfaceBiome, vw, boatScreenY, time);
    }

    // 4. 水下魚群與奇物
    if (phase === 'idle' || phase === 'diving' || phase === 'reeling') {
      for (const item of pickups) {
        if (item.collected) continue;
        const sy = item.y - cameraY;
        if (sy < -60 || sy > vh + 60) continue;
        ART.drawPickup(ctx, { ...item, y: sy }, time);
      }
      for (const f of waterFish) {
        const sy = f.y - cameraY;
        if (sy < -100 || sy > vh + 100) continue;
        ART.drawFish(ctx, { ...f, y: sy }, time, 'swim');
      }
    }

    // 5. 釣線（像素級接牢真實竿尖！）、靈網、旋鋸與上鉤魚群
    if (phase === 'diving' || phase === 'reeling') {
      const hx = hook.x;
      const hy = hook.y - cameraY;
      ctx.save();
      ctx.strokeStyle = 'rgba(244, 241, 222, 0.78)';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(rodTip.rodTipX, rodTip.rodTipY);
      ctx.quadraticCurveTo((rodTip.rodTipX + hx) * 0.5, (rodTip.rodTipY + hy) * 0.5 + 14, hx, hy);
      ctx.stroke();

      if (phase === 'reeling') {
        const netUp = getUp('net');
        ctx.strokeStyle = activeBiome.palette.accentBright;
        ctx.globalAlpha = 0.44; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
        ctx.beginPath(); ctx.arc(hx, hy, netUp.grabR, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]); ctx.globalAlpha = 1;
      }
      if (phase === 'diving' && hook.drillLeft > 0) {
        ctx.save(); ctx.translate(hx, hy + 10); ctx.rotate(time * 16);
        ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 1.4); ctx.stroke();
        ctx.restore();
      }
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(hx, hy - 10); ctx.lineTo(hx, hy + 8);
      ctx.arc(hx - 6, hy + 8, 6, 0, Math.PI, false); ctx.stroke();
      ctx.restore();

      hookedFish.forEach((f, idx) => {
        const ang = (idx * 2.3) + time * 2;
        const rad = Math.min(48, 12 + idx * 1.8);
        ART.drawFish(ctx, { ...f, x: hx + Math.cos(ang) * rad, y: hy + 14 + Math.sin(ang) * (rad * 0.65), rot: Math.sin(time * 16 + idx) * 0.35 }, time, 'panic');
      });
    }

    // 6. 空中拋天狂斬與多筆畫斷筆刀光
    if (phase === 'sky') {
      if (iaidoFreeze > 0) { ctx.fillStyle = 'rgba(8, 10, 18, 0.48)'; ctx.fillRect(0, 0, vw, vh); }
      for (const p of skyPickups) ART.drawPickup(ctx, p, time);
      for (const f of skyFish) ART.drawFish(ctx, f, time, 'panic');
      for (const h of slicedHalves) ART.drawSlicedHalf(ctx, h, time);

      // 居合刀光軌跡（高效雙層發光，零 shadowBlur 掉幀！）
      if (slashTrail.length > 1) {
        ctx.save();
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        for (let i = 1; i < slashTrail.length; i++) {
          const a = slashTrail[i - 1], b = slashTrail[i];
          if (b.newStroke) continue;
          const alpha = Math.max(0, b.life / 0.24);
          ctx.strokeStyle = style.color; ctx.globalAlpha = alpha * 0.32;
          ctx.lineWidth = Math.max(4, (i / slashTrail.length) * 22);
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          ctx.globalAlpha = alpha * 0.88;
          ctx.lineWidth = Math.max(2, (i / slashTrail.length) * 11);
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = alpha;
          ctx.lineWidth = Math.max(1, (i / slashTrail.length) * 4.5);
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
        ctx.restore();
      }
    }

    for (const ln of lightnings) {
      ctx.save();
      const midX = (ln.x1 + ln.x2) * 0.5 + (Math.random() - 0.5) * 40;
      const midY = (ln.y1 + ln.y2) * 0.5 + (Math.random() - 0.5) * 40;
      ctx.globalAlpha = Math.max(0, ln.life / 0.4) * 0.38;
      ctx.strokeStyle = ln.color; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.moveTo(ln.x1, ln.y1); ctx.lineTo(midX, midY); ctx.lineTo(ln.x2, ln.y2); ctx.stroke();
      ctx.globalAlpha = Math.max(0, ln.life / 0.4);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(ln.x1, ln.y1); ctx.lineTo(midX, midY); ctx.lineTo(ln.x2, ln.y2); ctx.stroke();
      ctx.restore();
    }
    for (const b of bubbles) {
      ctx.strokeStyle = 'rgba(240, 252, 255, 0.55)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(b.x, b.y - cameraY, b.r, 0, Math.PI * 2); ctx.stroke();
    }
    for (const p of particles) {
      const sy = (phase === 'diving' || phase === 'reeling') ? p.y - cameraY : p.y;
      ctx.save(); ctx.globalAlpha = Math.max(0, p.life / p.maxLife); ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, sy, p.r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    for (const c of coins) {
      ctx.save(); ctx.translate(c.x, c.y); ctx.fillStyle = '#fde047'; ctx.strokeStyle = '#92400e'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(0, 0, 7, 10, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    for (const ft of floatTexts) {
      const sy = (phase === 'diving' || phase === 'reeling') ? ft.y - cameraY : ft.y;
      ctx.save(); ctx.globalAlpha = Math.min(1, ft.life * 1.6);
      ctx.font = ft.big ? '900 18px "PingFang TC", system-ui' : '800 14px "PingFang TC", system-ui';
      ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(10, 12, 18, 0.9)';
      ctx.strokeText(ft.text, ft.x, sy); ctx.fillStyle = ft.color; ctx.fillText(ft.text, ft.x, sy); ctx.restore();
    }
    for (const cb of calligraphyBursts) {
      const prog = 1 - cb.life / cb.maxLife;
      ctx.save(); ctx.globalAlpha = Math.min(1, cb.life * 2.2);
      ctx.translate(cb.x, cb.y - prog * 24);
      const sc = 0.85 + Math.min(0.25, prog * 0.9);
      ctx.scale(sc, sc);
      ctx.font = '900 36px "Noto Serif TC", "Songti TC", serif'; ctx.textAlign = 'center';
      ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(11, 14, 22, 0.92)';
      ctx.strokeText(cb.text, 0, 0); ctx.fillStyle = cb.color; ctx.fillText(cb.text, 0, 0); ctx.restore();
    }

    ctx.restore();
  }

  const api = {
    init,
    setSurfaceBiome,
    startCast,
    getState: () => ({
      phase,
      surfaceBiome: surfaceBiome.id,
      activeBiome: activeBiome.id,
      gold: save.gold,
      seals: save.seals,
      dexCount: Object.keys(save.dex).length,
      style: save.style,
      showcaseAll: save.showcaseAll,
      maxDepth: getEffectiveMaxDepth(),
      waterFishCount: waterFish.length,
      skyFishCount: skyFish.length,
      hookDepthM: Math.round(Math.max(0, (hook.y - surfaceY) / PX_PER_METER)),
    }),
    _debug: {
      getSave: () => save,
      persist,
      updateAllHud,
      jumpDepthM: (m) => {
        if (phase === 'idle') startCast();
        hook.y = surfaceY + m * PX_PER_METER;
        cameraY = Math.max(0, hook.y - vh * 0.44);
        const b = DATA.getBiomeAtDepth(m);
        setActiveTheme(b);
        updateDepthRuler(m);
      },
      forceLaunchSkyWithBoss: (biomeId) => {
        const b = DATA.getBiome(biomeId || surfaceBiome.id);
        const bossSp = DATA.getSpecies(b.bossId);
        const regulars = DATA.getBiomeSpecies(b.id).filter((s) => !s.boss).slice(0, 4);
        hookedFish = regulars.map((sp) => ({
          id: Math.random().toString(36).slice(2), species: sp, radius: sp.radius, cm: cleanCm(sp.baseCm * 1.36), crown: 'gold', isGold: Math.random() < 0.4,
        }));
        hookedFish.push({
          id: 'boss_' + bossSp.id, species: bossSp, radius: bossSp.radius, cm: cleanCm(bossSp.baseCm * 1.35), crown: 'gold', isGold: false,
        });
        beginSkyPhase();
      },
      slashAllSky: () => {
        for (const f of [...skyFish]) {
          const i = skyFish.indexOf(f);
          if (i !== -1) damageSkyFish(f, i, -0.35, f.hp, false);
        }
      },
    },
  };

  window.addEventListener('DOMContentLoaded', init);
  return api;
})();
