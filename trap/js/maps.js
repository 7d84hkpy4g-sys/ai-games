// 迷宮陷阱師：深淵工坊 — 地圖、陷阱定義、敵人類型與波次設計
window.DungeonData = (() => {
  // 地塊類型：
  // 0 = FLOOR (可蓋牆/放地板陷阱)
  // 1 = FIXED_WALL (地牢固定岩壁)
  // 2 = PIT (無底深淵：敵人被彈進去直接秒殺！)
  // 3 = LAVA (熔岩深溝：秒殺＋濺射周圍火焰傷害！)
  // 4 = SPAWN (敵人入口)
  // 5 = GOAL (地牢核心終點)
  const TILE = {
    FLOOR: 0,
    FIXED_WALL: 1,
    PIT: 2,
    LAVA: 3,
    SPAWN: 4,
    GOAL: 5,
  };

  // 7 種核心工坊工具（全為實質改變空間與物理的機關！）
  const TOOLS = [
    {
      id: 'wall',
      name: '石造迷宮牆',
      key: '1',
      cost: 15,
      category: 'block',
      rotatable: false,
      desc: '封鎖路線迫使敵軍繞道，親手塑造死亡長廊（不能完全封死出口）。',
      upgradeDesc: ['Lv.1 厚重石牆（會被巨魔砸碎）', 'Lv.2 鐵鑄強化壁（巨魔砸不破！）', 'Lv.3 黑曜反傷壁（撞牆重傷＋不可破壞）'],
    },
    {
      id: 'spring',
      name: '彈簧彈射板',
      key: '2',
      cost: 55,
      category: 'floor',
      rotatable: true,
      desc: '將踩上來的整群敵人朝箭頭方向猛力彈飛！對準深淵或熔岩可直接無視血量秒殺！',
      upgradeDesc: ['Lv.1 彈飛 2 格・冷卻 2.4 秒', 'Lv.2 強力彈飛 2.5 格・冷卻 1.7 秒', 'Lv.3 巨力彈射 3 格（可掀飛重甲巨魔！）・冷卻 1.1 秒'],
    },
    {
      id: 'boulder',
      name: '巨型滾石機',
      key: '3',
      cost: 85,
      category: 'floor',
      rotatable: true,
      desc: '感應敵人經過即釋放巨石沿長廊一路碾壓，像保齡球一樣把整排敵人撞進旁邊深淵！',
      upgradeDesc: ['Lv.1 巨石碾壓・冷卻 5.2 秒', 'Lv.2 鐵刺巨石（雙倍擊退與傷害）', 'Lv.3 烈焰巨石（燃燒整條長廊！）'],
    },
    {
      id: 'frost',
      name: '寒霜結冰磚',
      key: '4',
      cost: 40,
      category: 'floor',
      rotatable: false,
      desc: '讓經過敵人冰凍緩速 58%，把敵群聚成一團方便彈射板或滾石一次收割！',
      upgradeDesc: ['Lv.1 緩速 58%・微幅寒傷', 'Lv.2 深度緩速 70%・易傷 +25%', 'Lv.3 極寒脆化（受撞擊傷害翻倍！）'],
    },
    {
      id: 'ballista',
      name: '貫穿重弩砲',
      key: '5',
      cost: 95,
      category: 'wall_mount',
      rotatable: true,
      desc: '必須架設於石造迷宮牆上！沿直線發射穿透重箭（會被石牆或其他重弩擋住，適合長廊盡頭）。',
      upgradeDesc: ['Lv.1 貫穿 4 人・附帶微幅擊退', 'Lv.2 連發雙箭・高破甲傷害', 'Lv.3 破城巨弩（貫穿長廊＋強力擊退！）'],
    },
    {
      id: 'saw',
      name: '旋轉斬骨鋸',
      key: '6',
      cost: 65,
      category: 'floor',
      rotatable: false,
      desc: '埋伏於地面的高速鋸盤，持續絞殺通過敵人並造成流血，配合寒冰磚威力翻倍。',
      upgradeDesc: ['Lv.1 持續絞殺高傷', 'Lv.2 雙重血鋸・附帶重度流血', 'Lv.3 嗜血絞肉機（擊殺觸發濺射！）'],
    },
    {
      id: 'keg',
      name: '黑火藥炸桶',
      key: '7',
      cost: 35,
      category: 'floor',
      rotatable: false,
      desc: '點擊引爆或遇敵自動起爆！將周圍 2.5 格敵人炸飛上天，可引發炸藥桶連環爆破！',
      upgradeDesc: ['Lv.1 爆發炸飛（波次結束自動重裝）', 'Lv.2 超大裝藥・震波擊飛 3.5 格', 'Lv.3 煉獄火桶（引燃殘火＋極限擊飛）'],
    },
  ];

  // 敵人檔案（各自考驗不同迷宮與陷阱佈局！）
  const ENEMIES = {
    goblin: {
      name: '哥布林掠奪者',
      hp: 65,
      speed: 88,
      mass: 0.85,
      radius: 11,
      gold: 6,
      coreDmg: 1,
      color: '#65a30d',
      accent: '#bef264',
      desc: '輕巧敏捷，彈簧板能把牠們甩出超遠距離。',
    },
    runner: {
      name: '疾影斥候',
      hp: 48,
      speed: 132,
      mass: 0.72,
      radius: 10,
      gold: 7,
      coreDmg: 1,
      color: '#d97706',
      accent: '#fde68a',
      desc: '跑得極快！需要靠曲折迷宮或寒霜磚拖慢節奏。',
    },
    knight: {
      name: '重盾鐵衛',
      hp: 290,
      speed: 56,
      mass: 1.55,
      radius: 14,
      gold: 14,
      coreDmg: 2,
      armor: 0.35, // 減免直接箭矢/刀鋸傷害，逼玩家用深淵秒殺或滾石碾壓！
      color: '#64748b',
      accent: '#e2e8f0',
      desc: '重甲減傷 35%，直接打很硬，但摔進深淵一樣瞬間蒸發！',
    },
    sapper: {
      name: '火藥工兵',
      hp: 110,
      speed: 78,
      mass: 1.0,
      radius: 12,
      gold: 12,
      coreDmg: 2,
      explodesOnDeath: true, // 死時炸飛周圍同夥！
      color: '#dc2626',
      accent: '#fca5a5',
      desc: '背著炸藥桶的瘋子！在地板死掉會震癱周圍機關 6 秒——趁早把牠彈進深淵最安全！',
    },
    leaper: {
      name: '影躍刺客',
      hp: 135,
      speed: 102,
      mass: 0.9,
      radius: 12,
      gold: 15,
      coreDmg: 2,
      leapResistant: true, // 體輕敏捷，需要精準角度彈進深淵
      color: '#7c3aed',
      accent: '#ddd6fe',
      desc: '極度靈活的深淵刺客，會免疫首次輕微擊退。',
    },
    ogre: {
      name: '攻城巨魔首領',
      hp: 1450,
      speed: 44,
      mass: 2.35, // 超重！但 Lv.3 彈簧、滾石連撞或炸藥桶照樣能把牠掀進深淵！
      radius: 19,
      gold: 65,
      coreDmg: 5,
      isBoss: true,
      color: '#991b1b',
      accent: '#fbbf24',
      desc: '重裝巨魔！墜入深淵僅扣 35% 血並暴怒爬出，還會砸毀 Lv.1 脆石牆（升到 Lv.2 才擋得住）！',
    },
  };

  // 4 座手工精雕地牢（18 × 11 格，字符地圖清晰直覺）
  // . = FLOOR, # = FIXED_WALL, P = PIT, L = LAVA, S = SPAWN, G = GOAL
  const MAPS = [
    {
      id: 'cliff_hall',
      name: '一・斷崖迴廊',
      subtitle: '中央無底深淵・經典彈射初體驗',
      startGold: 230,
      coreHp: 20,
      presetTraps: [
        // 開局先附贈一座已經擺好的示範彈簧板，第一波立刻看到哥布林飛進深淵！
        { gx: 6, gy: 5, id: 'spring', dir: 1 }, // 朝下彈進深淵！
      ],
      layout: [
        '##################',
        '#................#',
        '#....PPP..PPP....#',
        '#....PPP..PPP....#',
        '#................#',
        'S................G',
        '#.....PPPPPP.....#',
        '#.....PPPPPP.....#',
        '#................#',
        '#................#',
        '##################',
      ],
    },
    {
      id: 'lava_bridges',
      name: '二・熔岩雙橋',
      subtitle: '雙入口合流・保齡球滾石長廊',
      startGold: 270,
      coreHp: 20,
      presetTraps: [
        { gx: 7, gy: 3, id: 'spring', dir: 3 }, // 朝上直接彈進熔岩！
      ],
      layout: [
        '##################',
        '#.....LLLLLL.....#',
        'S.....LLLLLL.....#',
        '#................#',
        '#...LL......LL...#',
        '#................G',
        '#...LL......LL...#',
        '#................#',
        'S.....LLLLLL.....#',
        '#.....LLLLLL.....#',
        '##################',
      ],
    },
    {
      id: 'cross_abyss',
      name: '三・十字深淵',
      subtitle: '四角深坑・自由迷宮工程大廳',
      startGold: 300,
      coreHp: 20,
      presetTraps: [],
      layout: [
        '##################',
        '#..PPP......PPP..#',
        '#..PPP......PPP..#',
        '#................#',
        '#.......PP.......#',
        'S.......PP.......G',
        '#.......PP.......#',
        '#................#',
        '#..PPP......PPP..#',
        '#..PPP......PPP..#',
        '##################',
      ],
    },
    {
      id: 'obsidian_throne',
      name: '四・黑曜王座',
      subtitle: '雙門熔岩深淵・終極無盡試煉',
      startGold: 340,
      coreHp: 25,
      presetTraps: [],
      layout: [
        '########S#########',
        '#..PP........LL..#',
        '#..PP........LL..#',
        '#......PPPP......#',
        '#................#',
        'S....LL....PP....G',
        '#................#',
        '#......LLLL......#',
        '#..PP........LL..#',
        '#..PP........LL..#',
        '##################',
      ],
    },
  ];

  // 第 11 波起無盡模式突變詞綴（每 2 波輪換，打破單一掛機陣型！）
  const MUTATORS = [
    {
      id: 'iron_boots',
      name: '鐵靴重步',
      desc: '敵軍被彈飛 1 次即觸發抓地霸體（克制無限彈簧倒帶陣）',
    },
    {
      id: 'sapper_swarm',
      name: '爆破狂潮',
      desc: '大量火藥工兵混入波次，地板殉爆會震癱周圍機關 6 秒',
    },
    {
      id: 'haste_rush',
      name: '疾風突襲',
      desc: '全體敵軍移動速度 +28%，考驗曲折長迷宮與寒霜減速',
    },
    {
      id: 'armored_vanguard',
      name: '鋼鐵重甲',
      desc: '全體敵軍護甲減傷額外 +22%，考驗極寒脆化與地形殺',
    },
  ];

  // 波次生成器（10 波主題考題＋第 11 波起無盡突變模式！）
  function getWaveSpec(waveNum) {
    const presets = [
      // Wave 1: 馬上爽彈哥布林！
      { title: '第一波・斥候試探', groups: [{ type: 'goblin', count: 10, interval: 0.72 }] },
      // Wave 2: 數量增加＋快跑兵
      { title: '第二波・疾風突襲', groups: [{ type: 'goblin', count: 8, interval: 0.6 }, { type: 'runner', count: 6, interval: 0.55 }] },
      // Wave 3: 重盾鐵衛登場（考驗深淵彈殺！）
      { title: '第三波・鐵盾壓境', groups: [{ type: 'knight', count: 5, interval: 1.15 }, { type: 'goblin', count: 10, interval: 0.5 }] },
      // Wave 4: 火藥工兵連鎖炸群！
      { title: '第四波・火藥狂徒', groups: [{ type: 'sapper', count: 6, interval: 0.9 }, { type: 'runner', count: 10, interval: 0.45 }] },
      // Wave 5: 首領巨魔降臨！
      { title: '第五波・攻城巨魔首領', groups: [{ type: 'knight', count: 4, interval: 0.9 }, { type: 'ogre', count: 1, interval: 2.0 }, { type: 'goblin', count: 12, interval: 0.4 }] },
      // Wave 6: 影躍刺客群
      { title: '第六波・暗影奔襲', groups: [{ type: 'leaper', count: 10, interval: 0.65 }, { type: 'sapper', count: 5, interval: 0.8 }] },
      // Wave 7: 重甲鋼鐵洪流
      { title: '第七波・鋼鐵洪流', groups: [{ type: 'knight', count: 12, interval: 0.72 }, { type: 'sapper', count: 6, interval: 0.7 }] },
      // Wave 8: 極速狂潮
      { title: '第八波・百鬼狂奔', groups: [{ type: 'runner', count: 22, interval: 0.28 }, { type: 'leaper', count: 8, interval: 0.55 }] },
      // Wave 9: 雙巨魔＋重盾大軍
      { title: '第九波・雙魔壓城', groups: [{ type: 'ogre', count: 2, interval: 3.0 }, { type: 'knight', count: 8, interval: 0.75 }, { type: 'sapper', count: 8, interval: 0.6 }] },
      // Wave 10: 最終總攻！
      { title: '第十波・深淵總攻', groups: [{ type: 'ogre', count: 3, interval: 2.4 }, { type: 'knight', count: 10, interval: 0.6 }, { type: 'leaper', count: 12, interval: 0.45 }, { type: 'sapper', count: 8, interval: 0.55 }] },
    ];

    if (waveNum <= presets.length) {
      return { ...presets[waveNum - 1], hpScale: 1 + (waveNum - 1) * 0.14, mutator: null };
    }

    // 第 11 波起：無盡修羅波次（每 2 波切換突變詞綴！）
    const extra = waveNum - 10;
    const mutator = MUTATORS[Math.floor((waveNum - 11) / 2) % MUTATORS.length];
    const groups = [
      { type: 'ogre', count: 2 + Math.floor(extra * 0.7), interval: 2.0 },
      { type: 'knight', count: 10 + extra * 2, interval: 0.52 },
      { type: 'leaper', count: 10 + extra * 2, interval: 0.42 },
      { type: 'sapper', count: (mutator.id === 'sapper_swarm' ? 16 : 8) + extra * (mutator.id === 'sapper_swarm' ? 2 : 1), interval: mutator.id === 'sapper_swarm' ? 0.36 : 0.5 },
      { type: 'runner', count: 14 + extra * 3, interval: 0.25 },
    ];
    return {
      title: `無盡第 ${waveNum} 波・${mutator.name}`,
      hpScale: 2.3 + extra * 0.45,
      mutator,
      groups,
    };
  }

  function parseMap(mapDef) {
    const rows = mapDef.layout.length;
    const cols = mapDef.layout[0].length;
    const grid = [];
    const spawns = [];
    let goal = null;

    for (let y = 0; y < rows; y++) {
      const row = [];
      for (let x = 0; x < cols; x++) {
        const ch = mapDef.layout[y][x];
        if (ch === '#') row.push(TILE.FIXED_WALL);
        else if (ch === 'P') row.push(TILE.PIT);
        else if (ch === 'L') row.push(TILE.LAVA);
        else if (ch === 'S') {
          row.push(TILE.SPAWN);
          spawns.push({ x, y });
        } else if (ch === 'G') {
          row.push(TILE.GOAL);
          goal = { x, y };
        } else {
          row.push(TILE.FLOOR);
        }
      }
      grid.push(row);
    }

    return { cols, rows, grid, spawns, goal };
  }

  return { TILE, TOOLS, ENEMIES, MAPS, MUTATORS, getWaveSpec, parseMap };
})();
