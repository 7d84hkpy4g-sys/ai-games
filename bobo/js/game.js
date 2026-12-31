// POP-POP QUEST Core Engine:
// Shared Physics + Two-Stage Trap & Chain-Pop + Kishotenketsu Stage Gimmicks + 2 Multi-Phase Bosses

window.PopGame = (() => {
  const W = 960, H = 640;
  const LEFT = 28, RIGHT = 932, TOP = 28;
  const GRAV = 1550;

  let nextId = 1;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  class Engine {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.cb = callbacks || {};
      this.keys = new Set();
      this.binds = {
        left: 'KeyA',
        right: 'KeyD',
        jump: 'Space',
        down: 'KeyS',
        spit: 'KeyJ'
      };
      this.jumpPressed = false;
      this.jumpHeld = false;
      this.spitPressed = false;

      this.mode = 'title'; // 'title' | 'play' | 'clear_wait' | 'transition' | 'relic' | 'pause' | 'gameover' | 'victory'
      this.stageIdx = 0;
      this.score = 0;
      this.bestChain = 0;
      this.lastChain = 0;
      this.chainTimer = 0;
      this.totalPopped = 0;
      this.secretsFound = 0;
      this.skills = new Set(); // Stackable in-world discovered skills!
      this.time = 0;
      this.stageTime = 0;
      this.hitstop = 0;
      this.shake = 0;
      this.camZoom = 1;
      this.clearTimer = 0;
      this.irisTimer = 0;

      // World transition animation ('flood' or 'drain')
      this.transKind = null;
      this.transTimer = 0;

      this.stage = null;
      this.platforms = [];
      this.winds = [];
      this.valves = [];
      this.friendlyWaves = [];
      this.lightningBeams = [];
      this.ripples = [];
      this.mushrooms = [];
      this.secrets = [];
      this.enemies = [];
      this.bubbles = [];
      this.projectiles = [];
      this.hazards = [];
      this.bowling = [];
      this.items = [];
      this.particles = [];
      this.popups = [];
      this.lightningArcs = [];
      this.exitPortal = null;
      this.boss = null;
      this.ghost = null;
      this.hurryWarned = false;

      this.windSign = 1;
      this.windFlipTimer = 0;
      this.stageJumps = 0;
      this.bootsSecretDone = false;
      this.counterFireDone = false;
      this.barkTimer = 0;
      this.barkText = '';
      this.prePauseMode = 'play';

      this.player = this.makePlayer(140, 550);
      this.loadStage(0, true);
    }

    makePlayer(x, y, hp = 5) {
      return {
        x, y, vx: 0, vy: 0, dir: 1,
        hp, maxHp: 5,
        onGround: false, coyote: 0, jumpBuf: 0, dropTimer: 0,
        ridingBubble: null, standingPlat: null,
        walkPhase: 0, hurtAnim: 0,
        spitCd: 0, spitAnim: 0, spitCharge: 0, chargeNotified: false, invuln: 0,
        sx: 1, sy: 1,
        bootsTimer: 0, candyTimer: 0, shroomTimer: 0
      };
    }

    showBark(text, dur = 2.6) {
      this.barkText = text;
      this.barkTimer = dur;
      this.cb.onBark && this.cb.onBark(text);
    }

    addPopup(x, y, text, color = '#ffe57f', big = false) {
      const estHalfW = Math.min(360, text.length * (big ? 13 : 9) + 20);
      const cx = clamp(x, LEFT + estHalfW, RIGHT - estHalfW);
      let cy = clamp(y, 108, H - 56);
      for (let tries = 0; tries < 5; tries++) {
        const clash = this.popups.some(p => Math.abs(p.x - cx) < 175 && Math.abs(p.y - cy) < 30);
        if (!clash) break;
        cy = cy + 32 <= H - 56 ? cy + 32 : Math.max(108, cy - 32);
      }
      this.popups.push({ x: cx, y: cy, text, color, big, life: 1.05, maxLife: 1.05 });
    }

    burst(x, y, color, count = 12, speed = 220) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = speed * (0.35 + Math.random() * 0.85);
        this.particles.push({
          x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 50,
          r: 3 + Math.random() * 4.5, color,
          life: 0.35 + Math.random() * 0.35, maxLife: 0.7
        });
      }
    }

    hasSkill(id) {
      return this.skills.has(id);
    }

    startNewRun(startIdx = 0) {
      this.score = 0;
      this.bestChain = 0;
      this.lastChain = 0;
      this.chainTimer = 0;
      this.totalPopped = 0;
      this.secretsFound = 0;
      this.skills = new Set();
      this.player = this.makePlayer(140, 550, 5);
      this.loadStage(startIdx, false);
      this.mode = 'play';
      window.SFX.unlock();
      this.syncBgm();
      this.cb.onHud && this.cb.onHud(this);
    }

    departToStage(nextIdx) {
      this.loadStage(nextIdx, false);
      this.mode = 'play';
      this.cb.onHud && this.cb.onHud(this);
    }

    syncBgm() {
      if (!this.stage) return;
      if (this.stage.bossType) window.SFX.setBgmMode('boss');
      else window.SFX.setBgmMode(this.stage.world === 2 ? 'w2' : 'w1');
    }

    loadStage(idx, previewOnly = false) {
      const def = window.LEVEL_DATA.STAGES[idx];
      this.stageIdx = idx;
      this.stage = def;
      this.stageTime = 0;
      this.clearTimer = 0;
      this.hitstop = 0;
      this.shake = 0;
      this.irisTimer = previewOnly ? 0 : 0.55;
      this.windSign = 1;
      this.windFlipTimer = def.reverseWindInterval || 0;
      this.stageJumps = 0;
      this.bootsSecretDone = false;
      this.hurryWarned = false;
      this.ghost = null;

      this.platforms = def.platforms.map(p => ({ ...p, baseX: p.x, baseY: p.y, dx: 0, dy: 0, cracks: 0, broken: false, shake: 0, stepTimer: 0 }));
      this.winds = def.winds.map(w => ({ ...w }));
      this.valves = (def.valves || []).map(v => ({ ...v, activeTimer: 0, spin: 0 }));
      this.friendlyWaves = [];
      this.lightningBeams = [];
      this.ripples = [];
      this.cameoTriggered = false;
      this.cameoTimer = 0;
      this.mushrooms = def.mushrooms.map(m => ({ ...m, bounceAnim: 0 }));
      this.secrets = def.secrets.map(s => ({ ...s, broken: false }));
      this.bubbles = [];
      // Spawn interactive room-sweeping elemental bubbles (Flood Wave / Lightning Bolt)!
      if (def.specialOrbs) {
        for (const so of def.specialOrbs) {
          this.bubbles.push({
            id: nextId++, kind: so.kind,
            x: so.x, y: so.y, vx: 0, vy: 0,
            burstTime: 0, bouncesLeft: 0, r: 27, life: 999, popDelay: 0, enemy: null
          });
        }
      }
      this.projectiles = [];
      this.hazards = [];
      this.bowling = [];
      this.items = [];
      this.particles = [];
      this.popups = [];
      this.lightningArcs = [];
      this.exitPortal = null;
      this.keys.clear();
      this.jumpHeld = false;
      this.jumpPressed = false;
      this.spitPressed = false;

      // Reset player position, preserve HP & relic
      const keepHp = previewOnly ? 5 : clamp(this.player.hp, 1, 5);
      const keepBoots = previewOnly ? 0 : Math.max(0, this.player.bootsTimer * 0.5);
      const keepCandy = previewOnly ? 0 : Math.max(0, this.player.candyTimer * 0.5);
      this.player = this.makePlayer(def.spawn.x, def.spawn.y, keepHp);
      this.player.bootsTimer = keepBoots;
      this.player.candyTimer = keepCandy;
      this.player.invuln = 1.1;

      this.enemies = def.enemies.map(e => this.makeEnemy(e.type, e.x, e.y, e.dir));

      // Optional star-shroom pickup
      if (def.shroomPos) {
        this.items.push({ id: nextId++, kind: 'shroom', x: def.shroomPos.x, y: def.shroomPos.y, vy: 0, life: 99 });
      }

      // Physical In-World Skill Core Shrine! (Skills are PICKED UP in-world, never chosen from a popup!)
      if (def.skillPos && !this.skills.has(def.skillPos.id)) {
        this.items.push({
          id: nextId++, kind: 'skill_orb', skillId: def.skillPos.id,
          x: def.skillPos.x, y: def.skillPos.y, vy: 0, life: 999
        });
      }

      // Boss setup
      this.boss = null;
      if (def.bossType === 'kettle') {
        this.boss = {
          type: 'kettle', name: '蒸氣茶壺王',
          x: 740, y: 548, vx: -110, vy: 0, dir: -1,
          hp: 120, maxHp: 120, displayHp: 120, phase: 1,
          timer: 1.4, telegraph: 0, hurtFlash: 0,
          slamming: false, slamTargetX: 480,
          patternIdx: 0, actionName: '蓄力警戒',
          r: 52
        };
      } else if (def.bossType === 'whale') {
        this.boss = {
          type: 'whale', name: '浴缸塞子巨鯨',
          x: 730, y: 240, vx: -100, vy: 35, dir: -1,
          hp: 140, maxHp: 140, displayHp: 140, phase: 1,
          timer: 1.5, sucking: 0, stunTimer: 0, hurtFlash: 0,
          diveWarn: 0, diving: 0, diveTx: 480, diveTy: 480, diveVx: 0, diveVy: 0,
          patternIdx: 0, actionName: '深海巡航',
          r: 58
        };
      }

      if (!previewOnly) {
        this.syncBgm();
        this.showBark(`${def.island}・${def.name}：${def.subtitle}`, 4.0);
      }
      this.cb.onStageChange && this.cb.onStageChange(this);
      this.cb.onHud && this.cb.onHud(this);
    }

    makeEnemy(type, x, y, dir = 1) {
      return {
        id: nextId++, type, x, y,
        vx: dir * (type === 'crab' ? 88 : type === 'jelly' ? 82 : 76),
        vy: type === 'jelly' ? 56 : 0,
        dir, onGround: false, standingPlat: null, enraged: false,
        shootCd: 1.8 + Math.random() * 1.6,
        shootTelegraph: 0,
        jumpCd: 1.2 + Math.random() * 1.2,
        chargeWarn: 0, charging: false, stun: 0
      };
    }

    applyRelic(relicId) {
      this.relic = window.LEVEL_DATA.RELICS.find(r => r.id === relicId) || null;
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 2);
      this.loadStage(5, false); // Start World 2 (2-1)
      this.mode = 'play';
      this.showBark(`獲得奇物【${this.relic ? this.relic.name : ''}】！進入沉沒冰茶遺跡！`, 3.5);
      this.cb.onHud && this.cb.onHud(this);
    }

    setBinds(newBinds) {
      this.binds = { ...this.binds, ...newBinds };
      this.keys.clear();
      this.jumpHeld = false;
    }

    isAction(code, action) {
      return this.binds[action] === code;
    }

    isHeld(action) {
      for (const c of this.keys) {
        if (this.isAction(c, action)) return true;
      }
      return false;
    }

    // ==================== INPUT ====================
    onKeyDown(code) {
      if ((code === 'Escape' || code === 'KeyP') && (this.mode === 'play' || this.mode === 'clear_wait' || this.mode === 'pause')) {
        this.togglePause();
        return;
      }
      if (!this.keys.has(code)) {
        if (this.isAction(code, 'jump')) {
          this.jumpPressed = true;
          this.jumpHeld = true;
        }
        if (this.isAction(code, 'spit')) {
          this.spitPressed = true;
        }
      }
      this.keys.add(code);
    }

    onKeyUp(code) {
      this.keys.delete(code);
      if (this.isAction(code, 'jump')) {
        this.jumpHeld = this.isHeld('jump');
      }
    }

    togglePause() {
      if (this.mode === 'play' || this.mode === 'clear_wait') {
        this.prePauseMode = this.mode;
        this.mode = 'pause';
        this.cb.onPause && this.cb.onPause(true, this);
      } else if (this.mode === 'pause') {
        this.mode = this.prePauseMode || 'play';
        this.cb.onPause && this.cb.onPause(false, this);
      }
    }

    // ==================== UPDATE ====================
    update(dt) {
      dt = Math.min(dt, 0.04);
      this.time += dt;

      if (this.barkTimer > 0) {
        this.barkTimer -= dt;
        if (this.barkTimer <= 0) this.cb.onBark && this.cb.onBark('');
      }

      if (this.mode === 'title') {
        // Gentle live animated attract backdrop
        for (const e of this.enemies) {
          e.x += e.vx * dt * 0.6;
          if (e.x < 120 || e.x > 840) { e.vx *= -1; e.dir *= -1; }
        }
        return;
      }
      if (this.mode === 'pause' || this.mode === 'travel' || this.mode === 'gameover' || this.mode === 'victory') return;

      if (this.mode === 'transition') {
        this.transTimer += dt;
        if (this.transTimer >= 3.2) {
          if (this.transKind === 'flood') {
            this.player.hp = Math.min(this.player.maxHp, this.player.hp + 2);
            this.mode = 'travel';
            this.cb.onStageTravel && this.cb.onStageTravel(this.stageIdx, 5, true, this);
          } else {
            this.mode = 'victory';
            window.SFX.clear();
            this.cb.onVictory && this.cb.onVictory(this);
          }
        }
        return;
      }

      if (this.hitstop > 0) {
        this.hitstop -= dt;
        return;
      }
      if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 28);
      if (this.camZoom > 1) this.camZoom = Math.max(1, this.camZoom - dt * 0.22);
      if (this.irisTimer > 0) this.irisTimer = Math.max(0, this.irisTimer - dt);

      this.stageTime += dt;

      // Update Moving Tea-Tray Platforms!
      for (const pl of this.platforms) {
        if (pl.broken) continue;
        const ox = pl.x, oy = pl.y;
        if (pl.moveX) pl.x = pl.baseX + Math.sin(this.stageTime * (pl.moveSpd || 1.2)) * pl.moveX;
        if (pl.moveY) pl.y = pl.baseY + Math.sin(this.stageTime * (pl.moveSpd || 1.2)) * pl.moveY;
        pl.dx = pl.x - ox;
        pl.dy = pl.y - oy;
      }

      // On-Screen Story Cameos!
      if (this.stage.cameo === 'kettle_taunt' && !this.cameoTriggered && this.stageTime > 4.2 && this.mode === 'play') {
        this.cameoTriggered = true;
        this.cameoTimer = 3.2;
        this.windSign *= -1;
        window.SFX.bossRoar();
        this.shake = 7;
        this.showBark('蒸氣茶壺王（雲端嘲笑）：「哼哼！風車全速反轉，看小鯨魚怎麼爬上銅堡！」', 3.4);
      }
      if (this.cameoTimer > 0) this.cameoTimer = Math.max(0, this.cameoTimer - dt);

      // Update Interactive Brass Valves!
      for (const v of this.valves) {
        if (v.activeTimer > 0) {
          v.activeTimer = Math.max(0, v.activeTimer - dt);
          v.spin += dt * 14;
        }
      }

      // Reverse wind twist (1-3, 2-3)
      if (this.stage.reverseWindInterval > 0) {
        this.windFlipTimer -= dt;
        if (this.windFlipTimer <= 0) {
          this.windSign *= -1;
          this.windFlipTimer = this.stage.reverseWindInterval;
          this.addPopup(W / 2 - 40, 146, '風向反轉！', '#8ef7ff', true);
          window.SFX.spit();
        }
      }

      // Hurry-up ghost pressure valve (non-boss stages, generous timer & pushable by bubbles)
      if (!this.boss && this.mode === 'play') {
        if (this.stageTime > 65 && !this.hurryWarned) {
          this.hurryWarned = true;
          window.SFX.hurry();
          this.showBark('時間差不多囉！懷錶幽靈快出現了（可用泡泡推開牠）！', 2.6);
        }
        if (this.stageTime > 75 && !this.ghost) {
          this.ghost = { x: 480, y: 64, vx: 0, vy: 0, knockTimer: 0 };
        }
      }

      this.updatePlayer(dt);
      this.updateBubbles(dt);
      this.updateFriendlyWaves(dt);
      this.updateEnemies(dt);
      this.updateProjectiles(dt);
      this.updateHazards(dt);
      this.updateBowling(dt);
      this.updateBoss(dt);
      this.updateItems(dt);
      this.updateGhost(dt);
      this.updateEffects(dt);
      if (this.chainTimer > 0) this.chainTimer = Math.max(0, this.chainTimer - dt);
      if (this.boss) {
        this.boss.displayHp += (this.boss.hp - this.boss.displayHp) * Math.min(1, dt * 4.5);
      }

      // Check stage clear
      if (this.mode === 'play') {
        const hasFreeEnemies = this.enemies.length > 0;
        const hasTrapped = this.bubbles.some(b => b.kind === 'trapped');
        const bossAlive = this.boss && this.boss.hp > 0;
        if (!hasFreeEnemies && !hasTrapped && !bossAlive) {
          if (this.boss && this.boss.type === 'kettle') {
            this.mode = 'transition';
            this.transKind = 'flood';
            this.transTimer = 0;
            window.SFX.clear();
            this.showBark('蒸氣茶壺王炸裂了！滾燙紅茶把果園淹成深海遺跡！', 3.1);
          } else if (this.boss && this.boss.type === 'whale') {
            this.mode = 'transition';
            this.transKind = 'drain';
            this.transTimer = 0;
            window.SFX.clear();
            this.showBark('金色浴缸塞子拔開了！整片海底遺跡被放乾啦！', 3.1);
          } else {
            this.mode = 'clear_wait';
            this.clearTimer = 0;
            this.hitstop = 0.14;
            this.ghost = null;
            window.SFX.clear();
            this.addPopup(W / 2, H / 2 - 54, `${this.stage.name}・區域解放！`, '#ffe66d', true);
            const hasOrb = this.items.some(it => it.kind === 'skill_orb');
            this.showBark(
              hasOrb
                ? `${this.stage.name}清光啦！先上去撿【古代技能核】與點心，準備好再走進黃金傳送門！`
                : `${this.stage.name}清光啦！慢慢撿完點心，準備好再走進黃金傳送門前往下一區！`,
              5.5
            );
            for (let i = 0; i < 4; i++) {
              this.items.push({
                id: nextId++, kind: (i === 1 || i === 2) ? 'diamond' : 'cake',
                x: 200 + i * 185, y: 110, vy: -90, life: 999
              });
            }
            const nextDef = window.LEVEL_DATA.STAGES[this.stageIdx + 1];
            let px = this.player.x < W / 2 ? 770 : 190;
            if (this.stage.wrapPit) px = this.player.x < W / 2 ? 760 : 200;
            this.exitPortal = {
              x: px, y: 604,
              openAnim: 0,
              warnCd: 0,
              nextName: nextDef ? nextDef.name : '終點'
            };
          }
        }
      } else if (this.mode === 'clear_wait') {
        this.clearTimer += dt;
        if (this.exitPortal) {
          this.exitPortal.openAnim = Math.min(1, this.exitPortal.openAnim + dt * 2.2);
          if (this.exitPortal.warnCd > 0) this.exitPortal.warnCd -= dt;
          if (this.clearTimer > 0.55 && Math.abs(this.player.x - this.exitPortal.x) < 34 && Math.abs((this.player.y + 18) - this.exitPortal.y) < 52) {
            const uncollectedOrb = this.items.find(it => it.kind === 'skill_orb');
            if (uncollectedOrb && !this.exitPortal.warnedOrb) {
              this.exitPortal.warnedOrb = true;
              this.exitPortal.warnCd = 1.6;
              const sk = window.LEVEL_DATA.SKILLS.find(s => s.id === uncollectedOrb.skillId);
              this.showBark(`等一下！本區還有【${sk ? sk.name : '古代技能核'}】還沒撿，快跳上去拿！（若要跳過再走進傳送門即可）`, 4.0);
              this.addPopup(uncollectedOrb.x, uncollectedOrb.y - 42, '技能核在這裡！', '#74f9ff', true);
              window.SFX.secret();
            } else if (this.exitPortal.warnCd <= 0) {
              const nextIdx = this.stageIdx + 1;
              this.keys.clear();
              this.jumpHeld = false;
              if (nextIdx < window.LEVEL_DATA.STAGES.length) {
                this.mode = 'travel';
                window.SFX.secret();
                this.cb.onStageTravel && this.cb.onStageTravel(this.stageIdx, nextIdx, false, this);
              } else {
                this.mode = 'victory';
                this.cb.onVictory && this.cb.onVictory(this);
              }
            }
          }
        }
      }

      this.jumpPressed = false;
      this.spitPressed = false;
      this.cb.onHud && this.cb.onHud(this);
    }

    updatePlayer(dt) {
      const p = this.player;
      p.sx += (1 - p.sx) * Math.min(1, dt * 14);
      p.sy += (1 - p.sy) * Math.min(1, dt * 14);
      if (p.invuln > 0) p.invuln -= dt;
      if (p.hurtAnim > 0) p.hurtAnim -= dt;
      if (p.spitCd > 0) p.spitCd -= dt;
      if (p.spitAnim > 0) p.spitAnim -= dt;
      if (p.dropTimer > 0) p.dropTimer -= dt;
      if (p.bootsTimer > 0) p.bootsTimer -= dt;
      if (p.candyTimer > 0) p.candyTimer -= dt;
      if (p.shroomTimer > 0) p.shroomTimer -= dt;

      const left = this.isHeld('left');
      const right = this.isHeld('right');
      const down = this.isHeld('down');

      const maxSpd = p.bootsTimer > 0 ? 400 : (p.shroomTimer > 0 ? 355 : 315);
      const moveDir = (right ? 1 : 0) - (left ? 1 : 0);
      if (moveDir !== 0) {
        p.dir = moveDir;
        p.vx += (moveDir * maxSpd - p.vx) * Math.min(1, dt * 17);
      } else {
        p.vx *= Math.pow(0.0008, dt);
        if (Math.abs(p.vx) < 4) p.vx = 0;
      }
      if (p.onGround && Math.abs(p.vx) > 22) {
        p.walkPhase += dt * (6.8 + Math.abs(p.vx) * 0.014);
      } else if (p.onGround) {
        p.walkPhase = 0;
      }

      // Coyote & jump buffer
      if (p.onGround) p.coyote = 0.11;
      else p.coyote = Math.max(0, p.coyote - dt);

      if (this.jumpPressed) p.jumpBuf = 0.12;
      else p.jumpBuf = Math.max(0, p.jumpBuf - dt);

      if (p.ridingBubble && (!this.bubbles.includes(p.ridingBubble) || p.ridingBubble.kind !== 'empty')) {
        p.ridingBubble = null;
      }

      // Drop through one-way platform or bubble
      if (down && this.jumpPressed && p.onGround) {
        p.dropTimer = 0.22;
        p.y += 4;
        p.onGround = false;
        p.ridingBubble = null;
        p.jumpBuf = 0;
        p.coyote = 0;
      } else if (p.jumpBuf > 0 && p.coyote > 0) {
        p.vy = p.bootsTimer > 0 ? -805 : -745;
        p.onGround = false;
        p.ridingBubble = null;
        p.coyote = 0;
        p.jumpBuf = 0;
        p.sx = 0.78; p.sy = 1.26;
        this.stageJumps++;
        window.SFX.jump();
        this.burst(p.x, p.y + 18, '#ffffff', 5, 90);

        // Hidden Secret #1: 12 jumps spawns Turbo Boots!
        if (this.stageJumps === 12 && !this.bootsSecretDone) {
          this.bootsSecretDone = true;
          this.items.push({ id: nextId++, kind: 'boots', x: clamp(p.x + p.dir * 80, 90, 870), y: 120, vy: 0, life: 16 });
          window.SFX.secret();
          this.addPopup(p.x, p.y - 36, '隱藏驚喜・紅翼跑鞋！', '#ff7b89', true);
        }
      }

      // Variable jump height (gentle cut so quick taps still comfortably clear lower platforms!)
      if (!this.jumpHeld && p.vy < -445) {
        p.vy *= 0.93;
      }

      // Hold-to-Charge MEGA RAINBOW BUBBLE + Tap for crisp regular bubble!
      const holdSpit = this.isHeld('spit');
      if (this.spitPressed && p.spitCd <= 0) {
        this.spitBubble(false);
        p.spitCharge = 0.01;
        p.chargeNotified = false;
      } else if (holdSpit) {
        p.spitCharge += dt;
        if (p.spitCharge >= 0.48 && !p.chargeNotified) {
          p.chargeNotified = true;
          window.SFX.chargeReady();
          this.burst(p.x + p.dir * 20, p.y - 6, '#ffe066', 10, 140);
          this.addPopup(p.x, p.y - 46, '巨泡蓄力完成！', '#ffe66d');
        }
      } else {
        if (p.spitCharge >= 0.48) {
          this.spitBubble(true); // Release MEGA RAINBOW BUBBLE!
        }
        p.spitCharge = 0;
        p.chargeNotified = false;
      }

      // Carry DeepSeek smoothly if standing on a Moving Tea-Tray Platform!
      if (p.standingPlat && !p.standingPlat.broken) {
        p.x = clamp(p.x + p.standingPlat.dx, LEFT + 18, RIGHT - 18);
        p.y += p.standingPlat.dy;
      }
      // Footstep dust puffs while sprinting!
      if (p.onGround && Math.abs(p.vx) > 190 && Math.random() < dt * 10) {
        this.particles.push({
          x: p.x - p.dir * 10, y: p.y + 17,
          vx: -p.dir * (30 + Math.random() * 40), vy: -25 - Math.random() * 30,
          r: 2.5 + Math.random() * 2.5, color: this.stage.world === 1 ? 'rgba(235,220,185,0.75)' : 'rgba(175,248,255,0.65)',
          life: 0.25, maxLife: 0.25
        });
      }

      // Updraft winds gently lift player; horizontal wind only moves bubbles so movement stays crisp
      for (const w of this.winds) {
        if (p.x > w.x && p.x < w.x + w.w && p.y > w.y && p.y < w.y + w.h) {
          if (w.vy < -20 && Math.abs(w.vx) <= 25) {
            p.vy += w.vy * dt * 1.4;
          }
        }
      }

      // Whale boss suction on player (stronger pull!)
      if (this.boss && this.boss.type === 'whale' && this.boss.sucking > 0) {
        const dx = this.boss.x - p.x;
        const dy = this.boss.y - p.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < 560) {
          const pull = this.boss.phase === 2 ? 520 : 440;
          p.vx += (dx / d) * pull * dt;
          p.vy += (dy / d) * 210 * dt;
        }
      }

      p.vy = Math.min(820, p.vy + GRAV * dt);

      const prevY = p.y;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Side walls + Secret wall collision
      p.x = clamp(p.x, LEFT + 18, RIGHT - 18);
      for (const s of this.secrets) {
        if (s.broken) continue;
        if (p.y + 18 > s.y && p.y - 18 < s.y + s.h) {
          if (p.x + 18 > s.x && p.x < s.x + s.w / 2) p.x = s.x - 18;
          else if (p.x - 18 < s.x + s.w && p.x >= s.x + s.w / 2) p.x = s.x + s.w + 18;
        }
      }
      if (p.y < TOP + 18) { p.y = TOP + 18; p.vy = Math.max(0, p.vy); }

      // Platform landing
      const prevRiding = p.ridingBubble;
      p.onGround = false;
      p.ridingBubble = null;
      p.standingPlat = null;
      for (const pl of this.platforms) {
        if (pl.broken) continue;
        if (pl.type !== 'floor' && p.dropTimer > 0) continue;
        if (p.vy >= 0 && p.x + 14 > pl.x && p.x - 14 < pl.x + pl.w) {
          if (prevY + 18 <= pl.y + 14 && p.y + 18 >= pl.y - 2) {
            p.y = pl.y - 18;
            if (p.vy > 260) {
              p.sx = 1.22; p.sy = 0.80;
              this.burst(p.x, pl.y, this.stage.world === 1 ? '#f0e2c0' : '#b8fbff', 6, 95);
            }
            p.vy = 0;
            p.onGround = true;
            p.standingPlat = pl;
            if (pl.type === 'ice') {
              pl.stepTimer += dt;
              pl.shake = 0.15;
              if (pl.stepTimer > 0.65) {
                pl.cracks++;
                pl.stepTimer = 0;
                window.SFX.crack();
                if (pl.cracks >= 2) {
                  pl.broken = true;
                  this.burst(pl.x + pl.w / 2, pl.y + 10, '#a5f3fc', 16, 200);
                }
              }
            }
          }
        }
      }

      // Classic Bubble-Bobble bubble-jump: NEVER auto-bounce! Bounce ONLY when player holds or presses Jump on top of an empty bubble.
      if (!p.onGround && p.vy >= 0 && !down && p.dropTimer <= 0 && (this.jumpHeld || p.jumpBuf > 0)) {
        for (const b of this.bubbles) {
          if (b.kind !== 'empty') continue;
          const topY = b.y - b.r;
          if (Math.abs(p.x - b.x) < b.r + 22 && prevY + 18 <= b.y + 14 && p.y + 18 >= topY - 10) {
            p.y = topY - 18;
            p.vy = -760;
            p.onGround = false;
            p.coyote = 0;
            p.jumpBuf = 0;
            p.sx = 0.74; p.sy = 1.30;
            b.vy = 110;
            b.bounceSafe = 0.24;
            window.SFX.bounce();
            this.burst(b.x, topY, '#d8ffff', 6, 110);
            break;
          }
        }
      }

      // Wrap pit (classic Bubble Bobble top-to-bottom loop!)
      if (p.y > H + 20) {
        if (this.stage.wrapPit) {
          p.y = TOP + 20;
          p.vy = Math.min(p.vy, 300);
        } else {
          p.y = 580; p.vy = -400;
        }
      }

      // Bouncy mushrooms
      for (const m of this.mushrooms) {
        if (m.bounceAnim > 0) m.bounceAnim = Math.max(0, m.bounceAnim - dt * 2.6);
        if (p.vy > -60 && Math.abs(p.x - m.x) < 32 && Math.abs((p.y + 18) - (m.y - 18)) < 22) {
          p.vy = m.power;
          p.onGround = false;
          p.sx = 0.72; p.sy = 1.32;
          m.bounceAnim = 1;
          window.SFX.bounce();
          this.burst(m.x, m.y - 20, '#ff8fa3', 10, 170);
        }
      }
    }

    spitBubble(isMega = false) {
      const p = this.player;
      p.spitCd = isMega ? 0.28 : (p.candyTimer > 0 ? 0.14 : 0.23);
      p.spitAnim = 0.24;
      p.sx = isMega ? 1.16 : 1.08;
      p.sy = isMega ? 0.88 : 0.94;
      if (isMega) {
        window.SFX.megaSpit();
        this.shake = 5;
        this.bubbles.push({
          id: nextId++,
          kind: 'empty',
          mega: true,
          swallowsLeft: 3,
          x: p.x + p.dir * 34,
          y: p.y - 6,
          vx: p.dir * 490,
          vy: 0,
          burstTime: 0.42,
          bouncesLeft: this.hasSkill('bouncy_shot') ? 3 : 0,
          r: 36,
          life: 6.5,
          popDelay: 0,
          enemy: null
        });
        this.ripples.push({ x: p.x + p.dir * 28, y: p.y - 6, r: 10, maxR: 52, color: '#ffe066', life: 0.3, maxLife: 0.3 });
        return;
      }
      window.SFX.spit();

      const count = p.candyTimer > 0 ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const isBouncy = this.hasSkill('bouncy_shot');
        this.bubbles.push({
          id: nextId++,
          kind: 'empty',
          mega: false,
          swallowsLeft: 1,
          x: p.x + p.dir * (24 + i * 14),
          y: p.y - 2 + (i === 1 ? -10 : 0),
          vx: p.dir * (isBouncy ? 580 : 420),
          vy: isBouncy ? -90 : (i === 1 ? -28 : 0),
          burstTime: isBouncy ? 0.56 : 0.19,
          bouncesLeft: isBouncy ? 3 : 0,
          r: 22,
          life: 5.5,
          popDelay: 0,
          enemy: null
        });
      }
      const empties = this.bubbles.filter(b => b.kind === 'empty');
      if (empties.length > 12) {
        const old = empties[0];
        this.bubbles.splice(this.bubbles.indexOf(old), 1);
      }
    }

    updateBubbles(dt) {
      const p = this.player;
      const sink = this.stage.sinkBubbles;

      for (let i = this.bubbles.length - 1; i >= 0; i--) {
        const b = this.bubbles[i];
        const oldX = b.x, oldY = b.y;
        b.life -= dt;

        if (b.burstTime > 0) {
          b.burstTime -= dt;
          if (b.bouncesLeft > 0) b.vy += 900 * dt;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          // Bounce off platforms if bouncy_shot relic
          if (b.bouncesLeft > 0 && b.vy > 0) {
            for (const pl of this.platforms) {
              if (pl.broken) continue;
              if (b.x > pl.x && b.x < pl.x + pl.w && b.y + b.r >= pl.y && b.y < pl.y + 12) {
                b.y = pl.y - b.r;
                b.vy = -380;
                b.bouncesLeft--;
                window.SFX.bounce();
              }
            }
          }
          if (b.x < LEFT + b.r || b.x > RIGHT - b.r) {
            b.x = clamp(b.x, LEFT + b.r, RIGHT - b.r);
            b.vx *= -0.4;
            b.burstTime = 0;
          }
        } else {
          // Floating bubble physics: empty bubbles brake fast right in front of Popo; trapped bubbles glide gently toward upper-center for chains!
          const targetVy = sink ? 64 : -54;
          b.vy += (targetVy - b.vy) * Math.min(1, dt * 4.2);
          b.vx *= Math.pow(b.kind === 'empty' ? 0.0003 : 0.35, dt);
          b.vx += Math.sin(this.time * 3 + b.id) * 14 * dt;

          // Natural Bubble-Bobble gathering current: trapped bubbles gently drift toward upper-center so multi-chains happen naturally!
          if (b.kind !== 'empty' && !sink && b.y < 510) {
            const gatherPull = clamp((W / 2 - b.x) * 0.72, -95, 95);
            b.vx += gatherPull * dt;
          }

          // Wind zones & Active Brass Valve Geysers carry bubbles!
          for (const w of this.winds) {
            if (b.x > w.x && b.x < w.x + w.w && b.y > w.y && b.y < w.y + w.h) {
              b.vx += w.vx * this.windSign * dt * 2.4;
              b.vy += w.vy * (Math.abs(w.vx) > 5 ? 1 : this.windSign) * dt * 2.2;
            }
          }
          for (const v of this.valves) {
            if (v.activeTimer > 0 && b.x > v.zone.x && b.x < v.zone.x + v.zone.w && b.y > v.zone.y && b.y < v.zone.y + v.zone.h) {
              b.vx += v.vx * dt * 3.0;
              b.vy += v.vy * dt * 2.6;
            }
          }

          // Magnet-herd skill pulls trapped/elemental bubbles toward each other!
          if (this.hasSkill('magnet_herd') && b.kind !== 'empty') {
            for (const o of this.bubbles) {
              if (o === b || o.kind === 'empty') continue;
              const d = dist(b, o);
              if (d > 38 && d < 240) {
                b.vx += ((o.x - b.x) / d) * 120 * dt;
                b.vy += ((o.y - b.y) / d) * 120 * dt;
              }
            }
          }

          // Whale Boss Suction pulls bubbles into its mouth!
          if (this.boss && this.boss.type === 'whale' && this.boss.sucking > 0) {
            const dx = this.boss.x - b.x;
            const dy = this.boss.y - b.y;
            const d = Math.hypot(dx, dy) || 1;
            if (d < 520) {
              b.vx += (dx / d) * 520 * dt;
              b.vy += (dy / d) * 520 * dt;
            }
            if (d < 62) {
              if (b.kind === 'water' || b.kind === 'fire' || b.kind === 'trapped') {
                // SHARED PHYSICS DELIGHT: Boss inhales your trapped bomb bubble and gets stunned!
                this.damageBoss(28, b.x, b.y, '吸進炸彈泡 -28！');
                this.boss.sucking = 0;
                this.boss.stunTimer = 1.6;
                this.showBark('巨鯨：「咕嚕！別塞炸彈泡進我嘴裡！！」', 2.4);
                this.bubbles.splice(i, 1);
                continue;
              } else {
                this.bubbles.splice(i, 1);
                continue;
              }
            }
          }

          // Gentle bubble-to-bubble separation so clusters form cleanly
          for (const o of this.bubbles) {
            if (o === b) continue;
            const dx = b.x - o.x, dy = b.y - o.y;
            const d = Math.hypot(dx, dy);
            const minD = b.r + o.r - 4;
            if (d > 0.1 && d < minD) {
              const push = (minD - d) * 3.2 * dt;
              b.x += (dx / d) * push;
              b.y += (dy / d) * push;
            }
          }

          b.x += b.vx * dt;
          b.y += b.vy * dt;

          // Mushroom bounces drifting bubbles sky-high!
          for (const m of this.mushrooms) {
            if (Math.abs(b.x - m.x) < 34 && Math.abs((b.y + b.r) - (m.y - 16)) < 22) {
              b.vy = -420;
              m.bounceAnim = 1;
            }
          }

          // Keep inside arena
          if (b.x < LEFT + b.r) { b.x = LEFT + b.r; b.vx = Math.abs(b.vx) * 0.5; }
          if (b.x > RIGHT - b.r) { b.x = RIGHT - b.r; b.vx = -Math.abs(b.vx) * 0.5; }
          if (b.y < TOP + b.r + 12) {
            b.y = TOP + b.r + 12;
            b.vy = Math.abs(b.vy) * 0.25;
            // Gentle drift toward center ceiling
            b.vx += (W / 2 - b.x) * 0.35 * dt;
          }
          if (b.y > 580) {
            if (sink && this.stage.wrapPit && b.x > 340 && b.x < 620) {
              b.y = TOP + 30;
            } else {
              b.y = 580; b.vy = -Math.abs(b.vy) * 0.35;
            }
          }
        }

        // Carry Popo smoothly if standing on top of this bubble
        if (p.ridingBubble === b) {
          p.x = clamp(p.x + (b.x - oldX), LEFT + 18, RIGHT - 18);
          p.y = clamp(p.y + (b.y - oldY), TOP + 18, 586);
        }

        // Check Interactive Brass Valve activation by empty bubble!
        if (b.kind === 'empty') {
          for (const v of this.valves) {
            if (dist(b, v) < b.r + 24 && v.activeTimer < 3.8) {
              v.activeTimer = 4.8;
              window.SFX.valve();
              this.shake = 6;
              this.burst(v.x, v.y, '#8ef7ff', 14, 210);
              this.addPopup(v.x, v.y - 32, `${v.label}開啟！吹聚全場！`, '#8ef7ff', true);
            }
          }
        }

        // Player interaction with bubble:
        if (b.popDelay > 0) b.popDelay -= dt;
        if (b.bounceSafe > 0) b.bounceSafe -= dt;
        const dPlayer = dist(p, b);
        if (b.kind === 'flood_orb' || b.kind === 'bolt_orb') {
          // Special Room-Sweeping Elemental Bubbles hover steadily until DeepSeek pops them!
          b.vx = 0; b.vy = Math.sin(this.time * 3.2 + b.id) * 14;
          if (dPlayer < b.r + 22) {
            this.bubbles.splice(i, 1);
            this.triggerElementalBubble(b);
            break;
          }
        } else if (b.kind === 'empty') {
          if (b.life <= 0) {
            this.burst(b.x, b.y, '#bff8ff', 5, 80);
            this.bubbles.splice(i, 1);
            continue;
          }
          // Classic Bubble Bobble rule: touching/stepping on an empty bubble WITHOUT pressing/holding Jump pops it cleanly!
          if (b.burstTime <= 0 && !(b.bounceSafe > 0) && !this.jumpHeld && p.jumpBuf <= 0 && dPlayer < b.r + 18) {
            window.SFX.pop(0);
            this.burst(b.x, b.y, '#bff8ff', 7, 130);
            this.bubbles.splice(i, 1);
            continue;
          }
        } else {
          // Trapped enemy / Fire / Water bubble!
          if (b.life <= 0) {
            if (b.kind === 'trapped' && b.enemy) {
              // Enemy breaks free ANGRY RED!
              const en = b.enemy;
              en.x = b.x; en.y = b.y; en.enraged = true;
              en.vx = en.dir * 135;
              this.enemies.push(en);
              this.burst(b.x, b.y, '#ff4d6d', 12, 180);
              this.addPopup(b.x, b.y - 24, '掙脫狂暴！', '#ff5964');
              window.SFX.hurt();
            }
            this.bubbles.splice(i, 1);
            continue;
          }

          // Pop when Popo touches it (after brief grace period so close-range traps stay clearly visible)!
          if (b.popDelay <= 0 && dPlayer < b.r + 20) {
            this.triggerChainPop(b);
            break; // bubbles array mutated
          }
        }
      }
    }

    triggerChainPop(startBubble) {
      // BFS gather all connected poppable bubbles!
      const poppable = this.bubbles.filter(b => b.kind !== 'empty');
      const visited = new Set([startBubble]);
      const queue = [startBubble];
      const chain = [];
      while (queue.length) {
        const cur = queue.shift();
        chain.push(cur);
        for (const other of poppable) {
          if (!visited.has(other) && dist(cur, other) < 118) {
            visited.add(other);
            queue.push(other);
          }
        }
      }

      // Remove popped bubbles
      this.bubbles = this.bubbles.filter(b => !visited.has(b));

      const mult = this.player.shroomTimer > 0 ? 3 : 1;
      const n = chain.length;
      if (n > this.bestChain) this.bestChain = n;
      this.lastChain = n;
      this.chainTimer = 3.2;
      this.totalPopped += n;

      // Hitstop + screen punch + subtle camera zoom-punch scales with chain size!
      this.hitstop = n >= 3 ? 0.075 : 0.032;
      this.shake = Math.min(15, 3 + n * 2.6);
      if (n >= 3) this.camZoom = 1.038;

      if (n >= 4) {
        window.SFX.megaPop();
        this.addPopup(startBubble.x, startBubble.y - 36, `MEGA ${n} 連爆!!`, '#ffe66d', true);
      } else if (n >= 2) {
        this.addPopup(startBubble.x, startBubble.y - 30, `${n} 連爆!`, '#80ffea', true);
      }

      // Process each popped bubble!
      chain.forEach((b, idx) => {
        setTimeout(() => window.SFX.pop(idx), idx * 48);
        const col = b.kind === 'fire' ? '#ff922b' : b.kind === 'water' ? '#4dabf7' : '#80ffea';
        this.burst(b.x, b.y, col, 14, 240);
        this.ripples.push({ x: b.x, y: b.y, r: b.r * 0.5, maxR: b.r * 2.5, color: col, life: 0.28, maxLife: 0.28 });

        // Check secret walls nearby on 3+ chain or fire/water pop!
        if (n >= 3 || b.kind === 'fire' || b.kind === 'water') {
          this.checkSecretBreak(b.x, b.y, 110);
        }

        if (b.kind === 'fire' || b.kind === 'water') {
          // Launch blazing elemental bowling orb directly toward boss (even floating Whale!) or nearest enemy!
          let vx = this.player.dir * 600, vy = -40, aimed = false;
          if (this.boss && this.boss.hp > 0) {
            const dx = this.boss.x - b.x, dy = this.boss.y - b.y;
            const d = Math.hypot(dx, dy) || 1;
            vx = (dx / d) * 660;
            vy = (dy / d) * 660;
            aimed = true;
          } else if (this.enemies.length) {
            const nearest = this.enemies.reduce((a, c) => dist(b, c) < dist(b, a) ? c : a);
            const dx = nearest.x - b.x, dy = nearest.y - b.y;
            const d = Math.hypot(dx, dy) || 1;
            vx = (dx / d) * 600;
            vy = (dy / d) * 600;
            aimed = true;
          }
          this.bowling.push({
            kind: b.kind, x: b.x, y: b.y,
            vx, vy, aimed, life: 2.2, hits: 0
          });
          this.score += 250 * mult;
        } else if (b.kind === 'trapped' && b.enemy) {
          // Launch enemy as a bowling projectile + spawn chain-scaled reward!
          let vx = this.player.dir * 460, vy = -220, aimed = false;
          if (this.boss && this.boss.hp > 0) {
            const dx = this.boss.x - b.x, dy = this.boss.y - b.y;
            const d = Math.hypot(dx, dy) || 1;
            vx = (dx / d) * 620;
            vy = (dy / d) * 620;
            aimed = true;
          }
          this.bowling.push({
            kind: 'enemy_ball', enemyType: b.enemy.type,
            x: b.x, y: b.y, vx, vy, aimed, life: 1.8, hits: 0
          });
          const pts = (100 * (idx + 1) * n) * mult;
          this.score += pts;

          // Chain-scaled tasty item drops!
          const dropKind = n >= 4 ? (idx === 0 ? 'wand' : 'diamond')
            : n === 3 ? (idx === 0 ? 'candy' : 'diamond')
            : n === 2 ? 'cake' : 'apple';
          this.items.push({
            id: nextId++, kind: dropKind,
            x: b.x, y: b.y, vy: -240 - idx * 30, life: 14
          });
        }
      });

      // Skill: Lightning Chain Zap!
      if (this.hasSkill('chain_zap') && n >= 2 && this.enemies.length > 0) {
        const tgt = this.enemies.reduce((a, c) => dist(startBubble, c) < dist(startBubble, a) ? c : a);
        this.lightningArcs.push({ x1: startBubble.x, y1: startBubble.y, x2: tgt.x, y2: tgt.y, life: 0.35 });
        this.trapEnemy(tgt);
        this.addPopup(tgt.x, tgt.y - 26, '閃電封鎖！', '#74f9ff');
      }
    }

    triggerElementalBubble(b) {
      this.hitstop = 0.08;
      this.shake = 12;
      this.camZoom = 1.04;
      this.ripples.push({ x: b.x, y: b.y, r: 16, maxR: 110, color: b.kind === 'flood_orb' ? '#5ceeff' : '#ffe066', life: 0.36, maxLife: 0.36 });
      if (b.kind === 'flood_orb') {
        window.SFX.floodWave();
        this.addPopup(b.x, b.y - 32, '洪水巨浪・全場橫掃！', '#74f9ff', true);
        this.friendlyWaves.push({ x: b.x, y: b.y, vx: -340, vy: 0, life: 4.5 });
        this.friendlyWaves.push({ x: b.x, y: b.y, vx: 340, vy: 0, life: 4.5 });
      } else if (b.kind === 'bolt_orb') {
        window.SFX.lightning();
        this.addPopup(b.x, b.y - 32, '雷電橫掃・整排封怪！', '#ffe66d', true);
        this.lightningBeams.push({ y: b.y, life: 0.42, maxLife: 0.42 });
        // Instantly trap EVERY enemy near this horizontal lane!
        const hitEnemies = this.enemies.filter(e => Math.abs(e.y - b.y) < 105);
        for (const en of hitEnemies) {
          this.trapEnemy(en);
          this.burst(en.x, en.y, '#ffe066', 12, 220);
        }
        if (this.boss && this.boss.hp > 0 && Math.abs(this.boss.y - b.y) < 110) {
          this.damageBoss(16, this.boss.x, this.boss.y, '雷電貫穿 -16!');
        }
      }
    }

    updateFriendlyWaves(dt) {
      for (let i = this.friendlyWaves.length - 1; i >= 0; i--) {
        const fw = this.friendlyWaves[i];
        fw.life -= dt;
        fw.vy = Math.min(620, fw.vy + GRAV * 0.85 * dt);
        const prevY = fw.y;
        fw.x += fw.vx * dt;
        fw.y += fw.vy * dt;

        // Ride platforms and cascade down edges like classic Bubble Bobble water waves!
        for (const pl of this.platforms) {
          if (pl.broken) continue;
          if (fw.vy >= 0 && fw.x > pl.x && fw.x < pl.x + pl.w && prevY <= pl.y + 12 && fw.y >= pl.y - 14) {
            fw.y = pl.y - 14;
            fw.vy = 0;
          }
        }
        if (fw.x < LEFT + 20 || fw.x > RIGHT - 20) {
          fw.vx *= -1;
          fw.x = clamp(fw.x, LEFT + 20, RIGHT - 20);
        }
        if (Math.random() < 0.45) {
          this.particles.push({ x: fw.x, y: fw.y - 6, vx: -fw.vx * 0.2, vy: -80 - Math.random() * 60, r: 3.5, color: '#a5f3fc', life: 0.3, maxLife: 0.3 });
        }

        // Sweep enemies cleanly into trapped bubbles!
        for (let ei = this.enemies.length - 1; ei >= 0; ei--) {
          const en = this.enemies[ei];
          if (dist(fw, en) < 42) {
            this.trapEnemy(en);
            this.score += 150;
          }
        }
        this.checkSecretBreak(fw.x, fw.y, 48);
        if (fw.life <= 0 || fw.y > H + 40) this.friendlyWaves.splice(i, 1);
      }
    }

    trapEnemy(e) {
      const idx = this.enemies.indexOf(e);
      if (idx < 0) return;
      this.enemies.splice(idx, 1);
      window.SFX.trap();
      this.burst(e.x, e.y, '#a5f3fc', 8, 130);
      this.bubbles.push({
        id: nextId++, kind: 'trapped',
        x: e.x, y: e.y, vx: 0, vy: this.stage.sinkBubbles ? 40 : -45,
        burstTime: 0, bouncesLeft: 0, r: 26, life: 7.5, popDelay: 0.24, enemy: e
      });
    }

    updateEnemies(dt) {
      const p = this.player;
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        const spdMult = e.enraged ? 1.65 : 1;
        if (e.stun > 0) e.stun -= dt;

        // Check bubble collision -> TRAP! (MEGA Rainbow Bubble swallows up to 3 enemies AND pierces Crab shields!)
        let trapped = false;
        for (let bi = this.bubbles.length - 1; bi >= 0; bi--) {
          const b = this.bubbles[bi];
          if (b.kind !== 'empty') continue;
          if (dist(e, b) < b.r + 20) {
            const fromFront = b.burstTime > 0 ? (Math.sign(b.vx) !== e.dir) : (Math.sign(b.x - e.x) === e.dir);
            if (!b.mega && e.type === 'crab' && e.stun <= 0 && fromFront) {
              b.vx = e.dir * 220;
              b.burstTime = 0;
              window.SFX.crack();
              this.burst(b.x, b.y, '#ffd166', 6, 150);
              this.addPopup(e.x, e.y - 26, '鐵甲擋下！繞背後或蓄力巨泡破盾！', '#ffd166');
              continue;
            }
            if (b.mega && b.swallowsLeft > 1) {
              b.swallowsLeft--;
              b.r = Math.max(24, b.r - 4);
              this.burst(e.x, e.y, '#ffe066', 12, 200);
            } else {
              this.bubbles.splice(bi, 1);
            }
            this.trapEnemy(e);
            trapped = true;
            break;
          }
        }
        if (trapped) continue;

        // Movement AI by species
        if (e.type === 'jelly') {
          e.x += e.vx * spdMult * dt;
          e.y += e.vy * spdMult * dt;
          if (e.x < LEFT + 20 || e.x > RIGHT - 20) { e.vx *= -1; e.dir = Math.sign(e.vx); }
          if (e.y < TOP + 30 || e.y > 565) e.vy *= -1;
          e.shootCd -= dt * spdMult;
          if (e.shootCd <= 0) {
            e.shootCd = 3.2;
            const dx = p.x - e.x, dy = p.y - e.y;
            const d = Math.hypot(dx, dy) || 1;
            this.projectiles.push({ kind: 'water', x: e.x, y: e.y, vx: (dx / d) * 210, vy: (dy / d) * 210, life: 4.5 });
            window.SFX.spit();
          }
        } else {
          if (e.type === 'crab') {
            if (e.stun > 0) {
              e.vx = 0;
            } else if (e.charging) {
              e.vx = e.dir * 310 * spdMult;
            } else {
              e.vx = e.dir * 82 * spdMult;
              if (Math.abs(p.y - e.y) < 36 && Math.sign(p.x - e.x) === e.dir && e.chargeWarn <= 0) {
                e.chargeWarn = 0.55;
              }
              if (e.chargeWarn > 0) {
                e.vx = 0;
                e.chargeWarn -= dt;
                if (e.chargeWarn <= 0) e.charging = true;
              }
            }
          } else if (e.type === 'hopper') {
            e.vx = e.dir * 88 * spdMult;
            e.jumpCd -= dt * spdMult;
            if (e.onGround && e.jumpCd <= 0) {
              e.vy = -590;
              e.onGround = false;
              e.jumpCd = 1.4 + Math.random() * 1.1;
              e.dir = p.x >= e.x ? 1 : -1;
            }
          } else if (e.type === 'newt') {
            e.vx = e.dir * 72 * spdMult;
            e.shootCd -= dt * spdMult;
            if (e.shootCd < 0.6) { e.shootTelegraph = 0.6; e.vx = 0; }
            if (e.shootCd <= 0) {
              e.shootCd = 2.9 + Math.random();
              e.shootTelegraph = 0;
              e.dir = p.x >= e.x ? 1 : -1;
              this.projectiles.push({ kind: 'fire', x: e.x + e.dir * 18, y: e.y, vx: e.dir * 235, vy: 0, life: 4.5 });
              window.SFX.spit();
            }
          } else {
            // Slime
            e.vx = e.dir * 84 * spdMult;
          }

          if (e.onGround && e.standingPlat && !e.standingPlat.broken) {
            e.x += e.standingPlat.dx;
            e.y += e.standingPlat.dy;
          }
          e.vy = Math.min(780, e.vy + GRAV * dt);
          const prevY = e.y;
          e.x += e.vx * dt;
          e.y += e.vy * dt;

          if (e.x < LEFT + 18 || e.x > RIGHT - 18) {
            e.x = clamp(e.x, LEFT + 18, RIGHT - 18);
            if (e.charging) {
              e.charging = false;
              e.stun = 1.8;
              this.shake = 5;
              window.SFX.crack();
              this.burst(e.x, e.y, '#ffd166', 10, 160);
            }
            e.dir *= -1;
          }

          // Platform landing & turn at ledges for non-charging ground mobs
          e.onGround = false;
          e.standingPlat = null;
          for (const pl of this.platforms) {
            if (pl.broken) continue;
            if (e.vy >= 0 && e.x + 14 > pl.x && e.x - 14 < pl.x + pl.w) {
              if (prevY + 16 <= pl.y + 12 && e.y + 16 >= pl.y) {
                e.y = pl.y - 16;
                e.vy = 0;
                e.onGround = true;
                e.standingPlat = pl;
                if (e.type !== 'hopper' && !e.charging && pl.type !== 'floor') {
                  if (e.x < pl.x + 18) e.dir = 1;
                  else if (e.x > pl.x + pl.w - 18) e.dir = -1;
                }
              }
            }
          }

          // Bouncy mushroom launches enemies too (shared physics!)
          for (const m of this.mushrooms) {
            if (Math.abs(e.x - m.x) < 30 && Math.abs((e.y + 16) - (m.y - 18)) < 22) {
              e.vy = m.power * 0.85;
              e.onGround = false;
              m.bounceAnim = 1;
            }
          }

          if (e.y > H + 20) e.y = TOP + 20;
        }

        // Player hurt check
        if (p.invuln <= 0 && dist(p, e) < 30) {
          this.hurtPlayer(e.x);
        }
      }
    }

    updateProjectiles(dt) {
      const p = this.player;
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        pr.life -= dt;
        if (pr.kind === 'sugar') pr.vy += 420 * dt;
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;

        if (pr.life <= 0 || pr.x < LEFT || pr.x > RIGHT || pr.y < TOP || pr.y > H + 20) {
          this.projectiles.splice(i, 1);
          continue;
        }

        // SHARED PHYSICS: ANY live empty bubble TRAPS fireballs & water orbs!
        let trapped = false;
        if (pr.kind === 'fire' || pr.kind === 'water') {
          for (let bi = this.bubbles.length - 1; bi >= 0; bi--) {
            const b = this.bubbles[bi];
            if (b.kind !== 'empty') continue;
            if (dist(pr, b) < b.r + 20) {
              this.bubbles.splice(bi, 1);
              this.projectiles.splice(i, 1);
              this.bubbles.push({
                id: nextId++, kind: pr.kind,
                x: pr.x, y: pr.y, vx: 0, vy: this.stage.sinkBubbles ? 30 : -35,
                burstTime: 0, bouncesLeft: 0, r: 25, life: 8.5, popDelay: 0.24, enemy: null
              });
              window.SFX.trapFire();
              this.burst(pr.x, pr.y, pr.kind === 'fire' ? '#ffb703' : '#4cc9f0', 10, 160);
              this.addPopup(pr.x, pr.y - 24, pr.kind === 'fire' ? '包住火球！撞破反砸！' : '包住水砲！撞破反砸！', '#ffe66d');
              trapped = true;
              break;
            }
          }
        }
        if (trapped) continue;

        if (p.invuln <= 0 && dist(p, pr) < 26) {
          this.projectiles.splice(i, 1);
          this.hurtPlayer(pr.x);
        }
      }
    }

    updateBowling(dt) {
      for (let i = this.bowling.length - 1; i >= 0; i--) {
        const bw = this.bowling[i];
        bw.life -= dt;
        if (bw.aimed && this.boss && this.boss.hp > 0) {
          // Gentle homing tracking toward Boss so counter-orbs never unfairly whiff past moving Whale / jumping Kettle!
          const dx = this.boss.x - bw.x, dy = this.boss.y - bw.y;
          const d = Math.hypot(dx, dy) || 1;
          const spd = 740;
          bw.vx += ((dx / d) * spd - bw.vx) * Math.min(1, dt * 7.5);
          bw.vy += ((dy / d) * spd - bw.vy) * Math.min(1, dt * 7.5);
        } else if (!bw.aimed) {
          if (bw.kind === 'enemy_ball') bw.vy += 900 * dt;
          else bw.vy += 120 * dt;
        }
        bw.x += bw.vx * dt;
        bw.y += bw.vy * dt;

        // Bounce off walls & floor with crisp pinball ricochet spark!
        if (bw.x < LEFT + 16 || bw.x > RIGHT - 16) {
          bw.vx *= -0.88;
          bw.x = clamp(bw.x, LEFT + 16, RIGHT - 16);
          window.SFX.ricochet();
          this.burst(bw.x, bw.y, '#ffe066', 5, 130);
        }
        if (bw.y > 588) { bw.y = 588; bw.vy = -Math.abs(bw.vy) * 0.68; window.SFX.ricochet(); }

        // Crack ice platforms if fire orb
        if (bw.kind === 'fire') {
          for (const pl of this.platforms) {
            if (!pl.broken && pl.type === 'ice' && bw.x > pl.x && bw.x < pl.x + pl.w && Math.abs(bw.y - pl.y) < 26) {
              pl.broken = true;
              this.burst(pl.x + pl.w / 2, pl.y + 10, '#a5f3fc', 16, 200);
              window.SFX.crack();
            }
          }
        }

        // Break secret walls!
        this.checkSecretBreak(bw.x, bw.y, 44);

        // Hit free enemies like bowling pins!
        for (let ei = this.enemies.length - 1; ei >= 0; ei--) {
          const en = this.enemies[ei];
          if (dist(bw, en) < 34) {
            this.enemies.splice(ei, 1);
            bw.hits++;
            this.score += 350 * (this.player.shroomTimer > 0 ? 3 : 1);
            window.SFX.pop(4);
            this.burst(en.x, en.y, '#ffe066', 14, 240);
            this.items.push({ id: nextId++, kind: 'diamond', x: en.x, y: en.y, vy: -220, life: 12 });
            if ((bw.kind === 'fire' || bw.kind === 'water') && !this.counterFireDone) {
              this.counterFireDone = true;
              window.SFX.secret();
              this.addPopup(en.x, en.y - 32, '反包神技！雙泡糖獎勵！', '#ffdf6b', true);
              this.items.push({ id: nextId++, kind: 'candy', x: en.x, y: en.y - 20, vy: -260, life: 15 });
            }
          }
        }

        // Hit Boss! (Special counter-attacks ONLY damage Boss)
        if (this.boss && this.boss.hp > 0 && dist(bw, this.boss) < this.boss.r + 24) {
          const dmg = (bw.kind === 'fire' || bw.kind === 'water') ? 20 : 15;
          this.damageBoss(dmg, bw.x, bw.y, bw.kind === 'fire' ? '火球反砸 -20!' : bw.kind === 'water' ? '水砲反砸 -20!' : '連撞暴擊 -15!');
          this.bowling.splice(i, 1);
          continue;
        }

        if (bw.life <= 0) this.bowling.splice(i, 1);
      }
    }

    damageBoss(dmg, x, y, label) {
      const b = this.boss;
      if (!b || b.hp <= 0) return;
      b.hp = Math.max(0, b.hp - dmg);
      b.hurtFlash = 0.22;
      this.hitstop = 0.055;
      this.shake = 10;
      window.SFX.bossHit();
      this.burst(x, y, '#ffdf6b', 20, 290);
      this.addPopup(b.x, b.y - 68, label, '#ffe066', true);

      if (b.phase === 1 && b.hp <= b.maxHp * 0.52 && b.hp > 0) {
        b.phase = 2;
        window.SFX.bossRoar();
        this.shake = 16;
        if (b.type === 'kettle') {
          b.actionName = '沸騰暴怒・全面開火';
          this.showBark('茶壺王：「沸騰極限！嚐嚐五連火球與高壓蒸氣炮！」', 3.4);
          for (let k = 0; k < 5; k++) {
            this.hazards.push({ kind: 'meteor_warn', x: 130 + k * 175, y: 50, warn: 0.65, active: 0, fired: false });
          }
        } else {
          b.actionName = '深海狂潮・雙浪來襲';
          this.showBark('巨鯨：「深海狂潮覺醒！！雙向巨浪＋金塞俯衝！」', 3.4);
          this.hazards.push({ kind: 'tidal_wave', side: -1, x: LEFT, y: 604, w: 96, h: 112, vx: 380, warn: 0.8, active: 2.8 });
        }
      }
    }

    updateHazards(dt) {
      const p = this.player;
      for (let i = this.hazards.length - 1; i >= 0; i--) {
        const hz = this.hazards[i];
        if (hz.warn > 0) {
          hz.warn -= dt;
          if (hz.warn <= 0) {
            if (hz.kind === 'meteor_warn') {
              this.projectiles.push({ kind: 'sugar', x: hz.x, y: 42, vx: 0, vy: 120, life: 4 });
              window.SFX.spit();
              this.hazards.splice(i, 1);
              continue;
            } else if (hz.kind === 'steam_beam') {
              window.SFX.bossRoar();
              this.shake = 8;
            } else if (hz.kind === 'tidal_wave') {
              window.SFX.bossRoar();
              this.shake = 7;
            }
          }
          continue;
        }

        hz.active -= dt;
        if (hz.kind === 'shockwave') {
          hz.x += hz.vx * dt;
          if (hz.x < LEFT - 40 || hz.x > RIGHT + 40) { this.hazards.splice(i, 1); continue; }
          if (p.invuln <= 0 && Math.abs(p.x - hz.x) < hz.w * 0.45 && (p.y + 18) > (hz.y - hz.h)) {
            this.hurtPlayer(hz.x);
          }
        } else if (hz.kind === 'steam_beam') {
          if (p.invuln <= 0 && Math.abs(p.y - hz.y) < hz.h * 0.46) {
            if ((hz.dir > 0 && p.x > hz.x) || (hz.dir < 0 && p.x < hz.x)) {
              this.hurtPlayer(hz.x);
            }
          }
        } else if (hz.kind === 'tidal_wave') {
          hz.x += hz.vx * dt;
          if (hz.x < LEFT - 120 || hz.x > RIGHT + 120) { this.hazards.splice(i, 1); continue; }
          if (p.invuln <= 0 && Math.abs(p.x - hz.x) < hz.w * 0.48 && (p.y + 18) > (hz.y - hz.h)) {
            this.hurtPlayer(hz.x);
          }
        }

        if (hz.active <= 0) this.hazards.splice(i, 1);
      }
    }

    updateBoss(dt) {
      const b = this.boss;
      const p = this.player;
      if (!b || b.hp <= 0) return;
      if (b.hurtFlash > 0) b.hurtFlash -= dt;
      if (b.telegraph > 0) b.telegraph -= dt;
      if (b.stunTimer > 0) {
        b.stunTimer -= dt;
        b.actionName = '暈眩破防中！';
        return;
      }

      const enraged = b.phase === 2;
      if (!b.diving && b.diveWarn <= 0) {
        b.dir = p.x >= b.x ? 1 : -1;
      }

      // Direct normal empty bubbles bounce off Boss (special counter-attacks ONLY!)
      for (const bub of this.bubbles) {
        if (bub.kind === 'empty' && bub.burstTime > 0 && dist(bub, b) < b.r + bub.r) {
          bub.vx *= -0.7;
          bub.burstTime = 0;
          if (!b._hinted) {
            b._hinted = true;
            this.addPopup(b.x, b.y - 70, '護甲反彈！用反包火球／小怪破防！', '#ffe478');
          }
        }
      }

      if (b.type === 'kettle') {
        if (b.slamming) {
          b.vx += ((b.slamTargetX - b.x) * 3.2 - b.vx) * dt * 4;
          b.vy = Math.min(980, b.vy + GRAV * 1.15 * dt);
          b.x = clamp(b.x + b.vx * dt, LEFT + 64, RIGHT - 64);
          b.y += b.vy * dt;
          if (b.y >= 548 && b.vy > 0) {
            b.y = 548; b.vy = 0; b.slamming = false;
            this.shake = 15;
            window.SFX.bossRoar();
            this.burst(b.x, 598, '#ff7b00', 22, 280);
            const swSpd = enraged ? 430 : 330;
            this.hazards.push({ kind: 'shockwave', x: b.x - 30, y: 604, w: 54, h: 46, vx: -swSpd, warn: 0, active: 2.6 });
            this.hazards.push({ kind: 'shockwave', x: b.x + 30, y: 604, w: 54, h: 46, vx: swSpd, warn: 0, active: 2.6 });
          }
        } else {
          b.vx += (b.dir * (enraged ? 175 : 122) - b.vx) * dt * 3.0;
          b.vy = Math.min(760, b.vy + GRAV * dt);
          b.x = clamp(b.x + b.vx * dt, LEFT + 64, RIGHT - 64);
          b.y += b.vy * dt;
          if (b.y > 548) { b.y = 548; b.vy = 0; }
        }

        b.timer -= dt;
        if (b.timer <= 0 && !b.slamming) {
          b.timer = enraged ? 1.35 : 1.85;
          b.telegraph = 0.55;
          const step = b.patternIdx++ % 4;
          if (step === 0) {
            b.actionName = enraged ? '五連沸騰火球' : '三連火球齊射';
            const count = enraged ? 5 : 3;
            const spd = enraged ? 320 : 270;
            for (let k = 0; k < count; k++) {
              const ang = (k - (count - 1) / 2) * 0.24;
              this.projectiles.push({
                kind: 'fire', x: b.x + b.dir * 58, y: b.y - 16,
                vx: Math.cos(ang) * b.dir * spd, vy: Math.sin(ang) * spd - 20, life: 5.2
              });
            }
            window.SFX.spit();
          } else if (step === 1) {
            b.actionName = '震地火浪重擊';
            b.slamming = true;
            b.slamTargetX = clamp(p.x, LEFT + 90, RIGHT - 90);
            b.vy = -780;
            window.SFX.bounce();
            this.addPopup(b.x, b.y - 72, '震地重擊！跳起來！', '#ff8c42', true);
          } else if (step === 2) {
            b.actionName = '高壓蒸氣噴射';
            const beamY = clamp(p.y, 170, 565);
            this.hazards.push({
              kind: 'steam_beam', x: b.x + b.dir * 52, y: beamY, dir: b.dir,
              h: enraged ? 62 : 52, warn: enraged ? 0.62 : 0.75, active: 0.6
            });
            this.projectiles.push({
              kind: 'fire', x: b.x + b.dir * 56, y: b.y - 24,
              vx: b.dir * 250, vy: -95, life: 5
            });
          } else {
            b.actionName = '方糖空襲・召喚茶怪';
            const drops = enraged ? 5 : 3;
            for (let k = 0; k < drops; k++) {
              const mx = clamp(p.x + (k - (drops - 1) / 2) * 145, LEFT + 45, RIGHT - 45);
              this.hazards.push({ kind: 'meteor_warn', x: mx, y: 50, warn: 0.65 + k * 0.1, active: 0 });
            }
            if (this.enemies.length < (enraged ? 4 : 3)) {
              this.enemies.push(this.makeEnemy(enraged ? 'newt' : 'slime', b.x + b.dir * 45, b.y - 36, b.dir));
            }
          }
        }
      } else {
        if (b.diveWarn > 0) {
          b.diveWarn -= dt;
          b.diveTx += (p.x - b.diveTx) * dt * 3;
          b.diveTy += (p.y - b.diveTy) * dt * 3;
          if (b.diveWarn <= 0) {
            const dx = b.diveTx - b.x, dy = b.diveTy - b.y;
            const d = Math.hypot(dx, dy) || 1;
            const spd = enraged ? 720 : 590;
            b.diveVx = (dx / d) * spd;
            b.diveVy = (dy / d) * spd;
            b.diving = 0.72;
            b.dir = b.diveVx >= 0 ? 1 : -1;
            window.SFX.bossRoar();
            this.shake = 7;
          }
        } else if (b.diving > 0) {
          b.diving -= dt;
          b.x = clamp(b.x + b.diveVx * dt, LEFT + 76, RIGHT - 76);
          b.y = clamp(b.y + b.diveVy * dt, TOP + 70, 540);
          if (Math.random() < 0.45) this.burst(b.x, b.y, '#74f9ff', 2, 120);
        } else if (b.sucking > 0) {
          b.sucking -= dt;
        } else {
          b.x += Math.cos(this.time * (enraged ? 1.8 : 1.25)) * (enraged ? 180 : 140) * dt;
          b.y = 235 + Math.sin(this.time * (enraged ? 2.4 : 1.65)) * 125;
          b.x = clamp(b.x, LEFT + 86, RIGHT - 86);
        }

        b.timer -= dt;
        if (b.timer <= 0 && b.diveWarn <= 0 && b.diving <= 0 && b.sucking <= 0) {
          b.timer = enraged ? 1.35 : 1.85;
          const step = b.patternIdx++ % 4;
          if (step === 0) {
            b.actionName = enraged ? '六連深海水砲' : '四連水砲彈幕';
            const dx = p.x - b.x, dy = p.y - b.y;
            const baseA = Math.atan2(dy, dx);
            const offsets = enraged ? [-0.48, -0.28, -0.09, 0.09, 0.28, 0.48] : [-0.36, -0.12, 0.12, 0.36];
            const spd = enraged ? 320 : 270;
            for (const off of offsets) {
              this.projectiles.push({
                kind: 'water', x: b.x + b.dir * 54, y: b.y + 8,
                vx: Math.cos(baseA + off) * spd, vy: Math.sin(baseA + off) * spd, life: 5.5
              });
            }
            window.SFX.spit();
          } else if (step === 1) {
            b.actionName = enraged ? '雙向深海巨浪' : '深海巨浪橫掃';
            const fromLeft = b.x < W / 2;
            const spd = enraged ? 420 : 325;
            this.hazards.push({
              kind: 'tidal_wave', side: fromLeft ? -1 : 1,
              x: fromLeft ? LEFT : RIGHT, y: 604, w: 96, h: 112,
              vx: fromLeft ? spd : -spd, warn: 0.72, active: 3.0
            });
            if (enraged) {
              this.hazards.push({
                kind: 'tidal_wave', side: fromLeft ? 1 : -1,
                x: fromLeft ? RIGHT : LEFT, y: 604, w: 96, h: 112,
                vx: fromLeft ? -spd : spd, warn: 1.35, active: 3.0
              });
            }
            this.addPopup(W / 2, 160, '深海巨浪！跳高台或踩泡泡躲避！', '#6be5ff', true);
          } else if (step === 2) {
            b.actionName = '金塞鎖定俯衝';
            b.diveWarn = enraged ? 0.58 : 0.72;
            b.diveTx = p.x;
            b.diveTy = p.y;
            this.addPopup(b.x, b.y - 74, '鎖定俯衝！快閃開！', '#ffe066', true);
            if (enraged) {
              this.hazards.push({ kind: 'meteor_warn', x: clamp(p.x - 120, 80, 880), y: 50, warn: 0.65, active: 0 });
              this.hazards.push({ kind: 'meteor_warn', x: clamp(p.x + 120, 80, 880), y: 50, warn: 0.75, active: 0 });
            }
          } else {
            b.actionName = '巨嘴漩渦大吸水';
            b.sucking = 2.2;
            window.SFX.bossRoar();
            this.addPopup(b.x, b.y - 74, '大吸水！頂住拉扯、餵牠炸彈泡！', '#80ffea', true);
            if (this.enemies.length < (enraged ? 3 : 2)) {
              this.enemies.push(this.makeEnemy('jelly', b.x, b.y + 42, b.dir));
            }
          }
        }
      }

      if (p.invuln <= 0 && dist(p, b) < b.r + 12) {
        this.hurtPlayer(b.x);
      }
    }

    checkSecretBreak(x, y, radius) {
      for (const s of this.secrets) {
        if (s.broken) continue;
        const cx = s.x + s.w / 2, cy = s.y + s.h / 2;
        if (Math.hypot(x - cx, y - cy) < radius) {
          s.broken = true;
          this.secretsFound++;
          window.SFX.secret();
          this.shake = 9;
          this.burst(cx, cy, '#ffe066', 24, 260);
          this.addPopup(cx, cy - 24, '隱藏密室開啟！', '#ffe66d', true);
          for (let k = 0; k < 3; k++) {
            this.items.push({ id: nextId++, kind: 'diamond', x: s.rewardX + (k - 1) * 26, y: s.rewardY, vy: -180, life: 20 });
          }
          this.items.push({ id: nextId++, kind: 'heart', x: s.rewardX, y: s.rewardY - 22, vy: -220, life: 20 });
          // Secret Vault Bonus: if player hasn't found all 3 skills yet, drop a surprise Skill Core right inside the vault!
          const missing = window.LEVEL_DATA.SKILLS.find(sk => !this.skills.has(sk.id));
          if (missing) {
            this.items.push({ id: nextId++, kind: 'skill_orb', skillId: missing.id, x: s.rewardX, y: s.rewardY - 38, vy: 0, life: 999 });
          }
        }
      }
    }

    updateItems(dt) {
      const p = this.player;
      for (let i = this.items.length - 1; i >= 0; i--) {
        const it = this.items[i];
        if (this.mode !== 'clear_wait') it.life -= dt;
        if (it.kind !== 'shroom' && it.kind !== 'skill_orb') {
          it.vy = Math.min(500, it.vy + 900 * dt);
          const prevY = it.y;
          it.y += it.vy * dt;
          for (const pl of this.platforms) {
            if (pl.broken) continue;
            if (it.vy >= 0 && it.x > pl.x && it.x < pl.x + pl.w && prevY + 12 <= pl.y + 8 && it.y + 12 >= pl.y) {
              it.y = pl.y - 12;
              it.vy = 0;
            }
          }
        }
        if (it.life <= 0) { this.items.splice(i, 1); continue; }

        if (dist(p, it) < (it.kind === 'skill_orb' ? 36 : 28)) {
          const mult = p.shroomTimer > 0 ? 3 : 1;
          this.items.splice(i, 1);
          if (it.kind === 'skill_orb') {
            const sk = window.LEVEL_DATA.SKILLS.find(s => s.id === it.skillId);
            if (sk) {
              this.skills.add(sk.id);
              this.hitstop = 0.22;
              this.shake = 9;
              this.camZoom = 1.045;
              window.SFX.skillFanfare();
              this.burst(it.x, it.y, '#74f9ff', 28, 300);
              this.burst(it.x, it.y, '#ffe066', 22, 240);
              this.addPopup(it.x, it.y - 36, `拾獲技能【${sk.name}】！`, '#ffe66d', true);
              this.showBark(`拾獲古代泡泡核【${sk.name}】！${sk.desc}`, 4.5);
              this.score += 1000;
            }
          } else if (it.kind === 'apple') { this.score += 100 * mult; window.SFX.item(); this.addPopup(it.x, it.y, `+${100 * mult}`, '#ff99a8'); }
          else if (it.kind === 'cake') { this.score += 300 * mult; window.SFX.item(); this.addPopup(it.x, it.y, `+${300 * mult}`, '#ffd166'); }
          else if (it.kind === 'diamond') { this.score += 600 * mult; window.SFX.item(); this.addPopup(it.x, it.y, `+${600 * mult}`, '#74f9ff', true); }
          else if (it.kind === 'heart') { p.hp = Math.min(p.maxHp, p.hp + 1); window.SFX.secret(); this.addPopup(it.x, it.y, 'HP +1!', '#ff5c77', true); }
          else if (it.kind === 'boots') { p.bootsTimer = 18; window.SFX.secret(); this.addPopup(it.x, it.y, '紅翼跑鞋・疾速高跳！', '#ff7b89', true); }
          else if (it.kind === 'candy') { p.candyTimer = 16; window.SFX.secret(); this.addPopup(it.x, it.y, '雙泡連發！', '#ffe066', true); }
          else if (it.kind === 'wand') {
            window.SFX.megaPop();
            this.shake = 10;
            this.addPopup(it.x, it.y - 16, '點心魔杖・全場化寶！', '#ffe66d', true);
            // Turn every free enemy into diamonds (or deal 15 to boss)
            for (const en of this.enemies) {
              this.burst(en.x, en.y, '#ffe66d', 12, 200);
              this.items.push({ id: nextId++, kind: 'diamond', x: en.x, y: en.y, vy: -200, life: 12 });
            }
            this.enemies = [];
            if (this.boss) this.damageBoss(16, this.boss.x, this.boss.y, '魔杖星擊 -16!');
          } else if (it.kind === 'shroom') {
            p.shroomTimer = 8.0;
            window.SFX.secret();
            this.showBark('吃到狂歡星菇！移速提升＋所有分數 ×3（8 秒）！', 3.0);
            this.addPopup(it.x, it.y - 18, '狂歡加倍 ×3！', '#e599ff', true);
            this.score += 500;
          }
        }
      }
    }

    updateGhost(dt) {
      if (!this.ghost) return;
      const g = this.ghost;
      // Bubbles can push the Pocket-Watch Ghost back!
      for (let bi = this.bubbles.length - 1; bi >= 0; bi--) {
        const b = this.bubbles[bi];
        if (b.kind === 'empty' && dist(g, b) < b.r + 24) {
          const dx = g.x - b.x, dy = g.y - b.y;
          const d = Math.hypot(dx, dy) || 1;
          g.vx = (dx / d) * 280;
          g.vy = (dy / d) * 280;
          g.knockTimer = 0.55;
          this.burst(b.x, b.y, '#e0b0ff', 8, 160);
          window.SFX.bounce();
          this.bubbles.splice(bi, 1);
          break;
        }
      }
      if (g.knockTimer > 0) {
        g.knockTimer -= dt;
        g.x = clamp(g.x + g.vx * dt, LEFT + 20, RIGHT - 20);
        g.y = clamp(g.y + g.vy * dt, TOP + 20, 580);
        return;
      }
      const dx = this.player.x - g.x;
      const dy = this.player.y - g.y;
      const d = Math.hypot(dx, dy) || 1;
      g.vx = (dx / d) * 76;
      g.vy = (dy / d) * 76;
      g.x += g.vx * dt;
      g.y += g.vy * dt;
      if (this.player.invuln <= 0 && d < 28) {
        this.hurtPlayer(g.x);
      }
    }

    hurtPlayer(srcX) {
      const p = this.player;
      p.hp = Math.max(0, p.hp - 1);
      p.invuln = 1.65;
      p.hurtAnim = 0.44;
      p.vy = -340;
      p.vx = (p.x >= srcX ? 1 : -1) * 260;
      this.shake = 11;
      this.hitstop = 0.06;
      window.SFX.hurt();
      this.burst(p.x, p.y, '#ff4d6d', 16, 240);
      if (p.hp <= 0) {
        this.mode = 'gameover';
        this.cb.onGameOver && this.cb.onGameOver(this);
      }
    }

    updateEffects(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life -= dt;
        pt.vy += 480 * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.popups.length - 1; i >= 0; i--) {
        const pop = this.popups[i];
        pop.life -= dt;
        pop.y -= 42 * dt;
        if (pop.life <= 0) this.popups.splice(i, 1);
      }
      for (let i = this.lightningArcs.length - 1; i >= 0; i--) {
        this.lightningArcs[i].life -= dt;
        if (this.lightningArcs[i].life <= 0) this.lightningArcs.splice(i, 1);
      }
      for (let i = this.lightningBeams.length - 1; i >= 0; i--) {
        this.lightningBeams[i].life -= dt;
        if (this.lightningBeams[i].life <= 0) this.lightningBeams.splice(i, 1);
      }
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const rp = this.ripples[i];
        rp.life -= dt;
        rp.r += (rp.maxR - rp.r) * Math.min(1, dt * 11);
        if (rp.life <= 0) this.ripples.splice(i, 1);
      }
      for (const pl of this.platforms) {
        if (pl.shake > 0) pl.shake = Math.max(0, pl.shake - dt);
      }
    }

    // ==================== RENDER ====================
    render() {
      const ctx = this.ctx;
      const t = this.time;
      ctx.save();

      if (this.camZoom > 1.001) {
        ctx.translate(W / 2, H / 2);
        ctx.scale(this.camZoom, this.camZoom);
        ctx.translate(-W / 2, -H / 2);
      }
      if (this.shake > 0) {
        ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
      }

      window.ART.drawBackground(ctx, this.stage.world, t, this.stage);
      window.ART.drawCameo(ctx, this, t);
      for (const w of this.winds) window.ART.drawWind(ctx, w, this.stage.world, t, this.windSign);
      for (const v of this.valves) {
        if (v.activeTimer > 0) window.ART.drawWind(ctx, { ...v.zone, vx: v.vx, vy: v.vy }, this.stage.world, t, 1);
      }
      for (const pl of this.platforms) window.ART.drawPlatform(ctx, pl, this.stage.world, t);
      for (const v of this.valves) window.ART.drawValve(ctx, v, t);
      for (const s of this.secrets) window.ART.drawSecretWall(ctx, s, t);
      for (const m of this.mushrooms) window.ART.drawMushroom(ctx, m, t);
      if (this.exitPortal) window.ART.drawExitPortal(ctx, this.exitPortal, t, this.items.some(it => it.kind === 'skill_orb'));

      for (const it of this.items) window.ART.drawItem(ctx, it, t);
      for (const e of this.enemies) window.ART.drawEnemy(ctx, e, t, false);
      if (this.boss && this.boss.hp > 0) window.ART.drawBoss(ctx, this.boss, t);
      for (const hz of this.hazards) window.ART.drawHazard(ctx, hz, t);
      for (const fw of this.friendlyWaves) window.ART.drawFriendlyWave(ctx, fw, t);
      for (const b of this.bubbles) window.ART.drawBubble(ctx, b, t);
      for (const pr of this.projectiles) window.ART.drawProjectile(ctx, pr, t);

      // TRUE Spinning Pinball Monster Bowling + Comet Trails (Zero yellow placeholder circles!)
      for (const bw of this.bowling) {
        window.ART.drawBowling(ctx, bw, t);
      }

      // Horizontal Lightning-Bolt Sweeper Beams
      for (const lb of this.lightningBeams) {
        window.ART.drawLightningBeam(ctx, lb, t);
      }

      // Expanding Bubble-Pop Ripples
      for (const rp of this.ripples) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, rp.life / rp.maxLife);
        ctx.strokeStyle = rp.color;
        ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      window.ART.drawPlayer(ctx, this.player, t, this.mode);
      if (this.ghost) window.ART.drawGhost(ctx, this.ghost, t);

      // Lightning arcs (chain_zap relic)
      for (const arc of this.lightningArcs) {
        ctx.save();
        ctx.strokeStyle = '#80fffa';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(arc.x1, arc.y1);
        ctx.lineTo((arc.x1 + arc.x2) / 2 + (Math.random() - 0.5) * 32, (arc.y1 + arc.y2) / 2 + (Math.random() - 0.5) * 32);
        ctx.lineTo(arc.x2, arc.y2);
        ctx.stroke();
        ctx.restore();
      }

      // Particles
      for (const pt of this.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Darkness lantern twist (1-3, 2-4)
      if (this.stage.darkMode && this.mode !== 'title') {
        window.ART.drawDarkness(ctx, this);
      }

      // Cinematic foreground vignette, low-HP glow & Iris-Wipe shutter!
      window.ART.drawForegroundFX(ctx, this);

      // Floating callout popups (strictly clamped inside arena frame & clear of top bark)
      for (const pop of this.popups) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, pop.life * 1.6);
        ctx.font = pop.big ? '900 23px "PingFang TC", system-ui, sans-serif' : '800 15.5px "PingFang TC", system-ui, sans-serif';
        ctx.textAlign = 'center';
        const halfW = ctx.measureText(pop.text).width * 0.5 + 14;
        const drawX = clamp(pop.x, LEFT + halfW, RIGHT - halfW);
        const drawY = clamp(pop.y, 98, H - 36);
        ctx.lineWidth = 4.5;
        ctx.strokeStyle = 'rgba(36, 25, 44, 0.92)';
        ctx.strokeText(pop.text, drawX, drawY);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, drawX, drawY);
        ctx.restore();
      }

      // Dramatic World Transformation Sequences (Kettle Lid Blast Flood / Golden Plug Whirlpool Drain!)
      if (this.mode === 'transition') {
        window.ART.drawWorldTransition(ctx, this.transKind, clamp(this.transTimer / 3.0, 0, 1), t);
      }

      ctx.restore();
    }
  }

  return Engine;
})();
