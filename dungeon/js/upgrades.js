// Roguelite 3-Choice Upgrade Pool for Dragon Girl
window.UpgradeSystem = (function () {
  const POOL = [
    // ===== Tail Whip Upgrades =====
    {
      id: 'tail_wave',
      name: '紫焰月牙波',
      icon: '🌙',
      rarity: 'epic',
      tag: '尾鞭進化',
      maxLv: 3,
      desc: (lv) => lv === 0
        ? '紫焰尾鞭揮擊時額外射出一道穿透紫焰月牙斬波，遠近皆可清怪！'
        : `月牙斬波傷害 +35%、寬度擴大（Lv.${lv + 1}）`,
      apply: (p, lv) => { p.mods.tailWave = lv; }
    },
    {
      id: 'tail_pull',
      name: '龍尾引力場',
      icon: '🌀',
      rarity: 'rare',
      tag: '尾鞭強化',
      maxLv: 3,
      desc: (lv) => `尾鞭攻擊範圍 +22%，命中傷害 +20%，揮擊更輕鬆橫掃整群骷髏（Lv.${lv + 1}）`,
      apply: (p) => { p.mods.tailRange *= 1.22; p.mods.tailDmg *= 1.20; }
    },
    {
      id: 'tail_haste',
      name: '疾風連鞭',
      icon: '🟣',
      rarity: 'common',
      tag: '尾鞭強化',
      maxLv: 4,
      desc: (lv) => `紫焰尾鞭冷卻時間 -18%、傷害 +18%（Lv.${lv + 1}）`,
      apply: (p) => { p.mods.tailCdMult *= 0.82; p.mods.tailDmg *= 1.18; }
    },

    // ===== Dash Impact Upgrades =====
    {
      id: 'dash_trail',
      name: '烈焰殘跡',
      icon: '☄️',
      rarity: 'epic',
      tag: '衝刺進化',
      maxLv: 3,
      desc: (lv) => lv === 0
        ? '衝刺撞擊沿途留下熾熱火徑，持續燃燒踩過的骷髏與 Boss！'
        : `衝刺火徑傷害 +40%、持續時間延長（Lv.${lv + 1}）`,
      apply: (p, lv) => { p.mods.dashFireTrail = lv; }
    },
    {
      id: 'dash_nova',
      name: '雷光衝擊波',
      icon: '⚡',
      rarity: 'rare',
      tag: '衝刺強化',
      maxLv: 3,
      desc: (lv) => lv === 0
        ? '衝刺撞擊結束時引爆大範圍金光震盪波，造成額外傷害與擊退！'
        : `金光震盪波半徑 +25%、傷害 +35%（Lv.${lv + 1}）`,
      apply: (p, lv) => { p.mods.dashNova = lv; }
    },
    {
      id: 'dash_master',
      name: '幻影突進',
      icon: '✨',
      rarity: 'common',
      tag: '衝刺強化',
      maxLv: 4,
      desc: (lv) => `衝刺冷卻時間 -20%、撞擊與破盾傷害 +28%（Lv.${lv + 1}）`,
      apply: (p) => { p.mods.dashCdMult *= 0.80; p.mods.dashDmg *= 1.28; }
    },

    // ===== Fire Breath Upgrades =====
    {
      id: 'fire_triple',
      name: '三重龍息吐息',
      icon: '🐉',
      rarity: 'epic',
      tag: '龍息進化',
      maxLv: 3,
      desc: (lv) => lv === 0
        ? '龍息噴火擴展為超大扇形三道龍焰，一口氣融化整片骷髏軍團！'
        : `龍息扇角與傷害大幅提升 +30%（Lv.${lv + 1}）`,
      apply: (p, lv) => { p.mods.fireTriple = lv; p.mods.fireDmg *= 1.22; }
    },
    {
      id: 'fire_explode',
      name: '業火餘燼爆裂',
      icon: '💥',
      rarity: 'rare',
      tag: '龍息強化',
      maxLv: 3,
      desc: (lv) => lv === 0
        ? '被龍息灼燒的敵人每秒承受額外業火傷害，倒下時引爆烈焰火環！'
        : `灼燒與爆裂火環傷害 +40%（Lv.${lv + 1}）`,
      apply: (p, lv) => { p.mods.fireExplode = lv; }
    },
    {
      id: 'fire_power',
      name: '深紅龍焰',
      icon: '🔥',
      rarity: 'common',
      tag: '龍息強化',
      maxLv: 4,
      desc: (lv) => `龍息傷害 +26%、射程 +16%、冷卻 -14%（Lv.${lv + 1}）`,
      apply: (p) => {
        p.mods.fireDmg *= 1.26;
        p.mods.fireRange *= 1.16;
        p.mods.fireCdMult *= 0.86;
      }
    },

    // ===== Dragon Passive Stats =====
    {
      id: 'dragon_scale',
      name: '白龍聖鱗',
      icon: '🛡️',
      rarity: 'common',
      tag: '生存強化',
      maxLv: 5,
      desc: (lv) => `最大生命 +35，並立即回復 45 點生命值（Lv.${lv + 1}）`,
      apply: (p) => { p.maxHp += 35; p.hp = Math.min(p.maxHp, p.hp + 45); }
    },
    {
      id: 'wind_wings',
      name: '紫翼疾行',
      icon: '🦋',
      rarity: 'common',
      tag: '機動強化',
      maxLv: 4,
      desc: (lv) => `移動與奔跑速度 +12%、暴擊率 +6%（Lv.${lv + 1}）`,
      apply: (p) => { p.speedMult *= 1.12; p.critChance += 0.06; }
    },
    {
      id: 'chrono_crest',
      name: '時空龍紋',
      icon: '⏳',
      rarity: 'rare',
      tag: '全能強化',
      maxLv: 3,
      desc: (lv) => `所有技能冷卻時間 -14%（Lv.${lv + 1}）`,
      apply: (p) => { p.mods.globalCdMult *= 0.86; }
    },
    {
      id: 'crit_fang',
      name: '龍牙會心',
      icon: '💎',
      rarity: 'rare',
      tag: '輸出強化',
      maxLv: 4,
      desc: (lv) => `暴擊率 +13%、暴擊傷害 +30%（Lv.${lv + 1}）`,
      apply: (p) => { p.critChance += 0.13; p.critMult += 0.30; }
    },
    {
      id: 'regen_blood',
      name: '再生龍血',
      icon: '💖',
      rarity: 'rare',
      tag: '續航強化',
      maxLv: 3,
      desc: (lv) => `每秒自然回復 +2.5 HP，且立即回復 30 HP（Lv.${lv + 1}）`,
      apply: (p) => { p.hpRegen += 2.5; p.hp = Math.min(p.maxHp, p.hp + 30); }
    },
    {
      id: 'soul_magnet',
      name: '龍寶磁場',
      icon: '🧲',
      rarity: 'common',
      tag: '成長強化',
      maxLv: 3,
      desc: (lv) => `經驗寶石吸取範圍 +65%、經驗獲取 +20%（Lv.${lv + 1}）`,
      apply: (p) => { p.pickupRadius *= 1.65; p.xpMult *= 1.20; }
    }
  ];

  function pickThree(upgradeLevels) {
    const available = POOL.filter(u => (upgradeLevels[u.id] || 0) < u.maxLv);
    // Weighted shuffle favoring slightly more variety and occasional epics
    const scored = available.map(u => {
      const rarityWeight = u.rarity === 'epic' ? 0.72 : (u.rarity === 'rare' ? 0.92 : 1.0);
      return { u, score: Math.random() * rarityWeight };
    });
    scored.sort((a, b) => b.score - a.score);
    const chosen = scored.slice(0, 3).map(x => x.u);
    // Fallback if player maxed everything in deep endless mode
    while (chosen.length < 3) {
      chosen.push({
        id: 'endless_feast_' + chosen.length,
        name: '龍族慶典祝福',
        icon: '🌟',
        rarity: 'epic',
        tag: '無盡強化',
        maxLv: 99,
        desc: () => '全技能傷害 +15%、並立即回復 50 HP！',
        apply: (p) => {
          p.mods.tailDmg *= 1.15;
          p.mods.dashDmg *= 1.15;
          p.mods.fireDmg *= 1.15;
          p.hp = Math.min(p.maxHp, p.hp + 50);
        }
      });
    }
    return chosen;
  }

  return { POOL, pickThree };
})();
