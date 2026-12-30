// 迷宮陷阱師：深淵工坊 — 明亮卡通奇幻石磚地牢與 7 種黃銅機關渲染器
window.DungeonRenderer = (() => {
  const DATA = window.DungeonData;
  const PATH = window.DungeonPath;
  const ENG = window.DungeonEngine;
  const ART = window.DungeonMonsterArt;
  const TILE = DATA.TILE;
  const DIRS = PATH.DIRS;
  const INK = '#261b14';

  let floorTiles = null;

  // 預烘 3 種微差異的明亮暖砂岩石磚（帶粗漫畫描邊與自然磚紋，告別灰暗泥巴感！）
  function ensureFloorTiles(ts) {
    if (floorTiles) return floorTiles;
    const tones = [
      { base: '#b99c7b', hi: '#d4b896', shadow: '#8e7356' },
      { base: '#b29575', hi: '#ccaE8c', shadow: '#856b50' },
      { base: '#bea282', hi: '#dbc1a0', shadow: '#94785b' },
    ];
    floorTiles = tones.map((t, idx) => {
      const off = document.createElement('canvas');
      off.width = ts;
      off.height = ts;
      const c = off.getContext('2d');
      c.fillStyle = '#5c4735';
      c.fillRect(0, 0, ts, ts);
      c.fillStyle = t.base;
      roundRect(c, 2, 2, ts - 4, ts - 4, 5);
      c.fill();
      // 頂部暖光斜邊
      c.fillStyle = t.hi;
      c.fillRect(5, 3, ts - 10, 4);
      // 底部厚實陰影
      c.fillStyle = t.shadow;
      c.fillRect(4, ts - 6, ts - 8, 4);
      // 細緻石磚刻痕
      c.strokeStyle = 'rgba(60, 42, 28, 0.28)';
      c.lineWidth = 1.4;
      c.beginPath();
      if (idx === 0) {
        c.moveTo(ts * 0.48, 3); c.lineTo(ts * 0.48, ts - 3);
      } else if (idx === 1) {
        c.moveTo(3, ts * 0.52); c.lineTo(ts - 3, ts * 0.52);
      } else {
        c.moveTo(ts * 0.3, 3); c.lineTo(ts * 0.3, ts * 0.5);
        c.moveTo(3, ts * 0.5); c.lineTo(ts - 3, ts * 0.5);
      }
      c.stroke();
      return off;
    });
    return floorTiles;
  }

  function render(ctx, state, boardOffsetX, boardOffsetY) {
    const ts = state.tileSize;
    const bw = state.cols * ts;
    const bh = state.rows * ts;
    const tiles = ensureFloorTiles(ts);

    ctx.save();
    const sx = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
    const sy = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
    ctx.translate(boardOffsetX + sx, boardOffsetY + sy);

    // 1. 繪製明亮卡通地牢地板、固定城牆、深淵與熔岩
    for (let y = 0; y < state.rows; y++) {
      for (let x = 0; x < state.cols; x++) {
        const px = x * ts;
        const py = y * ts;
        const t = state.grid[y][x];

        if (t === TILE.FIXED_WALL) {
          drawFixedWall(ctx, px, py, ts);
        } else if (t === TILE.PIT) {
          drawPitTile(ctx, px, py, ts, state.time, x, y);
        } else if (t === TILE.LAVA) {
          drawLavaTile(ctx, px, py, ts, state.time, x, y);
        } else {
          ctx.drawImage(tiles[(x * 7 + y * 13) % tiles.length], px, py);
          if (t === TILE.SPAWN) drawSpawnPortal(ctx, px, py, ts, state.time);
          else if (t === TILE.GOAL) drawGoalCore(ctx, px, py, ts, state.time, state.coreHp);
          else if (t === TILE.FLOOR && ENG.isInSpawnNoBuildZone(x, y)) {
            drawNoBuildOverlay(ctx, px, py, ts);
          }
        }
      }
    }

    // 2. 明亮白色粉筆行進路徑
    drawChalkPaths(ctx, state.paths, ts, state.time, 'rgba(255, 250, 224, 0.72)', false);

    // 3. 懸停即時預覽（迷宮改道綠線 / 彈簧深淵拋物線 / 重弩真實射界）
    drawHoverPreview(ctx, state, ts);

    // 4. 烈焰火道
    for (const fp of state.firePatches) {
      ctx.save();
      const a = Math.min(0.85, fp.life * 0.4);
      const g = ctx.createRadialGradient(fp.x, fp.y, 4, fp.x, fp.y, fp.r);
      g.addColorStop(0, `rgba(254, 240, 138, ${a})`);
      g.addColorStop(0.55, `rgba(249, 115, 22, ${a * 0.85})`);
      g.addColorStop(1, 'rgba(234, 88, 12, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(fp.x, fp.y, fp.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 5. 所有卡通黃銅機關
    for (const trap of state.traps.values()) {
      const isSelected = state.selectedTile && state.selectedTile.gx === trap.gx && state.selectedTile.gy === trap.gy;
      drawTrap(ctx, trap, ts, state.time, isSelected);
    }

    // 6. 裝備噴飛殘骸、高精細卡通怪物、滾石、重箭
    for (const d of state.debris) ART.drawDebris(ctx, d);
    const sortedEnemies = [...state.enemies].sort((a, b) => (a.z - b.z) || (a.y - b.y));
    for (const e of sortedEnemies) ART.drawEnemy(ctx, e, state.time);
    for (const b of state.boulders) drawBoulder(ctx, b);
    for (const bl of state.bolts) drawBolt(ctx, bl);

    // 7. 爆炸與塵土粒子
    for (const p of state.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      if (p.kind === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 8. 溫暖卡通壁掛火把
    for (const tc of state.torches) {
      const flick = 0.9 + Math.sin(state.time * 14 + tc.x) * 0.12;
      const g = ctx.createRadialGradient(tc.x, tc.y, 2, tc.x, tc.y, 82 * flick);
      g.addColorStop(0, 'rgba(255, 224, 130, 0.34)');
      g.addColorStop(1, 'rgba(255, 160, 50, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(tc.x, tc.y, 82 * flick, 0, Math.PI * 2);
      ctx.fill();

      // 火把火苗
      ctx.fillStyle = '#f97316';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(tc.x, tc.y, 5.5 * flick, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(tc.x, tc.y - 1, 2.8 * flick, 0, Math.PI * 2);
      ctx.fill();
    }

    // 9. 浮動金幣／連摔字
    for (const ft of state.floatTexts) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, ft.life * 1.6);
      ctx.font = `900 ${ft.size}px "PingFang TC", "Microsoft JhengHei", sans-serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    // 外框卡通厚實石牆線
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.strokeRect(0, 0, bw, bh);

    ctx.restore();
  }

  function drawFixedWall(ctx, x, y, ts) {
    ctx.fillStyle = '#473c35';
    ctx.fillRect(x, y, ts, ts);
    ctx.fillStyle = '#6e5e52';
    roundRect(ctx, x + 2, y + 2, ts - 4, ts - 10, 4);
    ctx.fill();
    ctx.fillStyle = '#8a786a';
    ctx.fillRect(x + 5, y + 4, ts - 10, 5);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, ts - 2, ts - 2);
  }

  function drawPitTile(ctx, x, y, ts, time, gx, gy) {
    const g = ctx.createLinearGradient(x, y, x, y + ts);
    g.addColorStop(0, '#0f172a');
    g.addColorStop(1, '#1e293b');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, ts, ts);
    // 卡通斷崖立體石壁緣
    ctx.fillStyle = '#5c4b3d';
    ctx.fillRect(x, y, ts, 9);
    ctx.fillStyle = '#3b2f26';
    ctx.fillRect(x, y + 9, ts, 5);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y + 9); ctx.lineTo(x + ts, y + 9);
    ctx.stroke();

    const w = Math.sin(time * 2 + gx * 1.4 + gy);
    ctx.fillStyle = `rgba(148, 163, 184, ${0.09 + w * 0.04})`;
    ctx.beginPath();
    ctx.arc(x + ts * 0.5 + w * 5, y + ts * 0.62, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawLavaTile(ctx, x, y, ts, time, gx, gy) {
    const p = Math.sin(time * 3.2 + gx * 1.3 + gy * 1.7);
    ctx.fillStyle = '#c2410c';
    ctx.fillRect(x, y, ts, ts);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(x + 3, y + 9, ts - 6, ts - 12);
    // 亮黃岩漿波紋泡泡
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(x + ts * 0.48 + p * 5, y + ts * 0.58, 4 + Math.max(0, p) * 3.5, 0, Math.PI * 2);
    ctx.fill();
    // 斷崖石緣
    ctx.fillStyle = '#5c4b3d';
    ctx.fillRect(x, y, ts, 9);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x, y + 9); ctx.lineTo(x + ts, y + 9); ctx.stroke();
  }

  function drawSpawnPortal(ctx, x, y, ts, time) {
    const cx = x + ts * 0.5;
    const cy = y + ts * 0.5;
    const r = 19 + Math.sin(time * 4.5) * 2;
    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.font = '900 14px "PingFang TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('襲', cx, cy + 1);
  }

  function drawGoalCore(ctx, x, y, ts, time, hp) {
    const cx = x + ts * 0.5;
    const cy = y + ts * 0.5;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(time * 0.8);
    ctx.fillStyle = '#f59e0b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    roundRect(ctx, -16, -16, 32, 32, 6);
    ctx.fill(); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.font = '900 14px "PingFang TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeText(`${hp}`, cx, cy + 1);
    ctx.fillText(`${hp}`, cx, cy + 1);
  }

  function drawChalkPaths(ctx, paths, ts, time, color, isPreview) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = isPreview ? 4.5 : 3.6;
    ctx.setLineDash([8, 8]);
    ctx.lineDashOffset = -time * 28;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const p of paths) {
      if (p.length < 2) continue;
      ctx.beginPath();
      p.forEach((n, idx) => {
        const px = (n.x + 0.5) * ts;
        const py = (n.y + 0.5) * ts;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawHoverPreview(ctx, state, ts) {
    if (!state.hoverTile) return;
    const { gx, gy } = state.hoverTile;
    if (gx < 0 || gy < 0 || gx >= state.cols || gy >= state.rows) return;

    const toolId = state.selectedTool;
    const check = ENG.canPlaceAt(toolId, gx, gy);
    const px = gx * ts;
    const py = gy * ts;

    if (toolId === 'wall' && check.ok && check.previewDist) {
      const previewPaths = state.spawns.map((s) => PATH.tracePath(check.previewDist, s, state.goal));
      drawChalkPaths(ctx, previewPaths, ts, state.time, '#34d399', true);
    }

    ctx.save();
    ctx.fillStyle = check.ok ? 'rgba(52, 211, 153, 0.28)' : 'rgba(239, 68, 68, 0.34)';
    ctx.strokeStyle = check.ok ? '#10b981' : '#ef4444';
    ctx.lineWidth = 2.6;
    roundRect(ctx, px + 2, py + 2, ts - 4, ts - 4, 5);
    ctx.fill(); ctx.stroke();

    if (toolId === 'spring' && check.ok) {
      drawSpringArcPreview(ctx, gx, gy, state.placeDir, 1, ts);
    } else if (toolId === 'ballista' && check.ok) {
      const d = DIRS[state.placeDir];
      const clearTiles = ENG.getBallistaClearRange(gx, gy, state.placeDir, 9);
      const cx = px + ts * 0.5;
      const cy = py + ts * 0.5;
      ctx.strokeStyle = clearTiles > 0 ? '#fde047' : '#ef4444';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + d.dx * ts * Math.max(0.5, clearTiles + 0.4), cy + d.dy * ts * Math.max(0.5, clearTiles + 0.4));
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (toolId === 'boulder' && check.ok) {
      const d = DIRS[state.placeDir];
      const cx = px + ts * 0.5;
      const cy = py + ts * 0.5;
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.8;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + d.dx * ts * 4.5, cy + d.dy * ts * 4.5);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  function drawSpringArcPreview(ctx, gx, gy, dir, level, ts) {
    const land = ENG.previewSpringLanding(gx, gy, dir, level);
    const sx = (gx + 0.5) * ts;
    const sy = (gy + 0.5) * ts;
    const ex = (land.tx + 0.5) * ts;
    const ey = (land.ty + 0.5) * ts;
    const lethal = land.outcome === 'pit' || land.outcome === 'lava';

    ctx.save();
    ctx.strokeStyle = lethal ? '#fde047' : '#ffffff';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo((sx + ex) * 0.5, (sy + ey) * 0.5 - 34, ex, ey);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = lethal ? 'rgba(250, 204, 21, 0.38)' : 'rgba(255, 255, 255, 0.22)';
    ctx.strokeStyle = lethal ? '#facc15' : '#ffffff';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(ex, ey, 14, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    if (lethal) {
      ctx.font = '900 12px "PingFang TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      const lbl = land.outcome === 'lava' ? '熔岩秒殺!' : '深淵秒殺!';
      ctx.strokeText(lbl, ex, ey - 18);
      ctx.fillStyle = '#fef08a';
      ctx.fillText(lbl, ex, ey - 18);
    }
    ctx.restore();
  }

  function drawTrap(ctx, trap, ts, time, isSelected) {
    const px = trap.gx * ts;
    const py = trap.gy * ts;
    const cx = px + ts * 0.5;
    const cy = py + ts * 0.5;

    ctx.save();

    if (trap.id === 'wall' || trap.mountedOnWall) {
      // 明亮卡通立體雕石迷宮牆
      ctx.fillStyle = trap.level === 3 ? '#312e81' : trap.level === 2 ? '#64748b' : '#85776b';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      roundRect(ctx, px + 3, py + 2, ts - 6, ts - 4, 6);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = trap.level === 3 ? '#4f46e5' : trap.level === 2 ? '#94a3b8' : '#a89a8c';
      roundRect(ctx, px + 6, py + 4, ts - 12, ts - 14, 4);
      ctx.fill();
      if (trap.level >= 2 && !trap.mountedOnWall) {
        ctx.fillStyle = '#fef08a';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.4;
        for (const [ox, oy] of [[-9, -9], [9, -9], [-9, 7], [9, 7]]) {
          ctx.beginPath(); ctx.arc(cx + ox, cy + oy, 3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
      }
    }

    if (trap.id === 'spring') {
      // 精緻亮金黃銅彈簧彈射板（附卯釘與大亮箭頭！）
      const ready = trap.cd <= 0;
      const d = DIRS[trap.dir];
      const ang = Math.atan2(d.dy, d.dx);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      const lift = trap.anim * 9;
      // 底座框
      ctx.fillStyle = '#78350f';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      roundRect(ctx, -21, -21, 42, 42, 6);
      ctx.fill(); ctx.stroke();
      // 彈射黃銅踏板
      ctx.fillStyle = ready ? '#f59e0b' : '#78716c';
      roundRect(ctx, -17 + lift, -17, 34, 34, 5);
      ctx.fill(); ctx.stroke();
      // 大亮黃方向箭頭
      ctx.fillStyle = ready ? '#fef9c3' : '#d6d3d1';
      ctx.beginPath();
      ctx.moveTo(12 + lift, 0);
      ctx.lineTo(-2 + lift, -10);
      ctx.lineTo(-2 + lift, -4);
      ctx.lineTo(-11 + lift, -4);
      ctx.lineTo(-11 + lift, 4);
      ctx.lineTo(-2 + lift, 4);
      ctx.lineTo(-2 + lift, 10);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
      if (isSelected) drawSpringArcPreview(ctx, trap.gx, trap.gy, trap.dir, trap.level, ts);
    } else if (trap.id === 'boulder') {
      const d = DIRS[trap.dir];
      const ang = Math.atan2(d.dy, d.dx);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      ctx.fillStyle = '#92400e';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      roundRect(ctx, -20, -20, 40, 40, 6);
      ctx.fill(); ctx.stroke();
      if (trap.cd <= 0) {
        ctx.fillStyle = trap.level >= 3 ? '#f97316' : '#94a3b8';
        ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(3, -6); ctx.lineTo(3, 6); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    } else if (trap.id === 'frost') {
      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      roundRect(ctx, px + 4, py + 4, ts - 8, ts - 8, 6);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#bae6fd';
      roundRect(ctx, px + 8, py + 7, ts - 16, ts - 16, 4);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2;
      for (let k = 0; k < 3; k++) {
        const a = (k * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(cx - Math.cos(a) * 12, cy - Math.sin(a) * 12);
        ctx.lineTo(cx + Math.cos(a) * 12, cy + Math.sin(a) * 12);
        ctx.stroke();
      }
    } else if (trap.id === 'saw') {
      ctx.fillStyle = '#44403c';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, cy, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(time * (11 + trap.level * 4));
      ctx.fillStyle = '#e2e8f0';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      const teeth = 8;
      for (let i = 0; i < teeth * 2; i++) {
        const rad = i % 2 === 0 ? 19 : 11;
        const a = (i * Math.PI) / teeth;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = trap.level >= 2 ? '#ef4444' : '#f59e0b';
      ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    } else if (trap.id === 'ballista') {
      const d = DIRS[trap.dir];
      const ang = Math.atan2(d.dy, d.dx);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      const recoil = trap.anim * -5;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(6 + recoil, -18); ctx.quadraticCurveTo(15 + recoil, 0, 6 + recoil, 18); ctx.stroke();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(6 + recoil, -18); ctx.quadraticCurveTo(15 + recoil, 0, 6 + recoil, 18); ctx.stroke();
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(6 + recoil, -18); ctx.lineTo(-10 + recoil, 0); ctx.lineTo(6 + recoil, 18); ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(-12 + recoil, 0); ctx.lineTo(20 + recoil, 0); ctx.stroke();
      ctx.restore();
    } else if (trap.id === 'keg') {
      if (trap.exploded) {
        ctx.fillStyle = 'rgba(30, 22, 18, 0.55)';
        ctx.beginPath(); ctx.arc(cx, cy, 14, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = '#dc2626';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(cx, cy, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(cx - 14, cy - 3, 28, 6);
        ctx.strokeRect(cx - 14, cy - 3, 28, 6);
        const sp = 3 + Math.sin(time * 24) * 1.6;
        ctx.fillStyle = '#fef08a';
        ctx.beginPath(); ctx.arc(cx + 11, cy - 13, sp, 0, Math.PI * 2); ctx.fill();
      }
    }

    // 亮金等級星點
    if (trap.level > 1) {
      for (let i = 0; i < trap.level; i++) {
        ctx.fillStyle = '#fde047';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(px + 10 + i * 8, py + ts - 8, 3.2, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
      }
    }

    // 被火藥工兵炸癱瘓的暗煙＋閃爍維修條（點一下 20 金立刻修好！）
    if (trap.disabledTimer > 0) {
      ctx.fillStyle = 'rgba(24, 16, 14, 0.62)';
      roundRect(ctx, px + 3, py + 3, ts - 6, ts - 6, 5);
      ctx.fill();
      const pulse = 0.65 + Math.sin(time * 16) * 0.35;
      ctx.strokeStyle = `rgba(248, 113, 113, ${pulse})`;
      ctx.lineWidth = 2.4;
      roundRect(ctx, px + 4, py + 4, ts - 8, ts - 8, 5);
      ctx.stroke();

      // 癱瘓倒數條
      const ratio = Math.min(1, trap.disabledTimer / 6.0);
      ctx.fillStyle = INK;
      ctx.fillRect(px + 7, py + 8, ts - 14, 6);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(px + 8, py + 9, (ts - 16) * ratio, 4);

      ctx.font = '900 10.5px "PingFang TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      const txt = `修 ${Math.ceil(trap.disabledTimer)}s`;
      ctx.strokeText(txt, cx, cy + 7);
      ctx.fillStyle = '#fecaca';
      ctx.fillText(txt, cx, cy + 7);
    }

    // 選中發光金框
    if (isSelected) {
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 3.2;
      roundRect(ctx, px + 1, py + 1, ts - 2, ts - 2, 6);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawBoulder(ctx, b) {
    ctx.save();
    ctx.fillStyle = 'rgba(20,14,10,0.4)';
    ctx.beginPath(); ctx.ellipse(b.x, b.y + 8, b.radius, b.radius * 0.55, 0, 0, Math.PI * 2); ctx.fill();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.rot);
    ctx.fillStyle = b.level >= 3 ? '#ea580c' : '#94a3b8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.arc(0, 0, b.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = b.level >= 3 ? '#fde047' : '#cbd5e1';
    ctx.beginPath(); ctx.arc(-5, -5, b.radius * 0.35, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawBolt(ctx, bl) {
    ctx.save();
    ctx.translate(bl.x, bl.y);
    ctx.rotate(Math.atan2(bl.vy, bl.vx));
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(12, 0); ctx.stroke();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(12, 0); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(8, -4.5); ctx.lineTo(8, 4.5); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function drawNoBuildOverlay(ctx, px, py, ts) {
    ctx.save();
    ctx.fillStyle = 'rgba(220, 38, 38, 0.14)';
    ctx.fillRect(px + 2, py + 2, ts - 4, ts - 4);
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 4]);
    ctx.strokeRect(px + 3, py + 3, ts - 6, ts - 6);
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(px + 8, py + ts - 8);
    ctx.lineTo(px + ts - 8, py + 8);
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.24)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  return { render };
})();
