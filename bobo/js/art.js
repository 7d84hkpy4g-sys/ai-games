// Unified High-Craft 2D Storybook Renderer using approved transparent character & monster sprites
// Offline file:// safe (pure Image drawImage, zero getImageData).

window.ART = (() => {
  const INK = '#24192c';
  const W = 960, H = 640;

  // Preload ALL 29 hand-painted storybook assets (12 sprites + 2 BGs + 5 props/platforms + 10 items/relics)
  const SPRITE_LIST = [
    'ds_walk_0', 'ds_walk_1', 'ds_walk_2',
    'ds_idle_0', 'ds_idle_1', 'ds_jump_up', 'ds_jump_fall',
    'ds_spit_0', 'ds_spit_1', 'ds_hurt', 'ds_victory',
    'slime', 'newt', 'hopper', 'boss_kettle',
    'jelly', 'crab', 'ghost', 'shroom', 'boss_whale'
  ];
  const SPRITES = {};
  for (const name of SPRITE_LIST) {
    const img = new Image();
    img.src = `assets/sprites/${name}.png?v=19`;
    SPRITES[name] = img;
  }

  const ASSET_PATHS = {
    bg_w1: 'assets/bg/world1_orchard.jpg?v=15',
    bg_w2: 'assets/bg/world2_ruins.jpg?v=15',
    plat_w1: 'assets/props/plat_w1.png?v=15',
    plat_w2: 'assets/props/plat_w2.png?v=15',
    plat_ice: 'assets/props/plat_ice.png?v=15',
    prop_mushroom: 'assets/props/prop_mushroom.png?v=15',
    prop_secret_wall: 'assets/props/prop_secret_wall.png?v=15',
    item_apple: 'assets/items/item_apple.png?v=15',
    item_cake: 'assets/items/item_cake.png?v=15',
    item_diamond: 'assets/items/item_diamond.png?v=15',
    item_heart: 'assets/items/item_heart.png?v=15',
    item_boots: 'assets/items/item_boots.png?v=15',
    item_candy: 'assets/items/item_candy.png?v=15',
    item_wand: 'assets/items/item_wand.png?v=15',
    relic_chain_zap: 'assets/items/relic_chain_zap.png?v=15',
    relic_bouncy_shot: 'assets/items/relic_bouncy_shot.png?v=15',
    relic_magnet_herd: 'assets/items/relic_magnet_herd.png?v=15'
  };
  for (const [k, src] of Object.entries(ASSET_PATHS)) {
    const img = new Image();
    img.src = src;
    SPRITES[k] = img;
  }

  function readyImg(key) {
    const img = SPRITES[key];
    return (img && img.complete && img.naturalWidth > 0) ? img : null;
  }

  function drawSprite(ctx, name, w, h, offsetY = 0) {
    const img = SPRITES[name];
    if (!img || !img.complete || !img.naturalWidth) return false;
    const aspect = img.naturalWidth / img.naturalHeight;
    let dw = w, dh = h;
    if (dw && !dh) dh = dw / aspect;
    else if (dh && !dw) dw = dh * aspect;
    else {
      // Fit inside box preserving aspect ratio
      const scale = Math.min(w / img.naturalWidth, h / img.naturalHeight);
      dw = img.naturalWidth * scale;
      dh = img.naturalHeight * scale;
    }
    ctx.drawImage(img, -dw / 2, -dh / 2 + offsetY, dw, dh);
    return true;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  // ==================== HAND-PAINTED PAINTERLY BACKGROUNDS (ORI / RAYMAN VALUE SEPARATION) ====================
  function drawBackground(ctx, world, t, stage) {
    const bgImg = readyImg(world === 1 ? 'bg_w1' : 'bg_w2');
    if (bgImg) {
      ctx.save();
      // Subtle living parallax drift + slight atmospheric value wash so foreground characters POP!
      const driftX = Math.sin(t * 0.18) * 10;
      const driftY = Math.cos(t * 0.14) * 5;
      const scale = Math.max((W + 28) / bgImg.naturalWidth, (H + 20) / bgImg.naturalHeight);
      const dw = bgImg.naturalWidth * scale;
      const dh = bgImg.naturalHeight * scale;
      ctx.drawImage(bgImg, (W - dw) / 2 + driftX, (H - dh) / 2 + driftY, dw, dh);

      // Value-separation glaze (soft pastel mist in W1, moody deep-teal glaze in W2, twilight tint in darkMode)
      if (stage.darkMode && world === 1) {
        ctx.fillStyle = 'rgba(20, 26, 54, 0.52)';
        ctx.fillRect(0, 0, W, H);
      } else if (world === 1) {
        const haze = ctx.createLinearGradient(0, 0, 0, H);
        haze.addColorStop(0, 'rgba(255, 250, 232, 0.14)');
        haze.addColorStop(1, 'rgba(235, 245, 215, 0.12)');
        ctx.fillStyle = haze;
        ctx.fillRect(0, 0, W, H);
      } else {
        const glaze = ctx.createLinearGradient(0, 0, 0, H);
        glaze.addColorStop(0, 'rgba(8, 36, 56, 0.16)');
        glaze.addColorStop(1, 'rgba(6, 20, 38, 0.34)');
        ctx.fillStyle = glaze;
        ctx.fillRect(0, 0, W, H);
      }
      ctx.restore();
    } else {
      ctx.fillStyle = world === 1 ? '#b8e8ff' : '#0b2d47';
      ctx.fillRect(0, 0, W, H);
    }

    // Animated atmospheric sandwich layer (between painted BG and gameplay platforms!)
    if (world === 1 && stage.bossType === 'kettle') {
      // Dramatic Boiling Copper-Forge Sunset & Rising Embers for Island 1 Boss Climax!
      ctx.save();
      const forgeWash = ctx.createLinearGradient(0, 0, 0, H);
      forgeWash.addColorStop(0, 'rgba(92, 24, 18, 0.46)');
      forgeWash.addColorStop(0.55, 'rgba(186, 68, 22, 0.34)');
      forgeWash.addColorStop(1, 'rgba(255, 132, 36, 0.42)');
      ctx.fillStyle = forgeWash;
      ctx.fillRect(0, 0, W, H);
      const glow = ctx.createRadialGradient(W * 0.5, H * 0.92, 30, W * 0.5, H * 0.92, 460);
      glow.addColorStop(0, 'rgba(255, 184, 72, 0.38)');
      glow.addColorStop(1, 'rgba(255, 90, 30, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);
      // Drifting hot kettle steam clouds
      for (let s = 0; s < 5; s++) {
        const sx = ((s * 230 + t * 24) % (W + 240)) - 120;
        const sy = 120 + (s % 3) * 145 + Math.sin(t * 0.9 + s) * 18;
        const sg = ctx.createRadialGradient(sx, sy, 10, sx, sy, 110);
        sg.addColorStop(0, 'rgba(255, 232, 198, 0.22)');
        sg.addColorStop(1, 'rgba(255, 210, 165, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath(); ctx.arc(sx, sy, 110, 0, Math.PI * 2); ctx.fill();
      }
      // Rising glowing forge embers
      for (let i = 0; i < 24; i++) {
        const ex = (i * 59 + Math.sin(t * 2.1 + i) * 28 + W) % W;
        const ey = H - ((t * (42 + (i % 5) * 14) + i * 47) % H);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 224, 102, 0.85)' : 'rgba(255, 120, 48, 0.82)';
        ctx.beginPath(); ctx.arc(ex, ey, 1.8 + (i % 3) * 1.1, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    } else if (world === 1) {
      ctx.save();
      ctx.globalAlpha = stage.darkMode ? 0.06 : 0.16;
      ctx.fillStyle = '#fff5cc';
      for (let i = 0; i < 3; i++) {
        const bx = 90 + i * 280 + Math.sin(t * 0.35 + i) * 22;
        ctx.beginPath();
        ctx.moveTo(bx, 0); ctx.lineTo(bx + 110, 0);
        ctx.lineTo(bx - 60, H); ctx.lineTo(bx - 170, H);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Drifting sunlit blossom petals & golden orchard motes
      for (let i = 0; i < 18; i++) {
        const fx = ((i * 67 + t * (16 + (i % 4) * 6)) % (W + 40)) - 20;
        const fy = ((i * 53 + t * (10 + (i % 3) * 4) + Math.sin(t * 1.6 + i) * 24) % (H - 60)) + 30;
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(t * 1.4 + i);
        if (i % 3 === 0 && !stage.darkMode) {
          ctx.fillStyle = 'rgba(255, 210, 224, 0.78)';
          ctx.beginPath();
          ctx.ellipse(0, 0, 4.5, 2.5, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = stage.darkMode ? 'rgba(255, 244, 150, 0.72)' : 'rgba(255, 252, 225, 0.65)';
          ctx.beginPath();
          ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    } else {
      // Shimmering underwater caustic light shafts + bioluminescent plankton & rising bubbles
      ctx.save();
      ctx.globalAlpha = 0.12;
      ctx.fillStyle = '#8efcff';
      for (let i = 0; i < 4; i++) {
        const bx = 110 + i * 225 + Math.sin(t * 0.65 + i) * 26;
        ctx.beginPath();
        ctx.moveTo(bx, 0); ctx.lineTo(bx + 76, 0);
        ctx.lineTo(bx + 135, H); ctx.lineTo(bx + 35, H);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      for (let i = 0; i < 22; i++) {
        const bx = (i * 57 + Math.sin(t * 1.1 + i) * 20 + W) % W;
        const by = H - ((t * (22 + (i % 5) * 8) + i * 49) % H);
        if (i % 3 === 0) {
          ctx.fillStyle = 'rgba(130, 255, 238, 0.55)';
          ctx.beginPath(); ctx.arc(bx, by, 2, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.strokeStyle = 'rgba(185, 255, 250, 0.35)';
          ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.arc(bx, by, 2.4 + (i % 3) * 1.7, 0, Math.PI * 2); ctx.stroke();
        }
      }
    }

    // Sculpted Textured Stone/Timber Arena Frame Walls + Ambient Occlusion Shadow!
    const wallGradL = ctx.createLinearGradient(0, 0, 28, 0);
    const wallGradR = ctx.createLinearGradient(W - 28, 0, W, 0);
    if (world === 1) {
      wallGradL.addColorStop(0, '#4a3126'); wallGradL.addColorStop(0.75, '#6b4938'); wallGradL.addColorStop(1, '#9b7157');
      wallGradR.addColorStop(0, '#9b7157'); wallGradR.addColorStop(0.25, '#6b4938'); wallGradR.addColorStop(1, '#4a3126');
    } else {
      wallGradL.addColorStop(0, '#0f2c3c'); wallGradL.addColorStop(0.75, '#1e4b61'); wallGradL.addColorStop(1, '#438ea3');
      wallGradR.addColorStop(0, '#438ea3'); wallGradR.addColorStop(0.25, '#1e4b61'); wallGradR.addColorStop(1, '#0f2c3c');
    }
    ctx.fillStyle = wallGradL; ctx.fillRect(0, 0, 28, H);
    ctx.fillStyle = wallGradR; ctx.fillRect(W - 28, 0, 28, H);

    // Inner ambient occlusion shadow cast from arena walls onto playfield
    const aoL = ctx.createLinearGradient(28, 0, 50, 0);
    aoL.addColorStop(0, 'rgba(18, 12, 22, 0.34)'); aoL.addColorStop(1, 'rgba(18, 12, 22, 0)');
    ctx.fillStyle = aoL; ctx.fillRect(28, 28, 22, H - 28);
    const aoR = ctx.createLinearGradient(W - 50, 0, W - 28, 0);
    aoR.addColorStop(0, 'rgba(18, 12, 22, 0)'); aoR.addColorStop(1, 'rgba(18, 12, 22, 0.34)');
    ctx.fillStyle = aoR; ctx.fillRect(W - 50, 28, 22, H - 28);
    const aoT = ctx.createLinearGradient(0, 28, 0, 48);
    aoT.addColorStop(0, 'rgba(18, 12, 22, 0.34)'); aoT.addColorStop(1, 'rgba(18, 12, 22, 0)');
    ctx.fillStyle = aoT; ctx.fillRect(28, 28, W - 56, 20);

    // Stone masonry joints & brass corner rivets
    for (const wx of [0, W - 28]) {
      ctx.strokeStyle = 'rgba(0,0,0,0.28)';
      ctx.lineWidth = 2;
      for (let by = 32; by < H; by += 36) {
        ctx.beginPath(); ctx.moveTo(wx, by); ctx.lineTo(wx + 28, by); ctx.stroke();
      }
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      const edgeX = wx === 0 ? 28 : W - 28;
      ctx.beginPath(); ctx.moveTo(edgeX, 0); ctx.lineTo(edgeX, H); ctx.stroke();
    }
    const ceilGrad = ctx.createLinearGradient(0, 0, 0, 28);
    if (world === 1) { ceilGrad.addColorStop(0, '#4a3126'); ceilGrad.addColorStop(0.75, '#6b4938'); ceilGrad.addColorStop(1, '#9b7157'); }
    else { ceilGrad.addColorStop(0, '#0f2c3c'); ceilGrad.addColorStop(0.75, '#1e4b61'); ceilGrad.addColorStop(1, '#438ea3'); }
    ctx.fillStyle = ceilGrad;
    ctx.fillRect(0, 0, W, 28);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(28, 28); ctx.lineTo(W - 28, 28); ctx.stroke();
  }

  // ==================== WIND / CURRENT ZONES ====================
  function drawWind(ctx, w, world, t, windSign) {
    const vx = w.vx * windSign;
    const vy = w.vy * (Math.abs(w.vx) > 5 ? 1 : windSign);
    ctx.save();
    roundRect(ctx, w.x, w.y, w.w, w.h, 14);
    ctx.fillStyle = world === 1 ? 'rgba(255, 255, 240, 0.16)' : 'rgba(110, 255, 240, 0.15)';
    ctx.fill();

    ctx.strokeStyle = world === 1 ? 'rgba(56, 158, 120, 0.58)' : 'rgba(128, 255, 242, 0.58)';
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    const isVert = Math.abs(vy) >= Math.abs(vx);
    const count = isVert ? Math.max(3, Math.floor(w.w / 28)) : Math.max(3, Math.floor(w.h / 28));
    for (let i = 0; i < count; i++) {
      if (isVert) {
        const lx = w.x + (i + 0.5) * (w.w / count);
        const dir = vy < 0 ? -1 : 1;
        const prog = ((t * 1.4 + i * 0.37) % 1);
        const ly = dir < 0 ? w.y + w.h - prog * w.h : w.y + prog * w.h;
        ctx.beginPath();
        ctx.moveTo(lx + Math.sin(t * 4 + i) * 4, ly);
        ctx.lineTo(lx - Math.sin(t * 4 + i) * 4, ly + dir * 28);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(lx - 5, ly + dir * 21);
        ctx.lineTo(lx, ly + dir * 28);
        ctx.lineTo(lx + 5, ly + dir * 21);
        ctx.stroke();
      } else {
        const ly = w.y + (i + 0.5) * (w.h / count);
        const dir = vx >= 0 ? 1 : -1;
        const prog = ((t * 1.3 + i * 0.31) % 1);
        const lx = dir > 0 ? w.x + prog * w.w : w.x + w.w - prog * w.w;
        ctx.beginPath();
        ctx.moveTo(lx, ly + Math.sin(t * 5 + i) * 3);
        ctx.lineTo(lx + dir * 38, ly - Math.sin(t * 5 + i) * 3);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(lx + dir * 32, ly - 5);
        ctx.lineTo(lx + dir * 39, ly);
        ctx.lineTo(lx + dir * 32, ly + 5);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // ==================== HAND-PAINTED 3-SLICE PLATFORMS & PROPS ====================
  function drawNineBeam(ctx, img, x, y, w, h, topOverhang) {
    const iw = img.naturalWidth, ih = img.naturalHeight;
    const drawY = y - topOverhang;
    const drawH = h + topOverhang + 4;
    const capFrac = 0.22;
    const capSrcW = iw * capFrac;
    const midSrcW = iw * (1 - capFrac * 2);
    const scale = drawH / ih;
    const capDstW = Math.min(w * 0.34, capSrcW * scale);
    const midTileW = Math.max(28, midSrcW * scale);

    // Left endcap
    ctx.drawImage(img, 0, 0, capSrcW, ih, x - 3, drawY, capDstW + 3, drawH);
    // Right endcap
    ctx.drawImage(img, iw - capSrcW, 0, capSrcW, ih, x + w - capDstW, drawY, capDstW + 3, drawH);
    // Tiled middle masonry (unstretched!)
    const midStart = x + capDstW - 1;
    const midSpan = Math.max(0, w - capDstW * 2 + 2);
    if (midSpan > 0) {
      const segs = Math.max(1, Math.round(midSpan / midTileW));
      const sw = midSpan / segs;
      for (let i = 0; i < segs; i++) {
        ctx.drawImage(img, capSrcW, 0, midSrcW, ih, midStart + i * sw - 0.5, drawY, sw + 1, drawH);
      }
    }
  }

  function drawPlatform(ctx, p, world, t) {
    if (p.broken) return;
    ctx.save();
    if (p.shake > 0) ctx.translate(Math.sin(t * 60) * 3, 0);

    // Moving "Ancient Tea-Tray" brass guide rail with end-cap stoppers!
    if (p.moveX || p.moveY) {
      ctx.save();
      const railCol = world === 1 ? 'rgba(128, 78, 30, 0.62)' : 'rgba(92, 232, 245, 0.48)';
      ctx.strokeStyle = railCol;
      ctx.lineWidth = 5;
      ctx.setLineDash([8, 6]);
      let x1, y1, x2, y2;
      if (p.moveX) {
        y1 = y2 = p.baseY + p.h / 2;
        x1 = p.baseX - Math.abs(p.moveX) + p.w / 2;
        x2 = p.baseX + Math.abs(p.moveX) + p.w / 2;
      } else {
        x1 = x2 = p.baseX + p.w / 2;
        y1 = p.baseY - Math.abs(p.moveY) + p.h / 2;
        y2 = p.baseY + Math.abs(p.moveY) + p.h / 2;
      }
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.setLineDash([]);
      for (const [ex, ey] of [[x1, y1], [x2, y2]]) {
        ctx.fillStyle = world === 1 ? '#e6b85c' : '#8ef7ff';
        ctx.strokeStyle = 'rgba(43, 26, 20, 0.72)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(ex, ey, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    }

    const isFloor = p.type === 'floor';
    // Soft grounded drop shadow beneath floating beams
    if (!isFloor) {
      ctx.fillStyle = 'rgba(20, 14, 28, 0.26)';
      roundRect(ctx, p.x + 6, p.y + p.h - 2, p.w - 12, 10, 6);
      ctx.fill();
    }

    const key = p.type === 'ice' ? 'plat_ice' : (world === 1 ? 'plat_w1' : 'plat_w2');
    const img = readyImg(key);
    if (img) {
      const overhang = p.type === 'ice' ? 4 : (isFloor ? 12 : 13);
      const beamH = isFloor ? Math.max(p.h, 38) : Math.max(p.h, 28);
      drawNineBeam(ctx, img, p.x, p.y, p.w, beamH, overhang);

      if (p.type === 'ice' && p.cracks > 0) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.4;
        for (let c = 0; c < p.cracks; c++) {
          const cx = p.x + p.w * (0.28 + c * 0.28);
          ctx.beginPath();
          ctx.moveTo(cx, p.y + 1);
          ctx.lineTo(cx - 8, p.y + p.h * 0.55);
          ctx.lineTo(cx + 7, p.y + p.h + 2);
          ctx.stroke();
        }
      }
    } else {
      roundRect(ctx, p.x, p.y, p.w, p.h, 8);
      ctx.fillStyle = p.type === 'ice' ? '#7ae4ff' : (world === 1 ? '#8b5e3c' : '#265c73');
      ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    }

    // Hammered-Brass Tea-Tray cradle, upturned handles & motion glints on moving platforms!
    if (p.moveX || p.moveY) {
      ctx.save();
      const brassG = ctx.createLinearGradient(p.x, p.y + p.h - 6, p.x, p.y + p.h + 6);
      if (world === 1) {
        brassG.addColorStop(0, '#ffe49e'); brassG.addColorStop(0.5, '#d69734'); brassG.addColorStop(1, '#7d4d18');
      } else {
        brassG.addColorStop(0, '#c8ffff'); brassG.addColorStop(0.5, '#46b5cc'); brassG.addColorStop(1, '#1a5a6e');
      }
      ctx.fillStyle = brassG;
      ctx.strokeStyle = 'rgba(43, 26, 20, 0.78)'; ctx.lineWidth = 2;
      roundRect(ctx, p.x - 4, p.y + p.h - 5, p.w + 8, 9, 4);
      ctx.fill(); ctx.stroke();
      // Left & right tea-tray handles
      for (const sx of [p.x - 7, p.x + p.w + 7]) {
        ctx.beginPath(); ctx.arc(sx, p.y + p.h - 3, 5.5, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
      }
      // Subtle animated glow chevron indicating glide direction
      ctx.fillStyle = 'rgba(255, 252, 224, 0.88)';
      ctx.font = '900 10px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(p.moveX ? '◄  ◆  ►' : '▲  ◆  ▼', p.x + p.w / 2, p.y + p.h + 3);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawSecretWall(ctx, s, t) {
    if (s.broken) return;
    ctx.save();
    const pulse = 0.55 + Math.sin(t * 5) * 0.4;
    const img = readyImg('prop_secret_wall');
    if (img) {
      ctx.shadowColor = `rgba(255, 214, 80, ${pulse})`;
      ctx.shadowBlur = 14;
      ctx.drawImage(img, s.x - 6, s.y - 4, s.w + 12, s.h + 8);
    } else {
      roundRect(ctx, s.x, s.y, s.w, s.h, 6);
      ctx.fillStyle = '#8b6a58'; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    }
    ctx.restore();
  }

  function drawMushroom(ctx, m) {
    const sq = m.bounceAnim > 0 ? Math.sin(m.bounceAnim * Math.PI * 3) * 0.28 : 0;
    ctx.save();
    ctx.translate(m.x, m.y);
    // Soft ground contact shadow
    ctx.fillStyle = 'rgba(20, 14, 28, 0.28)';
    ctx.beginPath(); ctx.ellipse(0, 1, 24, 6, 0, 0, Math.PI * 2); ctx.fill();

    ctx.scale(1 + sq, 1 - sq);
    const img = readyImg('prop_mushroom');
    if (img) {
      ctx.drawImage(img, -28, -50, 56, 54);
    } else {
      ctx.fillStyle = '#ff5c77';
      ctx.beginPath(); ctx.arc(0, -18, 22, Math.PI, 0); ctx.fill();
    }
    ctx.restore();
  }

  // ==================== HERO: DEEPSEEK (11-Frame Hand-Painted True Animation — ZERO Photo-Rocking!) ====================
  const WALK_CYCLE = ['ds_walk_0', 'ds_walk_1', 'ds_walk_2', 'ds_walk_1'];

  function drawPlayer(ctx, p, t, mode) {
    ctx.save();
    if (p.invuln > 0 && p.hurtAnim <= 0 && Math.floor(t * 16) % 2 === 0) ctx.globalAlpha = 0.5;
    ctx.translate(p.x, p.y);

    // Soft ground shadow anchored cleanly beneath shoes
    ctx.fillStyle = 'rgba(20, 15, 35, 0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 19, 17, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Active Buff Aura Rings (Turbo Boots / Star Shroom)
    if (p.shroomTimer > 0) {
      ctx.strokeStyle = `hsl(${(t * 260) % 360}, 92%, 68%)`;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, -10, 34, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.bootsTimer > 0) {
      ctx.strokeStyle = 'rgba(255, 224, 102, 0.72)';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(0, -10, 32, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Hold-to-Charge Mega Rainbow Bubble Indicator around DeepSeek!
    if (p.spitCharge > 0.14) {
      const frac = Math.min(1, p.spitCharge / 0.48);
      const ready = frac >= 1;
      ctx.save();
      ctx.translate(p.dir * 20, -14);
      ctx.strokeStyle = ready ? `hsl(${(t * 320) % 360}, 95%, 68%)` : 'rgba(255, 232, 130, 0.8)';
      ctx.lineWidth = ready ? 3.8 : 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, 12 + frac * 10 + (ready ? Math.sin(t * 28) * 2.5 : 0), -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
      ctx.stroke();
      if (ready) {
        ctx.fillStyle = 'rgba(255, 248, 196, 0.35)';
        ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // True frame-by-frame animation selector (NO artificial walkTilt or static rocking!)
    let spriteName = 'ds_idle_0';
    if (p.hurtAnim > 0) {
      spriteName = 'ds_hurt';
    } else if (p.spitCharge > 0.16 && p.spitAnim <= 0) {
      spriteName = 'ds_spit_0';
    } else if (p.spitAnim > 0.16) {
      spriteName = 'ds_spit_0';
    } else if (p.spitAnim > 0) {
      spriteName = 'ds_spit_1';
    } else if (!p.onGround) {
      spriteName = p.vy < -35 ? 'ds_jump_up' : 'ds_jump_fall';
    } else if (Math.abs(p.vx) > 22) {
      spriteName = WALK_CYCLE[Math.floor(p.walkPhase || 0) % WALK_CYCLE.length];
    } else if (mode === 'clear_wait') {
      spriteName = 'ds_victory';
    } else {
      spriteName = (Math.floor(t * 2.2) % 2 === 0) ? 'ds_idle_0' : 'ds_idle_1';
    }

    // Foot-anchored subtle squash/stretch ONLY on jump/landing impact (feet stay planted at y = +18!)
    ctx.translate(0, 18);
    ctx.scale(p.dir * p.sx, p.sy);
    const img = readyImg(spriteName);
    if (img) {
      // Every ds_* sprite is uniform 260x260 with feet baseline at y = 250/260
      const sz = 84;
      ctx.drawImage(img, -sz / 2, -sz + 4, sz, sz);
    } else {
      ctx.fillStyle = '#4e8cff';
      ctx.beginPath();
      ctx.arc(0, -24, 18, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // ==================== MONSTERS (Approved Sprites + Animated States!) ====================
  function drawEnemy(ctx, e, t, inBubble = false) {
    ctx.save();
    if (!inBubble) ctx.translate(e.x, e.y);

    const dir = e.dir || 1;
    const shakeX = inBubble ? Math.sin(t * 24 + e.id) * 1.8 : (e.stun > 0 ? Math.sin(t * 32) * 2.5 : 0);
    const bounce = inBubble ? Math.sin(t * 14 + e.id) * 2 : Math.abs(Math.sin(t * 8 + e.id)) * 3.5;

    if (!inBubble && e.type !== 'jelly') {
      ctx.fillStyle = 'rgba(20, 15, 35, 0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 17, 17, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.translate(shakeX, -bounce);

    if (e.enraged) {
      ctx.shadowColor = '#ff2a48';
      ctx.shadowBlur = 16;
    }

    const szMap = {
      slime:  [48, 48, -6],
      newt:   [62, 46, -4],
      hopper: [52, 52, -7],
      jelly:  [50, 56, -4],
      crab:   [56, 48, -5]
    };
    const [sw, sh, oy] = szMap[e.type] || [50, 50, -5];
    const scaleFactor = inBubble ? 0.78 : 1;

    ctx.save();
    ctx.scale(dir * scaleFactor, scaleFactor);
    if (e.enraged) ctx.filter = 'saturate(1.7) hue-rotate(-25deg) brightness(1.08)';
    if (!drawSprite(ctx, e.type, sw, sh, oy)) {
      ctx.fillStyle = '#7ae868';
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Gameplay telegraphs & state badges
    if (!inBubble) {
      if (e.type === 'newt' && e.shootTelegraph > 0) {
        ctx.fillStyle = '#fff188';
        ctx.strokeStyle = '#ff6b2b';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(dir * 26, -4, 6 + Math.sin(t * 32) * 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      if (e.type === 'crab' && e.chargeWarn > 0) {
        ctx.fillStyle = '#ffeb55';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4;
        ctx.font = '900 22px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeText('!', 0, -28);
        ctx.fillText('!', 0, -28);
      }
      if (e.stun > 0) {
        // Orbiting dizzy stars when crab hits wall!
        ctx.fillStyle = '#ffe566';
        for (let i = 0; i < 3; i++) {
          const a = t * 8 + i * 2.1;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * 18, -26 + Math.sin(a) * 5, 3.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (e.enraged) {
        // Angry rising steam puffs
        ctx.fillStyle = 'rgba(255, 110, 120, 0.78)';
        const sy = -28 - ((t * 28 + e.id * 7) % 14);
        ctx.beginPath();
        ctx.arc(-8, sy, 4, 0, Math.PI * 2);
        ctx.arc(8, sy - 4, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Panic sweat drop inside bubble
      ctx.fillStyle = '#a8f8ff';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(14, -12 + Math.sin(t * 14) * 2, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  // ==================== BUBBLES ====================
  function drawBubble(ctx, b, t) {
    ctx.save();
    ctx.translate(b.x, b.y);
    const wobX = 1 + Math.sin(t * 8 + b.id) * 0.055;
    const wobY = 1 - Math.sin(t * 8 + b.id) * 0.055;
    ctx.scale(wobX, wobY);

    const r = b.r;
    const urgent = b.kind === 'trapped' && b.life < 2.2;
    const flashRed = urgent && Math.floor(t * 12) % 2 === 0;

    if (b.kind === 'flood_orb') {
      // Painterly Glass-Shell Elemental Flood Bubble with swirling water core inside!
      ctx.save();
      ctx.shadowColor = 'rgba(72, 219, 251, 0.62)';
      ctx.shadowBlur = 16;
      const halo = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.15);
      halo.addColorStop(0, 'rgba(210, 255, 255, 0.72)');
      halo.addColorStop(0.65, 'rgba(56, 205, 255, 0.36)');
      halo.addColorStop(1, 'rgba(18, 128, 210, 0.72)');
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;

      // Swirling watercolor ocean crest inside bubble
      ctx.save();
      ctx.rotate(t * 2.4);
      ctx.strokeStyle = 'rgba(230, 255, 255, 0.88)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 0, r * 0.56, 0.2, 2.35); ctx.stroke();
      ctx.strokeStyle = 'rgba(110, 232, 255, 0.85)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.36, Math.PI + 0.3, Math.PI + 2.4); ctx.stroke();
      ctx.restore();

      // Iridescent soap-bubble glass rim & crescent specular highlight
      ctx.strokeStyle = 'rgba(216, 255, 255, 0.9)'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.beginPath(); ctx.ellipse(-r * 0.35, -r * 0.35, r * 0.26, r * 0.13, -0.7, 0, Math.PI * 2); ctx.fill();

      // Soft parchment pill label
      ctx.fillStyle = 'rgba(14, 58, 86, 0.82)';
      roundRect(ctx, -23, -r - 20, 46, 15, 7); ctx.fill();
      ctx.font = '800 9.5px "PingFang TC", system-ui'; ctx.textAlign = 'center';
      ctx.fillStyle = '#c8ffff'; ctx.fillText('洪水泡', 0, -r - 9);
      ctx.restore();
      ctx.restore(); return;
    } else if (b.kind === 'bolt_orb') {
      // Painterly Glass-Shell Elemental Lightning Bubble with golden electric core!
      ctx.save();
      ctx.shadowColor = 'rgba(255, 212, 59, 0.68)';
      ctx.shadowBlur = 16;
      const halo = ctx.createRadialGradient(0, 0, r * 0.18, 0, 0, r * 1.15);
      halo.addColorStop(0, 'rgba(255, 253, 224, 0.82)');
      halo.addColorStop(0.6, 'rgba(255, 206, 68, 0.38)');
      halo.addColorStop(1, 'rgba(232, 118, 22, 0.72)');
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;

      // Glowing crackling golden spark inside bubble
      ctx.fillStyle = '#fffdf0';
      ctx.shadowColor = '#ffe066'; ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(3, -12); ctx.lineTo(-7, 1); ctx.lineTo(0, 1); ctx.lineTo(-3, 12); ctx.lineTo(8, -1); ctx.lineTo(1, -1);
      ctx.closePath(); ctx.fill();
      ctx.shadowBlur = 0;

      // Iridescent soap-bubble glass rim & crescent specular highlight
      ctx.strokeStyle = 'rgba(255, 245, 190, 0.92)'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.beginPath(); ctx.ellipse(-r * 0.35, -r * 0.35, r * 0.26, r * 0.13, -0.7, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = 'rgba(84, 42, 14, 0.84)';
      roundRect(ctx, -23, -r - 20, 46, 15, 7); ctx.fill();
      ctx.font = '800 9.5px "PingFang TC", system-ui'; ctx.textAlign = 'center';
      ctx.fillStyle = '#fff0a6'; ctx.fillText('雷電泡', 0, -r - 9);
      ctx.restore();
      ctx.restore(); return;
    } else if (b.kind === 'trapped' && b.enemy) {
      drawEnemy(ctx, b.enemy, t, true);
    } else if (b.kind === 'fire') {
      const fg = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 0.72);
      fg.addColorStop(0, '#fff9b0');
      fg.addColorStop(0.55, '#ff8e2b');
      fg.addColorStop(1, '#e63946');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.65, 0, Math.PI * 2);
      ctx.fill();
    } else if (b.kind === 'water') {
      const wg = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 0.72);
      wg.addColorStop(0, '#e3ffff');
      wg.addColorStop(0.6, '#36d1ff');
      wg.addColorStop(1, '#1868c4');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.66, 0, Math.PI * 2);
      ctx.fill();
    }

    const bg = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r);
    if (flashRed) {
      bg.addColorStop(0, 'rgba(255, 220, 220, 0.74)');
      bg.addColorStop(0.65, 'rgba(255, 72, 92, 0.52)');
      bg.addColorStop(1, 'rgba(220, 20, 50, 0.74)');
    } else if (b.kind === 'fire') {
      bg.addColorStop(0, 'rgba(255, 250, 200, 0.55)');
      bg.addColorStop(0.7, 'rgba(255, 145, 50, 0.32)');
      bg.addColorStop(1, 'rgba(255, 80, 60, 0.72)');
    } else if (b.kind === 'water') {
      bg.addColorStop(0, 'rgba(235, 255, 255, 0.62)');
      bg.addColorStop(0.7, 'rgba(90, 220, 255, 0.32)');
      bg.addColorStop(1, 'rgba(65, 175, 255, 0.76)');
    } else {
      bg.addColorStop(0, 'rgba(255, 255, 255, 0.68)');
      bg.addColorStop(0.65, 'rgba(116, 245, 234, 0.28)');
      bg.addColorStop(1, 'rgba(104, 198, 255, 0.72)');
    }

    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Iridescent soap-bubble rim with subtle rainbow shimmer!
    ctx.strokeStyle = flashRed ? '#ff2945' : b.kind === 'fire' ? '#ffb703' : '#e6ffff';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    if (!flashRed && b.kind !== 'fire') {
      ctx.save();
      ctx.strokeStyle = `hsla(${(t * (b.mega ? 220 : 70) + b.id * 45) % 360}, 95%, 74%, ${b.mega ? 0.9 : 0.62})`;
      ctx.lineWidth = b.mega ? 4.2 : 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, r - 2.2, 0.35, 1.85);
      ctx.stroke();
      ctx.strokeStyle = `hsla(${(t * (b.mega ? 220 : 70) + b.id * 45 + 160) % 360}, 95%, 78%, ${b.mega ? 0.85 : 0.52})`;
      ctx.beginPath();
      ctx.arc(0, 0, r - 2.2, Math.PI + 0.4, Math.PI + 1.9);
      ctx.stroke();
      ctx.restore();
    }

    ctx.strokeStyle = 'rgba(36, 25, 44, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, r + 1.2, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.34, -r * 0.34, r * 0.25, r * 0.13, -0.7, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // ==================== BOSSES (Approved High-Res Sprites + Live FX!) ====================
  function drawBoss(ctx, boss, t) {
    ctx.save();
    ctx.translate(boss.x, boss.y);

    const dir = boss.dir || -1;
    const enraged = boss.hp <= boss.maxHp * 0.45;
    const breath = Math.sin(t * (enraged ? 9 : 4.5)) * 4;
    const rattle = enraged ? Math.sin(t * 36) * 3 : 0;

    if (boss.type === 'kettle') {
      // Slam landing target indicator when leaping!
      if (boss.slamming) {
        ctx.save();
        ctx.translate(boss.slamTargetX - boss.x, 604 - boss.y);
        ctx.fillStyle = `rgba(255, 77, 46, ${0.28 + Math.sin(t * 28) * 0.14})`;
        ctx.strokeStyle = '#ff922b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, -4, 62, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      // Ground shadow
      ctx.fillStyle = 'rgba(20, 15, 35, 0.26)';
      ctx.beginPath();
      ctx.ellipse(0, 56, 56, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(rattle, breath);

      // Animated steam puffs from spout & crown lid!
      if (enraged || boss.telegraph > 0) {
        ctx.fillStyle = enraged ? 'rgba(255, 220, 210, 0.85)' : 'rgba(255, 255, 255, 0.78)';
        for (let i = 0; i < 3; i++) {
          const prog = ((t * 2.2 + i * 0.33) % 1);
          ctx.beginPath();
          ctx.arc(dir * (62 + prog * 28), -22 - prog * 34, 8 + prog * 9, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.save();
      ctx.scale(dir, 1);
      if (boss.hurtFlash > 0) ctx.filter = 'brightness(1.9)';
      else if (enraged) ctx.filter = 'saturate(1.55) hue-rotate(-14deg)';
      if (enraged) {
        ctx.shadowColor = '#ff3d4e';
        ctx.shadowBlur = 22;
      }
      drawSprite(ctx, 'boss_kettle', 152, 166, -18);
      ctx.restore();
    } else {
      // Plug-Whale Baron!
      // Dive target crosshair when locking on!
      if (boss.diveWarn > 0) {
        ctx.save();
        const tx = boss.diveTx - boss.x, ty = boss.diveTy - boss.y;
        ctx.strokeStyle = 'rgba(255, 224, 102, 0.75)';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.translate(tx, ty);
        ctx.rotate(t * 5);
        ctx.strokeStyle = '#ff5964';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, 26 + Math.sin(t * 26) * 4, 0, Math.PI * 2);
        ctx.moveTo(-34, 0); ctx.lineTo(-14, 0);
        ctx.moveTo(14, 0); ctx.lineTo(34, 0);
        ctx.moveTo(0, -34); ctx.lineTo(0, -14);
        ctx.moveTo(0, 14); ctx.lineTo(0, 34);
        ctx.stroke();
        ctx.restore();
      }
      ctx.translate(rattle * 0.6, breath * 1.4);

      // Suction wind rings in front of mouth when inhaling!
      if (boss.sucking > 0) {
        ctx.strokeStyle = 'rgba(155, 255, 250, 0.82)';
        ctx.lineWidth = 3.5;
        for (let i = 0; i < 3; i++) {
          const sr = 28 + ((1 - ((t * 2.2 + i * 0.33) % 1)) * 105);
          ctx.beginPath();
          ctx.arc(dir * (68 + sr), 6, 16 + sr * 0.17, dir > 0 ? Math.PI * 0.65 : -Math.PI * 0.35, dir > 0 ? Math.PI * 1.35 : Math.PI * 0.35);
          ctx.stroke();
        }
      }

      ctx.save();
      ctx.scale(dir, 1);
      if (boss.hurtFlash > 0) ctx.filter = 'brightness(1.9)';
      else if (enraged) ctx.filter = 'saturate(1.5) hue-rotate(30deg)';
      if (enraged) {
        ctx.shadowColor = '#ff4d88';
        ctx.shadowBlur = 24;
      }
      drawSprite(ctx, 'boss_whale', 208, 174, 4);
      ctx.restore();

      // Stunned orbiting stars after inhaling a bomb bubble!
      if (boss.stunTimer > 0) {
        ctx.fillStyle = '#ffe566';
        for (let i = 0; i < 4; i++) {
          const a = t * 9 + i * (Math.PI / 2);
          ctx.beginPath();
          ctx.arc(Math.cos(a) * 34, -68 + Math.sin(a) * 9, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  // ==================== BOSS HAZARDS (SHOCKWAVE / STEAM BEAM / TIDAL WAVE / METEOR WARN) ====================
  function drawHazard(ctx, hz, t) {
    ctx.save();
    if (hz.kind === 'meteor_warn') {
      const pulse = 0.55 + Math.sin(t * 32) * 0.35;
      ctx.fillStyle = `rgba(255, 77, 90, ${pulse * 0.25})`;
      ctx.fillRect(hz.x - 16, 28, 32, 576);
      ctx.fillStyle = '#ff4d6d';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(hz.x, 76);
      ctx.lineTo(hz.x - 16, 46);
      ctx.lineTo(hz.x + 16, 46);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = '900 15px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('!', hz.x, 65);
    } else if (hz.kind === 'steam_beam') {
      const bx = hz.dir > 0 ? hz.x : 28;
      const bw = hz.dir > 0 ? (W - 28 - hz.x) : (hz.x - 28);
      if (hz.warn > 0) {
        const pulse = 0.35 + Math.sin(t * 34) * 0.2;
        ctx.fillStyle = `rgba(255, 169, 64, ${pulse})`;
        ctx.fillRect(bx, hz.y - hz.h / 2, bw, hz.h);
        ctx.strokeStyle = '#ff595e';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([12, 8]);
        ctx.strokeRect(bx, hz.y - hz.h / 2, bw, hz.h);
      } else {
        const g = ctx.createLinearGradient(0, hz.y - hz.h / 2, 0, hz.y + hz.h / 2);
        g.addColorStop(0, 'rgba(255, 120, 40, 0.85)');
        g.addColorStop(0.5, 'rgba(255, 250, 224, 0.96)');
        g.addColorStop(1, 'rgba(255, 120, 40, 0.85)');
        ctx.fillStyle = g;
        ctx.fillRect(bx, hz.y - hz.h / 2, bw, hz.h);
        ctx.strokeStyle = '#ff4d4f';
        ctx.lineWidth = 3;
        ctx.strokeRect(bx, hz.y - hz.h / 2, bw, hz.h);
      }
    } else if (hz.kind === 'shockwave') {
      ctx.translate(hz.x, hz.y);
      const dir = hz.vx >= 0 ? 1 : -1;
      ctx.scale(dir, 1);
      // Multi-layered painterly flame surge with glowing ember trail!
      ctx.shadowColor = 'rgba(255, 110, 20, 0.75)';
      ctx.shadowBlur = 14;
      const g = ctx.createLinearGradient(0, -hz.h, 0, 0);
      g.addColorStop(0, '#fff7cc');
      g.addColorStop(0.45, '#ff8811');
      g.addColorStop(1, '#c1121f');
      ctx.fillStyle = g;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-34, 0);
      ctx.quadraticCurveTo(-18, -hz.h * 0.75, -2, -hz.h * 0.55);
      ctx.quadraticCurveTo(4, -hz.h * 1.18, 24, -hz.h * 0.72);
      ctx.quadraticCurveTo(14, -hz.h * 0.32, 32, 0);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Inner hot gold tongue
      ctx.fillStyle = 'rgba(255, 248, 190, 0.85)';
      ctx.beginPath();
      ctx.moveTo(-14, -2);
      ctx.quadraticCurveTo(4, -hz.h * 0.72, 16, -hz.h * 0.44);
      ctx.quadraticCurveTo(8, -hz.h * 0.18, 18, -2);
      ctx.closePath();
      ctx.fill();
    } else if (hz.kind === 'tidal_wave') {
      if (hz.warn > 0) {
        const edgeX = hz.side < 0 ? 28 : W - 28 - 44;
        const pulse = 0.45 + Math.sin(t * 28) * 0.3;
        ctx.fillStyle = `rgba(56, 209, 255, ${pulse})`;
        ctx.fillRect(edgeX, hz.y - hz.h, 44, hz.h);
        ctx.strokeStyle = '#e0ffff';
        ctx.lineWidth = 3;
        ctx.strokeRect(edgeX, hz.y - hz.h, 44, hz.h);
      } else {
        ctx.translate(hz.x, hz.y);
        const dir = hz.vx >= 0 ? 1 : -1;
        ctx.scale(dir, 1);
        ctx.shadowColor = 'rgba(72, 224, 255, 0.6)';
        ctx.shadowBlur = 16;
        // Back translucent teal swell
        const bgG = ctx.createLinearGradient(0, -hz.h, 0, 0);
        bgG.addColorStop(0, 'rgba(130, 245, 255, 0.92)');
        bgG.addColorStop(0.5, 'rgba(24, 152, 210, 0.92)');
        bgG.addColorStop(1, 'rgba(10, 56, 102, 0.95)');
        ctx.fillStyle = bgG;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(-56, 0);
        ctx.bezierCurveTo(-40, -hz.h * 0.65, -24, -hz.h * 1.06, 14, -hz.h * 1.04);
        ctx.bezierCurveTo(48, -hz.h * 1.02, 52, -hz.h * 0.56, 26, -hz.h * 0.48);
        ctx.bezierCurveTo(10, -hz.h * 0.44, 16, -hz.h * 0.24, 48, 0);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // Swirling inner water curl lines (Japanese storybook wave style!)
        ctx.strokeStyle = 'rgba(220, 255, 255, 0.62)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-36, -12);
        ctx.quadraticCurveTo(-8, -hz.h * 0.72, 24, -hz.h * 0.78);
        ctx.moveTo(-18, -6);
        ctx.quadraticCurveTo(2, -hz.h * 0.5, 22, -hz.h * 0.58);
        ctx.stroke();

        // Painterly foam crest bubbles & spray droplets!
        ctx.fillStyle = 'rgba(242, 255, 255, 0.92)';
        for (const [fx, fy, fr] of [[30, -hz.h*0.74, 10], [16, -hz.h*0.92, 9], [0, -hz.h*0.96, 7], [42, -hz.h*0.6, 5.5], [48, -hz.h*0.86, 3.5], [24, -hz.h*1.08, 3]]) {
          ctx.beginPath();
          ctx.arc(fx + Math.sin(t * 14 + fx) * 1.5, fy + Math.cos(t * 12 + fy) * 1.5, fr, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  // ==================== PROJECTILES (PAINTERLY COMET TAILS & BEVELED SUGAR CUBES) ====================
  function drawProjectile(ctx, pr, t) {
    ctx.save();
    ctx.translate(pr.x, pr.y);
    const ang = Math.atan2(pr.vy || 0, pr.vx || 1);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    if (pr.kind === 'fire') {
      ctx.save();
      ctx.rotate(ang);
      // Blazing painterly comet flame tail!
      const tg = ctx.createLinearGradient(-34, 0, 12, 0);
      tg.addColorStop(0, 'rgba(255, 120, 20, 0)');
      tg.addColorStop(0.55, 'rgba(255, 140, 30, 0.78)');
      tg.addColorStop(1, '#fff6b0');
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.moveTo(10, -11); ctx.quadraticCurveTo(-18, -14 + Math.sin(t * 32) * 4, -36, 0);
      ctx.quadraticCurveTo(-18, 14 - Math.sin(t * 32) * 4, 10, 11);
      ctx.closePath(); ctx.fill();
      ctx.restore();
      const g = ctx.createRadialGradient(-2, -2, 2, 0, 0, 14);
      g.addColorStop(0, '#fffce0'); g.addColorStop(0.5, '#ff922b'); g.addColorStop(1, '#c92a2a');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, 12 + Math.sin(t * 24) * 1.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (pr.kind === 'water') {
      ctx.save();
      ctx.rotate(ang);
      const wg2 = ctx.createLinearGradient(-30, 0, 12, 0);
      wg2.addColorStop(0, 'rgba(92, 238, 255, 0)'); wg2.addColorStop(1, 'rgba(130, 245, 255, 0.72)');
      ctx.fillStyle = wg2;
      ctx.beginPath(); ctx.moveTo(8, -10); ctx.lineTo(-30, 0); ctx.lineTo(8, 10); ctx.closePath(); ctx.fill();
      ctx.restore();
      const g = ctx.createRadialGradient(-3, -3, 2, 0, 0, 14);
      g.addColorStop(0, '#f0ffff'); g.addColorStop(0.55, '#3bc9ff'); g.addColorStop(1, '#145a9e');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.arc(-4, -4, 3.2, 0, Math.PI * 2); ctx.fill();
    } else if (pr.kind === 'sugar') {
      // Sculpted isometric beveled sugar cube with twinkling glaze!
      ctx.rotate(t * 5.5);
      const sg = ctx.createLinearGradient(-11, -11, 11, 11);
      sg.addColorStop(0, '#fffdf5'); sg.addColorStop(0.6, '#f7e9c8'); sg.addColorStop(1, '#d9be8c');
      roundRect(ctx, -11, -11, 22, 22, 5);
      ctx.fillStyle = sg; ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-7, -7); ctx.lineTo(7, -7); ctx.moveTo(-7, -7); ctx.lineTo(-7, 5); ctx.stroke();
    }
    ctx.restore();
  }

  // ==================== TRUE SPINNING PINBALL MONSTER BOWLING ====================
  function drawBowling(ctx, bw, t) {
    ctx.save();
    // Glowing comet speed trail behind bowling projectile!
    const ang = Math.atan2(bw.vy || 0, bw.vx || 1);
    ctx.save();
    ctx.translate(bw.x, bw.y);
    ctx.rotate(ang);
    const col = bw.kind === 'fire' ? 'rgba(255,146,43,0.65)' : bw.kind === 'water' ? 'rgba(72,219,251,0.65)' : 'rgba(255,224,102,0.62)';
    const tg = ctx.createLinearGradient(-56, 0, 14, 0);
    tg.addColorStop(0, 'rgba(255,255,255,0)'); tg.addColorStop(1, col);
    ctx.fillStyle = tg;
    ctx.beginPath(); ctx.moveTo(10, -16); ctx.lineTo(-56, 0); ctx.lineTo(10, 16); ctx.closePath(); ctx.fill();
    ctx.restore();

    ctx.translate(bw.x, bw.y);
    if (bw.kind === 'fire' || bw.kind === 'water') {
      drawProjectile(ctx, { kind: bw.kind, x: 0, y: 0, vx: bw.vx, vy: bw.vy }, t);
    } else {
      // Actual hand-painted dizzy monster sprite spinning like a pinball!
      ctx.rotate(t * 22);
      ctx.shadowColor = '#ffe066';
      ctx.shadowBlur = 14;
      const spName = bw.enemyType || 'slime';
      if (!drawSprite(ctx, spName, 46, 46, 0)) {
        ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill();
      }
      // Dizzy star ring
      ctx.fillStyle = '#fff59d';
      for (let k = 0; k < 3; k++) {
        const a = k * 2.1;
        ctx.beginPath(); ctx.arc(Math.cos(a) * 20, Math.sin(a) * 20, 3.2, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  // ==================== INTERACTIVE BRASS VALVES, PAINTERLY FLOOD WAVES, LIGHTNING BEAMS & STORY CAMEOS ====================
  function drawValve(ctx, v, t) {
    ctx.save();
    ctx.translate(v.x, v.y);
    const active = v.activeTimer > 0;

    // Soft grounded shadow & copper pipe flange anchored to platform
    ctx.fillStyle = 'rgba(22, 14, 10, 0.28)';
    ctx.beginPath(); ctx.ellipse(0, 20, 18, 4.5, 0, 0, Math.PI * 2); ctx.fill();

    const pipeG = ctx.createLinearGradient(-10, 0, 10, 0);
    pipeG.addColorStop(0, '#5a361e'); pipeG.addColorStop(0.45, '#b67c46'); pipeG.addColorStop(1, '#4c2c17');
    ctx.fillStyle = pipeG; ctx.strokeStyle = 'rgba(43, 26, 20, 0.8)'; ctx.lineWidth = 1.8;
    roundRect(ctx, -8, -4, 16, 22, 4); ctx.fill(); ctx.stroke();
    roundRect(ctx, -14, 13, 28, 7, 3); ctx.fill(); ctx.stroke();

    // Live watercolor steam puffs when spinning!
    if (active) {
      for (let i = 0; i < 3; i++) {
        const p = (t * 2.2 + i * 0.33) % 1;
        ctx.fillStyle = `rgba(230, 255, 255, ${(1 - p) * 0.55})`;
        ctx.beginPath();
        ctx.arc(Math.sin(t * 7 + i * 2) * 8, -14 - p * 34, 6 + p * 9, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Hammered-brass spoked valve wheel with metallic shading
    ctx.save();
    ctx.rotate(v.spin);
    if (active) { ctx.shadowColor = 'rgba(116, 249, 255, 0.65)'; ctx.shadowBlur = 12; }
    const rimG = ctx.createLinearGradient(-18, -18, 18, 18);
    if (active) {
      rimG.addColorStop(0, '#fff5b8'); rimG.addColorStop(0.5, '#f2b830'); rimG.addColorStop(1, '#9c6314');
    } else {
      rimG.addColorStop(0, '#f2d084'); rimG.addColorStop(0.5, '#b87a2e'); rimG.addColorStop(1, '#663c12');
    }
    ctx.strokeStyle = rimG; ctx.lineWidth = 4.6;
    ctx.beginPath(); ctx.arc(0, 0, 15.5, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 3.2;
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 14.5, Math.sin(a) * 14.5); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(43, 26, 20, 0.62)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(0, 0, 17.8, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = active ? '#88f9ff' : '#ffe8a8';
    ctx.beginPath(); ctx.arc(0, 0, 5.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();

    if (!active) {
      ctx.fillStyle = 'rgba(48, 28, 16, 0.8)';
      roundRect(ctx, -26, -37, 52, 15, 7); ctx.fill();
      ctx.font = '800 9.5px "PingFang TC", system-ui'; ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe9a8'; ctx.fillText('泡擊啟動', 0, -26);
    }
    ctx.restore();
  }

  function drawFriendlyWave(ctx, fw, t) {
    // Painterly translucent watercolor surge + curling sea-foam spray (zero heavy cartoon outline!)
    ctx.save();
    ctx.translate(fw.x, fw.y);
    ctx.scale(fw.vx >= 0 ? 1 : -1, 1);
    const pulse = Math.sin(t * 14 + fw.x * 0.04) * 3;

    // Trailing mist wake
    const wakeG = ctx.createLinearGradient(-72, 0, 26, 0);
    wakeG.addColorStop(0, 'rgba(72, 219, 251, 0)');
    wakeG.addColorStop(0.55, 'rgba(56, 202, 245, 0.34)');
    wakeG.addColorStop(1, 'rgba(180, 252, 255, 0.55)');
    ctx.fillStyle = wakeG;
    ctx.beginPath();
    ctx.ellipse(-20, 4, 46, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Back translucent deep-aqua swell
    const deepG = ctx.createLinearGradient(0, -46, 0, 18);
    deepG.addColorStop(0, 'rgba(130, 245, 255, 0.72)');
    deepG.addColorStop(0.55, 'rgba(32, 178, 232, 0.76)');
    deepG.addColorStop(1, 'rgba(12, 102, 168, 0.62)');
    ctx.fillStyle = deepG;
    ctx.beginPath();
    ctx.moveTo(-42, 15);
    ctx.bezierCurveTo(-28, -28 + pulse, 4, -50 - pulse, 28, -36);
    ctx.bezierCurveTo(42, -26, 30, -10, 18, -14);
    ctx.bezierCurveTo(10, -16, 16, 4, 32, 15);
    ctx.closePath();
    ctx.fill();

    // Front luminous turquoise inner curl
    const midG = ctx.createLinearGradient(0, -34, 0, 16);
    midG.addColorStop(0, 'rgba(224, 255, 255, 0.88)');
    midG.addColorStop(0.5, 'rgba(90, 232, 255, 0.72)');
    midG.addColorStop(1, 'rgba(24, 148, 210, 0.42)');
    ctx.fillStyle = midG;
    ctx.beginPath();
    ctx.moveTo(-26, 15);
    ctx.bezierCurveTo(-14, -18, 10, -34, 25, -24);
    ctx.bezierCurveTo(32, -18, 22, -6, 12, -8);
    ctx.bezierCurveTo(6, -8, 12, 6, 22, 15);
    ctx.closePath();
    ctx.fill();

    // Frothy painterly white sea-foam crest & flying spray droplets
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-16, -12 + pulse * 0.5);
    ctx.quadraticCurveTo(8, -42 - pulse * 0.5, 28, -32);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    const foams = [[26, -34, 5.5], [16, -38, 4.5], [34, -24, 3.8], [6, -34, 3.2], [-8, -22, 3.0], [36, -12, 2.6]];
    for (const [fx, fy, fr] of foams) {
      ctx.beginPath(); ctx.arc(fx, fy + pulse * 0.4, fr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawLightningBeam(ctx, lb, t) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, lb.life / lb.maxLife);
    ctx.fillStyle = 'rgba(255, 240, 130, 0.35)';
    ctx.fillRect(28, lb.y - 24, W - 56, 48);
    ctx.strokeStyle = '#fffdf0'; ctx.lineWidth = 6;
    ctx.shadowColor = '#ffe066'; ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.moveTo(28, lb.y);
    for (let x = 68; x <= W - 28; x += 48) {
      ctx.lineTo(x, lb.y + Math.sin(x * 0.2 + t * 50) * 14);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawCameo(ctx, state, t) {
    if (!state.stage) return;
    // King Kettle peeking over a painted cloud bank on the upper-right sky in 風車霧嶺 (100% clear of top #bark!)
    if (state.stage.cameo === 'kettle_taunt' && state.cameoTimer > 0) {
      ctx.save();
      const enter = Math.min(1, (3.2 - state.cameoTimer) * 3.5);
      const exit = Math.min(1, state.cameoTimer * 2.5);
      const vis = Math.min(enter, exit);
      ctx.globalAlpha = vis * 0.94;
      const cx = 772, cy = 156 - (1 - vis) * 28 + Math.sin(t * 11) * 4;
      ctx.translate(cx, cy);
      // Warm cloud-bank halo behind Kettle
      const aura = ctx.createRadialGradient(0, -4, 10, 0, -4, 72);
      aura.addColorStop(0, 'rgba(255, 244, 210, 0.55)');
      aura.addColorStop(1, 'rgba(255, 244, 210, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath(); ctx.arc(0, -4, 72, 0, Math.PI * 2); ctx.fill();
      drawSprite(ctx, 'boss_kettle', 108, 114, 0);
      // Soft painterly clouds cradling Kettle's base
      ctx.fillStyle = 'rgba(255, 250, 240, 0.92)';
      const puffs = [[-38, 38, 24], [-10, 44, 28], [20, 42, 26], [44, 36, 20]];
      for (const [px, py, pr] of puffs) {
        ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
    // Plug-Whale mysterious deep-sea shadow swimming across background in 碎冰茶橋!
    if (state.stage.cameo === 'whale_shadow') {
      ctx.save();
      const wx = ((t * 42) % (W + 340)) - 170;
      const wy = 210 + Math.sin(t * 0.9) * 35;
      ctx.globalAlpha = 0.22;
      ctx.filter = 'brightness(0.25) saturate(0.5)';
      ctx.translate(wx, wy);
      drawSprite(ctx, 'boss_whale', 240, 200, 0);
      ctx.restore();
    }
  }

  function drawWorldTransition(ctx, kind, prog, t) {
    ctx.save();
    if (kind === 'flood') {
      // Boiling amber-to-turquoise tea waterfall flooding the orchard + Kettle crown flying away!
      const waterTop = H * (1 - prog * 1.15);
      const wg = ctx.createLinearGradient(0, waterTop, 0, H);
      wg.addColorStop(0, 'rgba(96, 240, 232, 0.90)');
      wg.addColorStop(0.28, 'rgba(26, 148, 168, 0.94)');
      wg.addColorStop(1, 'rgba(8, 42, 68, 0.98)');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let x = 0; x <= W; x += 24) {
        ctx.lineTo(x, waterTop + Math.sin(x * 0.025 + t * 10) * 16);
      }
      ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
      // White foam crest along the rising flood line!
      ctx.strokeStyle = 'rgba(240, 255, 255, 0.9)'; ctx.lineWidth = 7;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 24) {
        const y = waterTop + Math.sin(x * 0.025 + t * 10) * 16;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    } else if (kind === 'drain') {
      // Painted sunlit World 1 orchard emerging as ocean drains down the center whirlpool!
      const bg1 = readyImg('bg_w1');
      if (bg1) {
        ctx.save();
        ctx.beginPath(); ctx.rect(0, 0, W, H * prog); ctx.clip();
        const sc = Math.max(W / bg1.naturalWidth, H / bg1.naturalHeight);
        ctx.drawImage(bg1, (W - bg1.naturalWidth * sc) / 2, (H - bg1.naturalHeight * sc) / 2, bg1.naturalWidth * sc, bg1.naturalHeight * sc);
        ctx.restore();
      }
      // Luminous rainbow arc blooming across the sunlit orchard sky!
      ctx.save();
      ctx.globalAlpha = Math.min(0.82, prog * 1.1);
      const colors = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93'];
      colors.forEach((c, ci) => {
        ctx.strokeStyle = c; ctx.lineWidth = 10;
        ctx.beginPath(); ctx.arc(W / 2, H * 0.82, 300 - ci * 12, Math.PI, 0); ctx.stroke();
      });
      ctx.restore();
      // Spinning golden drain-plug whirlpool sucking remaining ocean down!
      if (prog < 0.92) {
        const wy = H * prog;
        ctx.fillStyle = 'rgba(12, 66, 98, 0.78)';
        ctx.fillRect(0, wy, W, H - wy);
        ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.ellipse(W / 2, wy + 22, 110 * (1 - prog * 0.5), 22, 0, 0, Math.PI * 2); ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawItem(ctx, it, t) {
    ctx.save();
    const bob = Math.sin(t * 5.8 + it.id) * 3.8;
    ctx.translate(it.x, it.y + bob);

    // Special Enchanted In-World Skill Core Shrine! (Unmissable luminous pillar + spinning golden rune ring!)
    if (it.kind === 'skill_orb') {
      const sk = window.LEVEL_DATA.SKILLS.find(s => s.id === it.skillId);
      const col = it.skillId === 'chain_zap' ? '#ffe066' : it.skillId === 'magnet_herd' ? '#ff6b81' : '#74f9ff';
      // Soft vertical light beam rising from shrine
      const beam = ctx.createLinearGradient(0, 26, 0, -68);
      beam.addColorStop(0, 'rgba(255, 245, 190, 0.36)');
      beam.addColorStop(0.6, 'rgba(116, 249, 255, 0.16)');
      beam.addColorStop(1, 'rgba(116, 249, 255, 0)');
      ctx.fillStyle = beam;
      ctx.fillRect(-20, -68, 40, 94);

      // Rotating arcane halo ring
      ctx.save();
      ctx.rotate(t * 1.6);
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.4;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, 28 + Math.sin(t * 6) * 2.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Luminous core glow
      const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 34);
      glow.addColorStop(0, 'rgba(255, 252, 224, 0.85)');
      glow.addColorStop(0.55, 'rgba(116, 249, 255, 0.35)');
      glow.addColorStop(1, 'rgba(116, 249, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.fill();

      drawSprite(ctx, `relic_${it.skillId}`, 48, 48, 0);

      // Crisp floating storybook badge above the shrine ("撿取・重力保齡泡")
      const label = sk ? `撿取・${sk.name}` : '撿取技能';
      ctx.font = '900 11px "PingFang TC", system-ui, sans-serif';
      const tw = ctx.measureText(label).width + 14;
      roundRect(ctx, -tw / 2, -46, tw, 18, 9);
      ctx.fillStyle = 'rgba(42, 24, 18, 0.9)';
      ctx.fill();
      ctx.strokeStyle = '#ffe066';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#fff5c4';
      ctx.textAlign = 'center';
      ctx.fillText(label, 0, -33);
      ctx.restore();
      return;
    }

    const isRare = ['boots', 'candy', 'wand', 'heart', 'shroom', 'diamond'].includes(it.kind);
    const haloColor = it.kind === 'diamond' ? 'rgba(110, 247, 255, 0.45)'
      : it.kind === 'shroom' ? 'rgba(218, 130, 255, 0.46)'
      : it.kind === 'heart' ? 'rgba(255, 84, 118, 0.44)'
      : isRare ? 'rgba(255, 224, 102, 0.48)'
      : 'rgba(255, 250, 220, 0.30)';
    const hr = isRare ? 25 + Math.sin(t * 8 + it.id) * 3 : 20;
    const hg = ctx.createRadialGradient(0, 0, 2, 0, 0, hr);
    hg.addColorStop(0, haloColor);
    hg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(0, 0, hr, 0, Math.PI * 2);
    ctx.fill();

    // Soft floating ground shadow beneath item
    ctx.fillStyle = 'rgba(20, 14, 28, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 16 - bob * 0.4, 12, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();

    const spriteKey = it.kind === 'shroom' ? 'shroom' : `item_${it.kind}`;
    const sz = it.kind === 'shroom' ? 44 : (isRare ? 38 : 34);
    if (it.kind === 'shroom' || it.kind === 'wand') ctx.rotate(Math.sin(t * 6 + it.id) * 0.08);
    if (!drawSprite(ctx, spriteKey, sz, sz, -2)) {
      ctx.fillStyle = '#ffe066';
      ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
    }

    // Orbiting sparkle star on rare items!
    if (isRare) {
      const sa = t * 4.2 + it.id;
      const sx = Math.cos(sa) * 18, sy = Math.sin(sa) * 13;
      ctx.fillStyle = '#fffef0';
      ctx.beginPath();
      ctx.moveTo(sx, sy - 4.5); ctx.lineTo(sx + 1.5, sy - 1.5); ctx.lineTo(sx + 4.5, sy);
      ctx.lineTo(sx + 1.5, sy + 1.5); ctx.lineTo(sx, sy + 4.5); ctx.lineTo(sx - 1.5, sy + 1.5);
      ctx.lineTo(sx - 4.5, sy); ctx.lineTo(sx - 1.5, sy - 1.5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawGhost(ctx, g, t) {
    ctx.save();
    ctx.translate(g.x, g.y + Math.sin(t * 6) * 6);
    ctx.scale(g.vx >= 0 ? 1 : -1, 1);
    ctx.shadowColor = '#d29bff';
    ctx.shadowBlur = 16;
    if (!drawSprite(ctx, 'ghost', 56, 56, 0)) {
      ctx.fillStyle = '#f3e8ff';
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // ==================== DARKNESS LANTERN OVERLAY ====================
  function drawDarkness(ctx, state) {
    ctx.save();
    if (!drawDarkness._c) {
      drawDarkness._c = document.createElement('canvas');
      drawDarkness._c.width = W;
      drawDarkness._c.height = H;
    }
    const dc = drawDarkness._c;
    const dctx = dc.getContext('2d');
    dctx.globalCompositeOperation = 'source-over';
    dctx.clearRect(0, 0, W, H);
    dctx.fillStyle = 'rgba(10, 13, 28, 0.62)';
    dctx.fillRect(0, 0, W, H);

    dctx.globalCompositeOperation = 'destination-out';
    const punch = (x, y, r) => {
      const g = dctx.createRadialGradient(x, y, r * 0.25, x, y, r);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      dctx.fillStyle = g;
      dctx.beginPath();
      dctx.arc(x, y, r, 0, Math.PI * 2);
      dctx.fill();
    };

    punch(state.player.x, state.player.y, 200);
    for (const e of state.enemies) punch(e.x, e.y, 68);
    for (const b of state.bubbles) punch(b.x, b.y, b.kind === 'fire' ? 140 : 100);
    for (const pr of state.projectiles) punch(pr.x, pr.y, 105);
    for (const it of state.items) punch(it.x, it.y, 88);
    if (state.boss) punch(state.boss.x, state.boss.y, 175);

    ctx.drawImage(dc, 0, 0);
    ctx.restore();
  }

  // ==================== CINEMATIC FOREGROUND VIGNETTE, LOW-HP BREATHING & IRIS WIPE ====================
  function drawForegroundFX(ctx, state) {
    ctx.save();
    // Subtle storybook edge vignette framing the playfield
    const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.36, W / 2, H / 2, W * 0.62);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, state.stage && state.stage.world === 2 ? 'rgba(4, 16, 30, 0.34)' : 'rgba(42, 24, 14, 0.18)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);

    // Low-HP breathing crimson edge vignette!
    if (state.mode === 'play' && state.player && state.player.hp <= 2 && state.player.hp > 0) {
      const pulse = 0.22 + Math.sin(state.time * 6.5) * 0.12;
      const hv = ctx.createRadialGradient(W / 2, H / 2, H * 0.32, W / 2, H / 2, W * 0.6);
      hv.addColorStop(0, 'rgba(220, 20, 50, 0)');
      hv.addColorStop(1, `rgba(210, 24, 58, ${pulse})`);
      ctx.fillStyle = hv;
      ctx.fillRect(0, 0, W, H);
    }

    // Classic Nintendo / Kirby Iris-Wipe opening shutter on stage entry!
    if (state.irisTimer > 0 && state.mode !== 'title') {
      const openFrac = 1 - Math.min(1, state.irisTimer / 0.55);
      const rad = Math.max(12, openFrac * Math.hypot(W, H) * 0.72);
      ctx.fillStyle = '#1b1116';
      ctx.beginPath();
      ctx.rect(0, 0, W, H);
      ctx.arc(state.player.x, state.player.y, rad, 0, Math.PI * 2, true);
      ctx.fill('evenodd');
    }
    ctx.restore();
  }

  // ==================== GOLDEN STORYBOOK EXIT PORTAL (PLAYER-PACED STAGE EXIT) ====================
  function drawExitPortal(ctx, portal, t, hasSkillLeft) {
    ctx.save();
    ctx.translate(portal.x, portal.y);
    const sc = Math.min(1, portal.openAnim);
    ctx.scale(sc, sc);

    // Outer radiant aura
    const aura = ctx.createRadialGradient(0, -44, 10, 0, -44, 62);
    aura.addColorStop(0, 'rgba(255, 240, 150, 0.72)');
    aura.addColorStop(0.55, 'rgba(116, 249, 255, 0.35)');
    aura.addColorStop(1, 'rgba(116, 249, 255, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath(); ctx.arc(0, -44, 62, 0, Math.PI * 2); ctx.fill();

    // Swirling inner turquoise-gold portal vortex
    const vg = ctx.createLinearGradient(0, -82, 0, 0);
    vg.addColorStop(0, '#fff9d6');
    vg.addColorStop(0.45, '#5ceeff');
    vg.addColorStop(1, '#1d6fa5');
    ctx.fillStyle = vg;
    ctx.beginPath();
    ctx.moveTo(-26, 0);
    ctx.lineTo(-26, -54);
    ctx.arc(0, -54, 26, Math.PI, 0);
    ctx.lineTo(26, 0);
    ctx.closePath();
    ctx.fill();

    // Spinning vortex rings inside arch
    ctx.save();
    ctx.translate(0, -44);
    ctx.rotate(t * 2.8);
    ctx.strokeStyle = 'rgba(255, 252, 224, 0.75)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([8, 7]);
    ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();

    // Sculpted brass archway border
    ctx.strokeStyle = '#ffe066';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-28, 0); ctx.lineTo(-28, -54);
    ctx.arc(0, -54, 28, Math.PI, 0);
    ctx.lineTo(28, 0);
    ctx.stroke();

    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-31, 0); ctx.lineTo(-31, -54);
    ctx.arc(0, -54, 31, Math.PI, 0);
    ctx.lineTo(31, 0);
    ctx.stroke();

    // Floating signboard above portal
    const bob = Math.sin(t * 5) * 3;
    const label = hasSkillLeft ? `前往【${portal.nextName}】(先撿技能核!)` : `走進去 ▸ 前往【${portal.nextName}】`;
    ctx.font = '900 12px "PingFang TC", system-ui, sans-serif';
    const tw = ctx.measureText(label).width + 18;
    roundRect(ctx, -tw / 2, -106 + bob, tw, 22, 11);
    ctx.fillStyle = hasSkillLeft ? 'rgba(130, 32, 46, 0.92)' : 'rgba(42, 24, 18, 0.92)';
    ctx.fill();
    ctx.strokeStyle = '#ffe066';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#fff8d6';
    ctx.textAlign = 'center';
    ctx.fillText(label, 0, -91 + bob);

    ctx.restore();
  }

  return {
    drawBackground,
    drawWind,
    drawPlatform,
    drawSecretWall,
    drawMushroom,
    drawExitPortal,
    drawPlayer,
    drawEnemy,
    drawBubble,
    drawBoss,
    drawHazard,
    drawProjectile,
    drawBowling,
    drawValve,
    drawFriendlyWave,
    drawLightningBeam,
    drawCameo,
    drawWorldTransition,
    drawItem,
    drawGhost,
    drawDarkness,
    drawForegroundFX
  };
})();
