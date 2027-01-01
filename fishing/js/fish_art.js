// 深海一桿：秘境居合錄 — 一桿 0m → 1200m 五層異界手繪全景 × 柔光體積光影引擎
window.FishingArt = (() => {
  const INK = '#151018';
  const imgCache = new Map();
  const goldCanvasCache = new Map();

  // 零 ctx.filter 的高效離屏黃金變異貼圖快取（100% file:// 安全、60FPS 零掉幀！）
  function getGoldSprite(src, img) {
    let cached = goldCanvasCache.get(src);
    if (cached) return cached;
    try {
      const off = document.createElement('canvas');
      off.width = img.naturalWidth;
      off.height = img.naturalHeight;
      const octx = off.getContext('2d');
      octx.drawImage(img, 0, 0);
      octx.globalCompositeOperation = 'source-atop';
      octx.fillStyle = 'rgba(255, 204, 38, 0.56)';
      octx.fillRect(0, 0, off.width, off.height);
      octx.globalCompositeOperation = 'lighter';
      octx.globalAlpha = 0.25;
      octx.drawImage(img, 0, 0);
      goldCanvasCache.set(src, off);
      return off;
    } catch {
      return img;
    }
  }

  // 經實機逐像素精測的真竹竿木尖歸一化座標（原圖殘線已 100% 清除）
  const ROD_TIP_NORM = {
    hero_idle: { x: 0.8905, y: 0.0179 },
    hero_reel: { x: 0.8905, y: 0.0194 },
  };

  function loadImg(src) {
    if (!src) return null;
    let entry = imgCache.get(src);
    if (!entry) {
      const img = new Image();
      entry = { img, loaded: false, failed: false };
      img.onload = () => { entry.loaded = true; };
      img.onerror = () => { entry.failed = true; };
      img.src = src;
      imgCache.set(src, entry);
    }
    return entry.loaded && entry.img.naturalWidth > 0 ? entry.img : null;
  }

  function preloadAll(data) {
    loadImg('assets/sprites/hero_idle.png?v=22');
    loadImg('assets/sprites/hero_reel.png?v=22');
    loadImg('assets/sprites/hero_slash.png?v=22');
    loadImg('assets/sprites/boat_skiff.png?v=22');
    if (data && data.BIOMES) {
      for (const b of data.BIOMES) loadImg(b.bg);
    }
    if (data && data.FISH_SPECIES) {
      for (const sp of data.FISH_SPECIES) loadImg(sp.img);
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

  // ===== 繪製 0m → 1200m 連續五層手繪異界深淵（保證待機無底邊截斷＋下潛平滑跨界！） =====
  function drawContinuousAbyss(ctx, data, surfaceBiome, activeBiome, vw, vh, surfaceY, cameraY, pxPerMeter, time, activeEvent) {
    // 1. 連續 5 層深度基底漸層（覆蓋整個視窗，絕不露底）
    const totalPx = data.MAX_DEPTH * pxPerMeter + vh;
    const baseG = ctx.createLinearGradient(0, surfaceY - cameraY, 0, surfaceY + totalPx - cameraY);
    baseG.addColorStop(0.0, '#142334');
    baseG.addColorStop(0.16, '#13332b');
    baseG.addColorStop(0.35, '#093860');
    baseG.addColorStop(0.55, '#061a3c');
    baseG.addColorStop(0.72, '#4d1314');
    baseG.addColorStop(0.86, '#21073c');
    baseG.addColorStop(1.0, '#05020d');
    ctx.fillStyle = baseG;
    ctx.fillRect(0, 0, vw, vh);

    // 2. 水面主秘境手繪全景圖（同時滿足頂端與底端 100% 滿版覆蓋，徹底消除底部純色帶！）
    const surfImg = loadImg(surfaceBiome.bg);
    if (surfImg) {
      const iw = surfImg.naturalWidth, ih = surfImg.naturalHeight;
      const wl = surfaceBiome.waterlineRatio;
      const minH = Math.max(vh * 1.06, (surfaceY + 28) / wl, (vh - surfaceY + 28) / (1 - wl));
      const scale = Math.max(vw / iw, minH / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (vw - dw) * 0.5;
      const dy = (surfaceY - dh * wl) - cameraY * 0.92;

      if (dy + dh > -40 && dy < vh + 40) {
        ctx.drawImage(surfImg, dx, dy, dw, dh);
        // 底部寬幅水墨羽化融入深水，零水平接縫！
        const fadeH = Math.min(280, Math.round(dh * 0.30));
        const fadeY = dy + dh - fadeH;
        const seam = ctx.createLinearGradient(0, fadeY, 0, dy + dh + 6);
        seam.addColorStop(0, 'rgba(0,0,0,0)');
        seam.addColorStop(1, surfaceBiome.palette.waterBottom);
        ctx.fillStyle = seam;
        ctx.fillRect(0, fadeY, vw, fadeH + 10);
      }
    }

    // 3. 深層異界無縫手繪視差景片（190m 琥珀古森 / 390m 深海遺跡 / 630m 冥界熔岩 / 890m 星際虛空！）
    //    當你一路下潛穿過每個深度門檻，下一個手繪異界會從深水中浮現出來！
    for (let i = 1; i < data.BIOMES.length; i++) {
      const b = data.BIOMES[i];
      const layerTopWorld = surfaceY + b.minDepth * pxPerMeter;
      const layerBotWorld = surfaceY + b.maxDepth * pxPerMeter;
      const screenTop = layerTopWorld - cameraY;
      const screenBot = layerBotWorld - cameraY;
      if (screenBot < -120 || screenTop > vh + 120) continue;

      const bImg = loadImg(b.bg);
      if (bImg) {
        // 擷取該秘境背景圖最壯觀的水下與遺跡區域，作為大範圍柔化深度視差背景
        const iw = bImg.naturalWidth, ih = bImg.naturalHeight;
        const bandH = Math.max(vh * 1.15, (layerBotWorld - layerTopWorld) * 0.52);
        const scale = Math.max(vw / iw, bandH / ih);
        const dw = iw * scale;
        const dh = ih * scale;
        const dx = (vw - dw) * 0.5;
        // 溫和視差定位於該深度層中央
        const layerCenterScreen = (screenTop + screenBot) * 0.5;
        const dy = layerCenterScreen - dh * 0.5;

        // 進出該深度層時柔和淡入淡出
        const distIn = Math.min(vh * 0.85, Math.max(0, vh - screenTop));
        const distOut = Math.min(vh * 0.85, Math.max(0, screenBot));
        const fade = Math.min(1, distIn / (vh * 0.55), distOut / (vh * 0.55));
        if (fade > 0.02) {
          ctx.save();
          ctx.globalAlpha = fade * 0.62;
          ctx.drawImage(bImg, dx, dy, dw, dh);
          ctx.restore();

          // 上下邊緣寬幅水墨暗影羽化（28% 高度），層與層過渡徹底無縫
          const edgeH = Math.max(190, Math.round(dh * 0.28));
          const topFade = ctx.createLinearGradient(0, dy, 0, dy + edgeH);
          topFade.addColorStop(0, b.palette.waterTop);
          topFade.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = topFade;
          ctx.fillRect(0, dy - 2, vw, edgeH + 4);

          const botFade = ctx.createLinearGradient(0, dy + dh - edgeH, 0, dy + dh);
          botFade.addColorStop(0, 'rgba(0,0,0,0)');
          botFade.addColorStop(1, b.palette.waterBottom);
          ctx.fillStyle = botFade;
          ctx.fillRect(0, dy + dh - edgeH, vw, edgeH + 4);
        }
      }
    }

    // 4. 動態海域奇象天光染色
    if (activeEvent && activeEvent.tint) {
      ctx.save();
      ctx.fillStyle = activeEvent.tint;
      ctx.fillRect(0, 0, vw, vh);
      ctx.restore();
    }

    // 5. 柔和羽化大氣粒子與微光（絕不使用硬邊四邊形貼片！）
    drawSoftAtmosphere(ctx, activeBiome, vw, vh, surfaceY, cameraY, time);
  }

  function drawSoftAtmosphere(ctx, biome, vw, vh, surfaceY, cameraY, time) {
    ctx.save();
    const id = biome.id;
    const waterTopScreen = surfaceY - cameraY;

    if (id === 'bamboo') {
      // 柔和月光柔霧（徑向羽化，零硬邊！）+ 緩慢飄落紅楓葉
      if (waterTopScreen > -100) {
        const mg = ctx.createRadialGradient(vw * 0.58, Math.max(40, waterTopScreen - 190), 20, vw * 0.58, waterTopScreen - 120, vw * 0.42);
        mg.addColorStop(0, 'rgba(244, 241, 222, 0.09)');
        mg.addColorStop(1, 'rgba(244, 241, 222, 0)');
        ctx.fillStyle = mg;
        ctx.fillRect(0, 0, vw, vh);

        for (let i = 0; i < 12; i++) {
          const lx = ((i * 127 + time * (22 + (i % 4) * 8)) % (vw + 60)) - 30;
          const ly = ((i * 69 + time * (15 + (i % 3) * 5)) % Math.max(100, waterTopScreen + 40));
          ctx.save();
          ctx.translate(lx, ly);
          ctx.rotate(time * 1.3 + i);
          ctx.fillStyle = i % 3 === 0 ? 'rgba(220, 38, 38, 0.72)' : 'rgba(193, 18, 31, 0.56)';
          ctx.beginPath(); ctx.ellipse(0, 0, 5.8, 2.8, 0.3, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }
    } else if (id === 'forest') {
      // 柔化暖金丁達爾光霧 + 飄舞螢火粒子
      const fg = ctx.createRadialGradient(vw * 0.52, 0, 20, vw * 0.52, vh * 0.35, vw * 0.55);
      fg.addColorStop(0, 'rgba(246, 189, 96, 0.13)');
      fg.addColorStop(1, 'rgba(246, 189, 96, 0)');
      ctx.fillStyle = fg;
      ctx.fillRect(0, 0, vw, vh);

      for (let i = 0; i < 22; i++) {
        const fx = (i * 89 + Math.sin(time * 0.9 + i * 1.7) * 44 + vw) % vw;
        const fy = (i * 61 + Math.cos(time * 0.7 + i * 1.3) * 32 - cameraY * 0.3 + vh * 6) % vh;
        const glow = 0.4 + Math.sin(time * 3.5 + i * 2) * 0.38;
        ctx.fillStyle = `rgba(255, 232, 130, ${glow})`;
        ctx.beginPath(); ctx.arc(fx, fy, 2.3 + (i % 3) * 0.7, 0, Math.PI * 2); ctx.fill();
      }
    } else if (id === 'ruins') {
      // 柔化青碧生物發光微粒 + 柔和焦散暈光
      const cg = ctx.createRadialGradient(vw * 0.5, 0, 30, vw * 0.5, vh * 0.45, vw * 0.55);
      cg.addColorStop(0, 'rgba(114, 239, 221, 0.12)');
      cg.addColorStop(1, 'rgba(114, 239, 221, 0)');
      ctx.fillStyle = cg;
      ctx.fillRect(0, 0, vw, vh);

      for (let i = 0; i < 24; i++) {
        const bx = (i * 73 + Math.sin(time * 1.1 + i) * 22 + vw) % vw;
        const by = vh - ((time * (22 + (i % 5) * 6) + i * 53 + cameraY * 0.25) % vh);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(114, 239, 221, 0.55)' : 'rgba(224, 251, 252, 0.36)';
        ctx.beginPath(); ctx.arc(bx, by, 1.9 + (i % 3) * 0.85, 0, Math.PI * 2); ctx.fill();
      }
    } else if (id === 'lava') {
      // 30° 烈焰底光暈 + 飄升火星
      const under = ctx.createLinearGradient(0, vh * 0.55, 0, vh);
      under.addColorStop(0, 'rgba(255, 159, 28, 0)');
      under.addColorStop(1, 'rgba(214, 40, 40, 0.26)');
      ctx.fillStyle = under;
      ctx.fillRect(0, vh * 0.55, vw, vh * 0.45);

      for (let i = 0; i < 28; i++) {
        const ex = (i * 67 + Math.sin(time * 1.8 + i) * 30 + vw) % vw;
        const ey = vh - ((time * (48 + (i % 6) * 14) + i * 47) % vh);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 209, 102, 0.85)' : 'rgba(255, 110, 40, 0.72)';
        ctx.beginPath(); ctx.arc(ex, ey, 1.7 + (i % 3) * 0.95, 0, Math.PI * 2); ctx.fill();
      }
    } else if (id === 'void') {
      // 零重力紫晶星塵微粒
      for (let i = 0; i < 34; i++) {
        const sx = (i * 97 + Math.sin(time * 0.4 + i) * 26 + vw) % vw;
        const sy = (i * 67 - cameraY * 0.16 + Math.cos(time * 0.5 + i) * 18 + vh * 8) % vh;
        const tw = 0.35 + Math.sin(time * 3.2 + i * 1.9) * 0.45;
        ctx.fillStyle = i % 3 === 0 ? `rgba(224, 170, 255, ${tw})` : `rgba(248, 247, 255, ${tw})`;
        ctx.beginPath(); ctx.arc(sx, sy, 1.4 + (i % 3) * 0.8, 0, Math.PI * 2); ctx.fill();
      }
    }

    // 深水兩側輕微暗角聚焦
    if (cameraY > 140) {
      const sideAlpha = Math.min(0.42, (cameraY - 140) / 560 * 0.42);
      const vg = ctx.createRadialGradient(vw * 0.5, vh * 0.5, Math.min(vw, vh) * 0.34, vw * 0.5, vh * 0.5, Math.max(vw, vh) * 0.72);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, `rgba(4, 6, 14, ${sideAlpha})`);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, vw, vh);
    }
    ctx.restore();
  }

  // ===== 柔和貼合畫作水線的流光水紋（絕不製造雙水線！） =====
  function drawWaterSurface(ctx, biome, vw, surfaceY, time) {
    const pal = biome.palette;
    ctx.save();
    const surfG = ctx.createLinearGradient(0, surfaceY - 10, 0, surfaceY + 18);
    surfG.addColorStop(0, 'rgba(255,255,255,0)');
    surfG.addColorStop(0.5, pal.accentGlow);
    surfG.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = surfG;
    ctx.globalAlpha = 0.42;
    ctx.fillRect(0, surfaceY - 10, vw, 28);

    ctx.strokeStyle = 'rgba(255, 252, 240, 0.34)';
    ctx.globalAlpha = 1;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let x = 0; x <= vw + 24; x += 24) {
      const y = surfaceY + Math.sin(x * 0.015 + time * 2.2) * 2.6;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  // ===== 手繪月影斗笠居合釣客與和風紅燈漁舟（像素級鎖死竿尖座標！） =====
  function drawHeroAndSkiff(ctx, biome, boatX, surfaceY, time, phase, rodTension, boatTier, styleColor) {
    const bobY = Math.sin(time * 2.3) * 4.0;
    const tilt = Math.sin(time * 2.3 - 0.5) * 0.032 + rodTension * 0.055;
    const bx = boatX;
    const by = surfaceY + bobY + 4;

    const skiffImg = loadImg('assets/sprites/boat_skiff.png?v=22');
    const heroPoseKey = phase === 'sky' ? 'hero_slash' : (phase === 'reeling' || rodTension > 0.28 ? 'hero_reel' : 'hero_idle');
    const heroImg = loadImg(`assets/sprites/${heroPoseKey}.png?v=22`);

    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(tilt);

    if (boatTier >= 4) {
      const aura = ctx.createRadialGradient(0, -34, 14, 0, -34, 108);
      aura.addColorStop(0, biome.palette.accentGlow);
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath(); ctx.arc(0, -34, 108, 0, Math.PI * 2); ctx.fill();
    }

    if (boatTier >= 2) {
      ctx.save();
      ctx.strokeStyle = '#3d2415'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-66, -12); ctx.lineTo(-76, -86); ctx.stroke();
      const waveFlag = Math.sin(time * 5.2) * 4.2;
      ctx.fillStyle = biome.palette.accent;
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-76, -84);
      ctx.quadraticCurveTo(-102, -86 + waveFlag, -122, -78 + waveFlag);
      ctx.lineTo(-119, -54 + waveFlag);
      ctx.quadraticCurveTo(-98, -58 + waveFlag, -72, -56);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff9e6'; ctx.font = '900 11px "Noto Serif TC", serif'; ctx.textAlign = 'center';
      ctx.fillText('大漁', -96, -65 + waveFlag * 0.7);
      ctx.restore();
    }

    // 柔和倒影波紋
    ctx.fillStyle = 'rgba(6, 10, 18, 0.34)';
    ctx.beginPath(); ctx.ellipse(0, 12, 82, 10, 0, 0, Math.PI * 2); ctx.fill();

    // 繪製主角並以同一組座標精算真實竿尖！
    const heroW = 148;
    const heroH = heroImg ? heroW * (heroImg.naturalHeight / heroImg.naturalWidth) : 132;
    const breathY = Math.sin(time * 3.1) * 1.4;
    const drawX = heroPoseKey === 'hero_reel' ? -heroW * 0.44 : -heroW * 0.38;
    const drawY = -heroH + 16 + breathY;

    if (heroImg) {
      ctx.save();
      // 柔和主角背光暈（零 shadowBlur 效能負擔！）
      const hAura = ctx.createRadialGradient(0, -heroH * 0.45, 10, 0, -heroH * 0.45, phase === 'sky' ? 92 : 68);
      hAura.addColorStop(0, phase === 'sky' ? 'rgba(253, 224, 71, 0.26)' : 'rgba(244, 241, 222, 0.14)');
      hAura.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = hAura;
      ctx.beginPath(); ctx.arc(0, -heroH * 0.45, phase === 'sky' ? 92 : 68, 0, Math.PI * 2); ctx.fill();

      if (phase === 'sky') {
        const leapY = -24 + Math.sin(time * 12) * 4;
        ctx.drawImage(heroImg, -heroW * 0.42, -heroH + 14 + leapY, heroW * 1.06, heroH * 1.06);
      } else {
        ctx.drawImage(heroImg, drawX, drawY, heroW, heroH);
      }
      ctx.restore();
    }

    const skiffW = 186;
    const skiffH = skiffImg ? skiffW * (skiffImg.naturalHeight / skiffImg.naturalWidth) : 112;
    if (skiffImg) {
      ctx.drawImage(skiffImg, -skiffW * 0.5 + 8, -skiffH + 22, skiffW, skiffH);
      const lx = skiffW * 0.42 + 2;
      const ly = -skiffH * 0.56 + 10;
      const lg = ctx.createRadialGradient(lx, ly, 3, lx, ly, 40);
      lg.addColorStop(0, 'rgba(255, 210, 140, 0.55)');
      lg.addColorStop(0.5, 'rgba(220, 48, 36, 0.22)');
      lg.addColorStop(1, 'rgba(220, 48, 36, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.arc(lx, ly, 40, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // 精準數學映射真實 PNG 竿尖像素到世界座標（0px 偏移脫線！）
    const tipNorm = ROD_TIP_NORM[heroPoseKey] || ROD_TIP_NORM.hero_idle;
    const localTipX = drawX + tipNorm.x * heroW;
    const localTipY = drawY + tipNorm.y * heroH;
    const cosT = Math.cos(tilt);
    const sinT = Math.sin(tilt);
    return {
      rodTipX: bx + localTipX * cosT - localTipY * sinT,
      rodTipY: by + localTipX * sinT + localTipY * cosT,
    };
  }

  // ===== 繪製 30 種手繪魚與海域霸主（含擺尾生動動畫、金冠、黃金變異、一刀兩斷） =====
  function drawFish(ctx, fish, time, mood = 'swim') {
    const sp = fish.species;
    const r = fish.radius || sp.radius;
    const dir = fish.dir || 1;
    const seed = fish.seed || 0;
    const wag = Math.sin(time * (mood === 'panic' ? 22 : 7.5) + seed);

    ctx.save();
    ctx.translate(fish.x, fish.y);
    if (fish.rot) ctx.rotate(fish.rot);
    else ctx.rotate(wag * (mood === 'panic' ? 0.13 : 0.05));
    if (dir < 0 && !fish.rot) ctx.scale(-1, 1);

    const stretch = 1 + wag * (mood === 'panic' ? 0.065 : 0.032);
    ctx.scale(stretch, 1 / stretch);

    drawFishSpriteLocal(ctx, sp, r, time, !!fish.isGold, fish.crown || null, fish.bossHitFlash || 0);
    ctx.restore();
  }

  function drawSlicedHalf(ctx, half, time) {
    const sp = half.species;
    const r = half.radius;
    ctx.save();
    ctx.translate(half.x, half.y);
    ctx.rotate(half.rot);

    ctx.save();
    ctx.beginPath();
    if (half.side < 0) ctx.rect(-r * 3.0, -r * 3.0, r * 6.0, r * 3.0);
    else ctx.rect(-r * 3.0, 0, r * 6.0, r * 3.0);
    ctx.clip();
    drawFishSpriteLocal(ctx, sp, r, time, !!half.isGold, null, 0);
    ctx.restore();

    // 刀鋒熾金紅斷面光痕（零 shadowBlur 高效雙層發光）
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.42)';
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(-r * 1.38, 0); ctx.lineTo(r * 1.38, 0); ctx.stroke();

    ctx.strokeStyle = '#fff9db';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-r * 1.35, 0); ctx.lineTo(r * 1.35, 0); ctx.stroke();

    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-r * 1.1, half.side * 2); ctx.lineTo(r * 1.1, half.side * 2); ctx.stroke();
    ctx.restore();
  }

  function drawFishSpriteLocal(ctx, sp, r, time, isGold, crown, hitFlash) {
    const isBoss = !!sp.boss;
    const img = loadImg(sp.img);

    if (isBoss || isGold || sp.rarity >= 3) {
      ctx.save();
      const auraR = r * (isBoss ? 2.2 : 1.7);
      const g = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, auraR);
      if (isBoss) {
        g.addColorStop(0, 'rgba(255, 224, 102, 0.52)');
        g.addColorStop(0.55, 'rgba(220, 38, 38, 0.26)');
        g.addColorStop(1, 'rgba(220, 38, 38, 0)');
      } else if (isGold) {
        g.addColorStop(0, 'rgba(254, 240, 138, 0.65)');
        g.addColorStop(0.55, 'rgba(245, 158, 11, 0.24)');
        g.addColorStop(1, 'rgba(245, 158, 11, 0)');
      } else {
        g.addColorStop(0, 'rgba(180, 245, 255, 0.24)');
        g.addColorStop(1, 'rgba(180, 245, 255, 0)');
      }
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, auraR, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    if (img) {
      const targetMax = r * (isBoss ? 3.2 : 2.8);
      const scale = targetMax / Math.max(img.naturalWidth, img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;

      const drawSrc = isGold ? getGoldSprite(sp.img, img) : img;
      ctx.drawImage(drawSrc, -dw * 0.5, -dh * 0.5, dw, dh);
      if (hitFlash > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.72;
        ctx.drawImage(drawSrc, -dw * 0.5, -dh * 0.5, dw, dh);
        ctx.restore();
      }

      if (isGold) {
        ctx.save();
        for (let k = 0; k < 2; k++) {
          const sx = Math.cos(time * 3.5 + k * 3.1) * dw * 0.34;
          const sy = Math.sin(time * 4.2 + k * 2.5) * dh * 0.28;
          const sr = 3 + Math.sin(time * 9 + k * 2) * 1.8;
          ctx.fillStyle = '#fffbeb';
          ctx.beginPath();
          ctx.moveTo(sx, sy - sr * 1.8); ctx.lineTo(sx + sr * 0.5, sy - sr * 0.5);
          ctx.lineTo(sx + sr * 1.8, sy); ctx.lineTo(sx + sr * 0.5, sy + sr * 0.5);
          ctx.lineTo(sx, sy + sr * 1.8); ctx.lineTo(sx - sr * 0.5, sy + sr * 0.5);
          ctx.lineTo(sx - sr * 1.8, sy); ctx.lineTo(sx - sr * 0.5, sy - sr * 0.5);
          ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      }

      if (crown === 'gold' || crown === 'silver') {
        ctx.save();
        ctx.translate(0, -dh * 0.48);
        ctx.fillStyle = crown === 'gold' ? '#fde047' : '#e2e8f0';
        ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-9, 4); ctx.lineTo(-10, -5); ctx.lineTo(-4, 0);
        ctx.lineTo(0, -7); ctx.lineTo(4, 0); ctx.lineTo(10, -5); ctx.lineTo(9, 4);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
    }
  }

  function drawPickup(ctx, item, time) {
    const bob = Math.sin(time * 4.5 + (item.seed || 0)) * 4;
    ctx.save();
    ctx.translate(item.x, item.y + bob);
    if (item.rot) ctx.rotate(item.rot);

    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 32);
    glow.addColorStop(0, item.kind === 'sake' ? 'rgba(114, 239, 221, 0.55)' : 'rgba(254, 240, 138, 0.58)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, 32, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
    if (item.kind === 'sake') {
      const sg = ctx.createLinearGradient(-12, -16, 12, 16);
      sg.addColorStop(0, '#f0fdfa'); sg.addColorStop(0.55, '#5eead4'); sg.addColorStop(1, '#0f766e');
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.ellipse(0, 6, 13, 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      roundRect(ctx, -5, -16, 10, 11, 3); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(-6, -7); ctx.lineTo(6, -7); ctx.stroke();
      ctx.fillStyle = '#fef08a'; ctx.font = '900 11px "Noto Serif TC", serif'; ctx.textAlign = 'center';
      ctx.fillText('時', 0, 10);
    } else {
      const bg = ctx.createLinearGradient(-12, -12, 12, 14);
      bg.addColorStop(0, '#fef08a'); bg.addColorStop(0.5, '#f59e0b'); bg.addColorStop(1, '#b45309');
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.arc(0, 4, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#dc2626'; ctx.fillRect(-7, -10, 14, 4.5);
      ctx.fillStyle = '#7c2d12'; ctx.font = '900 11px "Noto Serif TC", serif'; ctx.textAlign = 'center';
      ctx.fillText('福', 0, 8);
    }
    ctx.restore();
  }

  function drawAbyssZones(ctx, zones, cameraY, vw, vh, time) {
    ctx.save();
    for (const z of zones) {
      const sy = z.y - cameraY;
      if (sy < -160 || sy > vh + 160) continue;

      if (z.mechanicId === 'leaf_wind') {
        const g = ctx.createLinearGradient(z.x - z.w * 0.5, sy, z.x + z.w * 0.5, sy);
        g.addColorStop(0, 'rgba(244, 241, 222, 0)');
        g.addColorStop(0.5, 'rgba(244, 241, 222, 0.14)');
        g.addColorStop(1, 'rgba(244, 241, 222, 0)');
        ctx.fillStyle = g;
        roundRect(ctx, z.x - z.w * 0.5, sy - z.h * 0.5, z.w, z.h, 24);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 195, 195, 0.42)'; ctx.lineWidth = 2;
        for (let k = -1; k <= 1; k++) {
          const prog = ((time * 1.4 + k * 0.35 + z.seed) % 1);
          const lx = z.dir > 0 ? z.x - z.w * 0.42 + prog * z.w * 0.84 : z.x + z.w * 0.42 - prog * z.w * 0.84;
          const ly = sy + k * 14 + Math.sin(time * 5 + k) * 4;
          ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + z.dir * 32, ly); ctx.stroke();
        }
      } else if (z.mechanicId === 'fireflies') {
        const pulse = 0.65 + Math.sin(time * 3.8 + z.seed) * 0.25;
        const g = ctx.createRadialGradient(z.x, sy, 6, z.x, sy, z.r || 68);
        g.addColorStop(0, `rgba(255, 240, 150, ${0.42 * pulse})`);
        g.addColorStop(0.6, `rgba(246, 189, 96, ${0.16 * pulse})`);
        g.addColorStop(1, 'rgba(246, 189, 96, 0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(z.x, sy, z.r || 68, 0, Math.PI * 2); ctx.fill();
        for (let k = 0; k < 7; k++) {
          const a = time * 1.6 + k * 0.9 + z.seed;
          ctx.fillStyle = '#fff9db';
          ctx.beginPath(); ctx.arc(z.x + Math.cos(a) * (18 + (k % 3) * 16), sy + Math.sin(a * 1.3) * (14 + (k % 2) * 18), 2.7, 0, Math.PI * 2); ctx.fill();
        }
      } else if (z.mechanicId === 'caustic_beams') {
        const bw = z.w || 76, bh = z.h || 190;
        const g = ctx.createLinearGradient(z.x - bw * 0.5, sy, z.x + bw * 0.5, sy);
        g.addColorStop(0, 'rgba(114, 239, 221, 0)');
        g.addColorStop(0.5, z.used ? 'rgba(114, 239, 221, 0.08)' : 'rgba(114, 239, 221, 0.34)');
        g.addColorStop(1, 'rgba(114, 239, 221, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(z.x - bw * 0.5, sy - bh * 0.5, bw, bh);
        if (!z.used) {
          ctx.strokeStyle = 'rgba(224, 251, 252, 0.72)'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(z.x, sy, 22 + Math.sin(time * 5) * 4, 0, Math.PI * 2); ctx.stroke();
        }
      } else if (z.mechanicId === 'lava_vents') {
        const bw = z.w || 68, bh = z.h || 200;
        const g = ctx.createLinearGradient(z.x, sy + bh * 0.5, z.x, sy - bh * 0.5);
        g.addColorStop(0, 'rgba(255, 110, 30, 0.44)');
        g.addColorStop(0.6, 'rgba(255, 190, 70, 0.22)');
        g.addColorStop(1, 'rgba(255, 159, 28, 0)');
        ctx.fillStyle = g;
        roundRect(ctx, z.x - bw * 0.5, sy - bh * 0.5, bw, bh, 22); ctx.fill();
        for (let k = 0; k < 5; k++) {
          const p = (time * 1.9 + k * 0.2 + z.seed) % 1;
          ctx.fillStyle = `rgba(255, 224, 102, ${(1 - p) * 0.85})`;
          ctx.beginPath(); ctx.arc(z.x + Math.sin(time * 6 + k * 2) * (bw * 0.28), sy + bh * 0.45 - p * bh * 0.9, 3.2, 0, Math.PI * 2); ctx.fill();
        }
      } else if (z.mechanicId === 'zero_g') {
        ctx.strokeStyle = 'rgba(224, 170, 255, 0.58)'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.ellipse(z.x, sy, 48, 18, Math.sin(time + z.seed) * 0.14, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(248, 247, 255, 0.36)'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.ellipse(z.x, sy, 34, 12, -Math.sin(time + z.seed) * 0.14, 0, Math.PI * 2); ctx.stroke();
      }
    }
    ctx.restore();
  }

  return {
    preloadAll,
    loadImg,
    drawContinuousAbyss,
    drawWaterSurface,
    drawHeroAndSkiff,
    drawFish,
    drawSlicedHalf,
    drawPickup,
    drawAbyssZones,
    roundRect,
  };
})();
