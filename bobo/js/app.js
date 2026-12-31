// App bootstrap: Island Story Odyssey, Living Atlas Travel Interlude, 3-Socket Physical Skill Dock, Reactive Character Crest, Keybind Manager
(() => {
  const $ = id => document.getElementById(id);
  const canvas = $('game');
  const hud = $('hud');
  const footerBarEl = $('footer-bar');

  // Character Crest
  const heroCrestEl = $('hero-crest');
  const heroPortraitImg = $('hero-portrait-img');
  const heroStateTagEl = $('hero-state-tag');
  const hpNumEl = $('hp-num');
  const heartsEl = $('hearts');
  const comboBadgeEl = $('combo-badge');
  const comboTextEl = $('combo-text');
  const comboFillEl = $('combo-fill');

  // Island & Region Ribbon
  const stageRibbonEl = $('stage-ribbon');
  const stageStepEl = $('stage-step');
  const worldLabelEl = $('world-label');
  const stageNameEl = $('stage-name');
  const miniRouteEl = $('mini-route');
  const remainBoxEl = $('remain-box');
  const remainValEl = $('remain-val');

  // Boss Crest
  const bossBarEl = $('boss-bar');
  const bossPortraitRingEl = $('boss-portrait-ring');
  const bossPortraitImg = $('boss-portrait-img');
  const bossNameEl = $('boss-name');
  const bossPhaseEl = $('boss-phase');
  const bossHpTextEl = $('boss-hp-text');
  const bossTrailEl = $('boss-trail');
  const bossFillEl = $('boss-fill');
  const bossMoveEl = $('boss-move');

  // Skill Dock & Buffs
  const keyStripEl = $('key-strip');
  const skillRackEl = $('skill-rack');
  const buffSlotsEl = $('buff-slots');

  // Score & Overlays
  const scoreValEl = $('score-val');
  const bestChainValEl = $('best-chain-val');
  const barkEl = $('bark');
  const titleControlsNote = $('title-controls-note');
  const titleScreen = $('title-screen');
  const travelScreen = $('travel-screen');
  const tvPinsEl = $('tv-pins');
  const tvAvatarEl = $('tv-avatar');
  const mapScreen = $('map-screen');
  const atlasPinsEl = $('atlas-pins');
  const atlasAvatarEl = $('atlas-avatar');
  const mapProgressPill = $('map-progress-pill');
  const keysScreen = $('keys-screen');
  const keysList = $('keys-list');
  const keysStatus = $('keys-status');
  const resultScreen = $('result-screen');

  const PAINTED = {
    heartOn: `<img class="heart-img" src="assets/items/item_heart.png?v=15" alt="HP" />`,
    heartOff: `<img class="heart-img off" src="assets/items/item_heart.png?v=15" alt="" />`,
    boots: `<img src="assets/items/item_boots.png?v=15" alt="跑鞋" />`,
    candy: `<img src="assets/items/item_candy.png?v=15" alt="雙泡" />`,
    shroom: `<img src="assets/sprites/shroom.png?v=6" alt="狂歡星菇" />`
  };

  // Exact landmark pin coordinates on our hand-painted world_map.jpg!
  const ATLAS_COORDS = [
    { x: 11.8, y: 40.5 }, // 晨露果林
    { x: 36.5, y: 32.5 }, // 紅傘菇谷
    { x: 58.5, y: 25.5 }, // 風車霧嶺
    { x: 73.5, y: 29.0 }, // 茶磚古關
    { x: 86.2, y: 25.5 }, // 沸騰銅堡 (蒸氣茶壺王)
    { x: 14.0, y: 73.5 }, // 沉沒茶殿
    { x: 36.5, y: 73.5 }, // 碎冰茶橋
    { x: 54.5, y: 74.5 }, // 逆浮海溝
    { x: 68.2, y: 74.0 }, // 珊瑚迷宮
    { x: 84.5, y: 75.0 }  // 金塞漩渦 (浴缸塞子巨鯨)
  ];

  // ==================== CLEARED REGION PERSISTENCE ====================
  const CLEARED_KEY = 'pop_pop_quest_cleared_v2';
  let clearedSet = new Set();
  try {
    const arr = JSON.parse(localStorage.getItem(CLEARED_KEY) || '[]');
    if (Array.isArray(arr)) arr.forEach(id => clearedSet.add(id));
  } catch {}
  function markStageCleared(stageId) {
    if (!stageId || clearedSet.has(stageId)) return;
    clearedSet.add(stageId);
    try { localStorage.setItem(CLEARED_KEY, JSON.stringify([...clearedSet])); } catch {}
  }

  // ==================== CUSTOM KEYBINDINGS ====================
  const STORE_KEY = 'pop_pop_quest_binds_v1';
  const PRESET_WASD = { left: 'KeyA', right: 'KeyD', jump: 'Space', down: 'KeyS', spit: 'KeyJ' };
  const PRESET_ARCADE = { left: 'ArrowLeft', right: 'ArrowRight', jump: 'KeyZ', down: 'ArrowDown', spit: 'KeyX' };
  const ACTION_META = [
    { id: 'left',  label: '往左移動' },
    { id: 'right', label: '往右移動' },
    { id: 'jump',  label: '跳躍（按住落泡可跳在泡泡上）' },
    { id: 'down',  label: '下穿平台（按住＋跳）' },
    { id: 'spit',  label: '吐泡泡・反包火球（長按蓄力巨泡）' }
  ];

  function prettyKey(code) {
    const map = {
      Space: '空白鍵', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓',
      ShiftLeft: '左 Shift', ShiftRight: '右 Shift', ControlLeft: '左 Ctrl', ControlRight: '右 Ctrl',
      Enter: 'Enter', Tab: 'Tab', Semicolon: ';', Comma: ',', Period: '.', Slash: '/'
    };
    if (map[code]) return map[code];
    if (code.startsWith('Key')) return code.slice(3);
    if (code.startsWith('Digit')) return code.slice(5);
    return code;
  }

  let binds = { ...PRESET_WASD };
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      for (const m of ACTION_META) {
        if (typeof saved[m.id] === 'string' && saved[m.id]) binds[m.id] = saved[m.id];
      }
    }
  } catch {}
  function saveBinds() { try { localStorage.setItem(STORE_KEY, JSON.stringify(binds)); } catch {} }

  function refreshControlHints() {
    const L = prettyKey(binds.left), R = prettyKey(binds.right), J = prettyKey(binds.jump), D = prettyKey(binds.down), S = prettyKey(binds.spit);
    keyStripEl.innerHTML = `
      <span><kbd>${L}</kbd><kbd>${R}</kbd> 移動</span>
      <span><kbd>${J}</kbd> 跳・躍泡</span>
      <span><kbd>${S}</kbd> 吐泡・長按巨泡</span>
      <span><kbd>${D}</kbd>+<kbd>${J}</kbd> 下穿</span>
    `;
    titleControlsNote.innerHTML = `
      <kbd>${L}</kbd><kbd>${R}</kbd> 移動　·　
      <kbd>${J}</kbd> 跳躍　·　
      <kbd>${S}</kbd> 吐泡（長按蓄力巨泡）　·　
      <kbd>${D}</kbd>+<kbd>${J}</kbd> 下穿平台
    `;
  }

  let listeningAction = null;
  let prevModeBeforeModal = null;
  let returnToPauseAfterModal = false;
  let hurtClearTimer = null;
  let selectedMapIdx = 0;
  let pendingTravelNext = -1;
  let travelReadyToDepart = false;
  let lastHudSig = '';
  let lastHeroSrc = '';
  let lastBossPortrait = '';
  let lastHp = 5;

  function blurActive() {
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
  }

  function renderMiniRoute(eng) {
    const world = eng.stage.world;
    const stagesInWorld = window.LEVEL_DATA.STAGES.filter(s => s.world === world);
    miniRouteEl.innerHTML = stagesInWorld.map((st, i) => {
      const globalIdx = (world - 1) * 5 + i;
      const isNow = globalIdx === eng.stageIdx;
      const isDone = clearedSet.has(st.id) || globalIdx < eng.stageIdx;
      const cls = `mr-node${st.bossType ? ' boss' : ''}${isNow ? ' now' : isDone ? ' done' : ''}`;
      const line = i > 0 ? `<span class="mr-line${isDone || isNow ? ' done' : ''}"></span>` : '';
      return `${line}<span class="${cls}" title="${st.island}・${st.name}">${st.step}</span>`;
    }).join('');
  }

  function openTravelInterlude(fromIdx, toIdx, isFlood, eng) {
    const fromSt = fromIdx >= 0 ? window.LEVEL_DATA.STAGES[fromIdx] : null;
    const toSt = window.LEVEL_DATA.STAGES[toIdx];
    if (!toSt) return;
    if (fromSt) markStageCleared(fromSt.id);

    pendingTravelNext = toIdx;
    travelReadyToDepart = false;
    mapScreen.hidden = true;
    keysScreen.hidden = true;
    resultScreen.hidden = true;
    barkEl.hidden = true;
    blurActive();

    // Render clickable landmark pins on the travel map (clicking destination pin departs immediately!)
    tvPinsEl.innerHTML = '';
    window.LEVEL_DATA.STAGES.forEach((st, idx) => {
      const pt = ATLAS_COORDS[idx] || { x: 50, y: 50 };
      const pin = document.createElement('button');
      pin.type = 'button';
      const isDone = clearedSet.has(st.id);
      pin.className = `atlas-pin${st.world === 2 ? ' w2' : ''}${st.bossType ? ' boss' : ''}${isDone ? ' cleared' : ''}${idx === toIdx ? ' selected' : ''}`;
      pin.style.left = `${pt.x}%`;
      pin.style.top = `${pt.y}%`;
      const discInner = st.bossType === 'kettle'
        ? `<img src="assets/sprites/boss_kettle.png?v=6" alt="茶壺王" />`
        : st.bossType === 'whale'
          ? `<img src="assets/sprites/boss_whale.png?v=6" alt="巨鯨" />`
          : `<span>${st.step}</span>`;
      pin.innerHTML = `<div class="pin-disc">${discInner}</div><span class="pin-banner">${st.name}</span>`;
      pin.onclick = () => {
        pendingTravelNext = idx;
        finishTravelDepart();
      };
      tvPinsEl.appendChild(pin);
    });

    // Header & Story Journal
    const badgeEl = $('tv-badge');
    const routeEl = $('tv-route-title');
    if (isFlood) {
      badgeEl.textContent = '島嶼異變 ・ 紅茶瀑布淹沒果園！';
      routeEl.textContent = `微風茶果島 ▸ 沉沒古茶嶼・${toSt.name}`;
    } else if (fromSt) {
      badgeEl.textContent = `旅途日誌 ・【${fromSt.name}】解放成功！`;
      routeEl.textContent = `${fromSt.name} ▸ ${toSt.name}`;
    } else {
      badgeEl.textContent = '遠征啟程 ・ 序章';
      routeEl.textContent = `${toSt.island} ▸ ${toSt.name}`;
    }

    const islandPill = $('tv-island-pill');
    islandPill.textContent = toSt.island;
    islandPill.className = 'world-pill dark' + (toSt.world === 2 ? ' w2' : '');
    $('tv-region-name').textContent = toSt.name;
    $('tv-story').textContent = toSt.story;

    const skillHintEl = $('tv-skill-hint');
    if (toSt.skillPos && (!eng || !eng.hasSkill(toSt.skillPos.id))) {
      const sk = window.LEVEL_DATA.SKILLS.find(s => s.id === toSt.skillPos.id);
      skillHintEl.textContent = `本區可實地拾取【${sk ? sk.name : '古代技能核'}】`;
      skillHintEl.hidden = false;
    } else {
      skillHintEl.hidden = true;
    }

    $('btn-travel-go').textContent = `出發前往【${toSt.name}】（${prettyKey(binds.jump)} / Enter）`;

    // Position Mini DeepSeek at the starting landmark, then smoothly hop across the atlas to the destination!
    const startPt = ATLAS_COORDS[fromIdx >= 0 ? fromIdx : toIdx];
    const destPt = ATLAS_COORDS[toIdx];
    tvAvatarEl.style.transition = 'none';
    tvAvatarEl.style.left = `${startPt.x}%`;
    tvAvatarEl.style.top = `${startPt.y}%`;
    travelScreen.hidden = false;

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        tvAvatarEl.style.transition = '';
        tvAvatarEl.style.left = `${destPt.x}%`;
        tvAvatarEl.style.top = `${destPt.y}%`;
      });
    });

    // Short 0.35s guard against accidental key repeat, while clicking button works IMMEDIATELY!
    setTimeout(() => { travelReadyToDepart = true; }, 350);
  }

  function finishTravelDepart() {
    if (travelScreen.hidden || pendingTravelNext < 0) return;
    const next = pendingTravelNext;
    pendingTravelNext = -1;
    travelReadyToDepart = false;
    travelScreen.hidden = true;
    mapScreen.hidden = true;
    hud.hidden = false;
    footerBarEl.hidden = false;
    blurActive();
    engine.departToStage(next);
  }

  $('btn-travel-go').onclick = finishTravelDepart;

  const engine = new window.PopGame(canvas, {
    onBark(text) {
      if (!text) { barkEl.hidden = true; return; }
      barkEl.textContent = text;
      barkEl.hidden = false;
    },
    onStageChange(eng) {
      stageRibbonEl.classList.toggle('w2', eng.stage.world === 2);
      stageStepEl.textContent = eng.stage.step || '島';
      worldLabelEl.textContent = eng.stage.island;
      stageNameEl.textContent = eng.stage.name;
      footerBarEl.hidden = eng.mode === 'title';
      renderMiniRoute(eng);
      lastHudSig = '';
    },
    onStageTravel(fromIdx, toIdx, isFlood, eng) {
      openTravelInterlude(fromIdx, toIdx, isFlood, eng);
    },
    onHud(eng) {
      if (eng.mode === 'title') return;
      const p = eng.player;
      const trappedCount = eng.bubbles.filter(b => b.kind === 'trapped').length;
      const remain = eng.enemies.length + trappedCount;
      const heroPose = p.hurtAnim > 0 ? 'hurt' : (p.spitAnim > 0 ? 'spit_1' : (!p.onGround ? 'jump_up' : (eng.mode === 'clear_wait' ? 'victory' : (Math.abs(p.vx) > 40 ? 'walk_2' : 'idle_0'))));
      const heroHurt = p.invuln > 1.25 || p.hurtAnim > 0 ? 1 : 0;
      const heroBuffed = (p.bootsTimer > 0 || p.candyTimer > 0 || p.shroomTimer > 0) ? 1 : 0;
      const bossSig = eng.boss
        ? `${eng.boss.type}_${eng.boss.hp}_${Math.round(eng.boss.displayHp)}_${eng.boss.phase}_${eng.boss.hurtFlash > 0 ? 1 : 0}_${eng.boss.actionName || ''}`
        : 'nb';
      const comboVis = eng.chainTimer > 0 && eng.lastChain >= 2 ? `${eng.lastChain}_${Math.round(eng.chainTimer * 10)}` : '0';
      const skillSig = [...eng.skills].sort().join(',');
      const sig = `${p.hp}|${heroPose}|${heroHurt}|${heroBuffed}|${eng.score}|${eng.bestChain}|${remain}|${comboVis}|${bossSig}|${Math.ceil(p.bootsTimer * 2)}|${Math.ceil(p.candyTimer * 2)}|${Math.ceil(p.shroomTimer * 2)}|${skillSig}`;
      if (sig === lastHudSig) return;
      lastHudSig = sig;

      // Reactive DeepSeek Character Crest
      const targetHeroSrc = `assets/sprites/ds_${heroPose}.png?v=19`;
      if (lastHeroSrc !== targetHeroSrc) {
        heroPortraitImg.src = targetHeroSrc;
        lastHeroSrc = targetHeroSrc;
      }
      if (p.hp < lastHp) {
        heroCrestEl.classList.remove('hurt');
        void heroCrestEl.offsetWidth;
        heroCrestEl.classList.add('hurt');
        if (hurtClearTimer) clearTimeout(hurtClearTimer);
        hurtClearTimer = setTimeout(() => {
          heroCrestEl.classList.remove('hurt');
          hurtClearTimer = null;
        }, 380);
      }
      lastHp = p.hp;
      heroCrestEl.classList.toggle('low-hp', p.hp <= 2 && p.hp > 0);
      heroCrestEl.classList.toggle('buffed', !!heroBuffed);

      let stateText = '備戰', stateCls = '';
      if (heroHurt) { stateText = '受傷'; stateCls = 'danger'; }
      else if (p.shroomTimer > 0) { stateText = '狂歡×3'; stateCls = 'hot'; }
      else if (p.candyTimer > 0) { stateText = '雙泡'; stateCls = 'hot'; }
      else if (p.bootsTimer > 0) { stateText = '疾速'; stateCls = 'hot'; }
      else if (heroPose === 'spit_1') { stateText = '吐泡'; }
      else if (heroPose === 'jump_up') { stateText = '躍空'; }
      else if (heroPose === 'walk_2') { stateText = '奔跑'; }
      else if (heroPose === 'victory') { stateText = '勝利'; }
      heroStateTagEl.textContent = stateText;
      heroStateTagEl.className = 'hero-state-tag' + (stateCls ? ' ' + stateCls : '');

      hpNumEl.textContent = `${p.hp}/${p.maxHp}`;
      heartsEl.innerHTML = Array.from({ length: p.maxHp }, (_, i) =>
        i < p.hp ? PAINTED.heartOn : PAINTED.heartOff
      ).join('');

      if (eng.chainTimer > 0 && eng.lastChain >= 2) {
        comboBadgeEl.hidden = false;
        comboTextEl.textContent = eng.lastChain >= 4 ? `MEGA ${eng.lastChain} 連爆!!` : `${eng.lastChain} 連爆!`;
        comboFillEl.style.width = `${Math.min(100, (eng.chainTimer / 3.2) * 100)}%`;
      } else {
        comboBadgeEl.hidden = true;
      }

      scoreValEl.textContent = String(eng.score);
      bestChainValEl.textContent = `×${eng.bestChain}`;

      // 3-Socket Physical Skill Core Rack (Lights up when PICKED UP in-world!)
      skillRackEl.innerHTML = window.LEVEL_DATA.SKILLS.map(sk => {
        const owned = eng.hasSkill(sk.id);
        return `
          <div class="skill-orb-slot${owned ? ' active' : ''}" title="${owned ? `已習得【${sk.name}】：${sk.desc}` : `未拾獲【${sk.name}】— 探索島嶼神壇親自撿取`}">
            <img src="assets/items/relic_${sk.id}.png?v=15" alt="${sk.name}" />
            <span>${sk.short}</span>
          </div>
        `;
      }).join('');

      const activeBuffs = [];
      if (p.bootsTimer > 0) activeBuffs.push({ cls: 'boots', icon: PAINTED.boots, name: '跑鞋', sec: p.bootsTimer, max: 18 });
      if (p.candyTimer > 0) activeBuffs.push({ cls: 'candy', icon: PAINTED.candy, name: '雙泡', sec: p.candyTimer, max: 16 });
      if (p.shroomTimer > 0) activeBuffs.push({ cls: 'shroom', icon: PAINTED.shroom, name: '狂歡×3', sec: p.shroomTimer, max: 8 });
      buffSlotsEl.innerHTML = activeBuffs.map(b => `
        <div class="buff-slot ${b.cls}">
          <span class="slot-art">${b.icon}</span>
          <div class="buff-slot-meta">
            <span class="buff-slot-name">${b.name}</span>
            <span class="buff-slot-sec">${Math.ceil(b.sec)}s</span>
          </div>
          <div class="buff-bar-bg"><div class="buff-bar-fill" style="width:${Math.min(100, (b.sec / b.max) * 100)}%"></div></div>
        </div>
      `).join('');

      // Boss Crest vs Control Strip in Footer Bar
      if (eng.boss && eng.boss.hp > 0) {
        remainBoxEl.classList.add('boss-tag');
        remainValEl.textContent = '強敵';
        bossBarEl.hidden = false;
        keyStripEl.hidden = true;
        bossBarEl.classList.toggle('phase2', eng.boss.phase === 2);
        bossPortraitRingEl.classList.toggle('hit', eng.boss.hurtFlash > 0);
        const targetSrc = eng.boss.type === 'whale' ? 'assets/sprites/boss_whale.png?v=6' : 'assets/sprites/boss_kettle.png?v=6';
        if (lastBossPortrait !== targetSrc) {
          bossPortraitImg.src = targetSrc;
          lastBossPortrait = targetSrc;
        }
        bossNameEl.textContent = eng.boss.name;
        bossPhaseEl.textContent = eng.boss.phase === 2 ? '狂暴 PHASE 2' : 'PHASE 1';
        bossHpTextEl.textContent = `${eng.boss.hp} / ${eng.boss.maxHp}`;
        bossFillEl.style.width = `${Math.max(0, (eng.boss.hp / eng.boss.maxHp) * 100)}%`;
        bossTrailEl.style.width = `${Math.max(0, (eng.boss.displayHp / eng.boss.maxHp) * 100)}%`;
        bossMoveEl.textContent = eng.boss.actionName || '警戒中';
        const isWarn = eng.boss.telegraph > 0 || eng.boss.diveWarn > 0 || eng.boss.sucking > 0 || eng.boss.slamming;
        bossMoveEl.classList.toggle('warn', !!isWarn);
      } else {
        remainBoxEl.classList.remove('boss-tag');
        remainValEl.textContent = String(remain);
        bossBarEl.hidden = true;
        keyStripEl.hidden = false;
      }
    },
    onPause(paused, eng) {
      if (!paused) { resultScreen.hidden = true; return; }
      showResult('暫停中', `${eng.stage.island}・${eng.stage.name}`, eng.stage.story, eng, [
        { label: '繼續冒險', primary: true, fn: () => eng.togglePause() },
        { label: '島嶼地圖', fn: () => { resultScreen.hidden = true; openMapModal(true); } },
        { label: '按鍵設定', fn: () => { resultScreen.hidden = true; openKeyModal(true); } },
        { label: '重玩本區', fn: () => { resultScreen.hidden = true; returnToPauseAfterModal = false; prevModeBeforeModal = null; eng.mode = 'play'; eng.loadStage(eng.stageIdx, false); } },
        { label: '返回首頁', fn: () => backToTitle() }
      ]);
    },
    onGameOver(eng) {
      const worldNum = eng.stage ? eng.stage.world : 1;
      const islandStartIdx = Math.max(0, window.LEVEL_DATA.STAGES.findIndex(s => s.world === worldNum));
      const startSt = window.LEVEL_DATA.STAGES[islandStartIdx];
      showResult(
        '體力耗盡',
        'DeepSeek 被強敵打暈了',
        `遠征失敗！將退回本島起點「${startSt.island}・${startSt.name}」重新挑戰（提示：按著跳躍落空泡可躍空閃招；對 BOSS 需包住火球／水砲或小怪反砸）。`,
        eng,
        [
          {
            label: `從「${startSt.name}」重來`,
            primary: true,
            fn: () => {
              resultScreen.hidden = true;
              returnToPauseAfterModal = false;
              prevModeBeforeModal = null;
              heroCrestEl.classList.remove('hurt');
              eng.player.hp = 5;
              eng.player.bootsTimer = 0;
              eng.player.candyTimer = 0;
              eng.player.shroomTimer = 0;
              lastHp = 5;
              lastHudSig = '';
              eng.mode = 'play';
              eng.loadStage(islandStartIdx, false);
            }
          },
          { label: '島嶼地圖', fn: () => { resultScreen.hidden = true; openMapModal(false); } },
          { label: '返回首頁', fn: () => backToTitle() }
        ]
      );
    },
    onVictory(eng) {
      markStageCleared('drain_whirlpool');
      showResult('茶香列島解放！', '金色浴缸塞拔開・陽光重回微風果園！', '整片紅茶海順著漩渦流盡，晨露泉水重新在微風茶果島湧出。DeepSeek 集齊了古代泡泡核，成為了茶香列島最受愛戴的英雄！', eng, [
        { label: '再來一輪遠征', primary: true, fn: () => { resultScreen.hidden = true; startAdventure(0, true); } },
        { label: '島嶼地圖', fn: () => { resultScreen.hidden = true; openMapModal(false); } },
        { label: '返回首頁', fn: () => backToTitle() }
      ]);
    }
  });

  engine.setBinds(binds);
  refreshControlHints();
  window.__POP_GAME__ = engine;

  // ==================== HAND-PAINTED INTERACTIVE ISLAND MAP ====================
  function updateMapPreview(idx) {
    selectedMapIdx = idx;
    const st = window.LEVEL_DATA.STAGES[idx];
    const pt = ATLAS_COORDS[idx] || { x: 50, y: 50 };
    if (!st) return;
    $('mp-step').textContent = st.step;
    $('mp-name').textContent = `${st.island}・${st.name}`;
    $('mp-sub').textContent = st.story;
    const isDone = clearedSet.has(st.id);
    const statusEl = $('mp-status');
    statusEl.textContent = isDone ? '★ 已解放' : (st.bossType ? '島嶼強敵 BOSS' : '待探索');
    statusEl.className = 'mp-status' + (isDone ? ' done' : '');

    atlasAvatarEl.style.left = `${pt.x}%`;
    atlasAvatarEl.style.top = `${pt.y}%`;

    document.querySelectorAll('#atlas-pins .atlas-pin').forEach(el => {
      el.classList.toggle('selected', Number(el.dataset.idx) === idx);
    });
  }

  function renderAdventureMap() {
    atlasPinsEl.innerHTML = '';
    mapProgressPill.textContent = `已解放區域 ${clearedSet.size} / ${window.LEVEL_DATA.STAGES.length}`;

    window.LEVEL_DATA.STAGES.forEach((st, idx) => {
      const pt = ATLAS_COORDS[idx] || { x: 50, y: 50 };
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.idx = String(idx);
      const isDone = clearedSet.has(st.id);
      btn.className = `atlas-pin${st.world === 2 ? ' w2' : ''}${st.bossType ? ' boss' : ''}${isDone ? ' cleared' : ''}`;
      btn.style.left = `${pt.x}%`;
      btn.style.top = `${pt.y}%`;
      const bossImg = st.bossType === 'kettle'
        ? `<img src="assets/sprites/boss_kettle.png?v=6" alt="蒸氣茶壺王" />`
        : st.bossType === 'whale'
          ? `<img src="assets/sprites/boss_whale.png?v=6" alt="浴缸塞子巨鯨" />`
          : `<span>${st.step}</span>`;
      btn.innerHTML = `
        <div class="pin-disc">${bossImg}</div>
        <span class="pin-banner">${st.name}</span>
      `;
      btn.onmouseenter = () => updateMapPreview(idx);
      btn.onclick = () => {
        if (selectedMapIdx === idx) {
          enterStageFromMap(idx);
        } else {
          updateMapPreview(idx);
        }
      };
      btn.ondblclick = () => enterStageFromMap(idx);
      atlasPinsEl.appendChild(btn);
    });
    updateMapPreview(engine.mode !== 'title' ? engine.stageIdx : selectedMapIdx);
  }

  function enterStageFromMap(idx) {
    mapScreen.hidden = true;
    travelScreen.hidden = true;
    keysScreen.hidden = true;
    resultScreen.hidden = true;
    titleScreen.hidden = true;
    pendingTravelNext = -1;
    prevModeBeforeModal = null;
    returnToPauseAfterModal = false;
    heroCrestEl.classList.remove('hurt');
    hud.hidden = false;
    footerBarEl.hidden = false;
    lastHudSig = '';
    blurActive();
    window.SFX.unlock();
    if (engine.mode === 'title') {
      engine.startNewRun(idx);
    } else {
      // Mid-run map travel preserves already-picked skills & score!
      engine.departToStage(idx);
    }
  }

  function openMapModal(fromPause = false) {
    blurActive();
    keysScreen.hidden = true;
    resultScreen.hidden = true;
    if (fromPause) {
      returnToPauseAfterModal = true;
    } else if (prevModeBeforeModal === null) {
      prevModeBeforeModal = engine.mode;
    }
    if (engine.mode === 'play' || engine.mode === 'clear_wait') {
      engine.prePauseMode = engine.mode;
      engine.mode = 'pause';
    }
    renderAdventureMap();
    mapScreen.hidden = false;
  }

  function closeMapModal() {
    blurActive();
    mapScreen.hidden = true;
    if (returnToPauseAfterModal) {
      returnToPauseAfterModal = false;
      engine.mode = 'pause';
      engine.cb.onPause && engine.cb.onPause(true, engine);
      prevModeBeforeModal = null;
      return;
    }
    if (prevModeBeforeModal === 'play' || prevModeBeforeModal === 'clear_wait') {
      engine.mode = prevModeBeforeModal;
    } else if (engine.mode === 'pause' && resultScreen.hidden) {
      engine.mode = engine.prePauseMode || 'play';
    }
    prevModeBeforeModal = null;
  }

  $('btn-title-map').onclick = () => openMapModal();
  $('btn-map').onclick = () => {
    if (!mapScreen.hidden) closeMapModal();
    else openMapModal();
  };
  $('btn-map-close').onclick = closeMapModal;
  $('btn-map-play').onclick = () => enterStageFromMap(selectedMapIdx);
  mapScreen.addEventListener('click', e => { if (e.target === mapScreen) closeMapModal(); });

  // ==================== KEYBIND MODAL ====================
  function renderKeysModal() {
    keysList.innerHTML = '';
    for (const m of ACTION_META) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'key-row' + (listeningAction === m.id ? ' listening' : '');
      const cap = listeningAction === m.id ? '請按新鍵…' : prettyKey(binds[m.id]);
      btn.innerHTML = `<span>${m.label}</span><span class="key-cap">${cap}</span>`;
      btn.onclick = () => {
        listeningAction = m.id;
        keysStatus.textContent = `正在設定「${m.label}」——請按下新按鍵（按 Esc 取消）`;
        renderKeysModal();
      };
      keysList.appendChild(btn);
    }
  }

  function openKeyModal(fromPause = false) {
    blurActive();
    mapScreen.hidden = true;
    resultScreen.hidden = true;
    if (fromPause) {
      returnToPauseAfterModal = true;
    } else if (prevModeBeforeModal === null) {
      prevModeBeforeModal = engine.mode;
    }
    if (engine.mode === 'play' || engine.mode === 'clear_wait') {
      engine.prePauseMode = engine.mode;
      engine.mode = 'pause';
    }
    listeningAction = null;
    keysStatus.textContent = '點擊任一動作按鈕，再按下你想綁定的新鍵（Esc 取消）。';
    renderKeysModal();
    keysScreen.hidden = false;
  }

  function closeKeyModal() {
    blurActive();
    listeningAction = null;
    keysScreen.hidden = true;
    engine.setBinds(binds);
    saveBinds();
    refreshControlHints();
    if (returnToPauseAfterModal) {
      returnToPauseAfterModal = false;
      engine.mode = 'pause';
      engine.cb.onPause && engine.cb.onPause(true, engine);
      prevModeBeforeModal = null;
      return;
    }
    if (prevModeBeforeModal === 'play' || prevModeBeforeModal === 'clear_wait') {
      engine.mode = prevModeBeforeModal;
    } else if (engine.mode === 'pause' && resultScreen.hidden) {
      engine.mode = engine.prePauseMode || 'play';
    }
    prevModeBeforeModal = null;
  }

  $('preset-wasd').onclick = () => {
    binds = { ...PRESET_WASD }; listeningAction = null;
    keysStatus.textContent = '已切換為「WASD + 空白鍵 + J」預設配置！';
    engine.setBinds(binds); saveBinds(); refreshControlHints(); renderKeysModal();
  };
  $('preset-arcade').onclick = () => {
    binds = { ...PRESET_ARCADE }; listeningAction = null;
    keysStatus.textContent = '已切換為「方向鍵 + Z 跳 + X 吐泡」經典街機配置！';
    engine.setBinds(binds); saveBinds(); refreshControlHints(); renderKeysModal();
  };
  $('btn-keys-done').onclick = closeKeyModal;
  $('btn-title-keys').onclick = () => openKeyModal();
  $('btn-keys').onclick = () => {
    if (!keysScreen.hidden) closeKeyModal();
    else openKeyModal();
  };
  keysScreen.addEventListener('click', e => { if (e.target === keysScreen && !listeningAction) closeKeyModal(); });

  function showResult(eyebrow, title, desc, eng, buttons) {
    $('res-eyebrow').textContent = eyebrow;
    $('res-title').textContent = title;
    $('res-desc').textContent = desc;
    $('res-stats').innerHTML = `
      <span>總分<b>${eng.score}</b></span>
      <span>最高連爆<b>×${eng.bestChain}</b></span>
      <span>已拾技能<b>${eng.skills.size}/3</b></span>
      <span>隱藏密室<b>${eng.secretsFound}</b></span>
    `;
    const box = $('res-actions');
    box.innerHTML = '';
    for (const b of buttons) {
      const el = document.createElement('button');
      el.className = b.primary ? 'btn-primary' : 'btn-wood';
      el.textContent = b.label;
      el.onclick = b.fn;
      box.appendChild(el);
    }
    resultScreen.hidden = false;
  }

  function startAdventure(idx = 0, showPrologue = true) {
    titleScreen.hidden = true;
    mapScreen.hidden = true;
    resultScreen.hidden = true;
    keysScreen.hidden = true;
    travelScreen.hidden = true;
    returnToPauseAfterModal = false;
    prevModeBeforeModal = null;
    heroCrestEl.classList.remove('hurt');
    lastHudSig = '';
    lastHp = 5;
    window.SFX.unlock();

    if (showPrologue && idx === 0) {
      // Begin the expedition gracefully on the Island Atlas with the opening story!
      engine.score = 0; engine.bestChain = 0; engine.totalPopped = 0; engine.secretsFound = 0;
      engine.skills = new Set();
      engine.player = engine.makePlayer(140, 550, 5);
      engine.mode = 'travel';
      hud.hidden = false;
      footerBarEl.hidden = false;
      engine.loadStage(0, true);
      openTravelInterlude(-1, 0, false, engine);
      travelReadyToDepart = true;
    } else {
      hud.hidden = false;
      footerBarEl.hidden = false;
      engine.startNewRun(idx);
    }
  }

  function backToTitle() {
    resultScreen.hidden = true;
    keysScreen.hidden = true;
    mapScreen.hidden = true;
    travelScreen.hidden = true;
    returnToPauseAfterModal = false;
    prevModeBeforeModal = null;
    heroCrestEl.classList.remove('hurt');
    hud.hidden = true;
    footerBarEl.hidden = true;
    barkEl.hidden = true;
    titleScreen.hidden = false;
    engine.mode = 'title';
    engine.loadStage(0, true);
  }

  $('btn-start').onclick = () => { blurActive(); startAdventure(0, true); };
  $('btn-pause').onclick = () => { blurActive(); engine.togglePause(); };
  $('btn-mute').onclick = () => {
    blurActive();
    const m = window.SFX.toggleMute();
    $('btn-mute').classList.toggle('muted', m);
    $('btn-mute').textContent = m ? '靜音' : '音效';
  };

  window.addEventListener('keydown', e => {
    // Check highest-priority modal FIRST (Keys -> Map -> Travel -> Title -> Gameplay)
    if (!keysScreen.hidden) {
      e.preventDefault();
      e.stopPropagation();
      if (e.repeat) return;
      if (e.code === 'Escape') {
        if (listeningAction) {
          listeningAction = null;
          keysStatus.textContent = '已取消改鍵。';
          renderKeysModal();
        } else {
          closeKeyModal();
        }
        return;
      }
      if (listeningAction) {
        if (e.metaKey || e.altKey || e.code === 'MetaLeft' || e.code === 'MetaRight' || e.code === 'AltLeft' || e.code === 'AltRight') {
          keysStatus.textContent = '無法綁定系統功能鍵，請改按其他鍵！';
          return;
        }
        const prevKey = binds[listeningAction];
        const conflict = ACTION_META.find(m => m.id !== listeningAction && binds[m.id] === e.code);
        if (conflict) {
          binds[conflict.id] = prevKey;
          binds[listeningAction] = e.code;
          keysStatus.textContent = `已套用【${prettyKey(e.code)}】，並自動與「${conflict.label}」互換！`;
        } else {
          binds[listeningAction] = e.code;
          keysStatus.textContent = `已套用新鍵【${prettyKey(e.code)}】！`;
        }
        listeningAction = null;
        engine.setBinds(binds); saveBinds(); refreshControlHints(); renderKeysModal();
      }
      return;
    }

    if (!mapScreen.hidden) {
      if (e.code === 'Escape') { e.preventDefault(); closeMapModal(); }
      else if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); enterStageFromMap(selectedMapIdx); }
      return;
    }

    if (!travelScreen.hidden) {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape' || e.code === binds.jump || e.code === binds.spit) {
        e.preventDefault();
        if (travelReadyToDepart) finishTravelDepart();
      }
      return;
    }

    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (engine.mode === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
      startAdventure(0, true);
      return;
    }
    engine.onKeyDown(e.code);
  });
  window.addEventListener('keyup', e => engine.onKeyUp(e.code));
  window.addEventListener('blur', () => { engine.keys.clear(); engine.jumpHeld = false; });

  let prev = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;
    engine.update(dt);
    engine.render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
