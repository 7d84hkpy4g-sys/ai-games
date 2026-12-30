// 迷宮陷阱師：深淵工坊 — 商業級透明卡通怪物精靈貼圖 × 2.5D 中招物理特效引擎
window.DungeonMonsterArt = (() => {
  const INK = '#231914';

  // 各怪物高精細透明精靈貼圖與實戰比例設定（地磚寬 56px）
  const SPRITE_META = {
    goblin: { src: 'assets/sprites/goblin.png', height: 48, footY: 11, walkTilt: 0.09, bobAmp: 4.5, flipFix: 1 },
    runner: { src: 'assets/sprites/runner.png', height: 50, footY: 11, walkTilt: 0.13, bobAmp: 5.2, flipFix: 1 },
    sapper: { src: 'assets/sprites/sapper.png', height: 56, footY: 11, walkTilt: 0.11, bobAmp: 5.0, flipFix: 1 },
    knight: { src: 'assets/sprites/knight.png', height: 58, footY: 13, walkTilt: 0.06, bobAmp: 3.2, flipFix: 1 },
    leaper: { src: 'assets/sprites/leaper.png', height: 54, footY: 12, walkTilt: 0.12, bobAmp: 4.8, flipFix: 1 },
    ogre:   { src: 'assets/sprites/ogre.png',   height: 80, footY: 16, walkTilt: 0.05, bobAmp: 3.8, flipFix: 1 },
  };

  const sprites = {};
  for (const [key, meta] of Object.entries(SPRITE_META)) {
    const img = new Image();
    img.src = meta.src;
    sprites[key] = img;
  }

  const bossPortraitImg = new Image();
  bossPortraitImg.src = 'assets/sprites/ogre_portrait.jpg';

  function isReady(img) {
    return !!(img && img.complete && img.naturalWidth > 0);
  }

  function getSpritePath(type) {
    return (SPRITE_META[type] && SPRITE_META[type].src) || 'assets/sprites/goblin.png';
  }

  function drawEnemy(ctx, e, time) {
    const meta = SPRITE_META[e.type] || SPRITE_META.goblin;
    const img = sprites[e.type] || sprites.goblin;
    const r = e.def.radius;
    const isAir = e.z > 4;
    const isFrozen = e.slowTimer > 0 && !e.falling;
    const isDizzy = e.dizzyTimer > 0 && !e.falling && !isAir;
    const airScale = 1 + Math.min(0.45, e.z * 0.0042);

    // 算出精靈顯示尺寸（依原始寬高比鎖定高度）
    const drawH = meta.height;
    const aspect = isReady(img) ? (img.naturalWidth / img.naturalHeight) : 0.88;
    const drawW = drawH * aspect;

    ctx.save();

    // 1. 地面柔和陰影（飛上天時留在地板上並縮小，凸顯 2.5D 高度！）
    if (!e.falling) {
      const shScale = Math.max(0.48, 1 - e.z * 0.0036);
      ctx.fillStyle = 'rgba(20, 14, 10, 0.42)';
      ctx.beginPath();
      ctx.ellipse(e.x, e.y + meta.footY - 2, Math.max(12, drawW * 0.34) * shScale, Math.max(5.5, r * 0.46) * shScale, 0, 0, Math.PI * 2);
      ctx.fill();

      // 抓地霸體（免疫連續彈飛／擊退）腳下亮金厚重護環！
      if (e.poiseTimer > 0) {
        ctx.save();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.6;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.ellipse(e.x, e.y + meta.footY - 2, Math.max(16, drawW * 0.44), Math.max(8, r * 0.6), 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // Boss 爬坑暴怒烈焰光環！
      if (e.enrageTimer > 0) {
        const pulse = 0.85 + Math.sin(time * 18) * 0.15;
        const rg = ctx.createRadialGradient(e.x, e.y - drawH * 0.25, 6, e.x, e.y - drawH * 0.25, drawW * 0.72 * pulse);
        rg.addColorStop(0, 'rgba(239, 68, 68, 0.55)');
        rg.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(e.x, e.y - drawH * 0.25, drawW * 0.72 * pulse, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2. Q 彈走路跳動、擠壓拉伸、冰凍發抖
    const bob = (!e.falling && !isAir) ? Math.abs(Math.sin(e.walkPhase)) * meta.bobAmp : 0;
    const shiver = isFrozen ? Math.sin(time * 54 + e.x) * 1.9 : 0;
    const squash = (!e.falling && !isAir) ? 1 + Math.sin(e.walkPhase * 2) * 0.055 : 1;
    const walkTilt = (!e.falling && !isAir && !isFrozen) ? Math.sin(e.walkPhase) * meta.walkTilt : 0;

    // 腳底錨點定位在 (e.x, e.y + meta.footY - e.z * 0.72 - bob)
    const anchorX = e.x + shiver;
    const anchorY = e.y + meta.footY - e.z * 0.72 - bob;
    ctx.translate(anchorX, anchorY);

    if (e.falling) {
      ctx.translate(0, -drawH * 0.45);
      ctx.scale(e.fallScale, e.fallScale);
      ctx.rotate(e.fallRot);
      ctx.translate(0, drawH * 0.45);
    } else if (isAir) {
      ctx.translate(0, -drawH * 0.48);
      ctx.scale(airScale, airScale);
      ctx.rotate(Math.sin(time * 20 + e.walkPhase) * 0.58);
      ctx.translate(0, drawH * 0.48);
    } else {
      ctx.scale(2 - squash, squash);
      ctx.rotate(walkTilt);
    }

    // 3. 繪製高解析透明精靈貼圖（支援面向翻轉＋受擊亮閃）
    const dir = (e.facing || 1) * meta.flipFix;
    ctx.save();
    ctx.scale(dir, 1);

    if (isReady(img)) {
      const prevSmooth = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      if (e.hitFlash > 0) {
        ctx.filter = 'brightness(2.35) contrast(1.1) saturate(0.45)';
      } else if (isFrozen) {
        ctx.filter = 'hue-rotate(155deg) saturate(1.15) brightness(1.08)';
      }

      ctx.drawImage(img, -drawW * 0.5, -drawH, drawW, drawH);
      if (e.hitFlash > 0 || isFrozen) {
        ctx.filter = 'none';
      }
      ctx.imageSmoothingEnabled = prevSmooth;
    } else {
      // 極短暫載入備援剪影
      ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : e.def.color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, -drawH * 0.42, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 火藥工兵導火線動態閃耀火花疊加！
    if (e.type === 'sapper' && !isFrozen && !e.falling) {
      const sp = 3.2 + Math.sin(time * 32) * 1.8;
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(-drawW * 0.14, -drawH * 0.91, sp, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.arc(-drawW * 0.14, -drawH * 0.91, sp * 0.52, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // 4. 飛天驚恐漫畫特效（飛在半空時頭頂冒出爆笑驚嘆號＋汗珠！）
    if (isAir && !e.falling) {
      ctx.save();
      ctx.translate(0, -drawH - 6);
      drawPanicMark(ctx, Math.sin(time * 24) * 3, 0);
      ctx.restore();
    }

    // 5. 冰凍透明藍冰塊包覆特效（經典卡通冰塊發抖！）
    if (isFrozen) {
      const iceW = Math.max(drawW * 0.92, r * 2.3);
      const iceH = drawH * 0.98;
      ctx.save();
      ctx.fillStyle = 'rgba(125, 211, 252, 0.36)';
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2.4;
      roundRect(ctx, -iceW * 0.5, -iceH, iceW, iceH + 2, 7);
      ctx.fill();
      ctx.stroke();
      // 冰塊斜角反光與底部霜氣
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-iceW * 0.34, -iceH * 0.84);
      ctx.lineTo(-iceW * 0.1, -iceH * 0.56);
      ctx.moveTo(iceW * 0.14, -iceH * 0.36);
      ctx.lineTo(iceW * 0.32, -iceH * 0.18);
      ctx.stroke();
      ctx.restore();
    }

    // 6. 敲頭暈眩：頭頂旋轉三顆卡通金星！
    if (isDizzy) {
      ctx.save();
      ctx.translate(0, -drawH - 5);
      for (let k = 0; k < 3; k++) {
        const a = time * 6.8 + (k * Math.PI * 2) / 3;
        const sx = Math.cos(a) * Math.max(14, drawW * 0.34);
        const sy = Math.sin(a) * 5;
        drawMiniStar(ctx, sx, sy, 4.8, '#fde047', INK);
      }
      ctx.restore();
    }

    ctx.restore();

    // 7. 血條（精準懸浮在精靈頭頂上方）
    if (!e.falling && e.hp < e.maxHp) {
      const bw = Math.max(30, Math.min(58, drawW * 0.82));
      const bx = e.x - bw * 0.5;
      const by = anchorY - drawH - (isAir || isDizzy ? 18 : 10);
      ctx.fillStyle = INK;
      roundRect(ctx, bx - 1.5, by - 1.5, bw + 3, 7.5, 3);
      ctx.fill();
      ctx.fillStyle = '#451a1a';
      ctx.fillRect(bx, by, bw, 4.5);
      ctx.fillStyle = e.def.isBoss ? '#fbbf24' : '#ef4444';
      ctx.fillRect(bx, by, bw * Math.max(0, e.hp / e.maxHp), 4.5);
    }
  }

  function drawPanicMark(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#ef4444';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    // 驚嘆號上段
    ctx.beginPath();
    ctx.moveTo(-3.2, -13);
    ctx.lineTo(3.2, -13);
    ctx.lineTo(2, -4);
    ctx.lineTo(-2, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // 驚嘆號圓點
    ctx.beginPath();
    ctx.arc(0, 0.5, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // 兩側飛散汗珠
    ctx.fillStyle = '#7dd3fc';
    ctx.beginPath();
    ctx.ellipse(-9, -6, 2.2, 3.6, -0.5, 0, Math.PI * 2);
    ctx.ellipse(9, -6, 2.2, 3.6, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawMiniStar(ctx, x, y, r, fill, stroke) {
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? r : r * 0.45;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      if (i === 0) ctx.moveTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
      else ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // 繪製噴飛的匕首／頭盔／盾牌／狼牙棒殘骸！
  function drawDebris(ctx, d) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, d.life * 2);
    ctx.translate(d.x, d.y - d.z * 0.65);
    ctx.rotate(d.rot);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;

    if (d.kind === 'shield') {
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.moveTo(-6, -8); ctx.lineTo(6, -8); ctx.lineTo(6, 2); ctx.lineTo(0, 9); ctx.lineTo(-6, 2);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-2, -3, 4, 6);
    } else if (d.kind === 'helmet') {
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(0, 0, 7, Math.PI, 0);
      ctx.lineTo(7, 5); ctx.lineTo(-7, 5); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-2, -10, 4, 5);
    } else if (d.kind === 'club') {
      ctx.fillStyle = '#92400e';
      roundRect(ctx, -4, -12, 8, 22, 3);
      ctx.fill(); ctx.stroke();
    } else {
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(-8, 0); ctx.lineTo(9, -3); ctx.lineTo(3, 3); ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  // Boss 登場立繪（Canvas 備援，正式 UI 直接顯示高清 ogre_portrait.jpg）
  function drawBossPortrait(ctx, size) {
    ctx.clearRect(0, 0, size, size);
    if (isReady(bossPortraitImg)) {
      ctx.drawImage(bossPortraitImg, 0, 0, size, size);
    }
  }

  // 圖鑑預覽（Canvas 備援，正式 UI 直接顯示透明高解析精靈 PNG）
  function drawBestiaryPreview(ctx, type, def, size) {
    ctx.clearRect(0, 0, size, size);
    const img = sprites[type];
    if (isReady(img)) {
      const pad = 8;
      const sc = Math.min((size - pad * 2) / img.naturalWidth, (size - pad * 2) / img.naturalHeight);
      const dw = img.naturalWidth * sc;
      const dh = img.naturalHeight * sc;
      ctx.drawImage(img, (size - dw) * 0.5, (size - dh) * 0.5, dw, dh);
    }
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

  return { drawEnemy, drawDebris, drawBossPortrait, drawBestiaryPreview, getSpritePath };
})();
