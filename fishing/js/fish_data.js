// 深海一桿：秘境居合錄 (SUNSET CAST: CHRONICLES) — 一桿直潛 1200m 五層異界無縫深淵資料層
window.FishingData = (() => {
  // 5 大手繪光影異界（隨深度 0m → 1200m 連續無縫變換！）
  const BIOMES = [
    {
      id: 'bamboo',
      index: 0,
      name: '緋紅竹林',
      subName: '月影淺潭',
      specTag: 'SPEC 05 · SAMURAI MOONLIGHT',
      bg: 'assets/bg/bg_bamboo.jpg',
      waterlineRatio: 0.60,
      minDepth: 0,
      maxDepth: 190,
      bossId: 'boss_moon_swordfish',
      sealName: '月影竹印',
      mechanicId: 'leaf_wind',
      mechanicName: '月下飄葉氣流',
      mechanicDesc: '順流疾潛＋拋天滯空延長',
      hint: '滿月映照竹海墨潭，成群竹葉魚與緋紅錦鯉穿梭其間，深處潛伏著月影劍魚王！',
      palette: {
        hero: '#F4F1DE', sky: '#8D99AE', mid: '#3D405B', ground: '#0D1117',
        accent: '#C1121F', accentBright: '#ff5964', accentGlow: 'rgba(193, 18, 31, 0.46)',
        waterTop: '#162436', waterBottom: '#133029',
      },
    },
    {
      id: 'forest',
      index: 1,
      name: '琥珀古森',
      subName: '沉木秘潭',
      specTag: 'SPEC 06 · TYNDALL COZY FOREST',
      bg: 'assets/bg/bg_forest.jpg',
      waterlineRatio: 0.61,
      minDepth: 190,
      maxDepth: 390,
      bossId: 'boss_jade_turtle',
      sealName: '琥珀古印',
      mechanicId: 'fireflies',
      mechanicName: '丁達爾螢火群',
      mechanicDesc: '穿過螢火群使本桿整網賞金 +35%！',
      hint: '潛過竹根竟墜入暖金丁達爾光灑落的沉木古森！爆刺河豚可連鎖引爆全空！',
      palette: {
        hero: '#FFF8E7', sky: '#F6BD60', mid: '#385144', ground: '#131F19',
        accent: '#D99B38', accentBright: '#F6BD60', accentGlow: 'rgba(246, 189, 96, 0.45)',
        waterTop: '#1d473d', waterBottom: '#0b4a75',
      },
    },
    {
      id: 'ruins',
      index: 2,
      name: '深海遺跡',
      subName: '焦散神殿',
      specTag: 'SPEC 08 · BIOLUMINESCENT RUINS',
      bg: 'assets/bg/bg_ruins.jpg',
      waterlineRatio: 0.50,
      minDepth: 390,
      maxDepth: 630,
      bossId: 'boss_ruin_jelly',
      sealName: '焦散聖印',
      mechanicId: 'caustic_beams',
      mechanicName: '焦散聖光柱',
      mechanicDesc: '觸碰聖光柱回復旋鋸次數、深淵斬意 ×1.65！',
      hint: '沉沒海淵的石柱神殿閃耀青碧焦散水紋！沉船千兩箱與青玉海龍在斷垣間游弋！',
      palette: {
        hero: '#E0FBFC', sky: '#0077B6', mid: '#023E8A', ground: '#03071E',
        accent: '#0096C7', accentBright: '#72EFDD', accentGlow: 'rgba(114, 239, 221, 0.46)',
        waterTop: '#0b4a75', waterBottom: '#5a1615',
      },
    },
    {
      id: 'lava',
      index: 3,
      name: '冥界熔岩',
      subName: '赤炎海溝',
      specTag: 'SPEC 02 · UNDERWORLD MAGMA',
      bg: 'assets/bg/bg_lava.jpg',
      waterlineRatio: 0.55,
      minDepth: 630,
      maxDepth: 890,
      bossId: 'boss_magma_shark',
      sealName: '冥火煉印',
      mechanicId: 'lava_vents',
      mechanicName: '赤炎熱噴口',
      mechanicDesc: '熔岩噴流將重甲魚群衝上極高空！',
      hint: '海床裂開直通地底赤紅岩漿海！黑曜爆炎魨與獄炎雷龍鰻引爆滿天火雨！',
      palette: {
        hero: '#FFD166', sky: '#D62828', mid: '#3A1525', ground: '#0F090E',
        accent: '#D62828', accentBright: '#FF9F1C', accentGlow: 'rgba(255, 159, 28, 0.5)',
        waterTop: '#5a1615', waterBottom: '#240046',
      },
    },
    {
      id: 'void',
      index: 4,
      name: '星際虛空',
      subName: '銀河裂隙',
      specTag: 'SPEC 10 · ZERO-G COSMIC VOID',
      bg: 'assets/bg/bg_void.jpg',
      waterlineRatio: 0.50,
      minDepth: 890,
      maxDepth: 1200,
      bossId: 'boss_cosmic_whale',
      sealName: '星海王印',
      mechanicId: 'zero_g',
      mechanicName: '零重力星海',
      mechanicDesc: '穿過星環急潛＋拋天低重力超長慢動作狂斬！',
      hint: '穿破地心盡頭竟墜入群星環繞的液態星海！傳說最終霸主【星海黃金神鯨王】正等待著你！',
      palette: {
        hero: '#F8F7FF', sky: '#7B2CBF', mid: '#240046', ground: '#07030F',
        accent: '#7B2CBF', accentBright: '#E0AAFF', accentGlow: 'rgba(224, 170, 255, 0.52)',
        waterTop: '#240046', waterBottom: '#07030F',
      },
    },
  ];

  // 30 種手繪精緻海洋生物（分佈於 0m – 1200m 五大深度異界，每層 5 特色魚 + 1 海域霸主！）
  const FISH_SPECIES = [
    // --- Layer 1: 緋紅竹林 (0 - 190m) ---
    { id: 'bamboo_dace', realmId: 'bamboo', name: '銀閃竹葉魚', img: 'assets/fish/bamboo_dace.png', minD: 12, maxD: 145, value: 16, baseCm: 28, radius: 21, speed: 74, rarity: 1, school: true, desc: '形如竹葉的銀青細鱗小魚，成群結隊穿梭月影淺潭，一網打盡最爽快！' },
    { id: 'moon_ayu', realmId: 'bamboo', name: '月影香魚', img: 'assets/fish/moon_ayu.png', minD: 22, maxD: 175, value: 24, baseCm: 36, radius: 23, speed: 94, rarity: 1, school: true, desc: '腮畔點綴金月斑紋，游速輕盈，拋向月空時弧線優雅。' },
    { id: 'crimson_koi', realmId: 'bamboo', name: '緋紅御錦鯉', img: 'assets/fish/crimson_koi.png', minD: 52, maxD: 210, value: 48, baseCm: 64, radius: 27, speed: 70, rarity: 2, desc: '身披朱紅與和紙白錦紋的吉祥名鯉，斬獲可得豐厚小判！' },
    { id: 'oni_goldfish', realmId: 'bamboo', name: '鬼面紗金魚', img: 'assets/fish/oni_goldfish.png', minD: 75, maxD: 215, value: 64, baseCm: 48, radius: 28, speed: 60, rarity: 2, floatBonus: 1.3, desc: '展開如楓葉般的緋金長尾，在空中滯空時間特別長！' },
    { id: 'mist_salamander', realmId: 'bamboo', name: '霧隱雲鬚大鯢', img: 'assets/fish/mist_salamander.png', minD: 105, maxD: 225, value: 88, baseCm: 145, radius: 32, speed: 52, rarity: 3, special: 'juggle', desc: '【空中連斬】棲息於竹根深霧的古靈大鯢，空中可連砍 4 刀震落海量小判！' },
    { id: 'boss_moon_swordfish', realmId: 'bamboo', name: '月影劍魚王', img: 'assets/fish/boss_moon_swordfish.png', minD: 138, maxD: 196, value: 320, baseCm: 360, radius: 42, speed: 122, rarity: 4, boss: true, bossHp: 4, predator: true, desc: '【竹林霸主】頭戴金冠、長吻宛如太刀的巨型劍魚！空中連斬 4 刀破防奪取月影竹印！' },

    // --- Layer 2: 琥珀古森 (190 - 390m) ---
    { id: 'moss_trout', realmId: 'forest', name: '苔背溪鱒', img: 'assets/fish/moss_trout.png', minD: 185, maxD: 335, value: 68, baseCm: 42, radius: 24, speed: 78, rarity: 1, school: true, desc: '背鰭長著嫩綠森林蕨苔，在丁達爾金光下閃耀琥珀光澤。' },
    { id: 'amber_butterfly', realmId: 'forest', name: '琥珀金蝶魚', img: 'assets/fish/amber_butterfly.png', minD: 205, maxD: 375, value: 96, baseCm: 38, radius: 27, speed: 66, rarity: 2, floatBonus: 1.32, desc: '如琥珀雕刻的羽翼魚，拋上天空宛如金色蝴蝶緩緩滑翔。' },
    { id: 'gold_puffer', realmId: 'forest', name: '金鱗爆刺河豚', img: 'assets/fish/gold_puffer.png', minD: 220, maxD: 405, value: 118, baseCm: 46, radius: 29, speed: 50, rarity: 2, special: 'bomb', desc: '【空中爆彈】斬破牠會引發暖金衝擊波，把周圍魚群一併炸成小判雨！' },
    { id: 'crystal_shrimp', realmId: 'forest', name: '森林水晶長鬚蝦', img: 'assets/fish/crystal_shrimp.png', minD: 245, maxD: 410, value: 148, baseCm: 52, radius: 26, speed: 98, rarity: 2, desc: '半透明翡翠甲殼透出靈光，速度極快卻價值連城。' },
    { id: 'elder_catfish', realmId: 'forest', name: '古樹長鬚巨鯰', img: 'assets/fish/elder_catfish.png', minD: 280, maxD: 420, value: 210, baseCm: 210, radius: 34, speed: 58, rarity: 3, predator: true, desc: '沉潛古樹根系百年的老鯰魚，下潛靠近時會甩動金鬚猛衝攔截！' },
    { id: 'boss_jade_turtle', realmId: 'forest', name: '翡翠千年玄龜', img: 'assets/fish/boss_jade_turtle.png', minD: 325, maxD: 398, value: 680, baseCm: 420, radius: 44, speed: 68, rarity: 4, boss: true, bossHp: 5, special: 'bomb', desc: '【古森霸主】背甲刻滿發光符文的千年神龜，連斬 5 刀震碎玄甲奪取琥珀古印！' },

    // --- Layer 3: 深海遺跡 (390 - 630m) ---
    { id: 'lantern_angler', realmId: 'ruins', name: '提燈深海鮟鱇', img: 'assets/fish/lantern_angler.png', minD: 385, maxD: 565, value: 165, baseCm: 68, radius: 28, speed: 64, rarity: 1, predator: true, desc: '額前吊著發光青色古提燈，下潛經過其光圈時會突然張口突襲！' },
    { id: 'crystal_manta', realmId: 'ruins', name: '藍晶符紋鬼蝠魟', img: 'assets/fish/crystal_manta.png', minD: 410, maxD: 610, value: 225, baseCm: 185, radius: 32, speed: 84, rarity: 2, floatBonus: 1.38, desc: '寬闊雙翼浮現古代神殿發光紋路，空中滑翔滯空極為優雅！' },
    { id: 'volt_jelly', realmId: 'ruins', name: '紫霞雷光水母', img: 'assets/fish/volt_jelly.png', minD: 420, maxD: 635, value: 240, baseCm: 76, radius: 29, speed: 46, rarity: 2, special: 'zap', desc: '【觸電雙刃劍】上拉撞到會電飛 2 尾魚，但空中斬破牠可得雙倍賞金！' },
    { id: 'sunken_chest', realmId: 'ruins', name: '神殿沉船千兩箱', img: 'assets/fish/sunken_chest.png', minD: 445, maxD: 760, value: 220, baseCm: 92, radius: 30, speed: 18, rarity: 3, special: 'juggle', desc: '【空中連斬箱】滿載小判與藍寶石的古箱，空中可狂砍 5 刀不墜！' },
    { id: 'jade_seadragon', realmId: 'ruins', name: '龍宮青玉海龍', img: 'assets/fish/jade_seadragon.png', minD: 485, maxD: 660, value: 390, baseCm: 290, radius: 36, speed: 106, rarity: 3, special: 'chain', desc: '【空中雷鎖】守護沉沒神殿的青玉神龍，斬斷牠引動青藍天雷連鎖橫掃天空！' },
    { id: 'boss_ruin_jelly', realmId: 'ruins', name: '深海星環巨水母', img: 'assets/fish/boss_ruin_jelly.png', minD: 555, maxD: 638, value: 1350, baseCm: 520, radius: 46, speed: 74, rarity: 4, boss: true, bossHp: 6, special: 'chain', desc: '【遺跡霸主】頭頂懸浮黃金神殿星環的深淵巨水母，連斬 6 刀破防引發全空天雷！' },

    // --- Layer 4: 冥界熔岩 (630 - 890m) ---
    { id: 'ember_koi', realmId: 'lava', name: '餘燼火鯉', img: 'assets/fish/ember_koi.png', minD: 625, maxD: 810, value: 330, baseCm: 72, radius: 27, speed: 88, rarity: 1, school: true, desc: '游過熔岩表層而不焦的熾炎神鯉，尾鰭拖曳細碎火星。' },
    { id: 'magma_sunfish', realmId: 'lava', name: '熔岩炎蝶魚', img: 'assets/fish/magma_sunfish.png', minD: 650, maxD: 855, value: 420, baseCm: 84, radius: 30, speed: 74, rarity: 2, floatBonus: 1.32, desc: '雙鰭如燃燒火焰般耀眼，借熱氣流可衝上極高處供居合連斬。' },
    { id: 'obsidian_puffer', realmId: 'lava', name: '黑曜爆炎魨', img: 'assets/fish/obsidian_puffer.png', minD: 685, maxD: 895, value: 510, baseCm: 64, radius: 31, speed: 56, rarity: 2, special: 'bomb', desc: '【煉獄爆彈】體內蘊含高壓岩漿，空中一刀斬破瞬間引爆超大烈焰衝擊！' },
    { id: 'crimson_squid', realmId: 'lava', name: '赤炎星海母', img: 'assets/fish/crimson_squid.png', minD: 715, maxD: 905, value: 620, baseCm: 118, radius: 32, speed: 68, rarity: 2, special: 'bomb', desc: '在火海中漂浮的熔岩赤母，斬開時綻放華麗煙火般的小判雨。' },
    { id: 'inferno_eel', realmId: 'lava', name: '獄炎雷龍鰻', img: 'assets/fish/inferno_eel.png', minD: 750, maxD: 915, value: 840, baseCm: 310, radius: 35, speed: 116, rarity: 3, special: 'chain', predator: true, desc: '【烈焰雷鎖】背脊燃燒赤金結晶的火海獵手，斬斷牠炸裂金紅雷火連鎖！' },
    { id: 'boss_magma_shark', realmId: 'lava', name: '獄炎鬼燈巨鮟鱇', img: 'assets/fish/boss_magma_shark.png', minD: 815, maxD: 895, value: 2450, baseCm: 640, radius: 48, speed: 108, rarity: 4, boss: true, bossHp: 7, special: 'bomb', predator: true, desc: '【冥界霸主】黑曜煉獄之王！提著燃燒冥火提燈吞噬岩漿，空中連斬 7 刀斬碎奪印！' },

    // --- Layer 5: 星際虛空 (890 - 1200m) ---
    { id: 'stardust_flying', realmId: 'void', name: '星塵飛魚', img: 'assets/fish/stardust_flying.png', minD: 885, maxD: 1130, value: 720, baseCm: 58, radius: 27, speed: 98, rarity: 1, school: true, floatBonus: 1.48, desc: '展開銀河星塵羽翼，在零重力星海中幾乎永不墜落的夢幻魚群。' },
    { id: 'nebula_jelly', realmId: 'void', name: '幻紫星雲水母', img: 'assets/fish/nebula_jelly.png', minD: 910, maxD: 1165, value: 920, baseCm: 95, radius: 31, speed: 62, rarity: 2, special: 'bomb', desc: '【星雲爆裂】傘蓋裡旋轉著微型星雲，斬破即綻放紫金星爆！' },
    { id: 'quantum_oarfish', realmId: 'void', name: '量子銀龍魚', img: 'assets/fish/quantum_oarfish.png', minD: 945, maxD: 1180, value: 1180, baseCm: 380, radius: 35, speed: 110, rarity: 2, desc: '背鰭懸浮著紫晶碎片的星海長龍，身段優美、賞金驚人。' },
    { id: 'astral_relic', realmId: 'void', name: '異界星艦殘骸', img: 'assets/fish/astral_relic.png', minD: 975, maxD: 1190, value: 1100, baseCm: 220, radius: 34, speed: 118, rarity: 3, special: 'juggle', desc: '【空中連斬奇物】漂浮在星海裂隙的古文明金紫飛碟！空中連砍 6 刀狂噴異界小判！' },
    { id: 'void_dragon', realmId: 'void', name: '虛空星龍', img: 'assets/fish/void_dragon.png', minD: 1015, maxD: 1195, value: 1850, baseCm: 540, radius: 39, speed: 116, rarity: 3, special: 'chain', desc: '【星雷萬象】盤踞銀河裂隙的紫金星龍，斬擊釋放星雲天雷貫穿整片夜空！' },
    { id: 'boss_cosmic_whale', realmId: 'void', name: '星海黃金神鯨王', img: 'assets/fish/boss_cosmic_whale.png', minD: 1065, maxD: 1200, value: 5800, baseCm: 1280, radius: 54, speed: 84, rarity: 4, boss: true, bossHp: 9, finalBoss: true, special: 'bomb', desc: '【深淵最終霸主】背負星座金圖、頭戴王冠的星海神鯨！連斬 9 刀破防，迎來五境制霸！' },
  ];

  // 3 種可切換居合秘奧義流派
  const STYLES = [
    {
      id: 'gale', name: '疾風一閃流', seal: '疾風', unlockDesc: '初始流派',
      unlockCheck: () => true,
      color: '#fde047', slashRadiusMult: 1.26, slowMoMult: 1.0, extraLightning: 0, comboGoldMult: 1.0,
      ultName: '奧義・斷海一閃',
      desc: '刀氣寬度 +26%，斬感輕快俐落。滿斬意發動「斷海一閃」全空瞬斬並重創霸主 3 刀！',
    },
    {
      id: 'thunder', name: '雷切連環流', seal: '雷切', unlockDesc: '登錄 6 種魚或達 200m 解鎖',
      unlockCheck: (save) => Object.keys(save.dex || {}).length >= 6 || (save.bestDepth || 0) >= 200,
      color: '#72efdd', slashRadiusMult: 1.05, slowMoMult: 0.96, extraLightning: 2, comboGoldMult: 1.1,
      ultName: '奧義・天雷萬象閃',
      desc: '每刀自動劈出額外 2 道連鎖青藍天雷串爆魚群！滿斬意降下全空天雷風暴！',
    },
    {
      id: 'shigure', name: '時雨滯空流', seal: '時雨', unlockDesc: '登錄 12 種魚或達 400m 解鎖',
      unlockCheck: (save) => Object.keys(save.dex || {}).length >= 12 || (save.bestDepth || 0) >= 400,
      color: '#e0aaff', slashRadiusMult: 1.12, slowMoMult: 0.68, extraLightning: 1, comboGoldMult: 1.32,
      ultName: '奧義・時雨九連斬',
      desc: '空中常駐 0.68× 慢動作且連斬倍率 +32%！專剋高血量海域霸主與超長連段！',
    },
  ];

  // 5 大和風瞬升鍛造（每 2～3 桿即有明顯突破，一桿比一桿潛得更深！）
  const UPGRADES = [
    {
      id: 'line', name: '深海靈絲', icon: 'line',
      levels: [
        { maxDepth: 195, diveMult: 1.0, cost: 0, label: '195m' },
        { maxDepth: 395, diveMult: 1.12, cost: 95, label: '395m' },
        { maxDepth: 635, diveMult: 1.24, cost: 320, label: '635m' },
        { maxDepth: 895, diveMult: 1.38, cost: 980, label: '895m' },
        { maxDepth: 1080, diveMult: 1.52, cost: 2600, label: '1080m' },
        { maxDepth: 1200, diveMult: 1.68, cost: 6200, label: '1200m' },
      ],
    },
    {
      id: 'drill', name: '破浪旋鋸', icon: 'drill',
      levels: [
        { charges: 0, cost: 0, label: '—' },
        { charges: 1, cost: 65, label: '×1' },
        { charges: 2, cost: 220, label: '×2' },
        { charges: 4, cost: 680, label: '×4' },
        { charges: 6, cost: 1950, label: '×6' },
        { charges: 10, cost: 4800, label: '×10' },
      ],
    },
    {
      id: 'net', name: '納海靈網', icon: 'net',
      levels: [
        { grabR: 32, capacity: 16, cost: 0, label: '16 尾' },
        { grabR: 48, capacity: 25, cost: 80, label: '25 尾' },
        { grabR: 66, capacity: 36, cost: 270, label: '36 尾' },
        { grabR: 88, capacity: 52, cost: 840, label: '52 尾' },
        { grabR: 112, capacity: 74, cost: 2350, label: '74 尾' },
      ],
    },
    {
      id: 'blade', name: '居合名刀', icon: 'blade',
      levels: [
        { radius: 30, mult: 1.0, slowMo: 1.0, lightning: 0, spiritRate: 1.0, cost: 0, label: '浪人脇差' },
        { radius: 44, mult: 1.3, slowMo: 0.88, lightning: 0, spiritRate: 1.15, cost: 100, label: '菊一文字' },
        { radius: 58, mult: 1.7, slowMo: 0.78, lightning: 1, spiritRate: 1.32, cost: 360, label: '雷切雙刃' },
        { radius: 74, mult: 2.3, slowMo: 0.68, lightning: 2, spiritRate: 1.55, cost: 1150, label: '妖刀村正' },
        { radius: 94, mult: 3.4, slowMo: 0.56, lightning: 3, spiritRate: 1.85, cost: 3400, label: '天叢雲' },
      ],
    },
    {
      id: 'bait', name: '秘境奇餌', icon: 'bait',
      levels: [
        { rareBoost: 0, goldChance: 0.06, crownBonus: 0, cost: 0, label: '尋常魚餌' },
        { rareBoost: 0.45, goldChance: 0.13, crownBonus: 0.08, cost: 115, label: '金粉魚餌' },
        { rareBoost: 0.95, goldChance: 0.22, crownBonus: 0.16, cost: 420, label: '龍宮秘餌' },
        { rareBoost: 1.55, goldChance: 0.34, crownBonus: 0.26, cost: 1350, label: '大漁盛宴' },
        { rareBoost: 2.35, goldChance: 0.48, crownBonus: 0.38, cost: 3800, label: '諸界奇潮' },
      ],
    },
  ];

  const EVENTS = [
    { id: 'golden_tide', name: '黃金大潮', badge: '金潮', desc: '金箔映照全海！黃金變異魚機率 ×3 倍、金冠巨魚大增！', goldMult: 3.0, densityMult: 1.15, deepFloat: false, tint: 'rgba(251, 191, 36, 0.16)' },
    { id: 'moonlit_sea', name: '百燈靈潮', badge: '靈潮', desc: '深層異界奇魚上浮、空中斬意累積 ×1.8 倍！', goldMult: 1.45, densityMult: 1.12, deepFloat: true, tint: 'rgba(114, 239, 221, 0.13)' },
    { id: 'feeding_frenzy', name: '魚群狂湧', badge: '狂湧', desc: '全深淵魚潮沸騰湧現！極限超長連斬良機！', goldMult: 1.35, densityMult: 1.72, deepFloat: false, tint: 'rgba(244, 63, 94, 0.13)' },
  ];

  const TITLES = [
    { req: 0, name: '月下見習釣客', goldBonus: 0, spiritBonus: 0, rareBonus: 0, boatTier: 0, perk: '月下孤舟，初執竹桿' },
    { req: 6, name: '竹影居合客', goldBonus: 0.12, spiritBonus: 0.1, rareBonus: 0.1, boatTier: 1, perk: '小判 +12%・斬意 +10%・舟身金紋' },
    { req: 12, name: '古森破浪師', goldBonus: 0.25, spiritBonus: 0.22, rareBonus: 0.2, boatTier: 2, perk: '小判 +25%・斬意 +22%・船尾大漁旗' },
    { req: 18, name: '深淵斬龍者', goldBonus: 0.4, spiritBonus: 0.35, rareBonus: 0.35, boatTier: 3, perk: '小判 +40%・稀有率 +35%・流光刀芒' },
    { req: 24, name: '煉獄斷海豪', goldBonus: 0.6, spiritBonus: 0.5, rareBonus: 0.5, boatTier: 4, perk: '小判 +60%・斬意 +50%・赤金護舟光環' },
    { req: 30, name: '星海無雙劍聖', goldBonus: 0.85, spiritBonus: 0.7, rareBonus: 0.75, boatTier: 5, perk: '30/30 全圖鑑制霸！小判 +85%・星辰劍氣護舟' },
  ];

  function getBiomeAtDepth(depthM) {
    for (let i = BIOMES.length - 1; i >= 0; i--) {
      if (depthM >= BIOMES[i].minDepth) return BIOMES[i];
    }
    return BIOMES[0];
  }

  function getBiome(id) {
    return BIOMES.find((b) => b.id === id) || BIOMES[0];
  }

  function getBiomeSpecies(biomeId) {
    return FISH_SPECIES.filter((f) => f.realmId === biomeId);
  }

  function getSpecies(id) {
    return FISH_SPECIES.find((f) => f.id === id) || FISH_SPECIES[0];
  }

  function getStyle(id) {
    return STYLES.find((s) => s.id === id) || STYLES[0];
  }

  function generateQuest(save, prevType = null) {
    const lineLv = save.upgrades.line || 0;
    const drillLv = save.upgrades.drill || 0;
    const netLv = save.upgrades.net || 0;
    const maxLineD = UPGRADES[0].levels[Math.min(UPGRADES[0].levels.length - 1, lineLv)].maxDepth;
    const netCap = UPGRADES[2].levels[Math.min(UPGRADES[2].levels.length - 1, netLv)].capacity;
    const baseReward = Math.round(90 + lineLv * 175 + (save.questsDone || 0) * 45);

    const sliceTarget = 14 + lineLv * 7;
    const comboTarget = Math.max(4, Math.min(netCap - 3, 5 + lineLv * 3));
    const depthTarget = Math.round(maxLineD * (drillLv === 0 ? 0.62 : 0.8));
    const multiTarget = 1 + Math.min(2, Math.floor(lineLv / 2));
    const goldTarget = 1 + Math.min(3, Math.floor((lineLv + 1) / 2));

    const candidates = [
      { type: 'slice_total', target: sliceTarget, title: `斬獲 ${sliceTarget} 尾`, reward: baseReward },
      { type: 'combo', target: comboTarget, title: `${comboTarget} 連斬`, reward: Math.round(baseReward * 1.15) },
      { type: 'depth', target: depthTarget, title: `潛至 ${depthTarget}m`, reward: Math.round(baseReward * 1.08) },
      { type: 'multi_slash', target: multiTarget, title: `一閃連破 ${multiTarget} 次`, reward: Math.round(baseReward * 1.2) },
      { type: 'iaido', target: 1, title: '發動 1 次奧義', reward: Math.round(baseReward * 1.3) },
      { type: 'gold_fish', target: goldTarget, title: `黃金魚 ${goldTarget} 尾`, reward: Math.round(baseReward * 1.25) },
      { type: 'crown_fish', target: 2, title: '冠級魚 2 尾', reward: Math.round(baseReward * 1.3) },
    ];
    if (lineLv >= 1) {
      candidates.push({ type: 'boss', target: 1, title: '斬破霸主', reward: Math.round(baseReward * 1.8) });
    }
    const filtered = candidates.filter((c) => c.type !== prevType);
    const pick = filtered[Math.floor(Math.random() * filtered.length)] || candidates[0];
    return { ...pick, progress: 0 };
  }

  return {
    BIOMES,
    REALMS: BIOMES,
    FISH_SPECIES,
    STYLES,
    UPGRADES,
    EVENTS,
    TITLES,
    MAX_DEPTH: 1200,
    getBiomeAtDepth,
    getBiome,
    getRealm: getBiome,
    getBiomeSpecies,
    getRealmSpecies: getBiomeSpecies,
    getSpecies,
    getStyle,
    generateQuest,
  };
})();
