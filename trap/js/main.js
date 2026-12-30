// 迷宮陷阱師：深淵工坊 2.0 — 極致滿版浮動膠囊、自動開波、暫停與圖鑑控制器
window.DungeonMain = (() => {
  const DATA = window.DungeonData;
  const ENG = window.DungeonEngine;
  const RENDER = window.DungeonRenderer;
  const ART = window.DungeonMonsterArt;
  const AUDIO = window.DungeonAudio;
  const $ = (id) => document.getElementById(id);

  const DIR_SHORT = ['右', '下', '左', '上'];

  // 明亮卡通風粗黑描邊 SVG 機關圖示
  const TOOL_SVGS = {
    wall: `<svg class="tool-svg" viewBox="0 0 32 32"><rect x="3" y="4" width="26" height="24" rx="4" fill="#a89a8c" stroke="#261b14" stroke-width="2.4"/><path d="M4 12h24M4 20h24M14 4v8M20 12v8M11 20v8" stroke="#261b14" stroke-width="2"/></svg>`,
    spring: `<svg class="tool-svg" viewBox="0 0 32 32"><rect x="3" y="3" width="26" height="26" rx="5" fill="#f59e0b" stroke="#261b14" stroke-width="2.4"/><path d="M16 7l8 9h-5v9h-6v-9H8z" fill="#fef9c3" stroke="#261b14" stroke-width="1.6"/></svg>`,
    boulder: `<svg class="tool-svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="12" fill="#94a3b8" stroke="#261b14" stroke-width="2.4"/><circle cx="12" cy="12" r="4" fill="#cbd5e1"/><path d="M11 19l9-4M17 22l4-5" stroke="#261b14" stroke-width="2" stroke-linecap="round"/></svg>`,
    frost: `<svg class="tool-svg" viewBox="0 0 32 32"><rect x="3" y="3" width="26" height="26" rx="5" fill="#38bdf8" stroke="#261b14" stroke-width="2.4"/><path d="M16 7v18M7 16h18M10 10l12 12M22 10L10 22" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round"/></svg>`,
    ballista: `<svg class="tool-svg" viewBox="0 0 32 32"><path d="M18 6c5 6 5 14 0 20" fill="none" stroke="#f59e0b" stroke-width="3.6" stroke-linecap="round"/><path d="M18 6L8 16l10 10" fill="none" stroke="#fef3c7" stroke-width="2"/><path d="M6 16h20" stroke="#ffffff" stroke-width="3"/><path d="M23 11l6 5-6 5z" fill="#fde047" stroke="#261b14" stroke-width="1.5"/></svg>`,
    saw: `<svg class="tool-svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="11.5" fill="#e2e8f0" stroke="#261b14" stroke-width="2.4" stroke-dasharray="4 2"/><circle cx="16" cy="16" r="5" fill="#ef4444" stroke="#261b14" stroke-width="1.8"/></svg>`,
    keg: `<svg class="tool-svg" viewBox="0 0 32 32"><circle cx="16" cy="17" r="10.5" fill="#dc2626" stroke="#261b14" stroke-width="2.4"/><rect x="6" y="14" width="20" height="5" fill="#fbbf24" stroke="#261b14" stroke-width="1.6"/><circle cx="21" cy="4" r="3" fill="#fef08a"/></svg>`,
  };

  let canvas = null;
  let ctx = null;
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;
  let lastTs = 0;

  function init() {
    canvas = $('dungeonCanvas');
    ctx = canvas.getContext('2d');

    const sel = $('mapSelect');
    DATA.MAPS.forEach((m, idx) => {
      const opt = document.createElement('option');
      opt.value = idx;
      opt.textContent = m.name;
      sel.appendChild(opt);
    });

    ENG.createState(0);
    buildToolDock();
    bindEvents();
    resize();
    window.addEventListener('resize', resize);

    lastTs = performance.now();
    requestAnimationFrame(loop);
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    canvas.width = Math.floor(vw * dpr);
    canvas.height = Math.floor(vh * dpr);
    canvas.style.width = vw + 'px';
    canvas.style.height = vh + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const st = ENG.getState();
    const bw = st.cols * st.tileSize;
    const bh = st.rows * st.tileSize;
    // 極致滿版計算：僅為頂部小膠囊與底部機關列留出剛好呼吸邊距！
    const padTop = 64;
    const padBottom = 104;
    const padSide = 22;
    scale = Math.min((vw - padSide * 2) / bw, (vh - padTop - padBottom) / bh);
    offsetX = (vw - bw * scale) * 0.5;
    offsetY = padTop + (vh - padTop - padBottom - bh * scale) * 0.5;
  }

  function clientToGrid(clientX, clientY) {
    const bx = (clientX - offsetX) / scale;
    const by = (clientY - offsetY) / scale;
    const st = ENG.getState();
    return {
      gx: Math.floor(bx / st.tileSize),
      gy: Math.floor(by / st.tileSize),
    };
  }

  function buildToolDock() {
    const dock = $('toolDock');
    dock.innerHTML = '';
    for (const tool of DATA.TOOLS) {
      const btn = document.createElement('button');
      btn.className = 'tool-btn';
      btn.dataset.id = tool.id;
      btn.title = tool.desc;
      btn.innerHTML = `
        ${TOOL_SVGS[tool.id] || ''}
        <div class="tool-name">${tool.name}</div>
        <div class="tool-cost">${tool.cost} 金</div>
        <span class="tool-key">${tool.key}</span>
      `;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        AUDIO.ensure();
        AUDIO.rotateClick();
        const st = ENG.getState();
        st.selectedTool = tool.id;
        st.selectedTile = null;
        btn.blur();
        syncUI();
      });
      dock.appendChild(btn);
    }
  }

  function openBestiary() {
    const grid = $('bestiaryGrid');
    grid.innerHTML = '';
    for (const [type, def] of Object.entries(DATA.ENEMIES)) {
      const card = document.createElement('div');
      card.className = 'beast-card';
      card.innerHTML = `
        <div class="beast-thumb">
          <img src="${ART.getSpritePath(type)}" alt="${def.name}" />
        </div>
        <div>
          <div class="beast-name">${def.name}</div>
          <div class="beast-stats">血量 ${def.hp}・賞金 ${def.gold}金${def.armor ? '・重甲減傷' : ''}${def.isBoss ? '・首領' : ''}</div>
          <div class="beast-desc">${def.desc}</div>
        </div>
      `;
      grid.appendChild(card);
    }
    $('bestiaryModal').classList.remove('hidden');
  }

  function bindEvents() {
    $('mapSelect').addEventListener('change', (e) => {
      AUDIO.ensure();
      ENG.createState(Number(e.target.value));
      e.target.blur();
      resize();
      syncUI();
    });

    // 點擊波次倒數膠囊 → 立刻提早開下一波領獎金！
    $('btnWavePill').addEventListener('click', (e) => {
      AUDIO.ensure();
      e.currentTarget.blur();
      if (ENG.canStartNextWave()) {
        ENG.startNextWave(false);
        syncUI();
      }
    });

    $('btnPause').addEventListener('click', (e) => {
      AUDIO.ensure();
      e.currentTarget.blur();
      ENG.togglePause();
      syncUI();
    });

    $('btnSpeed').addEventListener('click', (e) => {
      const st = ENG.getState();
      st.speedMult = st.speedMult === 1 ? 2 : 1;
      setText($('btnSpeed'), `${st.speedMult}x`);
      e.currentTarget.blur();
    });

    $('btnBestiary').addEventListener('click', (e) => {
      AUDIO.ensure();
      e.currentTarget.blur();
      openBestiary();
    });
    $('btnCloseBestiary').addEventListener('click', () => $('bestiaryModal').classList.add('hidden'));
    $('bestiaryModal').addEventListener('click', (e) => {
      if (e.target === $('bestiaryModal')) $('bestiaryModal').classList.add('hidden');
    });

    $('btnRestart').addEventListener('click', (e) => {
      AUDIO.ensure();
      ENG.createState(ENG.getState().mapIndex);
      e.currentTarget.blur();
      resize();
      syncUI();
    });

    $('btnEndRetry').addEventListener('click', () => {
      AUDIO.ensure();
      ENG.createState(ENG.getState().mapIndex);
      resize();
      syncUI();
    });

    $('btnMute').addEventListener('click', (e) => {
      AUDIO.ensure();
      AUDIO.setMuted(!AUDIO.isMuted());
      setText($('btnMute'), AUDIO.isMuted() ? '靜' : '音');
      e.currentTarget.blur();
    });

    // 底部方向方塊點擊也可旋轉
    document.querySelector('.dock-dir').addEventListener('click', () => {
      AUDIO.ensure();
      ENG.rotateCurrent();
      syncUI();
    });

    // B 版底部操作條按鈕
    $('btnInsUpgrade').addEventListener('click', (e) => {
      e.stopPropagation();
      AUDIO.ensure();
      ENG.upgradeSelectedTrap();
      syncUI();
    });
    $('btnInsRotate').addEventListener('click', (e) => {
      e.stopPropagation();
      AUDIO.ensure();
      ENG.rotateCurrent();
      syncUI();
    });
    $('btnInsSell').addEventListener('click', (e) => {
      e.stopPropagation();
      AUDIO.ensure();
      ENG.sellSelectedTrap();
      syncUI();
    });
    $('btnInsClose').addEventListener('click', (e) => {
      e.stopPropagation();
      ENG.getState().selectedTile = null;
      syncUI();
    });

    canvas.addEventListener('mousemove', (e) => {
      ENG.getState().hoverTile = clientToGrid(e.clientX, e.clientY);
    });
    canvas.addEventListener('mouseleave', () => {
      ENG.getState().hoverTile = null;
    });
    canvas.addEventListener('mousedown', (e) => {
      AUDIO.ensure();
      if (e.button === 2) {
        ENG.rotateCurrent();
        syncUI();
        return;
      }
      if (e.button === 0) {
        const { gx, gy } = clientToGrid(e.clientX, e.clientY);
        ENG.placeOrSelectTile(gx, gy);
        syncUI();
      }
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    window.addEventListener('keydown', (e) => {
      const code = e.code;
      const st = ENG.getState();
      if (code === 'Space') {
        e.preventDefault();
        AUDIO.ensure();
        ENG.togglePause(); // 空白鍵隨時暫停／繼續！
        syncUI();
      } else if (code === 'KeyN') {
        AUDIO.ensure();
        if (ENG.canStartNextWave()) ENG.startNextWave(false);
        syncUI();
      } else if (code === 'KeyR') {
        ENG.rotateCurrent();
        syncUI();
      } else if (code === 'KeyU') {
        ENG.upgradeSelectedTrap();
        syncUI();
      } else if (code === 'KeyX' || code === 'Backspace') {
        ENG.sellSelectedTrap();
        syncUI();
      } else if (code === 'Escape') {
        $('bestiaryModal').classList.add('hidden');
        st.selectedTile = null;
        syncUI();
      } else if (code.startsWith('Digit')) {
        const idx = Number(code.replace('Digit', '')) - 1;
        if (DATA.TOOLS[idx]) {
          st.selectedTool = DATA.TOOLS[idx].id;
          st.selectedTile = null;
          AUDIO.rotateClick();
          syncUI();
        }
      }
    });
  }

  function setText(el, val) {
    const s = String(val);
    if (el && el.textContent !== s) el.textContent = s;
  }

  function setDisabled(el, flag) {
    if (el && el.disabled !== flag) el.disabled = flag;
  }

  function syncUI() {
    const st = ENG.getState();
    setText($('uiGold'), st.gold.toLocaleString());
    setText($('uiHp'), `${st.coreHp}`);
    setText($('uiPathLen'), `${st.pathLength}`);
    setText($('uiPitKills'), st.pitKills);
    setText($('uiDir'), DIR_SHORT[st.placeDir]);

    // 波次自動倒數／激戰狀態膠囊
    const wBtn = $('btnWavePill');
    const canEarly = ENG.canStartNextWave();
    setDisabled(wBtn, !canEarly);
    wBtn.classList.toggle('fighting', st.waveActive && !canEarly);

    if (!st.waveActive) {
      const nextNum = st.wave + 1;
      setText($('uiWaveLabel'), nextNum > 10 ? `無盡第${nextNum}波` : `第 ${nextNum} 波倒數`);
      setText($('uiWaveTimer'), `${Math.ceil(st.autoWaveTimer)}s`);
    } else if (st.spawnQueue.length === 0) {
      setText($('uiWaveLabel'), `第 ${st.wave} 波・可提早開下波`);
      setText($('uiWaveTimer'), `+${20 + st.wave * 4}金`);
    } else {
      setText($('uiWaveLabel'), st.wave > 10 ? `無盡第 ${st.wave} 波` : `第 ${st.wave} / 10 波`);
      setText($('uiWaveTimer'), `剩 ${st.enemies.length + st.spawnQueue.length}`);
    }

    // 暫停按鈕狀態
    const pBtn = $('btnPause');
    setText(pBtn, st.paused ? '繼續' : '暫停');
    pBtn.classList.toggle('paused-on', st.paused);
    $('pauseBadge').classList.toggle('hidden', !st.paused);

    // Boss 登場立繪框
    const bb = $('bossBanner');
    if (st.bossBannerTimer > 0) {
      setText($('bossBannerName'), st.bossBannerName);
      setText($('bossBannerSub'), st.bossBannerSub);
      bb.classList.remove('hidden');
    } else {
      bb.classList.add('hidden');
    }

    // 無盡模式突變詞綴徽章（第 11 波起顯示；暫停或提示條出現時暫讓位避免重疊）
    const mutEl = $('mutatorBadge');
    if (st.activeMutator && !st.paused && !(st.toastTimer > 0 && st.toastText) && st.bossBannerTimer <= 0) {
      setText(mutEl, `無盡詞綴・${st.activeMutator.name}｜${st.activeMutator.desc}`);
      mutEl.classList.remove('hidden');
    } else {
      mutEl.classList.add('hidden');
    }

    // 底部工具列（即時顯示同類遞增造價！）
    document.querySelectorAll('.tool-btn').forEach((btn) => {
      const id = btn.dataset.id;
      const def = ENG.getToolDef(id);
      const curCost = ENG.getToolCost(id);
      const costEl = btn.querySelector('.tool-cost');
      setText(costEl, `${curCost} 金`);
      if (costEl) costEl.classList.toggle('escalated', curCost > def.cost);
      btn.classList.toggle('active', st.selectedTool === id);
      btn.classList.toggle('poor', st.gold < curCost);
    });

    // B 版底部超薄機關操作橫條（地圖 100% 零遮擋！）
    const strip = $('actionStrip');
    const selTrap = st.selectedTile ? st.traps.get(`${st.selectedTile.gx},${st.selectedTile.gy}`) : null;
    if (selTrap) {
      const def = ENG.getToolDef(selTrap.id);
      const upCost = ENG.getUpgradeCost(selTrap);
      const refund = Math.round(selTrap.invested * 0.8);
      setText($('insName'), def.name);
      setText($('insLv'), `Lv.${selTrap.level}/3`);
      setText($('insKills'), selTrap.disabledTimer > 0
        ? `癱瘓 ${selTrap.disabledTimer.toFixed(1)}s（點圖修復 ${ENG.REPAIR_COST}金）`
        : `擊殺 ${selTrap.kills}`);

      const upBtn = $('btnInsUpgrade');
      setDisabled(upBtn, selTrap.level >= 3 || st.gold < upCost);
      setText(upBtn, selTrap.level >= 3 ? '已滿級' : `升級 ${upCost}金 [U]`);

      const rotBtn = $('btnInsRotate');
      setDisabled(rotBtn, !def.rotatable);
      setText(rotBtn, def.rotatable ? `轉向(${DIR_SHORT[selTrap.dir]}) [R]` : '固定');

      setText($('btnInsSell'), `拆 +${refund}金 [X]`);
      strip.classList.remove('hidden');
    } else {
      strip.classList.add('hidden');
    }

    // 提示條（暫停時避免和暫停徽章重疊）
    const toast = $('toastBar');
    if (!st.paused && st.toastTimer > 0 && st.toastText) {
      setText(toast, st.toastText);
      toast.classList.remove('hidden');
    } else {
      toast.classList.add('hidden');
    }

    // 核心失守覆層
    const over = $('gameOverModal');
    if (st.gameOver) {
      setText($('endStatsText'), `抵禦至第 ${st.wave} 波・總擊殺 ${st.totalKills} 名・深淵墜殺 ${st.pitKills} 名・最高連摔 ${st.bestPitCombo} 連`);
      over.classList.remove('hidden');
    } else {
      over.classList.add('hidden');
    }
  }

  function loop(ts) {
    requestAnimationFrame(loop);
    const rawDt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    ENG.update(rawDt);

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    ctx.clearRect(0, 0, vw, vh);
    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);
    RENDER.render(ctx, ENG.getState(), 0, 0);
    ctx.restore();

    syncUI();
  }

  window.addEventListener('DOMContentLoaded', init);
  return {};
})();
