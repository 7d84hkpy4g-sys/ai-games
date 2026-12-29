// 深海一桿：拋天狂斬 (SUNSET CAST) - 和風浮世繪完整資料層
// 包含：5 大海域、25 種生物（含 5 大海域霸主 Boss）、5 大升級、動態奇象、漁師懸賞令與圖鑑稱號
window.FishingData = (() => {
  const BIOMES = [
    {
      id: 'sunlit',
      name: '陽光淺海',
      minDepth: 0,
      maxDepth: 100,
      topColor: '#256c8a',
      bottomColor: '#194d6b',
      accent: '#f7e3c0',
      scenery: 'kelp',
      bossId: 'boss_swordfish',
      hint: '清澈浪濤與陽光穿透的淺灘，適合熱身與練習連斬！',
    },
    {
      id: 'coral',
      name: '珊瑚鳥居',
      minDepth: 100,
      maxDepth: 225,
      topColor: '#194d6b',
      bottomColor: '#12324d',
      accent: '#f4a261',
      scenery: 'torii',
      bossId: 'boss_octopus',
      hint: '沉沒海底的朱紅鳥居與珊瑚礁！切爆刺河豚可連鎖引爆全空！',
    },
    {
      id: 'twilight',
      name: '幽藍龍淵',
      minDepth: 225,
      maxDepth: 375,
      topColor: '#12324d',
      bottomColor: '#141b3d',
      accent: '#93c5fd',
      scenery: 'shipwreck',
      bossId: 'boss_lantern',
      hint: '幽微發光的深海沉船帶，黃金寶箱與雷電鰻出沒！',
    },
    {
      id: 'volcanic',
      name: '赤炎海溝',
      minDepth: 375,
      maxDepth: 550,
      topColor: '#1a1636',
      bottomColor: '#421215',
      accent: '#fb923c',
      scenery: 'volcano',
      bossId: 'boss_megalodon',
      hint: '海底火山噴湧的熾熱裂谷，巨型深海巨獸盤踞於此！',
    },
    {
      id: 'abyss',
      name: '失落龍宮',
      minDepth: 550,
      maxDepth: 950,
      topColor: '#290d18',
      bottomColor: '#090b17',
      accent: '#fde047',
      scenery: 'palace',
      bossId: 'whale',
      hint: '傳說的盡頭：沉沒龍宮遺跡、青龍與深淵黃金神鯨王！',
    },
  ];

  // 25 種浮世繪海洋生物（保留原 20 種 ID 以相容舊存檔 + 4 位海域霸主 + 1 種月華鬼蝠魟）
  const FISH_SPECIES = [
    // --- 陽光淺海 (0-100m) ---
    { id: 'sardine', name: '銀閃沙丁魚', minD: 8, maxD: 110, value: 14, radius: 15, speed: 68, color: '#8ecae6', fin: '#219ebc', shape: 'sleek', rarity: 1, school: true, desc: '成群結隊如浪花般游動，上拉時一網打盡最爽快！' },
    { id: 'clown', name: '朱白小丑魚', minD: 12, maxD: 120, value: 20, radius: 16, speed: 56, color: '#e76f51', fin: '#fff4e0', shape: 'round', rarity: 1, school: true, desc: '呆萌圓滾滾的小魚，上鉤飛上天時眼睛會瞪得老大。' },
    { id: 'mackerel', name: '疾風青花魚', minD: 24, maxD: 140, value: 26, radius: 18, speed: 105, color: '#3b82f6', fin: '#bae6fd', shape: 'sleek', rarity: 1, school: true, desc: '速度如疾風，成群穿梭在淺海浪潮之間。' },
    { id: 'flying', name: '燕尾滑翔飛魚', minD: 18, maxD: 130, value: 40, radius: 17, speed: 92, color: '#2a9d8f', fin: '#f7e3c0', shape: 'wing', rarity: 2, floatBonus: 1.32, desc: '展開雙翼拋上天會飛得特別高、滯空時間更長！' },
    { id: 'boss_swordfish', name: '浪濤劍魚王', minD: 68, maxD: 118, value: 240, radius: 30, speed: 126, color: '#1d4ed8', fin: '#fbbf24', shape: 'swordfish', rarity: 4, boss: true, bossHp: 4, predator: true, biomeId: 'sunlit', desc: '【淺海霸主】長吻如名刀的巨型旗魚，拋上天需連斬 4 刀破防！' },

    // --- 珊瑚鳥居 (100-225m) ---
    { id: 'angel', name: '錦繪神仙魚', minD: 90, maxD: 235, value: 52, radius: 20, speed: 62, color: '#f472b6', fin: '#fde047', shape: 'angel', rarity: 1, desc: '優雅的浮世繪三角羽鰭，常在沉沒鳥居周圍悠游。' },
    { id: 'puffer', name: '暴躁刺河豚', minD: 98, maxD: 270, value: 72, radius: 21, speed: 46, color: '#f4a261', fin: '#c92a2a', shape: 'puffer', rarity: 2, special: 'bomb', desc: '【空中爆彈】在天上斬破牠會劇烈自爆，將周圍魚群一併炸成金幣！' },
    { id: 'jelly', name: '紫霞電水母', minD: 108, maxD: 320, value: 48, radius: 20, speed: 34, color: '#c084fc', fin: '#f0abfc', shape: 'jelly', rarity: 1, special: 'zap', desc: '【小心觸電】上拉撞到會電飛 2 尾魚，但若斬破牠會給雙倍賞金！' },
    { id: 'goldkoi', name: '御守黃金錦鯉', minD: 95, maxD: 260, value: 150, radius: 22, speed: 84, color: '#fbbf24', fin: '#e76f51', shape: 'koi', rarity: 3, desc: '象徵大吉的招財錦鯉，看見牠務必全力拉鉤入網！' },
    { id: 'boss_octopus', name: '赤炎大章魚', minD: 165, maxD: 235, value: 480, radius: 32, speed: 78, color: '#b91c1c', fin: '#fde047', shape: 'octopus', rarity: 4, boss: true, bossHp: 5, special: 'bomb', biomeId: 'coral', desc: '【鳥居霸主】盤踞珊瑚鳥居的深紅巨章，連斬 5 刀斬破將引爆墨金衝擊！' },

    // --- 幽藍龍淵 (225-375m) ---
    { id: 'angler', name: '提燈安康魚', minD: 218, maxD: 385, value: 130, radius: 24, speed: 56, color: '#4f46e5', fin: '#fef08a', shape: 'angler', rarity: 1, predator: true, desc: '頭頂搖晃著和風小提燈，下潛經過牠面前時會突然撲咬！' },
    { id: 'eel', name: '雷神電鰻', minD: 228, maxD: 395, value: 165, radius: 20, speed: 112, color: '#06b6d4', fin: '#facc15', shape: 'eel', rarity: 2, special: 'chain', predator: true, desc: '【空中雷鎖】斬斷牠會釋放青藍天雷，瞬間連鎖電爆最近 3 尾魚！' },
    { id: 'oarfish', name: '銀龍皇帶魚', minD: 248, maxD: 435, value: 215, radius: 25, speed: 82, color: '#e2e8f0', fin: '#e11d48', shape: 'eel', rarity: 2, desc: '傳說來自龍宮的使者，銀白長軀搭配朱紅背鰭，價值連城。' },
    { id: 'chest', name: '沉船千兩箱', minD: 230, maxD: 680, value: 105, radius: 23, speed: 14, color: '#92400e', fin: '#fde047', shape: 'chest', rarity: 3, special: 'juggle', desc: '【空中連斬箱】拋上天可連續狂砍 5 刀不墜，每刀噴灑大量小判金！' },
    { id: 'moon_manta', name: '月華鬼蝠魟', minD: 280, maxD: 490, value: 260, radius: 27, speed: 74, color: '#312e81', fin: '#67e8f9', shape: 'manta', rarity: 3, floatBonus: 1.38, desc: '如夜空羽織般在深海滑翔，拋上天極為輕盈好斬！' },
    { id: 'boss_lantern', name: '鬼火燈籠主', minD: 310, maxD: 385, value: 860, radius: 34, speed: 86, color: '#3730a3', fin: '#38bdf8', shape: 'angler', rarity: 4, boss: true, bossHp: 6, special: 'chain', predator: true, biomeId: 'twilight', desc: '【龍淵霸主】統御沉船幽火的巨型燈籠怪魚，連斬 6 刀破防釋放全空天雷！' },

    // --- 赤炎海溝 (375-550m) ---
    { id: 'magma', name: '熔岩翻車魚', minD: 365, maxD: 550, value: 290, radius: 28, speed: 48, color: '#ea580c', fin: '#fde047', shape: 'sunfish', rarity: 1, desc: '巨大扁平、散發火山餘溫的奇魚，在熔岩海溝慢悠悠漂浮。' },
    { id: 'squid', name: '赤紅大王烏賊', minD: 380, maxD: 570, value: 365, radius: 26, speed: 94, color: '#dc2626', fin: '#fca5a5', shape: 'squid', rarity: 2, desc: '噴墨疾衝的海溝獵手，被鉤上天時十條觸手狂亂飛舞！' },
    { id: 'shark', name: '金冠虎頭鯊', minD: 395, maxD: 600, value: 440, radius: 29, speed: 118, color: '#475569', fin: '#fbbf24', shape: 'shark', rarity: 2, predator: true, desc: '頭戴小金冠的海底惡霸，下潛時看到魚鉤會兇猛衝刺！' },
    { id: 'turtle', name: '琉璃晶甲龜', minD: 385, maxD: 590, value: 540, radius: 25, speed: 54, color: '#0284c7', fin: '#e0f2fe', shape: 'turtle', rarity: 3, special: 'juggle', desc: '【硬殼連斬】背甲鑲滿深海琉璃，空中連砍 4 刀震落滿天寶石！' },
    { id: 'boss_megalodon', name: '炎甲霸王鯊', minD: 475, maxD: 560, value: 1450, radius: 36, speed: 120, color: '#7f1d1d', fin: '#fbbf24', shape: 'shark', rarity: 4, boss: true, bossHp: 7, special: 'bomb', predator: true, biomeId: 'volcanic', desc: '【海溝霸主】披覆熔岩黑甲的太古巨鯊，連斬 7 刀斬斷稱霸赤炎海溝！' },

    // --- 失落龍宮 (550-950m) ---
    { id: 'cosmicjelly', name: '星雲幻影水母', minD: 540, maxD: 880, value: 680, radius: 25, speed: 62, color: '#d946ef', fin: '#67e8f9', shape: 'jelly', rarity: 2, special: 'bomb', desc: '【星雲爆裂】毫無電擊副作用，在空中斬開直接引爆璀璨星塵衝擊！' },
    { id: 'dragon', name: '龍宮青玉海龍', minD: 565, maxD: 920, value: 940, radius: 30, speed: 108, color: '#0d9488', fin: '#fde047', shape: 'dragon', rarity: 3, special: 'chain', desc: '守護失落龍宮的浮世繪神龍，斬擊時降下青龍天雷橫掃天空！' },
    { id: 'ufo', name: '沉沒異界飛碟', minD: 600, maxD: 930, value: 1280, radius: 28, speed: 124, color: '#84cc16', fin: '#38bdf8', shape: 'ufo', rarity: 3, special: 'juggle', desc: '等等…江戶海底怎麼會有這個？！空中連砍 6 刀噴出海量異界小判！' },
    { id: 'whale', name: '深淵黃金神鯨王', minD: 660, maxD: 950, value: 3200, radius: 40, speed: 74, color: '#f59e0b', fin: '#fffbeb', shape: 'whale', rarity: 4, boss: true, bossHp: 8, finalBoss: true, special: 'bomb', biomeId: 'abyss', desc: '【深淵最終霸主】龍宮傳說之王！連斬 8 刀斬破牠，迎來天下無雙的黃金暴雨！' },
  ];

  // 5 大和風實體升級（保留 ID 相容舊存檔）
  const UPGRADES = [
    {
      id: 'line',
      name: '深海絲線',
      icon: 'line',
      levels: [
        { maxDepth: 115, cost: 0, label: '115m 陽光淺海' },
        { maxDepth: 235, cost: 80, label: '235m 珊瑚鳥居' },
        { maxDepth: 385, cost: 250, label: '385m 幽藍龍淵' },
        { maxDepth: 560, cost: 700, label: '560m 赤炎海溝' },
        { maxDepth: 760, cost: 1750, label: '760m 失落龍宮' },
        { maxDepth: 950, cost: 4000, label: '950m 神鯨領域' },
      ],
    },
    {
      id: 'drill',
      name: '破魚旋鋸',
      icon: 'drill',
      levels: [
        { charges: 0, cost: 0, label: '碰魚立刻收竿' },
        { charges: 1, cost: 60, label: '下潛撞碎 1 尾魚' },
        { charges: 2, cost: 200, label: '下潛撞碎 2 尾魚' },
        { charges: 3, cost: 550, label: '下潛撞碎 3 尾魚' },
        { charges: 5, cost: 1450, label: '下潛撞碎 5 尾魚' },
        { charges: 8, cost: 3300, label: '旋鋸狂鑽 8 尾魚' },
      ],
    },
    {
      id: 'net',
      name: '吸魚磁網',
      icon: 'net',
      levels: [
        { grabR: 30, capacity: 15, cost: 0, label: '竹編鉤 (限15尾)' },
        { grabR: 46, capacity: 24, cost: 75, label: '寬口網 (限24尾)' },
        { grabR: 64, capacity: 34, cost: 230, label: '旋渦網 (限34尾)' },
        { grabR: 84, capacity: 48, cost: 650, label: '吸魚磁網 (限48尾)' },
        { grabR: 108, capacity: 68, cost: 1700, label: '龍捲大漁網 (限68尾)' },
      ],
    },
    {
      id: 'blade',
      name: '居合名刀',
      icon: 'blade',
      levels: [
        { radius: 28, mult: 1.0, slowMo: 1.0, lightning: 0, spiritRate: 1.0, cost: 0, label: '浪人脇差' },
        { radius: 42, mult: 1.25, slowMo: 0.86, lightning: 0, spiritRate: 1.15, cost: 90, label: '菊一文字 (+25%金)' },
        { radius: 54, mult: 1.55, slowMo: 0.74, lightning: 1, spiritRate: 1.3, cost: 300, label: '雷切雙刃 (斬擊連鎖電)' },
        { radius: 68, mult: 2.0, slowMo: 0.62, lightning: 2, spiritRate: 1.5, cost: 920, label: '妖刀村正 (慢動作+2連電)' },
        { radius: 86, mult: 2.8, slowMo: 0.5, lightning: 3, spiritRate: 1.8, cost: 2500, label: '天叢雲神刀 (×2.8金)' },
      ],
    },
    {
      id: 'bait',
      name: '黃金奇餌',
      icon: 'bait',
      levels: [
        { rareBoost: 0, goldChance: 0.05, cost: 0, label: '尋常魚餌' },
        { rareBoost: 0.4, goldChance: 0.11, cost: 105, label: '金粉魚餌 (11%黃金魚)' },
        { rareBoost: 0.85, goldChance: 0.19, cost: 360, label: '龍宮秘餌 (19%黃金魚)' },
        { rareBoost: 1.4, goldChance: 0.29, cost: 1100, label: '大漁盛宴 (29%黃金+霸主)' },
        { rareBoost: 2.2, goldChance: 0.44, cost: 3000, label: '百鬼奇潮 (44%黃金奇蹟)' },
      ],
    },
  ];

  // 3 種動態海域奇象（每隔數桿輪番降臨，改變天色、光影與魚群生態）
  const EVENTS = [
    {
      id: 'golden_tide',
      name: '黃金大潮',
      badge: '金潮',
      desc: '金箔映照全海！本桿黃金變異魚機率 ×3 倍！',
      goldMult: 3.0,
      densityMult: 1.15,
      deepFloat: false,
      skyPalette: ['#9a3412', '#d97706', '#f59e0b', '#fef08a'],
      sunColor: '#fffbeb',
    },
    {
      id: 'moonlit_sea',
      name: '月夜百燈海',
      badge: '月夜',
      desc: '滿月天燈浮空！深層稀有發光生物上浮、斬意累積加倍！',
      goldMult: 1.5,
      densityMult: 1.1,
      deepFloat: true,
      skyPalette: ['#0b1120', '#1e1b4b', '#312e81', '#4c1d95'],
      sunColor: '#fef9c3',
    },
    {
      id: 'feeding_frenzy',
      name: '赤潮魚群狂湧',
      badge: '狂湧',
      desc: '大群魚潮沸騰湧現！魚群密度暴增，極限超長連斬！',
      goldMult: 1.35,
      densityMult: 1.75,
      deepFloat: false,
      skyPalette: ['#7f1d1d', '#be123c', '#ea580c', '#fed7aa'],
      sunColor: '#ffedd5',
    },
  ];

  // 圖鑑里程碑稱號（解鎖永久被動加成＋漁船/浪人外觀進化！）
  const TITLES = [
    { req: 0, name: '見習漁夫', goldBonus: 0, spiritBonus: 0, rareBonus: 0, boatTier: 0, perk: '初出茅廬，乘木舟出海' },
    { req: 5, name: '浮世釣客', goldBonus: 0.1, spiritBonus: 0.05, rareBonus: 0.1, boatTier: 1, perk: '金幣 +10%・木舟鑲金邊' },
    { req: 10, name: '斬浪劍客', goldBonus: 0.2, spiritBonus: 0.2, rareBonus: 0.2, boatTier: 2, perk: '金幣 +20%・船頭掛和風紅燈籠・斬意 +20%' },
    { req: 15, name: '深海居合師', goldBonus: 0.3, spiritBonus: 0.3, rareBonus: 0.35, boatTier: 3, perk: '金幣 +30%・船尾懸掛「大漁」旗幟' },
    { req: 20, name: '龍宮破浪者', goldBonus: 0.4, spiritBonus: 0.45, rareBonus: 0.5, boatTier: 4, perk: '金幣 +40%・金箔刀光' },
    { req: 25, name: '斷海劍聖', goldBonus: 0.6, spiritBonus: 0.6, rareBonus: 0.75, boatTier: 5, perk: '全圖鑑制霸！金幣 +60%・神龍金光護舟' },
  ];

  // 漁師懸賞令範本生成器（依玩家目前進度動態挑出合適難度與高額賞金）
  function generateQuest(save, prevType = null) {
    const lineLv = save.upgrades.line || 0;
    const maxLineD = UPGRADES[0].levels[Math.min(UPGRADES[0].levels.length - 1, lineLv)].maxDepth;
    const baseReward = Math.round(70 + lineLv * 110 + (save.questsDone || 0) * 35);

    const candidates = [
      {
        type: 'slice_total',
        target: 14 + lineLv * 8,
        title: `累積空中斬獲 ${14 + lineLv * 8} 尾魚`,
        reward: baseReward,
      },
      {
        type: 'combo',
        target: Math.min(28, 6 + lineLv * 4),
        title: `單桿達成 ${Math.min(28, 6 + lineLv * 4)} 連斬`,
        reward: Math.round(baseReward * 1.15),
      },
      {
        type: 'depth',
        target: Math.round(maxLineD * 0.85),
        title: `單桿潛入深海 ${Math.round(maxLineD * 0.85)}m`,
        reward: Math.round(baseReward * 1.05),
      },
      {
        type: 'multi_slash',
        target: 2 + Math.min(3, Math.floor(lineLv / 2)),
        title: `發動「一閃多魚」${2 + Math.min(3, Math.floor(lineLv / 2))} 次`,
        reward: Math.round(baseReward * 1.2),
      },
      {
        type: 'iaido',
        target: 1,
        title: '發動 1 次「奧義・斷海一閃」',
        reward: Math.round(baseReward * 1.35),
      },
      {
        type: 'gold_fish',
        target: 2 + Math.floor(lineLv / 2),
        title: `斬獲 ${2 + Math.floor(lineLv / 2)} 尾黃金變異魚`,
        reward: Math.round(baseReward * 1.3),
      },
    ];

    if (lineLv >= 1) {
      candidates.push({
        type: 'boss',
        target: 1,
        title: '空中斬破 1 頭海域霸主',
        reward: Math.round(baseReward * 1.75),
      });
    }

    const filtered = candidates.filter((c) => c.type !== prevType);
    const pick = filtered[Math.floor(Math.random() * filtered.length)] || candidates[0];
    return { ...pick, progress: 0 };
  }

  return { BIOMES, FISH_SPECIES, UPGRADES, EVENTS, TITLES, generateQuest };
})();
