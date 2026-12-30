// 迷宮陷阱師：深淵工坊 — 即時改道迷宮與 2.5D 物理陷阱核心引擎
window.DungeonEngine = (() => {
  const DATA = window.DungeonData;
  const PATH = window.DungeonPath;
  const AUDIO = window.DungeonAudio;
  const TILE = DATA.TILE;

  const TILE_SIZE = 56;
  const DIRS = PATH.DIRS; // 0:右, 1:下, 2:左, 3:上
  const RECORD_KEY = 'abyss_architect_records_v1';

  let state = null;

  function persistRecord(waveCleared = false) {
    if (!state) return;
    try {
      const prev = JSON.parse(localStorage.getItem(RECORD_KEY) || '{}');
      const clearedWave = waveCleared ? state.wave : Math.max(0, state.wave - 1);
      const next = {
        bestWave: Math.max(Number(prev.bestWave || 0), clearedWave),
        bestPitKills: Math.max(Number(prev.bestPitKills || 0), state.pitKills || 0),
        cleared: Boolean(prev.cleared || state.victoryShown || clearedWave >= 10),
      };
      localStorage.setItem(RECORD_KEY, JSON.stringify(next));
    } catch (_) {}
  }

  function createState(mapIndex = 0) {
    if (state) persistRecord(false);
    const mapDef = DATA.MAPS[mapIndex] || DATA.MAPS[0];
    const parsed = DATA.parseMap(mapDef);

    state = {
      mapIndex,
      mapDef,
      cols: parsed.cols,
      rows: parsed.rows,
      tileSize: TILE_SIZE,
      grid: parsed.grid,
      spawns: parsed.spawns,
      goal: parsed.goal,

      gold: mapDef.startGold,
      coreHp: mapDef.coreHp,
      maxCoreHp: mapDef.coreHp,
      wave: 0,
      waveActive: false,
      waveTitle: '備戰中・6 秒後首波來襲',
      autoWaveTimer: 6.0, // 波次間自動 6 秒倒數開波！
      autoWaveMax: 6.0,
      paused: false,
      speedMult: 1, // 1x / 2x
      gameOver: false,
      victoryShown: false,
      bossBannerTimer: 0,
      bossBannerName: '',
      bossBannerSub: '',
      activeMutator: null, // 第 11 波起無盡突變詞綴

      // 玩家選取工具與朝向
      selectedTool: 'wall',
      placeDir: 1, // 0右 1下 2左 3上
      selectedTile: null, // 點選已蓋機關進行升級／旋轉／拆除
      hoverTile: null,

      // 場上機關 Map("x,y" -> trapObj)
      traps: new Map(),
      flowDist: null,
      paths: [],
      pathLength: 0,

      // 刷怪佇列
      spawnQueue: [],
      spawnClock: 0,
      nextSpawnIdx: 0,

      // 實體
      enemies: [],
      boulders: [],
      bolts: [],
      debris: [], // 噴飛匕首、頭盔、木盾等搞笑物理殘骸！
      particles: [],
      floatTexts: [],
      firePatches: [],

      // 統計與連殺爽感系統
      time: 0,
      shake: 0,
      totalKills: 0,
      pitKills: 0,
      boulderKills: 0,
      pitCombo: 0,
      pitComboTimer: 0,
      bestPitCombo: 0,
      toastText: '',
      toastTimer: 0,

      // 裝飾火把座標（自動沿岩壁分佈）
      torches: computeTorches(parsed.cols, parsed.rows, parsed.grid),
    };

    // 擺放關卡開局示範機關（免費贈送！）
    for (const pt of mapDef.presetTraps || []) {
      state.traps.set(`${pt.gx},${pt.gy}`, makeTrap(pt.id, pt.gx, pt.gy, pt.dir || 0, 1, 0));
    }

    recomputePaths();
    return state;
  }

  function computeTorches(cols, rows, grid) {
    const list = [];
    for (let x = 2; x < cols - 2; x += 4) {
      if (grid[0][x] === TILE.FIXED_WALL) list.push({ x: (x + 0.5) * TILE_SIZE, y: TILE_SIZE * 0.82 });
      if (grid[rows - 1][x] === TILE.FIXED_WALL) list.push({ x: (x + 0.5) * TILE_SIZE, y: (rows - 0.82) * TILE_SIZE });
    }
    return list;
  }

  function makeTrap(id, gx, gy, dir = 0, level = 1, invested = 0) {
    return {
      id,
      gx,
      gy,
      dir,
      level,
      invested,
      cd: 0,
      disabledTimer: 0, // 被火藥工兵炸癱瘓的剩餘秒數（期間失效，可花 20 金即時點修！）
      anim: 0, // 彈射展開／發射後座動畫
      exploded: false,
      kills: 0,
    };
  }

  function recomputePaths() {
    state.flowDist = PATH.computeFlowField(state.cols, state.rows, state.grid, state.traps, state.goal);
    state.paths = state.spawns.map((s) => PATH.tracePath(state.flowDist, s, state.goal));
    state.pathLength = state.paths.reduce((max, p) => Math.max(max, p.length), 0);
  }

  // ===== 建造、升級、旋轉、拆除 =====
  const REPAIR_COST = 20;

  function getToolDef(id) {
    return DATA.TOOLS.find((t) => t.id === id);
  }

  function countTrapsOfType(id) {
    let n = 0;
    for (const tr of state.traps.values()) {
      if (tr.id === id) n++;
    }
    return n;
  }

  // 同類機關遞增造價（防止無腦洗版 30 座彈簧／重弩，鼓勵迷宮牆與多機關混搭！）
  function getToolCost(id) {
    const def = getToolDef(id);
    if (!def) return 0;
    const count = countTrapsOfType(id);
    if (id === 'wall') return def.cost + Math.floor(count / 6) * 3;
    const rate = id === 'spring' ? 0.22 : id === 'ballista' ? 0.20 : 0.14;
    return Math.round(def.cost * (1 + count * rate));
  }

  // 入口前 2 格魔力禁建區（禁止貼臉堵門，把戰場拉向地牢中央！）
  function isInSpawnNoBuildZone(gx, gy) {
    if (!state) return false;
    for (const sp of state.spawns) {
      if (Math.hypot(gx - sp.x, gy - sp.y) <= 2.3) return true;
    }
    return false;
  }

  function getUpgradeCost(trap) {
    if (!trap || trap.level >= 3) return Infinity;
    const base = getToolDef(trap.id).cost;
    return Math.round(base * (trap.level === 1 ? 1.35 : 2.1));
  }

  function canPlaceAt(toolId, gx, gy) {
    if (gx < 0 || gy < 0 || gx >= state.cols || gy >= state.rows) return { ok: false, reason: '超出地牢邊界' };
    const t = state.grid[gy][gx];
    const existing = state.traps.get(`${gx},${gy}`);

    if (isInSpawnNoBuildZone(gx, gy)) {
      return { ok: false, reason: '入口前 2 格為魔力禁建區，請往地牢中段佈防！' };
    }

    if (toolId === 'ballista') {
      // 貫穿重弩「必須架設於石造迷宮牆上」，不能平地堆疊！
      if (t !== TILE.FLOOR) return { ok: false, reason: '必須架設於玩家建造的石造迷宮牆上' };
      if (!existing || existing.id !== 'wall') return { ok: false, reason: '請先蓋【石造迷宮牆】，再把重弩架在牆上！' };
      return { ok: true, onWall: true };
    }

    if (t !== TILE.FLOOR) return { ok: false, reason: '無法在岩壁、深淵或出入口建造' };
    if (existing) return { ok: false, reason: '此格已有機關（點擊可檢視升級）' };

    if (toolId === 'wall') {
      const check = PATH.canPlaceWall(state.cols, state.rows, state.grid, state.traps, state.spawns, state.goal, state.enemies, gx, gy, TILE_SIZE);
      if (!check.ok) return { ok: false, reason: '不可封死路線或壓在敵軍身上！', previewDist: null };
      return { ok: true, previewDist: check.dist };
    }

    return { ok: true };
  }

  function placeOrSelectTile(gx, gy) {
    if (state.gameOver) return;
    const key = `${gx},${gy}`;
    const existing = state.traps.get(key);

    // 若點到「被工兵炸癱瘓的機關」→ 立刻花 20 金緊急修復！
    if (existing && existing.disabledTimer > 0) {
      if (state.gold >= REPAIR_COST) {
        state.gold -= REPAIR_COST;
        existing.disabledTimer = 0;
        existing.cd = 0;
        AUDIO.upgrade();
        spawnDust((gx + 0.5) * TILE_SIZE, (gy + 0.5) * TILE_SIZE, '#4ade80', 12);
        addFloatText((gx + 0.5) * TILE_SIZE, gy * TILE_SIZE, `修復 -${REPAIR_COST}金`, '#4ade80', 13);
      } else {
        AUDIO.invalid();
        showToast(`金幣不足！緊急維修需 ${REPAIR_COST} 金（或等 ${Math.ceil(existing.disabledTimer)} 秒自動恢復）`);
      }
      state.selectedTile = { gx, gy };
      return;
    }

    // 若點擊場上未爆的黑火藥桶且正在波次中 → 手動即時引爆！！
    if (existing && existing.id === 'keg' && !existing.exploded && state.waveActive && state.selectedTool !== 'keg') {
      detonateKeg(existing);
      return;
    }

    // 若點到已放置機關（除了想在石牆上架弩砲）→ 選取它；再次點擊已選取機關則直接升級！
    if (existing && !(state.selectedTool === 'ballista' && existing.id === 'wall')) {
      if (state.selectedTile && state.selectedTile.gx === gx && state.selectedTile.gy === gy) {
        if (existing.level < 3) {
          upgradeSelectedTrap();
        } else {
          showToast('此機關已達最高等級 Lv.3！');
        }
        return;
      }
      state.selectedTile = { gx, gy };
      AUDIO.rotateClick();
      return;
    }

    // 嘗試建造目前選擇的機關（採用同類遞增造價！）
    const tool = getToolDef(state.selectedTool);
    if (!tool) return;
    const check = canPlaceAt(tool.id, gx, gy);
    if (!check.ok) {
      AUDIO.invalid();
      showToast(check.reason);
      return;
    }
    const cost = getToolCost(tool.id);
    if (state.gold < cost) {
      AUDIO.invalid();
      showToast(`金幣不足！目前建造【${tool.name}】需 ${cost} 金`);
      return;
    }

    state.gold -= cost;
    const prevInvested = existing ? existing.invested : 0;
    const trap = makeTrap(tool.id, gx, gy, state.placeDir, 1, cost + prevInvested);
    if (check.onWall) trap.mountedOnWall = true;
    state.traps.set(key, trap);
    state.selectedTile = { gx, gy };

    AUDIO.placeStone();
    spawnDust((gx + 0.5) * TILE_SIZE, (gy + 0.5) * TILE_SIZE, '#d6cfc2', 10);
    recomputePaths();
  }

  function rotateCurrent() {
    AUDIO.rotateClick();
    if (state.selectedTile) {
      const trap = state.traps.get(`${state.selectedTile.gx},${state.selectedTile.gy}`);
      if (trap && getToolDef(trap.id).rotatable) {
        trap.dir = (trap.dir + 1) % 4;
        state.placeDir = trap.dir;
        return;
      }
    }
    state.placeDir = (state.placeDir + 1) % 4;
  }

  function upgradeSelectedTrap() {
    if (!state.selectedTile) return false;
    const trap = state.traps.get(`${state.selectedTile.gx},${state.selectedTile.gy}`);
    if (!trap || trap.level >= 3) return false;
    const cost = getUpgradeCost(trap);
    if (state.gold < cost) {
      AUDIO.invalid();
      showToast(`金幣不足！升級需 ${cost} 金`);
      return false;
    }
    state.gold -= cost;
    trap.level += 1;
    trap.invested += cost;
    trap.cd = 0;
    AUDIO.upgrade();
    spawnDust((trap.gx + 0.5) * TILE_SIZE, (trap.gy + 0.5) * TILE_SIZE, '#fbbf24', 16);
    addFloatText((trap.gx + 0.5) * TILE_SIZE, trap.gy * TILE_SIZE, `強化 Lv.${trap.level}`, '#fde68a', 15);
    return true;
  }

  function sellSelectedTrap() {
    if (!state.selectedTile) return false;
    const key = `${state.selectedTile.gx},${state.selectedTile.gy}`;
    const trap = state.traps.get(key);
    if (!trap) return false;

    const refund = Math.round(trap.invested * 0.8);
    state.gold += refund;
    state.traps.delete(key);
    state.selectedTile = null;
    AUDIO.placeStone();
    if (refund > 0) {
      addFloatText((trap.gx + 0.5) * TILE_SIZE, trap.gy * TILE_SIZE, `+${refund} 金`, '#fbbf24', 14);
    }
    recomputePaths();
    return true;
  }

  // 計算彈射板精準落點（與實際物理拋飛 100% 同步！）
  function previewSpringLanding(gx, gy, dir, level = 1) {
    const d = DIRS[dir];
    const tilesFly = level === 3 ? 2.8 : level === 2 ? 2.4 : 2.0;
    const tx = Math.round(gx + d.dx * tilesFly);
    const ty = Math.round(gy + d.dy * tilesFly);
    let outcome = 'floor';
    if (tx < 0 || ty < 0 || tx >= state.cols || ty >= state.rows) {
      outcome = 'wall';
    } else {
      const tile = state.grid[ty][tx];
      if (tile === TILE.PIT) outcome = 'pit';
      else if (tile === TILE.LAVA) outcome = 'lava';
      else if (tile === TILE.FIXED_WALL) outcome = 'wall';
    }
    return { tx, ty, tilesFly, outcome };
  }

  function togglePause() {
    if (!state || state.gameOver) return false;
    state.paused = !state.paused;
    AUDIO.rotateClick();
    return state.paused;
  }

  function getNextWaveSummary() {
    if (!state) return null;
    const nextWave = state.wave + 1;
    const spec = DATA.getWaveSpec(nextWave);
    const counts = {};
    for (const g of spec.groups) {
      counts[g.type] = (counts[g.type] || 0) + g.count;
    }
    return { waveNum: nextWave, title: spec.title, counts };
  }

  // ===== 波次控制（自動倒數 6 秒開波 ＋ 隨時可提早開波領獎金！） =====
  function canStartNextWave() {
    if (!state || state.gameOver) return false;
    if (!state.waveActive) return true;
    return state.spawnQueue.length === 0;
  }

  function startNextWave(isAuto = false) {
    if (!canStartNextWave()) return false;
    const isEarlyCall = !isAuto && ((state.waveActive && state.spawnQueue.length === 0) || (!state.waveActive && state.wave > 0 && state.autoWaveTimer > 0.5));
    if (isEarlyCall) {
      const earlyBonus = 20 + state.wave * 4;
      state.gold += earlyBonus;
      showToast(`提前召喚下波！獲得勇氣獎金 +${earlyBonus} 金`);
    }

    state.wave += 1;
    state.waveActive = true;
    state.autoWaveTimer = 0;
    persistRecord(false);
    const spec = DATA.getWaveSpec(state.wave);
    state.waveTitle = spec.title;
    state.activeMutator = spec.mutator || null;

    // 展開本波所有出怪時間表
    state.spawnQueue = [];
    let offset = 0.2;
    let hasBoss = false;
    for (const grp of spec.groups) {
      if (grp.type === 'ogre') hasBoss = true;
      for (let i = 0; i < grp.count; i++) {
        state.spawnQueue.push({
          time: offset,
          type: grp.type,
          hpScale: spec.hpScale,
        });
        offset += grp.interval;
      }
      offset += 0.55;
    }
    state.spawnClock = 0;

    // 若本波包含攻城巨魔首領 → 觸發華麗手繪 Boss 登場大立繪框！
    if (hasBoss) {
      state.bossBannerTimer = 2.6;
      state.bossBannerName = '攻城巨魔首領';
      state.bossBannerSub = `${spec.title}・墜坑僅扣 35% 血並暴怒爬出，小心牠砸碎 Lv.1 石牆！`;
    }

    // 自動重裝已炸掉的黑火藥桶並解除波間癱瘓！
    for (const trap of state.traps.values()) {
      if (trap.id === 'keg') trap.exploded = false;
      trap.disabledTimer = 0;
      trap.cd = 0;
    }

    AUDIO.waveHorn();
    if (!isEarlyCall) {
      showToast(state.activeMutator
        ? `${spec.title}！【詞綴：${state.activeMutator.name}】${state.activeMutator.desc}`
        : `${spec.title} 來襲！`);
    }
    return true;
  }

  function spawnEnemy(type, hpScale) {
    const def = DATA.ENEMIES[type];
    const sp = state.spawns[state.nextSpawnIdx % state.spawns.length];
    state.nextSpawnIdx++;
    const jitter = (Math.random() - 0.5) * 10;
    const maxHp = Math.round(def.hp * hpScale);

    state.enemies.push({
      id: Math.random().toString(36).slice(2),
      type,
      def,
      x: (sp.x + 0.5) * TILE_SIZE + jitter,
      y: (sp.y + 0.5) * TILE_SIZE + jitter,
      gx: sp.x,
      gy: sp.y,
      z: 0,
      vz: 0,
      vx: 0,
      vy: 0,
      hp: maxHp,
      maxHp,
      slowTimer: 0,
      dizzyTimer: 0,
      bounceCount: 0,      // 連續被彈飛計數（防無限倒帶彈簧陣！）
      bounceDecayTimer: 0, // 超過 5 秒沒被彈即重置計數
      poiseTimer: 0,       // 抓地霸體（免疫彈簧與擊退！）
      enrageTimer: 0,      // Boss 爬出深淵暴怒加速！
      smashCd: 2.2,        // Boss 砸毀相鄰 Lv.1 脆牆冷卻
      vulnMult: 1.0,
      bleedTimer: 0,
      hitFlash: 0,
      facing: 1,
      weaponDropped: false,
      leapImmunity: !!def.leapResistant,
      falling: false,
      fallScale: 1,
      fallRot: 0,
      fallKind: 'pit',
      dead: false,
      walkPhase: Math.random() * Math.PI * 2,
      launchedByTrap: null,
      lastCheckX: (sp.x + 0.5) * TILE_SIZE,
      lastCheckY: (sp.y + 0.5) * TILE_SIZE,
      stuckTimer: 0,
    });
  }

  // ===== 主模擬更新 =====
  function update(rawDt) {
    if (!state || state.gameOver) return;
    if (state.toastTimer > 0) state.toastTimer -= rawDt;
    if (state.bossBannerTimer > 0) state.bossBannerTimer = Math.max(0, state.bossBannerTimer - rawDt);

    // 暫停時只微動火把光影時間、完全凍結戰鬥與倒數，方便從容大改迷宮！
    if (state.paused) {
      state.time += rawDt * 0.25;
      return;
    }

    const dt = Math.min(0.04, rawDt) * state.speedMult;
    state.time += dt;

    if (state.shake > 0) state.shake = Math.max(0, state.shake - rawDt * 34);
    if (state.pitComboTimer > 0) {
      state.pitComboTimer -= rawDt;
      if (state.pitComboTimer <= 0) state.pitCombo = 0;
    }

    // 波次自動倒數開波（不用手動一直按開始！）
    if (!state.waveActive) {
      state.autoWaveTimer = Math.max(0, state.autoWaveTimer - rawDt);
      if (state.autoWaveTimer <= 0) {
        startNextWave(true);
      }
    }

    // 刷怪進度
    if (state.waveActive) {
      state.spawnClock += dt;
      while (state.spawnQueue.length > 0 && state.spawnQueue[0].time <= state.spawnClock) {
        const job = state.spawnQueue.shift();
        spawnEnemy(job.type, job.hpScale);
      }

      if (state.spawnQueue.length === 0 && state.enemies.length === 0) {
        onWaveCleared();
      }
    }

    updateTraps(dt);
    updateBoulders(dt);
    updateBolts(dt);
    updateFirePatches(dt);
    updateEnemies(dt);
    updateDebris(rawDt * state.speedMult);
    updateParticlesAndTexts(rawDt);
  }

  function onWaveCleared() {
    state.waveActive = false;
    state.autoWaveTimer = state.autoWaveMax; // 自動進入 6 秒下波倒數！
    // 迷宮折磨長廊獎金：迷宮越曲折，每波額外紅利越多！
    const mazeBonus = Math.min(65, Math.max(10, Math.round(state.pathLength * 1.4)));
    const waveClearGold = 28 + state.wave * 8 + mazeBonus;
    state.gold += waveClearGold;
    AUDIO.upgrade();

    // 波次結束自動免費重裝所有黑火藥炸桶！
    for (const trap of state.traps.values()) {
      if (trap.id === 'keg') trap.exploded = false;
    }

    if (state.wave >= 10 && !state.victoryShown) {
      state.victoryShown = true;
      showToast(`守住全部十波！通關賞金 +${waveClearGold} 金（6 秒後進入無盡模式）`);
    } else {
      showToast(`第 ${state.wave} 波肅清！+${waveClearGold} 金（6 秒後自動開啟下波）`);
    }
    persistRecord(true);
  }

  function updateTraps(dt) {
    for (const trap of state.traps.values()) {
      if (trap.cd > 0) trap.cd = Math.max(0, trap.cd - dt);
      if (trap.anim > 0) trap.anim = Math.max(0, trap.anim - dt * 3.5);
      if (trap.disabledTimer > 0) {
        trap.disabledTimer = Math.max(0, trap.disabledTimer - dt);
        if (Math.random() < dt * 3.5) {
          spawnDust((trap.gx + 0.5) * TILE_SIZE, (trap.gy + 0.4) * TILE_SIZE, '#57534e', 1);
        }
        continue;
      }
      if (trap.id === 'wall') continue;

      const cx = (trap.gx + 0.5) * TILE_SIZE;
      const cy = (trap.gy + 0.5) * TILE_SIZE;

      // 1. 彈簧彈射板（忽略處於「抓地霸體」的敵人，避免被無效消耗冷卻！）
      if (trap.id === 'spring' && trap.cd <= 0) {
        const victims = state.enemies.filter(
          (e) => !e.dead && !e.falling && e.z <= 2 && e.poiseTimer <= 0 && Math.hypot(e.x - cx, e.y - cy) < TILE_SIZE * 0.56
        );
        if (victims.length > 0) {
          trap.cd = trap.level === 3 ? 1.1 : trap.level === 2 ? 1.7 : 2.4;
          trap.anim = 1.0;
          AUDIO.springBoing();
          state.shake = Math.max(state.shake, 5);
          const d = DIRS[trap.dir];
          const baseTiles = trap.level === 3 ? 2.8 : trap.level === 2 ? 2.4 : 2.0;
          for (const e of victims) {
            // 依據真實落點精準計算初速，確保瞄準深淵時不會飛過頭！
            const massFactor = trap.level >= 3 ? Math.max(0.82, 1.05 / Math.sqrt(e.def.mass)) : Math.min(1.06, 1.0 / Math.pow(e.def.mass, 0.45));
            const flyDist = baseTiles * TILE_SIZE * massFactor;
            const airTime = 0.53;
            e.z = 4;
            e.vz = 260;
            e.vx = (d.dx * flyDist * 1.28) / airTime;
            e.vy = (d.dy * flyDist * 1.28) / airTime;
            e.launchedByTrap = trap;
            e.bounceCount += 1;
            e.bounceDecayTimer = 5.0;
            if (!e.weaponDropped) {
              e.weaponDropped = true;
              spawnDebris(e.x, e.y - 10, e.type === 'knight' ? 'shield' : e.type === 'ogre' ? 'club' : 'dagger');
            }
          }
          spawnDust(cx, cy, '#fbbf24', 10);
        }
      }

      // 2. 巨型滾石機（感應敵人經過前 2 格即放出巨石沿著長廊狂碾！）
      if (trap.id === 'boulder' && trap.cd <= 0) {
        const d = DIRS[trap.dir];
        const hasTarget = state.enemies.some((e) => {
          if (e.dead || e.falling || e.z > 6) return false;
          const relX = (e.x - cx) * d.dx + (e.y - cy) * d.dy;
          const perp = Math.abs((e.x - cx) * -d.dy + (e.y - cy) * d.dx);
          return relX > -TILE_SIZE * 0.4 && relX < TILE_SIZE * 3.5 && perp < TILE_SIZE * 0.65;
        });
        if (hasTarget) {
          trap.cd = trap.level === 3 ? 3.8 : trap.level === 2 ? 4.5 : 5.2;
          trap.anim = 1.0;
          AUDIO.boulderRoll();
          state.boulders.push({
            x: cx,
            y: cy,
            dx: d.dx,
            dy: d.dy,
            speed: 255 + trap.level * 30,
            radius: 20 + trap.level * 2,
            level: trap.level,
            trap,
            rot: 0,
            hitSet: new Map(), // enemyId -> cooldown
            life: 4.5,
          });
        }
      }

      // 3. 寒霜結冰磚（持續減速與脆化）
      if (trap.id === 'frost') {
        for (const e of state.enemies) {
          if (e.dead || e.falling || e.z > 4) continue;
          if (Math.hypot(e.x - cx, e.y - cy) < TILE_SIZE * 0.56) {
            e.slowTimer = Math.max(e.slowTimer, trap.level === 3 ? 2.8 : 1.9);
            e.vulnMult = Math.max(e.vulnMult, trap.level === 3 ? 2.0 : trap.level === 2 ? 1.25 : 1.0);
            if (trap.cd <= 0) {
              damageEnemy(e, 6 * trap.level, trap, false);
            }
          }
        }
        if (trap.cd <= 0) trap.cd = 0.5;
      }

      // 4. 旋轉斬骨鋸（高速持續絞殺）
      if (trap.id === 'saw' && trap.cd <= 0) {
        let hitAny = false;
        for (const e of state.enemies) {
          if (e.dead || e.falling || e.z > 4) continue;
          if (Math.hypot(e.x - cx, e.y - cy) < TILE_SIZE * 0.54) {
            const dmg = trap.level === 3 ? 44 : trap.level === 2 ? 28 : 18;
            damageEnemy(e, dmg, trap, true);
            if (trap.level >= 2) e.bleedTimer = Math.max(e.bleedTimer, 2.5);
            hitAny = true;
          }
        }
        if (hitAny) {
          trap.cd = 0.24;
          AUDIO.sawHit();
        }
      }

      // 5. 貫穿重弩砲（先計算不被牆／其他重弩擋住的真實射界，再掃描敵人開火！）
      if (trap.id === 'ballista' && trap.cd <= 0) {
        const d = DIRS[trap.dir];
        const maxRangeTiles = getBallistaClearRange(trap.gx, trap.gy, trap.dir, 9);
        const maxDistPx = maxRangeTiles * TILE_SIZE;
        const seesEnemy = maxRangeTiles > 0 && state.enemies.some((e) => {
          if (e.dead || e.falling) return false;
          const along = (e.x - cx) * d.dx + (e.y - cy) * d.dy;
          const perp = Math.abs((e.x - cx) * -d.dy + (e.y - cy) * d.dx);
          return along > 10 && along <= maxDistPx && perp < TILE_SIZE * 0.58;
        });
        if (seesEnemy) {
          trap.cd = trap.level === 3 ? 0.92 : trap.level === 2 ? 1.08 : 1.28;
          trap.anim = 1.0;
          AUDIO.ballistaShot();
          const shots = trap.level >= 2 ? 2 : 1;
          for (let s = 0; s < shots; s++) {
            const off = shots === 2 ? (s === 0 ? -7 : 7) : 0;
            state.bolts.push({
              x: cx + (-d.dy) * off,
              y: cy + d.dx * off,
              vx: d.dx * 560,
              vy: d.dy * 560,
              dx: d.dx,
              dy: d.dy,
              dmg: trap.level === 3 ? 62 : trap.level === 2 ? 38 : 30,
              pierce: trap.level === 3 ? 8 : trap.level === 2 ? 4 : 3,
              knock: trap.level === 3 ? 85 : 46,
              hitSet: new Set(),
              trap,
              life: 1.6,
            });
          }
        }
      }

      // 6. 黑火藥炸桶（敵人踏進 0.65 格自動引爆，也可由玩家手動點擊提前引爆！）
      if (trap.id === 'keg' && !trap.exploded && state.waveActive) {
        const near = state.enemies.some(
          (e) => !e.dead && !e.falling && e.z <= 4 && Math.hypot(e.x - cx, e.y - cy) < TILE_SIZE * 0.65
        );
        if (near) detonateKeg(trap);
      }
    }
  }

  function detonateKeg(trap) {
    if (trap.exploded) return;
    trap.exploded = true;
    const cx = (trap.gx + 0.5) * TILE_SIZE;
    const cy = (trap.gy + 0.5) * TILE_SIZE;
    const blastR = TILE_SIZE * (trap.level === 3 ? 3.2 : trap.level === 2 ? 2.7 : 2.3);
    const dmg = trap.level === 3 ? 210 : trap.level === 2 ? 135 : 85;

    AUDIO.kegBoom();
    state.shake = Math.max(state.shake, 16);
    spawnExplosion(cx, cy, blastR, '#f97316');

    if (trap.level >= 3) {
      state.firePatches.push({ x: cx, y: cy, r: TILE_SIZE * 1.35, life: 4.5, trap });
    }

    // 把周圍敵人狠狠炸飛上天！（往四周深淵甩出去！）
    for (const e of state.enemies) {
      if (e.dead || e.falling) continue;
      const dx = e.x - cx;
      const dy = e.y - cy;
      const dist = Math.hypot(dx, dy);
      if (dist <= blastR) {
        damageEnemy(e, dmg, trap, false);
        if (!e.dead) {
          const pushAngle = dist > 2 ? Math.atan2(dy, dx) : Math.random() * Math.PI * 2;
          const force = (340 + trap.level * 75) / Math.sqrt(e.def.mass);
          e.z = Math.max(e.z, 6);
          e.vz = 230;
          e.vx = Math.cos(pushAngle) * force;
          e.vy = Math.sin(pushAngle) * force;
          e.launchedByTrap = trap;
        }
      }
    }

    // 連環引爆附近的其它黑火藥桶！
    for (const other of state.traps.values()) {
      if (other !== trap && other.id === 'keg' && !other.exploded) {
        const ox = (other.gx + 0.5) * TILE_SIZE;
        const oy = (other.gy + 0.5) * TILE_SIZE;
        if (Math.hypot(ox - cx, oy - cy) <= blastR * 1.1) {
          setTimeout(() => {
            if (state && !state.gameOver && !other.exploded) detonateKeg(other);
          }, 120);
        }
      }
    }
  }

  function updateBoulders(dt) {
    for (let i = state.boulders.length - 1; i >= 0; i--) {
      const b = state.boulders[i];
      b.life -= dt;
      b.x += b.dx * b.speed * dt;
      b.y += b.dy * b.speed * dt;
      b.rot += 7.5 * dt;

      const gx = Math.floor(b.x / TILE_SIZE);
      const gy = Math.floor(b.y / TILE_SIZE);

      // 烈焰巨石沿途留下燃燒火道
      if (b.level >= 3 && Math.random() < 0.35) {
        state.firePatches.push({ x: b.x, y: b.y, r: 24, life: 2.2, trap: b.trap });
      }

      // 碾壓與撞飛沿路所有敵人（像保齡球一樣把他們往旁邊撞飛！）
      for (const e of state.enemies) {
        if (e.dead || e.falling || e.z > 16) continue;
        const lastHit = b.hitSet.get(e.id) || 0;
        if (state.time - lastHit < 0.28) continue;
        const dist = Math.hypot(e.x - b.x, e.y - b.y);
        if (dist < b.radius + e.def.radius + 4) {
          b.hitSet.set(e.id, state.time);
          const dmg = (b.level === 3 ? 135 : b.level === 2 ? 95 : 62) * e.vulnMult;
          damageEnemy(e, dmg, b.trap, false);
          AUDIO.boulderSmash();
          state.shake = Math.max(state.shake, 7);

          if (!e.dead && e.poiseTimer <= 0) {
            e.dizzyTimer = Math.max(e.dizzyTimer, 1.8); // 被滾石砸到頭頂轉金星！
            // 往前衝同時帶一點側向散開撞進旁邊深淵！
            const side = ((e.x - b.x) * -b.dy + (e.y - b.y) * b.dx) >= 0 ? 1 : -1;
            const fwdForce = (260 + b.level * 55) / Math.sqrt(e.def.mass);
            const sideForce = (150 + b.level * 45) / Math.sqrt(e.def.mass);
            e.z = 5;
            e.vz = 175;
            e.vx = b.dx * fwdForce + (-b.dy) * side * sideForce;
            e.vy = b.dy * fwdForce + b.dx * side * sideForce;
            e.launchedByTrap = b.trap;
            e.bounceCount += 1;
            e.bounceDecayTimer = 5.0;
          }
        }
      }

      // 滾入深淵或撞上石牆碎裂
      let destroy = b.life <= 0 || gx < 0 || gy < 0 || gx >= state.cols || gy >= state.rows;
      if (!destroy) {
        const tile = state.grid[gy][gx];
        const tr = state.traps.get(`${gx},${gy}`);
        if (tile === TILE.FIXED_WALL || tile === TILE.PIT || tile === TILE.LAVA || (tr && tr.id === 'wall' && tr !== b.trap)) {
          destroy = true;
        }
      }
      if (destroy) {
        spawnDust(b.x, b.y, '#94a3b8', 16);
        state.boulders.splice(i, 1);
      }
    }
  }

  // 計算重弩直線不被石牆／其他重弩阻擋的有效射程格數（絕不隔山打牛！）
  function getBallistaClearRange(gx, gy, dir, maxTiles = 9) {
    const d = DIRS[dir];
    let clear = 0;
    for (let step = 1; step <= maxTiles; step++) {
      const nx = gx + d.dx * step;
      const ny = gy + d.dy * step;
      if (nx < 0 || ny < 0 || nx >= state.cols || ny >= state.rows) break;
      if (state.grid[ny][nx] === TILE.FIXED_WALL) break;
      const tr = state.traps.get(`${nx},${ny}`);
      if (tr && (tr.id === 'wall' || tr.id === 'ballista' || tr.mountedOnWall)) break;
      clear = step;
    }
    return clear;
  }

  function updateBolts(dt) {
    for (let i = state.bolts.length - 1; i >= 0; i--) {
      const bl = state.bolts[i];
      bl.life -= dt;
      bl.x += bl.vx * dt;
      bl.y += bl.vy * dt;

      const gx = Math.floor(bl.x / TILE_SIZE);
      const gy = Math.floor(bl.y / TILE_SIZE);
      let blocked = bl.life <= 0 || gx < 0 || gy < 0 || gx >= state.cols || gy >= state.rows || state.grid[gy][gx] === TILE.FIXED_WALL;
      if (!blocked && bl.trap && (gx !== bl.trap.gx || gy !== bl.trap.gy)) {
        const hitTrap = state.traps.get(`${gx},${gy}`);
        if (hitTrap && (hitTrap.id === 'wall' || hitTrap.id === 'ballista' || hitTrap.mountedOnWall)) {
          blocked = true;
          spawnDust(bl.x, bl.y, '#d6d3d1', 4);
        }
      }
      if (blocked) {
        state.bolts.splice(i, 1);
        continue;
      }

      let removed = false;
      for (const e of state.enemies) {
        if (e.dead || e.falling || bl.hitSet.has(e.id)) continue;
        if (Math.hypot(e.x - bl.x, e.y - bl.y) < e.def.radius + 9) {
          bl.hitSet.add(e.id);
          damageEnemy(e, bl.dmg, bl.trap, true);
          if (!e.dead && !e.leapImmunity && e.poiseTimer <= 0) {
            // 擊退可能把站在崖邊的敵人直接推下去！
            const push = bl.knock / e.def.mass;
            e.z = Math.max(e.z, 3);
            e.vz = Math.max(e.vz, 95);
            e.vx += bl.dx * push * 2.2;
            e.vy += bl.dy * push * 2.2;
            e.launchedByTrap = bl.trap;
          } else if (e.leapImmunity) {
            e.leapImmunity = false;
          }
          bl.pierce -= 1;
          if (bl.pierce <= 0) {
            state.bolts.splice(i, 1);
            removed = true;
            break;
          }
        }
      }
      if (removed) continue;
    }
  }

  function updateFirePatches(dt) {
    for (let i = state.firePatches.length - 1; i >= 0; i--) {
      const fp = state.firePatches[i];
      fp.life -= dt;
      if (fp.life <= 0) {
        state.firePatches.splice(i, 1);
        continue;
      }
      for (const e of state.enemies) {
        if (e.dead || e.falling || e.z > 6) continue;
        if (Math.hypot(e.x - fp.x, e.y - fp.y) < fp.r) {
          damageEnemy(e, 28 * dt, fp.trap, false);
        }
      }
    }
  }

  function updateEnemies(dt) {
    for (let i = state.enemies.length - 1; i >= 0; i--) {
      const e = state.enemies[i];
      if (e.hitFlash > 0) e.hitFlash -= dt;
      if (e.dizzyTimer > 0) e.dizzyTimer = Math.max(0, e.dizzyTimer - dt);
      if (e.poiseTimer > 0) e.poiseTimer = Math.max(0, e.poiseTimer - dt);
      if (e.enrageTimer > 0) e.enrageTimer = Math.max(0, e.enrageTimer - dt);
      if (e.bounceDecayTimer > 0) {
        e.bounceDecayTimer -= dt;
        if (e.bounceDecayTimer <= 0) e.bounceCount = 0;
      }
      if (e.slowTimer > 0) e.slowTimer -= dt;
      else e.vulnMult = 1.0;

      if (e.bleedTimer > 0) {
        e.bleedTimer -= dt;
        damageEnemy(e, 18 * dt, null, false);
      }

      if (e.dead) {
        state.enemies.splice(i, 1);
        continue;
      }

      // 正在墜落深淵／熔岩的滑稽旋轉縮小動畫！
      if (e.falling) {
        e.fallScale -= dt * 2.1;
        e.fallRot += dt * 11;
        if (e.fallScale <= 0.08) {
          state.enemies.splice(i, 1);
        }
        continue;
      }

      // 2.5D 空中拋飛物理（嚴格僅在 z > 0 時執行，落地瞬間歸零速度，絕不水平卡進石牆！）
      if (e.z > 0) {
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.z += e.vz * dt;
        e.vz -= 980 * dt;
        e.vx *= Math.pow(0.85, dt * 6);
        e.vy *= Math.pow(0.85, dt * 6);

        // 嚴格鎖死內牆邊界，絕不允許敵人被擊退飛進外圈固定岩壁裡！
        const minX = TILE_SIZE * 1.15;
        const maxX = (state.cols - 1.15) * TILE_SIZE;
        const minY = TILE_SIZE * 1.15;
        const maxY = (state.rows - 1.15) * TILE_SIZE;
        if (e.x < minX) { e.x = minX; e.vx = Math.abs(e.vx) * 0.35; damageEnemy(e, 18, e.launchedByTrap, false); }
        if (e.x > maxX) { e.x = maxX; e.vx = -Math.abs(e.vx) * 0.35; damageEnemy(e, 18, e.launchedByTrap, false); }
        if (e.y < minY) { e.y = minY; e.vy = Math.abs(e.vy) * 0.35; damageEnemy(e, 18, e.launchedByTrap, false); }
        if (e.y > maxY) { e.y = maxY; e.vy = -Math.abs(e.vy) * 0.35; damageEnemy(e, 18, e.launchedByTrap, false); }

        if (e.z <= 0) {
          e.z = 0;
          e.vz = 0;
          e.vx = 0;
          e.vy = 0;
          onEnemyLanded(e);
        }
        continue;
      }

      // 地面沿著 BFS 距離場智慧移動！
      let gx = Math.max(0, Math.min(state.cols - 1, Math.floor(e.x / TILE_SIZE)));
      let gy = Math.max(0, Math.min(state.rows - 1, Math.floor(e.y / TILE_SIZE)));
      e.gx = gx;
      e.gy = gy;

      // 意外踩在深淵或熔岩格 → 立刻墜落！
      const curTile = state.grid[gy][gx];
      if (curTile === TILE.PIT || curTile === TILE.LAVA) {
        triggerAbyssKill(e, curTile === TILE.LAVA ? 'lava' : 'pit');
        continue;
      }

      // 若目前所在格無效（例如卡進石牆或被隔離）→ 立即 BFS 彈出到最近可通行格！
      const curDist = state.flowDist[gy][gx];
      if (curDist === -1) {
        rescueEnemyToValidTile(e, gx, gy);
        gx = Math.max(0, Math.min(state.cols - 1, Math.floor(e.x / TILE_SIZE)));
        gy = Math.max(0, Math.min(state.rows - 1, Math.floor(e.y / TILE_SIZE)));
        e.gx = gx;
        e.gy = gy;
        if (e.falling) continue;
      }

      // 抵達核心終點
      if (gx === state.goal.x && gy === state.goal.y) {
        state.coreHp = Math.max(0, state.coreHp - e.def.coreDmg);
        AUDIO.coreHit();
        state.shake = Math.max(state.shake, 14);
        addFloatText(e.x, e.y - 16, `核心受損 -${e.def.coreDmg}`, '#ef4444', 17);
        state.enemies.splice(i, 1);
        if (state.coreHp <= 0) {
          state.gameOver = true;
          persistRecord(false);
          showToast('地牢核心失守！按重開鍵重新設計你的死亡迷宮！');
        }
        continue;
      }

      // 找周圍距離終點最近的相鄰格
      let bestX = gx;
      let bestY = gy;
      let bestD = state.flowDist[gy][gx];
      if (bestD === -1) bestD = 9999;

      for (let k = 0; k < 4; k++) {
        const nx = gx + DIRS[k].dx;
        const ny = gy + DIRS[k].dy;
        if (nx < 0 || ny < 0 || nx >= state.cols || ny >= state.rows) continue;
        const nd = state.flowDist[ny][nx];
        if (nd !== -1 && nd < bestD) {
          bestD = nd;
          bestX = nx;
          bestY = ny;
        }
      }

      // 若敵人偏離本格中心較遠且下一格是轉彎，先柔和拉正到本格中心避免擦撞牆角卡住！
      const cellCx = (gx + 0.5) * TILE_SIZE;
      const cellCy = (gy + 0.5) * TILE_SIZE;
      let targetX = (bestX + 0.5) * TILE_SIZE;
      let targetY = (bestY + 0.5) * TILE_SIZE;
      const offX = Math.abs(e.x - cellCx);
      const offY = Math.abs(e.y - cellCy);
      if (bestX !== gx && offY > TILE_SIZE * 0.26) {
        targetX = cellCx;
        targetY = cellCy;
      } else if (bestY !== gy && offX > TILE_SIZE * 0.26) {
        targetX = cellCx;
        targetY = cellCy;
      }

      const dx = targetX - e.x;
      const dy = targetY - e.y;
      const dist = Math.hypot(dx, dy);
      const slowFactor = e.slowTimer > 0 ? 0.42 : (e.dizzyTimer > 0 ? 0.58 : 1.0);
      const hasteMult = (state.activeMutator && state.activeMutator.id === 'haste_rush') ? 1.28 : 1.0;
      const enrageMult = e.enrageTimer > 0 ? 1.42 : 1.0;
      const spd = e.def.speed * slowFactor * hasteMult * enrageMult;

      if (dist > 0.5) {
        const step = Math.min(dist, spd * dt);
        const mx = (dx / dist) * step;
        e.x += mx;
        e.y += (dy / dist) * step;
        if (Math.abs(mx) > 0.15) e.facing = mx >= 0 ? 1 : -1;
        e.walkPhase += dt * (e.slowTimer > 0 ? 5 : 11 * enrageMult);
      }

      // 攻城巨魔首領經過 Lv.1 脆石牆時會揮棒砸毀開路（升級 Lv.2 鐵壁可徹底擋住！）
      if (e.def.isBoss) {
        e.smashCd -= dt;
        if (e.smashCd <= 0) {
          for (const d of DIRS) {
            const nx = gx + d.dx;
            const ny = gy + d.dy;
            const key = `${nx},${ny}`;
            const adj = state.traps.get(key);
            if (adj && adj.id === 'wall' && !adj.mountedOnWall && adj.level === 1) {
              state.traps.delete(key);
              if (state.selectedTile && state.selectedTile.gx === nx && state.selectedTile.gy === ny) {
                state.selectedTile = null;
              }
              e.smashCd = 3.8;
              AUDIO.boulderSmash();
              state.shake = Math.max(state.shake, 11);
              spawnDust((nx + 0.5) * TILE_SIZE, (ny + 0.5) * TILE_SIZE, '#a8a29e', 18);
              addFloatText((nx + 0.5) * TILE_SIZE, ny * TILE_SIZE, '巨魔砸碎脆牆！', '#f87171', 15);
              recomputePaths();
              break;
            }
          }
        }
      }

      // 鐵壁防卡死看門狗：若 1.2 秒內移動不足 8px，自動救援校正！
      if (Math.hypot(e.x - e.lastCheckX, e.y - e.lastCheckY) > 10) {
        e.lastCheckX = e.x;
        e.lastCheckY = e.y;
        e.stuckTimer = 0;
      } else {
        e.stuckTimer += dt;
        if (e.stuckTimer > 1.2) {
          e.stuckTimer = 0;
          rescueEnemyToValidTile(e, gx, gy);
        }
      }
    }
  }

  // BFS 外擴尋找最近有效可走格（絕不讓任何怪物卡死在牆裡或孤島！）
  function rescueEnemyToValidTile(e, startX, startY) {
    const visited = new Set([`${startX},${startY}`]);
    const queue = [{ x: startX, y: startY }];
    let head = 0;
    while (head < queue.length) {
      const cur = queue[head++];
      if (cur.x >= 0 && cur.y >= 0 && cur.x < state.cols && cur.y < state.rows) {
        if (state.flowDist[cur.y][cur.x] !== -1) {
          e.x = (cur.x + 0.5) * TILE_SIZE;
          e.y = (cur.y + 0.5) * TILE_SIZE;
          e.lastCheckX = e.x;
          e.lastCheckY = e.y;
          return;
        }
      }
      for (const d of DIRS) {
        const nx = cur.x + d.dx;
        const ny = cur.y + d.dy;
        const k = `${nx},${ny}`;
        if (nx >= 0 && ny >= 0 && nx < state.cols && ny < state.rows && !visited.has(k)) {
          visited.add(k);
          queue.push({ x: nx, y: ny });
        }
      }
    }
  }

  function onEnemyLanded(e) {
    const gx = Math.max(0, Math.min(state.cols - 1, Math.floor(e.x / TILE_SIZE)));
    const gy = Math.max(0, Math.min(state.rows - 1, Math.floor(e.y / TILE_SIZE)));

    const tile = state.grid[gy][gx];
    if (tile === TILE.PIT || tile === TILE.LAVA) {
      triggerAbyssKill(e, tile === TILE.LAVA ? 'lava' : 'pit');
      return;
    }

    // 若落在石牆或不可通行格上 → 吃重撞傷並立即彈入相鄰深淵或最近有效格！
    const trap = state.traps.get(`${gx},${gy}`);
    if (tile === TILE.FIXED_WALL || (trap && (trap.id === 'wall' || trap.mountedOnWall)) || state.flowDist[gy][gx] === -1) {
      e.dizzyTimer = Math.max(e.dizzyTimer, 1.3);
      const wallDmg = trap && trap.level >= 3 ? 90 : 35;
      damageEnemy(e, wallDmg, trap || e.launchedByTrap, false);
      if (e.dead) return;
      for (const d of DIRS) {
        const nx = gx + d.dx;
        const ny = gy + d.dy;
        if (nx > 0 && ny > 0 && nx < state.cols - 1 && ny < state.rows - 1) {
          const nt = state.grid[ny][nx];
          if (nt === TILE.PIT || nt === TILE.LAVA) {
            e.x = (nx + 0.5) * TILE_SIZE;
            e.y = (ny + 0.5) * TILE_SIZE;
            triggerAbyssKill(e, nt === TILE.LAVA ? 'lava' : 'pit');
            return;
          }
        }
      }
      rescueEnemyToValidTile(e, gx, gy);
    } else {
      // 落地摔傷＋連彈達上限觸發「抓地霸體」（徹底杜絕無限倒帶彈簧陣！）
      damageEnemy(e, 18 * e.vulnMult, e.launchedByTrap, false);
      spawnDust(e.x, e.y, '#a8a29e', 5);
      const poiseLimit = (state.activeMutator && state.activeMutator.id === 'iron_boots') ? 1 : 2;
      if (!e.dead && !e.falling && e.bounceCount >= poiseLimit) {
        e.poiseTimer = 3.6;
        e.bounceCount = 0;
        addFloatText(e.x, e.y - 26, '抓地霸體！', '#fbbf24', 13);
      }
    }
  }

  function triggerAbyssKill(e, kind) {
    if (e.falling || e.dead) return;

    // 攻城巨魔首領抗一發秒殺：血量 > 35% 時墜坑重創 35% 最大血量並爬出暴怒！
    if (e.def.isBoss) {
      const fallDmg = Math.round(e.maxHp * 0.35);
      if (e.hp > fallDmg) {
        e.hp -= fallDmg;
        e.hitFlash = 0.22;
        e.enrageTimer = 5.5;
        e.poiseTimer = 4.5;
        e.dizzyTimer = 0.75;
        e.bounceCount = 0;
        const gx = Math.max(0, Math.min(state.cols - 1, Math.floor(e.x / TILE_SIZE)));
        const gy = Math.max(0, Math.min(state.rows - 1, Math.floor(e.y / TILE_SIZE)));
        if (kind === 'lava') {
          AUDIO.lavaSplash();
          spawnExplosion(e.x, e.y, 58, '#fb923c');
        } else {
          AUDIO.boulderSmash();
          spawnDust(e.x, e.y, '#475569', 18);
        }
        state.shake = Math.max(state.shake, 14);
        addFloatText(e.x, e.y - 22, `巨魔重創 -${fallDmg}！爬坑暴怒！`, '#fb923c', 16);
        rescueEnemyToValidTile(e, gx, gy);
        return;
      }
    }

    e.falling = true;
    e.fallKind = kind;
    e.fallScale = 1.0;

    state.totalKills += 1;
    state.pitKills += 1;
    state.pitCombo += 1;
    state.pitComboTimer = 1.65;
    if (state.pitCombo > state.bestPitCombo) state.bestPitCombo = state.pitCombo;
    if (e.launchedByTrap) {
      e.launchedByTrap.kills += 1;
      if (e.launchedByTrap.id === 'boulder') state.boulderKills += 1;
    }

    // 深淵連摔高額賞金倍率！
    const comboMult = state.pitCombo >= 5 ? 2.2 : state.pitCombo >= 3 ? 1.6 : 1.25;
    const reward = Math.round(e.def.gold * comboMult);
    state.gold += reward;

    if (kind === 'lava') {
      AUDIO.lavaSplash();
      spawnExplosion(e.x, e.y, 44, '#fb923c');
    } else {
      AUDIO.pitFall(state.pitCombo);
      spawnDust(e.x, e.y, '#1e293b', 8);
    }

    const label = state.pitCombo >= 3
      ? `${kind === 'lava' ? '熔岩' : '深淵'} ${state.pitCombo} 連摔！+${reward}金`
      : `${kind === 'lava' ? '熔岩蒸發' : '墜入深淵'} +${reward}金`;
    addFloatText(e.x, e.y - 12, label, state.pitCombo >= 3 ? '#fde047' : '#fbbf24', state.pitCombo >= 3 ? 17 : 13);
    if (state.pitCombo >= 4 || e.def.isBoss) state.shake = Math.max(state.shake, 10);
  }

  function damageEnemy(e, rawDmg, sourceTrap, isPhysical) {
    if (e.dead || e.falling) return;
    const extraArmor = (state.activeMutator && state.activeMutator.id === 'armored_vanguard') ? 0.22 : 0;
    const totalArmor = isPhysical ? Math.min(0.7, (e.def.armor || 0) + extraArmor) : 0;
    const dmg = rawDmg * (1 - totalArmor) * e.vulnMult;
    e.hp -= dmg;
    e.hitFlash = 0.08;

    if (e.hp <= 0) {
      e.dead = true;
      state.totalKills += 1;
      state.gold += e.def.gold;
      if (sourceTrap) {
        sourceTrap.kills += 1;
        if (sourceTrap.id === 'boulder') state.boulderKills += 1;
      }
      spawnDust(e.x, e.y, e.def.color, e.def.isBoss ? 22 : 9);
      spawnDebris(e.x, e.y - 6, e.type === 'knight' ? 'helmet' : e.type === 'ogre' ? 'club' : 'dagger');
      addFloatText(e.x, e.y - 14, `+${e.def.gold}金`, '#fde68a', 12);

      // 火藥工兵在地板殉爆：炸飛同夥＋震癱周圍機關 6 秒！（推進深淵則不會炸癱機關！）
      if (e.def.explodesOnDeath) {
        AUDIO.kegBoom();
        state.shake = Math.max(state.shake, 11);
        spawnExplosion(e.x, e.y, TILE_SIZE * 2.1, '#ef4444');
        addFloatText(e.x, e.y - 28, '工兵殉爆！', '#fca5a5', 16);

        let stunnedCount = 0;
        for (const tr of state.traps.values()) {
          if (tr.id === 'wall') continue;
          const tx = (tr.gx + 0.5) * TILE_SIZE;
          const ty = (tr.gy + 0.5) * TILE_SIZE;
          if (Math.hypot(tx - e.x, ty - e.y) <= TILE_SIZE * 1.72) {
            tr.disabledTimer = Math.max(tr.disabledTimer || 0, 6.0);
            stunnedCount++;
          }
        }
        if (stunnedCount > 0) {
          addFloatText(e.x, e.y - 46, `震癱 ${stunnedCount} 座機關！(點修 20金)`, '#f87171', 14);
        }

        for (const o of state.enemies) {
          if (o !== e && !o.dead && !o.falling) {
            const d = Math.hypot(o.x - e.x, o.y - e.y);
            if (d < TILE_SIZE * 2.1) {
              damageEnemy(o, 75, sourceTrap, false);
              if (!o.dead && o.poiseTimer <= 0) {
                const a = Math.atan2(o.y - e.y, o.x - e.x);
                o.z = 5;
                o.vz = 190;
                o.vx = Math.cos(a) * 280 / Math.sqrt(o.def.mass);
                o.vy = Math.sin(a) * 280 / Math.sqrt(o.def.mass);
                o.launchedByTrap = sourceTrap;
              }
            }
          }
        }
      }
    }
  }

  function spawnDebris(x, y, kind = 'dagger') {
    if (state.debris.length > 26) state.debris.shift();
    const a = Math.random() * Math.PI * 2;
    const spd = 75 + Math.random() * 115;
    state.debris.push({
      x, y, z: 12,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      vz: 170 + Math.random() * 90,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() < 0.5 ? -1 : 1) * (8 + Math.random() * 7),
      kind,
      life: 1.4,
      maxLife: 1.4,
    });
  }

  function updateDebris(dt) {
    for (let i = state.debris.length - 1; i >= 0; i--) {
      const d = state.debris[i];
      d.life -= dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;
      d.vz -= 680 * dt;
      if (d.z < 0) {
        d.z = 0;
        d.vz = Math.abs(d.vz) * 0.35;
        d.vx *= 0.6;
        d.vy *= 0.6;
      }
      d.rot += d.vrot * dt;
      if (d.life <= 0) state.debris.splice(i, 1);
    }
  }

  function spawnDust(x, y, color, count = 8) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 140;
      state.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 2 + Math.random() * 3.5,
        color,
        life: 0.3 + Math.random() * 0.25,
        maxLife: 0.55,
      });
    }
  }

  function spawnExplosion(x, y, maxR, color) {
    state.particles.push({ kind: 'ring', x, y, r: 10, maxR, color, life: 0.32, maxLife: 0.32 });
    spawnDust(x, y, color, 18);
    spawnDust(x, y, '#fef08a', 10);
  }

  function addFloatText(x, y, text, color = '#ffffff', size = 13) {
    if (state.floatTexts.length > 40) state.floatTexts.shift();
    state.floatTexts.push({ x, y, text, color, size, life: 0.95 });
  }

  function showToast(msg) {
    state.toastText = msg;
    state.toastTimer = 2.6;
  }

  function updateParticlesAndTexts(dt) {
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt;
      if (p.kind === 'ring') {
        const t = 1 - Math.max(0, p.life / p.maxLife);
        p.r = p.maxR * (1 - Math.pow(1 - t, 3));
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.92;
        p.vy *= 0.92;
      }
      if (p.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.floatTexts.length - 1; i >= 0; i--) {
      const ft = state.floatTexts[i];
      ft.life -= dt;
      ft.y -= 38 * dt;
      if (ft.life <= 0) state.floatTexts.splice(i, 1);
    }
  }

  return {
    TILE_SIZE,
    REPAIR_COST,
    createState,
    getState: () => state,
    getToolDef,
    getToolCost,
    isInSpawnNoBuildZone,
    getUpgradeCost,
    canPlaceAt,
    placeOrSelectTile,
    rotateCurrent,
    upgradeSelectedTrap,
    sellSelectedTrap,
    previewSpringLanding,
    getBallistaClearRange,
    getNextWaveSummary,
    togglePause,
    canStartNextWave,
    startNextWave,
    detonateKeg,
    update,
  };
})();
