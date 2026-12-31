// 《泡爆大冒險》Two Connected Islands x 5 Distinct Handcrafted Regions
// Features: Asymmetric Terrain Puzzles, Gliding Tea-Tray Platforms, Interactive Brass Steam/Water Valves,
// Elemental Room-Sweeper Bubbles (Flood Wave / Lightning Bolt), In-World Skill Core Shrines, and On-Screen Story Cameos.

window.LEVEL_DATA = (() => {
  const SKILLS = [
    {
      id: 'bouncy_shot',
      tag: '物理彈射',
      name: '重力保齡泡',
      short: '保齡泡',
      desc: '吐出的泡泡射程變長且落地向前連彈 3 下，貼地清怪、遠程反包超順手！'
    },
    {
      id: 'chain_zap',
      tag: '連鎖放電',
      name: '閃電連環泡',
      short: '閃電泡',
      desc: '一次連爆 2 顆以上時，劈出閃電直接把附近 1 隻自由怪物也封進泡泡！'
    },
    {
      id: 'magnet_herd',
      tag: '自動聚怪',
      name: '磁力聚怪泡',
      short: '磁力泡',
      desc: '飄浮中的困怪泡泡會互相吸引靠攏，輕鬆串起一整排 4～6 連爆！'
    }
  ];

  const RELICS = SKILLS;

  const ISLANDS = {
    1: { name: '微風茶果島', subtitle: '被蒸氣茶壺王吸乾晨露的陽光果園島' },
    2: { name: '沉沒古茶嶼', subtitle: '紅茶瀑布淹沒後浮現的深海古代茶殿' }
  };

  const STAGES = [
    // ==================== ISLAND 1: 微風茶果島 ====================
    {
      id: 'orchard_grove', world: 1, island: '微風茶果島', name: '晨露果林', step: '林',
      subtitle: '吐泡包怪聚在一起連爆！打中左側【銅製氣流閥】能把全場泡泡吹向中間一口氣串燒！',
      story: '微風茶果島的晨露泉水一夜乾涸——原來是山頂的蒸氣茶壺王把整座島的泉水全鎖進茶壺了！小鯨娘 DeepSeek 從山腳的晨露果林出發，先攔下搬運露水的蘋果小妖。',
      spawn: { x: 120, y: 550 },
      wrapPit: false,
      darkMode: false,
      reverseWindInterval: 0,
      sinkBubbles: false,
      // Cascading terraced orchard + brass valve + starter flood orb toy!
      platforms: [
        { x: 28,  y: 604, w: 904, h: 36, type: 'floor' },
        { x: 64,  y: 478, w: 250, h: 22, type: 'solid' },
        { x: 380, y: 405, w: 230, h: 22, type: 'solid' },
        { x: 650, y: 310, w: 245, h: 22, type: 'solid' },
        { x: 140, y: 265, w: 260, h: 22, type: 'solid' },
        { x: 430, y: 165, w: 210, h: 22, type: 'solid' }
      ],
      winds: [
        { x: 435, y: 150, w: 110, h: 454, vx: 0, vy: -95 }
      ],
      valves: [
        { x: 88, y: 446, vx: 210, vy: -75, zone: { x: 70, y: 180, w: 540, h: 320 }, label: '果園順風閥' }
      ],
      specialOrbs: [
        { kind: 'flood_orb', x: 535, y: 120 }
      ],
      mushrooms: [
        { x: 840, y: 604, power: -800 }
      ],
      secrets: [],
      enemies: [
        { type: 'slime', x: 740, y: 555, dir: -1 },
        { type: 'slime', x: 490, y: 358, dir: 1 },
        { type: 'slime', x: 260, y: 218, dir: 1 },
        { type: 'slime', x: 770, y: 264, dir: -1 }
      ]
    },
    {
      id: 'toadstool_glade', world: 1, island: '微風茶果島', name: '紅傘菇谷', step: '谷',
      subtitle: '踩彈跳紅菇衝上高台，去撿起【重力保齡泡】！長按吐泡還能蓄力吹出巨型彩虹泡！',
      story: '奪回果林的第一桶晨露後，DeepSeek 踏入紅傘菇谷。茶壺王派出了噴火辣椒蜥守住山道，而最高處的古台正閃耀著第一枚古代泡泡核——跳上去把它撿起來！',
      spawn: { x: 110, y: 550 },
      wrapPit: false,
      darkMode: false,
      reverseWindInterval: 0,
      sinkBubbles: false,
      skillPos: { id: 'bouncy_shot', x: 480, y: 118 },
      // Asymmetric mushroom canyon with ascending steps on both flanks & central summit shrine
      platforms: [
        { x: 28,  y: 604, w: 904, h: 36, type: 'floor' },
        { x: 64,  y: 472, w: 190, h: 22, type: 'solid' },
        { x: 350, y: 425, w: 260, h: 22, type: 'solid' },
        { x: 706, y: 472, w: 190, h: 22, type: 'solid' },
        { x: 150, y: 292, w: 230, h: 22, type: 'solid' },
        { x: 580, y: 292, w: 230, h: 22, type: 'solid' },
        { x: 390, y: 158, w: 180, h: 22, type: 'solid' }
      ],
      winds: [],
      valves: [],
      specialOrbs: [
        { kind: 'bolt_orb', x: 265, y: 245 }
      ],
      mushrooms: [
        { x: 298, y: 604, power: -790 },
        { x: 662, y: 604, power: -790 }
      ],
      secrets: [],
      shroomPos: { x: 480, y: 386 },
      enemies: [
        { type: 'slime', x: 480, y: 375, dir: 1 },
        { type: 'newt',  x: 785, y: 422, dir: -1 },
        { type: 'newt',  x: 240, y: 242, dir: 1 },
        { type: 'slime', x: 690, y: 242, dir: -1 },
        { type: 'slime', x: 820, y: 555, dir: -1 }
      ]
    },
    {
      id: 'windmill_ridge', world: 1, island: '微風茶果島', name: '風車霧嶺', step: '嶺',
      subtitle: '搭上滑動古茶托跨越霧谷！茶壺王會在雲端偷翻風向，善用雷電泡橫掃整排敵人！',
      story: '翻過紅傘菇谷來到風車霧嶺，堡壘排出的滾燙茶霧籠罩了山坡。蒸氣茶壺王在雲端大笑著翻轉風向，得靠滑動古茶托與發光泡泡在霧夜裡突圍！',
      spawn: { x: 140, y: 550 },
      wrapPit: true,
      darkMode: true,
      reverseWindInterval: 5.5,
      sinkBubbles: false,
      cameo: 'kettle_taunt',
      // Twin-well sky chasm with TWO moving tea-tray platforms!
      platforms: [
        { x: 28,  y: 604, w: 310, h: 36, type: 'floor' },
        { x: 622, y: 604, w: 310, h: 36, type: 'floor' },
        { x: 370, y: 478, w: 220, h: 22, type: 'solid', moveX: 115, moveSpd: 1.25 },
        { x: 64,  y: 355, w: 230, h: 22, type: 'solid' },
        { x: 666, y: 355, w: 230, h: 22, type: 'solid' },
        { x: 355, y: 232, w: 250, h: 22, type: 'solid', moveX: -125, moveSpd: 1.45 }
      ],
      winds: [
        { x: 40, y: 255, w: 880, h: 95, vx: 135, vy: -12 }
      ],
      valves: [],
      specialOrbs: [
        { kind: 'bolt_orb', x: 780, y: 305 }
      ],
      mushrooms: [
        { x: 240, y: 604, power: -790 },
        { x: 720, y: 604, power: -790 }
      ],
      secrets: [],
      enemies: [
        { type: 'hopper', x: 165, y: 305, dir: 1 },
        { type: 'hopper', x: 795, y: 305, dir: -1 },
        { type: 'newt',   x: 480, y: 185, dir: -1 },
        { type: 'slime',  x: 460, y: 430, dir: 1 },
        { type: 'slime',  x: 760, y: 555, dir: -1 }
      ]
    },
    {
      id: 'fortress_gate', world: 1, island: '微風茶果島', name: '茶磚古關', step: '關',
      subtitle: '啟動蒸氣閥門衝上城牆，用連爆或火球轟開右上角發光裂縫古牆，搶出私藏秘寶！',
      story: '終於抵達銅堡外的茶磚古關！遠處已經聽見茶壺王蓋子鏗鏘沸騰的聲響。右上方裂縫石壁後封著茶壺王的私藏寶庫，啟動閥門把守衛全掃進一團炸開吧！',
      spawn: { x: 105, y: 550 },
      wrapPit: true,
      darkMode: false,
      reverseWindInterval: 0,
      sinkBubbles: false,
      // Asymmetric fortress battlements + vertical elevator tea-tray + valve + secret vault + flood orb!
      platforms: [
        { x: 28,  y: 604, w: 360, h: 36, type: 'floor' },
        { x: 572, y: 604, w: 360, h: 36, type: 'floor' },
        { x: 70,  y: 465, w: 220, h: 22, type: 'solid' },
        { x: 350, y: 390, w: 200, h: 22, type: 'solid', moveY: 75, moveSpd: 1.35 },
        { x: 640, y: 465, w: 245, h: 22, type: 'solid' },
        { x: 85,  y: 255, w: 230, h: 22, type: 'solid' },
        { x: 635, y: 235, w: 297, h: 22, type: 'solid' },
        { x: 345, y: 145, w: 215, h: 22, type: 'solid' }
      ],
      winds: [
        { x: 430, y: 395, w: 100, h: 209, vx: 0, vy: -125 }
      ],
      valves: [
        { x: 870, y: 432, vx: -220, vy: -95, zone: { x: 320, y: 200, w: 560, h: 340 }, label: '城牆蒸氣閥' }
      ],
      specialOrbs: [
        { kind: 'flood_orb', x: 185, y: 208 }
      ],
      mushrooms: [
        { x: 210, y: 604, power: -780 },
        { x: 750, y: 604, power: -780 }
      ],
      secrets: [
        { x: 775, y: 155, w: 36, h: 80, hp: 1, rewardX: 865, rewardY: 195 }
      ],
      shroomPos: { x: 452, y: 108 },
      enemies: [
        { type: 'slime',  x: 180, y: 418, dir: 1 },
        { type: 'newt',   x: 170, y: 208, dir: 1 },
        { type: 'newt',   x: 740, y: 418, dir: -1 },
        { type: 'hopper', x: 450, y: 98,  dir: -1 },
        { type: 'hopper', x: 760, y: 555, dir: -1 },
        { type: 'slime',  x: 685, y: 188, dir: 1 }
      ]
    },
    {
      id: 'kettle_citadel', world: 1, island: '微風茶果島', name: '沸騰銅堡', step: '王',
      subtitle: '普通泡泡傷不到茶壺王——閃開火浪與高壓蒸氣，反包火球與小茶怪砸破牠的銅甲！',
      story: '銅堡大門轟然敞開！蒸氣茶壺王正得意地煮著全島的晨露，揚言誰也別想打擾牠的下午茶。拿牠自己的沸騰火球轟爆這座銅壺！',
      spawn: { x: 130, y: 550 },
      wrapPit: false,
      darkMode: false,
      reverseWindInterval: 0,
      sinkBubbles: false,
      bossType: 'kettle',
      platforms: [
        { x: 28,  y: 604, w: 904, h: 36, type: 'floor' },
        { x: 90,  y: 455, w: 190, h: 22, type: 'solid' },
        { x: 680, y: 455, w: 190, h: 22, type: 'solid' },
        { x: 350, y: 340, w: 260, h: 22, type: 'solid' },
        { x: 120, y: 220, w: 170, h: 22, type: 'solid' },
        { x: 670, y: 220, w: 170, h: 22, type: 'solid' }
      ],
      winds: [],
      valves: [],
      specialOrbs: [],
      mushrooms: [
        { x: 295, y: 604, power: -780 },
        { x: 665, y: 604, power: -780 }
      ],
      secrets: [],
      enemies: []
    },

    // ==================== ISLAND 2: 沉沒古茶嶼 ====================
    {
      id: 'sunken_temple', world: 2, island: '沉沒古茶嶼', name: '沉沒茶殿', step: '殿',
      subtitle: '神殿中央浮現【閃電連環泡】，親自跳去撿起來！善用升降古石台與雙向水柱聚怪連爆！',
      story: '茶壺王炸裂的瞬間，百年積蓄的紅茶傾瀉成瀑布，把果園沖進深海，喚醒了地底的《沉沒古茶嶼》！DeepSeek 在古代茶杯神殿醒來，中央正漂浮著【閃電連環泡】！',
      spawn: { x: 130, y: 550 },
      wrapPit: false,
      darkMode: false,
      reverseWindInterval: 0,
      sinkBubbles: false,
      skillPos: { id: 'chain_zap', x: 480, y: 282 },
      // Sunken twin elevator temple + central altar + flood orb!
      platforms: [
        { x: 28,  y: 604, w: 904, h: 36, type: 'floor' },
        { x: 155, y: 455, w: 195, h: 22, type: 'solid', moveY: 70, moveSpd: 1.2 },
        { x: 610, y: 455, w: 195, h: 22, type: 'solid', moveY: -70, moveSpd: 1.2 },
        { x: 350, y: 328, w: 260, h: 22, type: 'solid' },
        { x: 145, y: 195, w: 205, h: 22, type: 'solid' },
        { x: 610, y: 195, w: 205, h: 22, type: 'solid' }
      ],
      winds: [
        { x: 42,  y: 120, w: 84, h: 484, vx: 22, vy: -125 },
        { x: 834, y: 120, w: 84, h: 484, vx: -22, vy: -125 }
      ],
      valves: [],
      specialOrbs: [
        { kind: 'flood_orb', x: 245, y: 148 }
      ],
      mushrooms: [],
      secrets: [],
      enemies: [
        { type: 'jelly', x: 320, y: 210, dir: 1 },
        { type: 'jelly', x: 660, y: 240, dir: -1 },
        { type: 'slime', x: 480, y: 280, dir: 1 },
        { type: 'slime', x: 700, y: 555, dir: -1 },
        { type: 'jelly', x: 480, y: 120, dir: 1 }
      ]
    },
    {
      id: 'frost_bridge', world: 2, island: '沉沒古茶嶼', name: '碎冰茶橋', step: '橋',
      subtitle: '淡藍冰磚踩幾下會碎！長按蓄力巨泡可直接壓制正面鐵甲蟹，中央冰橋藏著【磁力聚怪泡】！',
      story: '想讓果園重見天日，就得找到海底排水孔。DeepSeek 游過寒流結成的碎冰茶橋，鐵甲茶罐蟹舉著大鉗守在橋面，冰橋中央還漂浮著【磁力聚怪泡】！',
      spawn: { x: 115, y: 550 },
      wrapPit: true,
      darkMode: false,
      reverseWindInterval: 0,
      sinkBubbles: false,
      cameo: 'whale_shadow',
      skillPos: { id: 'magnet_herd', x: 480, y: 318 },
      platforms: [
        { x: 28,  y: 604, w: 350, h: 36, type: 'floor' },
        { x: 582, y: 604, w: 350, h: 36, type: 'floor' },
        { x: 378, y: 604, w: 204, h: 24, type: 'ice' },
        { x: 95,  y: 465, w: 265, h: 22, type: 'solid' },
        { x: 432, y: 492, w: 96,  h: 22, type: 'solid' },
        { x: 600, y: 465, w: 265, h: 22, type: 'solid' },
        { x: 380, y: 365, w: 200, h: 22, type: 'ice' },
        { x: 120, y: 235, w: 255, h: 22, type: 'solid' },
        { x: 585, y: 235, w: 255, h: 22, type: 'solid' }
      ],
      winds: [],
      valves: [
        { x: 128, y: 202, vx: 210, vy: 50, zone: { x: 110, y: 180, w: 720, h: 220 }, label: '寒流順流閥' }
      ],
      specialOrbs: [
        { kind: 'bolt_orb', x: 710, y: 188 }
      ],
      mushrooms: [
        { x: 480, y: 492, power: -780 }
      ],
      secrets: [],
      shroomPos: { x: 240, y: 198 },
      enemies: [
        { type: 'crab',  x: 740, y: 555, dir: -1 },
        { type: 'crab',  x: 700, y: 415, dir: -1 },
        { type: 'jelly', x: 260, y: 170, dir: 1 },
        { type: 'newt',  x: 720, y: 185, dir: -1 },
        { type: 'slime', x: 220, y: 415, dir: 1 }
      ]
    },
    {
      id: 'kelp_trench', world: 2, island: '沉沒古茶嶼', name: '逆浮海溝', step: '溝',
      subtitle: '重力翻轉！泡泡往下沉成深水炸彈！打爆【洪水浪泡】把全場怪物一口氣沖進深井！',
      story: '深入海帶搖曳的逆浮海溝，古茶晶石顛倒了水壓，連泡泡都變成往下沉的深水炸彈。遠方傳來巨大的吸水轟鳴——有隻龐然大物把排水孔當成了私人澡堂！',
      spawn: { x: 480, y: 150 },
      wrapPit: true,
      darkMode: false,
      reverseWindInterval: 5.0,
      sinkBubbles: true,
      // Inverted funnel trench with central drop chute & side bouncing springs
      platforms: [
        { x: 28,  y: 604, w: 320, h: 36, type: 'floor' },
        { x: 612, y: 604, w: 320, h: 36, type: 'floor' },
        { x: 348, y: 200, w: 264, h: 22, type: 'solid' },
        { x: 85,  y: 330, w: 255, h: 22, type: 'ice' },
        { x: 620, y: 330, w: 255, h: 22, type: 'ice' },
        { x: 260, y: 472, w: 440, h: 22, type: 'solid' }
      ],
      winds: [
        { x: 360, y: 230, w: 240, h: 220, vx: 120, vy: 55 }
      ],
      valves: [],
      specialOrbs: [
        { kind: 'flood_orb', x: 480, y: 152 }
      ],
      mushrooms: [
        { x: 140, y: 604, power: -820 },
        { x: 820, y: 604, power: -820 }
      ],
      secrets: [],
      enemies: [
        { type: 'crab',   x: 420, y: 422, dir: 1 },
        { type: 'hopper', x: 560, y: 422, dir: -1 },
        { type: 'jelly',  x: 200, y: 250, dir: 1 },
        { type: 'jelly',  x: 760, y: 250, dir: -1 },
        { type: 'newt',   x: 180, y: 555, dir: 1 },
        { type: 'newt',   x: 780, y: 555, dir: -1 }
      ]
    },
    {
      id: 'coral_labyrinth', world: 2, island: '沉沒古茶嶼', name: '珊瑚迷宮', step: '迷',
      subtitle: '深淵迷宮！利用滑動古石台與雷電泡清場，左上發光裂縫藏著古代茶神大寶箱！',
      story: '穿過幽暗的珊瑚迷宮就能直達海底排水口。所有海怪全湧了出來，但集齊古代泡泡核的 DeepSeek 早已實力大增——炸開這道防線吧！',
      spawn: { x: 480, y: 550 },
      wrapPit: true,
      darkMode: true,
      reverseWindInterval: 0,
      sinkBubbles: false,
      platforms: [
        { x: 28,  y: 604, w: 360, h: 36, type: 'floor' },
        { x: 572, y: 604, w: 360, h: 36, type: 'floor' },
        { x: 28,  y: 205, w: 240, h: 22, type: 'solid' },
        { x: 692, y: 205, w: 240, h: 22, type: 'solid' },
        { x: 350, y: 265, w: 260, h: 22, type: 'ice', moveX: 90, moveSpd: 1.3 },
        { x: 110, y: 395, w: 220, h: 22, type: 'solid' },
        { x: 630, y: 395, w: 220, h: 22, type: 'solid' },
        { x: 370, y: 495, w: 220, h: 22, type: 'solid' }
      ],
      winds: [
        { x: 430, y: 100, w: 100, h: 500, vx: 0, vy: -120 }
      ],
      valves: [
        { x: 875, y: 172, vx: -230, vy: 40, zone: { x: 250, y: 120, w: 640, h: 260 }, label: '暗流迴旋閥' }
      ],
      specialOrbs: [
        { kind: 'bolt_orb', x: 740, y: 348 }
      ],
      mushrooms: [
        { x: 190, y: 604, power: -790 },
        { x: 770, y: 604, power: -790 }
      ],
      secrets: [
        { x: 155, y: 125, w: 36, h: 80, hp: 1, rewardX: 85, rewardY: 168 }
      ],
      shroomPos: { x: 790, y: 168 },
      enemies: [
        { type: 'crab',   x: 200, y: 345, dir: 1 },
        { type: 'crab',   x: 740, y: 345, dir: -1 },
        { type: 'jelly',  x: 480, y: 170, dir: 1 },
        { type: 'newt',   x: 780, y: 555, dir: -1 },
        { type: 'hopper', x: 180, y: 555, dir: 1 },
        { type: 'jelly',  x: 340, y: 130, dir: -1 }
      ]
    },
    {
      id: 'drain_whirlpool', world: 2, island: '沉沒古茶嶼', name: '金塞漩渦', step: '終',
      subtitle: '躲開深海巨浪與鎖定俯衝，反包水砲轟開巨鯨的金色浴缸塞子，把整片海放乾！',
      story: '終於抵達金塞漩渦！同樣長著鯨魚尾的 DeepSeek 遇上了霸佔排水孔的貪心「浴缸塞子巨鯨」！轟開牠尾巴上的金色塞子，讓微風茶果島重見陽光吧！',
      spawn: { x: 140, y: 550 },
      wrapPit: false,
      darkMode: false,
      reverseWindInterval: 0,
      sinkBubbles: false,
      bossType: 'whale',
      skillPos: { id: 'chain_zap', x: 480, y: 306 },
      platforms: [
        { x: 28,  y: 604, w: 904, h: 36, type: 'floor' },
        { x: 95,  y: 455, w: 200, h: 22, type: 'solid' },
        { x: 665, y: 455, w: 200, h: 22, type: 'solid' },
        { x: 350, y: 350, w: 260, h: 22, type: 'ice' },
        { x: 120, y: 225, w: 190, h: 22, type: 'solid' },
        { x: 650, y: 225, w: 190, h: 22, type: 'solid' }
      ],
      winds: [],
      valves: [],
      specialOrbs: [],
      mushrooms: [
        { x: 300, y: 604, power: -790 },
        { x: 660, y: 604, power: -790 }
      ],
      secrets: [],
      enemies: []
    }
  ];

  return { STAGES, SKILLS, RELICS, ISLANDS };
})();
