// 深海一桿：拋天狂斬 - 和風浮世繪 × 水墨居合美術引擎（純 Canvas 2D）
window.FishingArt = (() => {
  const INK = '#1c130e';
  const CREAM = '#f7ecd5';
  let washiPattern = null;

  // 程式生成微妙和紙纖維紋理（離屏快取一次，零效能負擔）
  function getWashiPattern(ctx) {
    if (washiPattern) return washiPattern;
    const off = document.createElement('canvas');
    off.width = 128;
    off.height = 128;
    const octx = off.getContext('2d');
    octx.clearRect(0, 0, 128, 128);
    for (let i = 0; i < 240; i++) {
      const x = Math.random() * 128;
      const y = Math.random() * 128;
      const len = 3 + Math.random() * 10;
      const a = Math.random() * Math.PI * 2;
      octx.strokeStyle = i % 2 === 0 ? 'rgba(255,248,230,0.08)' : 'rgba(60,35,18,0.06)';
      octx.lineWidth = 0.8;
      octx.beginPath();
      octx.moveTo(x, y);
      octx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
      octx.stroke();
    }
    washiPattern = ctx.createPattern(off, 'repeat');
    return washiPattern;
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

  // ===== 25 種浮世繪水墨描邊海洋生物繪製 =====
  function drawFish(ctx, fish, time, mood = 'swim') {
    const sp = fish.species;
    const r = fish.radius || sp.radius;
    const dir = fish.dir || 1;
    const wag = Math.sin(time * (mood === 'panic' ? 24 : 7.5) + (fish.seed || 0));

    ctx.save();
    ctx.translate(fish.x, fish.y);
    if (fish.rot) ctx.rotate(fish.rot);
    if (dir < 0 && !fish.rot) ctx.scale(-1, 1);

    drawFishBodyLocal(ctx, sp, r, wag, time, mood, !!fish.isGold);
    ctx.restore();
  }

  // 真實「一刀兩斷」水墨切半繪製（沿斬擊線實際裁切魚體並加上朱金斷口）
  function drawSlicedHalf(ctx, half, time) {
    const sp = half.species;
    const r = half.radius;
    ctx.save();
    ctx.translate(half.x, half.y);
    ctx.rotate(half.rot);

    // 裁切上半或下半
    ctx.save();
    ctx.beginPath();
    if (half.side < 0) {
      ctx.rect(-r * 2.4, -r * 2.4, r * 4.8, r * 2.4);
    } else {
      ctx.rect(-r * 2.4, 0, r * 4.8, r * 2.4);
    }
    ctx.clip();
    drawFishBodyLocal(ctx, sp, r, 0, time, 'sliced', !!half.isGold);
    ctx.restore();

    // 切口金紅光痕＋墨線斷面
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-r * 1.15, 0);
    ctx.lineTo(r * 1.15, 0);
    ctx.stroke();

    ctx.strokeStyle = '#b91c1c';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-r * 0.95, half.side * 1.5);
    ctx.lineTo(r * 0.95, half.side * 1.5);
    ctx.stroke();

    ctx.restore();
  }

  function drawFishBodyLocal(ctx, sp, r, wag, time, mood, isGold) {
    const bodyCol = isGold ? '#fbbf24' : sp.color;
    const finCol = isGold ? '#dc2626' : sp.fin;
    const isBoss = !!sp.boss;

    // 霸主或黃金魚專屬浮世繪後光
    if (isBoss || isGold || sp.rarity >= 3) {
      ctx.save();
      const g = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * (isBoss ? 2.1 : 1.65));
      if (isBoss) {
        g.addColorStop(0, 'rgba(254, 240, 138, 0.65)');
        g.addColorStop(0.5, 'rgba(220, 38, 38, 0.34)');
        g.addColorStop(1, 'rgba(220, 38, 38, 0)');
      } else if (isGold) {
        g.addColorStop(0, 'rgba(254, 240, 138, 0.62)');
        g.addColorStop(1, 'rgba(245, 158, 11, 0)');
      } else {
        g.addColorStop(0, 'rgba(247, 236, 213, 0.28)');
        g.addColorStop(1, 'rgba(255, 255, 255, 0)');
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r * (isBoss ? 2.1 : 1.65), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = isBoss ? 3.2 : 2.2;

    switch (sp.shape) {
      case 'swordfish': {
        // 浪濤劍魚王（長吻如名刀＋高聳金邊背帆）
        drawTail(ctx, -r * 1.08, 0, r * 0.72, wag, finCol);
        // 高聳帆狀背鰭
        ctx.fillStyle = finCol;
        ctx.beginPath();
        ctx.moveTo(r * 0.45, -r * 0.36);
        ctx.quadraticCurveTo(r * 0.05, -r * 1.48, -r * 0.78, -r * 0.52);
        ctx.lineTo(-r * 0.55, -r * 0.22);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 流線身體
        const grad = ctx.createLinearGradient(0, -r * 0.5, 0, r * 0.5);
        grad.addColorStop(0, bodyCol);
        grad.addColorStop(0.68, '#3b82f6');
        grad.addColorStop(1, CREAM);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.15, r * 0.46, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 銀金劍吻（宛如太刀！）
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath();
        ctx.moveTo(r * 0.95, -r * 0.14);
        ctx.lineTo(r * 2.15, -r * 0.03);
        ctx.lineTo(r * 0.92, r * 0.1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        drawCrown(ctx, r * 0.38, -r * 0.48, r * 0.36);
        drawEyes(ctx, r * 0.62, -r * 0.1, r * 0.17, mood, true);
        break;
      }
      case 'octopus': {
        // 赤炎大章魚（浮世繪捲曲觸手＋霸主紅頭冠）
        for (let i = -3; i <= 3; i++) {
          const baseA = Math.PI * 0.5 + i * 0.34;
          const bend = Math.sin(time * 8 + i * 1.3) * 10;
          ctx.strokeStyle = INK;
          ctx.lineWidth = r * 0.28 + 3;
          ctx.beginPath();
          ctx.moveTo(Math.cos(baseA) * r * 0.4, r * 0.25);
          ctx.quadraticCurveTo(i * r * 0.36 + bend, r * 0.85, i * r * 0.48 - bend * 0.7, r * 1.35);
          ctx.stroke();

          ctx.strokeStyle = bodyCol;
          ctx.lineWidth = r * 0.22;
          ctx.stroke();
        }
        // 圓碩章魚頭
        const grad = ctx.createRadialGradient(-r * 0.2, -r * 0.35, r * 0.1, 0, -r * 0.1, r * 1.1);
        grad.addColorStop(0, '#ef4444');
        grad.addColorStop(1, bodyCol);
        ctx.fillStyle = grad;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.18, r * 0.92, r * 0.78, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // 額頭金紋與王冠
        drawCrown(ctx, 0, -r * 0.94, r * 0.42);
        drawEyes(ctx, -r * 0.32, 0.04 * r, r * 0.2, mood, true);
        drawEyes(ctx, r * 0.32, 0.04 * r, r * 0.2, mood, true);
        break;
      }
      case 'manta': {
        // 月華鬼蝠魟
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        // 細長尾棘
        ctx.beginPath();
        ctx.moveTo(-r * 0.8, 0);
        ctx.quadraticCurveTo(-r * 1.4, wag * 8, -r * 1.9, -wag * 6);
        ctx.stroke();
        // 菱形羽翼
        const grad = ctx.createLinearGradient(0, -r * 1.1, 0, r * 1.1);
        grad.addColorStop(0, finCol);
        grad.addColorStop(0.5, bodyCol);
        grad.addColorStop(1, finCol);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(r * 1.1, 0);
        ctx.quadraticCurveTo(r * 0.2, -r * 1.25 + wag * 6, -r * 0.85, 0);
        ctx.quadraticCurveTo(r * 0.2, r * 1.25 - wag * 6, r * 1.1, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // 月華銀斑
        ctx.fillStyle = 'rgba(224,242,254,0.6)';
        ctx.beginPath();
        ctx.arc(0, -r * 0.32, r * 0.12, 0, Math.PI * 2);
        ctx.arc(-r * 0.2, r * 0.32, r * 0.1, 0, Math.PI * 2);
        ctx.fill();
        drawEyes(ctx, r * 0.55, -r * 0.18, r * 0.15, mood);
        break;
      }
      case 'koi': {
        // 御守黃金錦鯉（和風紅白金斑紋＋飄逸長鰭）
        drawTail(ctx, -r * 0.96, 0, r * 0.68, wag, finCol);
        // 寬長胸鰭
        ctx.fillStyle = CREAM;
        ctx.beginPath();
        ctx.moveTo(r * 0.15, r * 0.25);
        ctx.quadraticCurveTo(-r * 0.3, r * 1.0 + wag * 4, -r * 0.6, r * 0.45);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.08, r * 0.56, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // 朱紅錦鯉斑紋
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.ellipse(r * 0.2, -r * 0.12, r * 0.34, r * 0.24, -0.2, 0, Math.PI * 2);
        ctx.ellipse(-r * 0.38, r * 0.05, r * 0.24, r * 0.2, 0.3, 0, Math.PI * 2);
        ctx.fill();
        // 錦鯉鬚
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(r * 0.95, r * 0.1);
        ctx.quadraticCurveTo(r * 1.28, r * 0.35, r * 1.15, r * 0.52);
        ctx.stroke();
        drawEyes(ctx, r * 0.55, -r * 0.12, r * 0.19, mood);
        break;
      }
      case 'chest': {
        // 江戶沉船千兩箱
        ctx.fillStyle = '#78350f';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.6;
        roundRect(ctx, -r * 0.95, -r * 0.72, r * 1.9, r * 1.44, 5);
        ctx.fill();
        ctx.stroke();
        // 鐵黑與金鑲邊束帶
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(-r * 0.95, -r * 0.15, r * 1.9, r * 0.26);
        ctx.strokeRect(-r * 0.95, -r * 0.15, r * 1.9, r * 0.26);
        ctx.fillStyle = '#b91c1c';
        roundRect(ctx, -r * 0.32, -r * 0.36, r * 0.64, r * 0.72, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.font = `900 ${Math.round(r * 0.52)}px serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('兩', 0, 1);
        break;
      }
      case 'ufo': {
        // 沉沒異界飛碟
        ctx.fillStyle = 'rgba(186, 230, 253, 0.8)';
        ctx.beginPath();
        ctx.arc(0, -r * 0.18, r * 0.58, Math.PI, 0);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        ctx.arc(0, -r * 0.25, r * 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.ellipse(-4, -r * 0.28, 2.5, 3.5, -0.2, 0, Math.PI * 2);
        ctx.ellipse(4, -r * 0.28, 2.5, 3.5, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.ellipse(0, r * 0.08, r * 1.15, r * 0.38, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        for (let i = -2; i <= 2; i++) {
          ctx.fillStyle = (Math.floor(time * 8 + i) % 2 === 0) ? '#fde047' : '#38bdf8';
          ctx.beginPath();
          ctx.arc(i * r * 0.38, r * 0.1, 3, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'jelly': {
        ctx.strokeStyle = finCol;
        ctx.lineWidth = 2.6;
        for (let t = -2; t <= 2; t++) {
          ctx.beginPath();
          const tx = t * r * 0.28;
          ctx.moveTo(tx, r * 0.1);
          ctx.quadraticCurveTo(tx + wag * 6, r * 0.65, tx - wag * 5, r * 1.15);
          ctx.stroke();
        }
        ctx.fillStyle = bodyCol;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.save();
        ctx.globalAlpha *= 0.9;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.88, Math.PI, 0);
        ctx.quadraticCurveTo(r * 0.88, r * 0.28, 0, r * 0.16);
        ctx.quadraticCurveTo(-r * 0.88, r * 0.28, -r * 0.88, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        drawEyes(ctx, r * 0.24, -r * 0.22, r * 0.19, mood);
        drawEyes(ctx, -r * 0.24, -r * 0.22, r * 0.19, mood);
        break;
      }
      case 'puffer': {
        const puff = mood === 'panic' ? 1.18 : 1 + Math.sin(time * 5) * 0.05;
        ctx.scale(puff, puff);
        ctx.fillStyle = finCol;
        for (let i = 0; i < 10; i++) {
          const a = (i * Math.PI * 2) / 10;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a - 0.16) * r * 0.82, Math.sin(a - 0.16) * r * 0.82);
          ctx.lineTo(Math.cos(a) * r * 1.24, Math.sin(a) * r * 1.24);
          ctx.lineTo(Math.cos(a + 0.16) * r * 0.82, Math.sin(a + 0.16) * r * 0.82);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = CREAM;
        ctx.beginPath();
        ctx.arc(r * 0.08, r * 0.25, r * 0.55, 0, Math.PI);
        ctx.fill();
        drawEyes(ctx, r * 0.36, -r * 0.18, r * 0.22, mood, true);
        break;
      }
      case 'squid': {
        ctx.strokeStyle = bodyCol;
        ctx.lineWidth = 3.4;
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.moveTo(-r * 0.5, i * r * 0.2);
          ctx.quadraticCurveTo(-r * 1.15, i * r * 0.28 + wag * 7, -r * 1.58, i * r * 0.15 - wag * 6);
          ctx.stroke();
        }
        ctx.fillStyle = bodyCol;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(r * 1.25, 0);
        ctx.quadraticCurveTo(r * 0.5, -r * 0.85, -r * 0.55, -r * 0.48);
        ctx.lineTo(-r * 0.55, r * 0.48);
        ctx.quadraticCurveTo(r * 0.5, r * 0.85, r * 1.25, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        drawEyes(ctx, r * 0.22, -r * 0.16, r * 0.21, mood);
        break;
      }
      case 'shark': {
        drawTail(ctx, -r * 1.08, 0, r * 0.68, wag, bodyCol);
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.6);
        ctx.lineTo(-r * 0.34, -r * 1.18);
        ctx.lineTo(-r * 0.58, -r * 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.16, r * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = CREAM;
        ctx.beginPath();
        ctx.ellipse(r * 0.1, r * 0.24, r * 0.85, r * 0.28, 0, 0, Math.PI);
        ctx.fill();
        // 霸主熔岩甲紋
        if (isBoss) {
          ctx.strokeStyle = '#fb923c';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(-r * 0.5, -r * 0.2);
          ctx.lineTo(0, -r * 0.35);
          ctx.lineTo(r * 0.35, -r * 0.15);
          ctx.stroke();
          ctx.strokeStyle = INK;
        }
        drawCrown(ctx, r * 0.36, -r * 0.6, r * 0.42);
        drawEyes(ctx, r * 0.56, -r * 0.12, r * 0.18, mood, true);
        break;
      }
      case 'whale': {
        // 深淵黃金神鯨王（傳說最終霸主）
        drawTail(ctx, -r * 1.22, 0, r * 0.78, wag * 0.7, bodyCol);
        const grad = ctx.createLinearGradient(0, -r * 0.75, 0, r * 0.75);
        grad.addColorStop(0, '#fef08a');
        grad.addColorStop(0.55, bodyCol);
        grad.addColorStop(1, '#b45309');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.24, r * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 浮世繪浪紋肚皮
        ctx.fillStyle = CREAM;
        ctx.beginPath();
        ctx.ellipse(r * 0.18, r * 0.28, r * 0.92, r * 0.34, 0, 0, Math.PI);
        ctx.fill();
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 1.6;
        for (let k = -2; k <= 2; k++) {
          ctx.beginPath();
          ctx.moveTo(k * r * 0.26, r * 0.28);
          ctx.lineTo(k * r * 0.26 + 8, r * 0.56);
          ctx.stroke();
        }
        ctx.strokeStyle = INK;
        drawCrown(ctx, r * 0.36, -r * 0.7, r * 0.54);
        drawEyes(ctx, r * 0.64, -r * 0.08, r * 0.18, mood, true);
        break;
      }
      case 'angler': {
        drawTail(ctx, -r * 0.92, 0, r * 0.5, wag, finCol);
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.96, r * 0.76, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // 和風提燈釣竿
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(r * 0.2, -r * 0.66);
        ctx.quadraticCurveTo(r * 0.98, -r * 1.32, r * 1.18, -r * 0.52);
        ctx.stroke();
        // 柔和發光燈籠光暈（取代耗效能的 shadowBlur，避免大量魚群時 GPU 掉幀或閃素色）
        ctx.fillStyle = isBoss ? 'rgba(56, 189, 248, 0.35)' : 'rgba(254, 240, 138, 0.35)';
        ctx.beginPath();
        ctx.arc(r * 1.18, -r * 0.46, isBoss ? 16 : 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = isBoss ? '#38bdf8' : '#fef08a';
        ctx.beginPath();
        ctx.arc(r * 1.18, -r * 0.46, isBoss ? 8 : 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = INK;
        // 鋸齒白牙
        ctx.fillStyle = CREAM;
        for (let k = 0; k < 3; k++) {
          ctx.beginPath();
          ctx.moveTo(r * 0.42 + k * 6, r * 0.38);
          ctx.lineTo(r * 0.5 + k * 6, r * 0.14);
          ctx.lineTo(r * 0.58 + k * 6, r * 0.38);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        if (isBoss) drawCrown(ctx, 0, -r * 0.78, r * 0.42);
        drawEyes(ctx, r * 0.38, -r * 0.18, r * 0.2, mood, true);
        break;
      }
      case 'turtle': {
        ctx.fillStyle = '#0ea5e9';
        ctx.beginPath();
        ctx.ellipse(r * 0.92, 0, r * 0.34, r * 0.26, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(r * 0.3, r * 0.55, r * 0.35, r * 0.18, 0.5 + wag * 0.25, 0, Math.PI * 2);
        ctx.ellipse(-r * 0.45, r * 0.5, r * 0.3, r * 0.15, -0.4 - wag * 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.05, r * 0.86, r * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.5);
        ctx.lineTo(r * 0.38, -r * 0.12);
        ctx.lineTo(0, r * 0.22);
        ctx.lineTo(-r * 0.38, -r * 0.12);
        ctx.closePath();
        ctx.fill();
        drawEyes(ctx, r * 1.0, -r * 0.05, r * 0.14, mood);
        break;
      }
      case 'eel':
      case 'dragon': {
        // 墨線包邊長龍／電鰻
        ctx.strokeStyle = INK;
        ctx.lineWidth = r * 0.68 + 5;
        ctx.beginPath();
        ctx.moveTo(r * 0.92, 0);
        ctx.quadraticCurveTo(0, wag * r * 0.42, -r * 0.85, -wag * r * 0.28);
        ctx.quadraticCurveTo(-r * 1.35, -wag * r * 0.6, -r * 1.72, wag * r * 0.32);
        ctx.stroke();

        ctx.strokeStyle = bodyCol;
        ctx.lineWidth = r * 0.64;
        ctx.stroke();

        ctx.strokeStyle = finCol;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(r * 0.5, -r * 0.34);
        ctx.quadraticCurveTo(-r * 0.3, -r * 0.56 + wag * 6, -r * 1.3, -r * 0.2);
        ctx.stroke();
        if (sp.shape === 'dragon') {
          // 浮世繪龍鬚與龍角
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(r * 0.72, -r * 0.28);
          ctx.lineTo(r * 0.45, -r * 0.82);
          ctx.moveTo(r * 0.92, r * 0.15);
          ctx.quadraticCurveTo(r * 1.35, r * 0.4, r * 1.18, r * 0.65);
          ctx.stroke();
        }
        ctx.strokeStyle = INK;
        drawEyes(ctx, r * 0.68, -r * 0.08, r * 0.18, mood, sp.shape === 'dragon');
        break;
      }
      case 'angel': {
        drawTail(ctx, -r * 0.88, 0, r * 0.48, wag, finCol);
        ctx.fillStyle = finCol;
        ctx.beginPath();
        ctx.moveTo(r * 0.3, -r * 0.45);
        ctx.lineTo(-r * 0.55, -r * 1.25);
        ctx.lineTo(-r * 0.45, -r * 0.35);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(r * 0.3, r * 0.45);
        ctx.lineTo(-r * 0.55, r * 1.25);
        ctx.lineTo(-r * 0.45, r * 0.35);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.moveTo(r * 1.0, 0);
        ctx.lineTo(-r * 0.2, -r * 0.72);
        ctx.lineTo(-r * 0.85, 0);
        ctx.lineTo(-r * 0.2, r * 0.72);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        drawEyes(ctx, r * 0.42, -r * 0.12, r * 0.18, mood);
        break;
      }
      case 'sunfish': {
        ctx.fillStyle = finCol;
        ctx.beginPath();
        ctx.ellipse(-r * 0.15, -r * 0.95, r * 0.28, r * 0.46, -0.25, 0, Math.PI * 2);
        ctx.ellipse(-r * 0.15, r * 0.95, r * 0.28, r * 0.46, 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.88, r * 0.95, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        drawEyes(ctx, r * 0.42, -r * 0.18, r * 0.19, mood);
        break;
      }
      default: {
        drawTail(ctx, -r * 0.94, 0, r * 0.58, wag, finCol);
        const ry = r * (sp.shape === 'round' ? 0.76 : 0.56);
        const grad = ctx.createLinearGradient(0, -ry, 0, ry);
        grad.addColorStop(0, bodyCol);
        grad.addColorStop(0.72, bodyCol);
        grad.addColorStop(1, CREAM);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.06, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if (sp.id === 'clown') {
          ctx.fillStyle = CREAM;
          ctx.fillRect(-r * 0.18, -r * 0.65, r * 0.26, r * 1.3);
          ctx.fillRect(r * 0.34, -r * 0.5, r * 0.18, r * 1.0);
        }

        if (sp.shape === 'wing') {
          ctx.fillStyle = finCol;
          ctx.globalAlpha = 0.88;
          ctx.beginPath();
          ctx.moveTo(r * 0.25, 0);
          ctx.lineTo(-r * 0.68, -r * 1.18 + wag * 4);
          ctx.lineTo(-r * 0.75, -r * 0.15);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.globalAlpha = 1;
        } else {
          ctx.fillStyle = finCol;
          ctx.beginPath();
          ctx.moveTo(r * 0.2, -ry * 0.92);
          ctx.quadraticCurveTo(-r * 0.1, -ry * 1.65, -r * 0.45, -ry * 0.84);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // 和風鱗片點綴弧線
        ctx.strokeStyle = 'rgba(28,19,14,0.22)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.28, -0.7, 0.7);
        ctx.arc(-r * 0.3, 0, r * 0.26, -0.7, 0.7);
        ctx.stroke();
        ctx.strokeStyle = INK;

        drawEyes(ctx, r * 0.46, -r * 0.12, r * 0.21, mood);
        break;
      }
    }
  }

  function drawTail(ctx, x, y, size, wag, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x + size * 0.2, y);
    ctx.lineTo(x - size * 0.88, y - size * 0.78 + wag * 5);
    ctx.lineTo(x - size * 0.52, y + wag * 2);
    ctx.lineTo(x - size * 0.88, y + size * 0.78 + wag * 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  function drawCrown(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-s * 0.65, 0);
    ctx.lineTo(-s * 0.42, -s * 0.85);
    ctx.lineTo(0, -s * 0.35);
    ctx.lineTo(s * 0.42, -s * 0.85);
    ctx.lineTo(s * 0.65, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawEyes(ctx, x, y, r, mood, fierce = false) {
    if (mood === 'sliced') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(x - r * 0.6, y - r * 0.6);
      ctx.lineTo(x + r * 0.6, y + r * 0.6);
      ctx.moveTo(x + r * 0.6, y - r * 0.6);
      ctx.lineTo(x - r * 0.6, y + r * 0.6);
      ctx.stroke();
      return;
    }
    const eyeR = mood === 'panic' ? r * 1.38 : r;
    ctx.fillStyle = '#fffdf7';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, eyeR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(x + eyeR * 0.22, y, eyeR * (mood === 'panic' ? 0.34 : 0.52), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x + eyeR * 0.34, y - eyeR * 0.24, eyeR * 0.18, 0, Math.PI * 2);
    ctx.fill();

    if (fierce && mood !== 'panic') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(x - eyeR * 0.8, y - eyeR * 1.25);
      ctx.lineTo(x + eyeR * 0.9, y - eyeR * 0.68);
      ctx.stroke();
    }
  }

  // ===== 水下奇物與空中酒壺繪製 =====
  function drawPickup(ctx, p, time) {
    ctx.save();
    ctx.translate(p.x, p.y);
    const bob = Math.sin(time * 4 + (p.seed || 0)) * 4;
    ctx.translate(0, bob);
    if (p.rot) ctx.rotate(p.rot);

    // 柔和金光圈
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 34);
    glow.addColorStop(0, p.kind === 'sake_gourd' ? 'rgba(254,240,138,0.65)' : p.kind === 'drill_orb' ? 'rgba(103,232,249,0.6)' : 'rgba(251,191,36,0.55)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;

    if (p.kind === 'sake_gourd') {
      // 和風時停金葫蘆酒壺
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.arc(0, 8, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(0, -9, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // 朱紅腰繩
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(-9, -3, 18, 4);
      // 葫蘆塞
      ctx.fillStyle = CREAM;
      ctx.fillRect(-3.5, -20, 7, 4);
      ctx.strokeRect(-3.5, -20, 7, 4);
    } else if (p.kind === 'drill_orb') {
      // 旋鋸充能勾玉球
      ctx.fillStyle = '#06b6d4';
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.save();
      ctx.rotate(time * 6);
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(4, 0);
        ctx.lineTo(11, -3);
        ctx.lineTo(11, 3);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    } else {
      // 沉沒錢袋（千兩袋）
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.arc(0, 4, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(-7, -10, 14, 4);
      ctx.fillStyle = INK;
      ctx.font = '900 12px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('兩', 0, 5);
    }
    ctx.restore();
  }

  // ===== 和風浮世繪天空、奇象、斗笠浪人與可進化木舟 =====
  function drawSkyAndBoat(ctx, vw, surfaceY, time, boatX, rodTension = 0, phase = 'idle', opts = {}) {
    const activeEvent = opts.activeEvent || null;
    const boatTier = opts.boatTier || 0;
    const bladeLv = opts.bladeLv || 0;

    // 1. 浮世繪天幕漸層（支援三種動態奇象！）
    const pal = activeEvent ? activeEvent.skyPalette : ['#b54231', '#df7644', '#f2b163', '#f7deb0'];
    const skyTop = surfaceY - 920;
    const skyGrad = ctx.createLinearGradient(0, surfaceY - 520, 0, surfaceY + 12);
    skyGrad.addColorStop(0, pal[0]);
    skyGrad.addColorStop(0.35, pal[1]);
    skyGrad.addColorStop(0.72, pal[2]);
    skyGrad.addColorStop(1, pal[3]);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, skyTop, vw, 940);

    // 2. 旭日／滿月與浮世繪放射霞光
    const sunX = vw * 0.72;
    const sunY = surfaceY - 130;
    ctx.save();
    ctx.translate(sunX, sunY);
    const rayCount = activeEvent && activeEvent.id === 'moonlit_sea' ? 8 : 14;
    ctx.fillStyle = activeEvent && activeEvent.id === 'moonlit_sea'
      ? 'rgba(254, 249, 195, 0.06)'
      : 'rgba(255, 244, 212, 0.13)';
    for (let i = 0; i < rayCount; i++) {
      const a = (i / rayCount) * Math.PI * 2 + time * 0.04;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, Math.max(vw, 900), a, a + (Math.PI / rayCount) * 0.65);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    const sunGlow = ctx.createRadialGradient(sunX, sunY, 16, sunX, sunY, 185);
    sunGlow.addColorStop(0, activeEvent ? activeEvent.sunColor : 'rgba(255, 248, 214, 0.96)');
    sunGlow.addColorStop(0.42, activeEvent && activeEvent.id === 'moonlit_sea' ? 'rgba(199, 210, 254, 0.35)' : 'rgba(255, 190, 108, 0.45)');
    sunGlow.addColorStop(1, 'rgba(255, 160, 100, 0)');
    ctx.fillStyle = sunGlow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 185, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = activeEvent ? activeEvent.sunColor : '#fff4cc';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 54, 0, Math.PI * 2);
    ctx.fill();

    // 月夜奇象：繁星與緩緩升空的和風天燈
    if (activeEvent && activeEvent.id === 'moonlit_sea') {
      ctx.fillStyle = 'rgba(254, 249, 195, 0.72)';
      for (let i = 0; i < 24; i++) {
        const sx = ((i * 173) % vw);
        const sy = surfaceY - 80 - ((i * 89) % 340);
        const tw = 1.2 + Math.sin(time * 3 + i) * 0.9;
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(0.5, tw), 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < 6; i++) {
        const lx = ((i * 230 + time * 10) % (vw + 100)) - 50;
        const ly = surfaceY - 95 - ((i * 67 + time * 14) % 240);
        ctx.save();
        ctx.translate(lx, ly);
        ctx.fillStyle = '#fb923c';
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.4;
        roundRect(ctx, -8, -11, 16, 22, 4);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // 3. 浮世繪金邊瑞雲紋
    for (let i = 0; i < 5; i++) {
      const cx = ((i * 310 + time * (8 + i * 2.2)) % (vw + 280)) - 140;
      const cy = surfaceY - 195 - (i % 3) * 64;
      ctx.save();
      ctx.fillStyle = activeEvent && activeEvent.id === 'moonlit_sea'
        ? 'rgba(148, 163, 184, 0.2)'
        : 'rgba(247, 236, 213, 0.44)';
      ctx.strokeStyle = activeEvent && activeEvent.id === 'moonlit_sea'
        ? 'rgba(226, 232, 240, 0.16)'
        : 'rgba(180, 110, 50, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(cx, cy, 108, 18, 9) : roundRect(ctx, cx, cy, 108, 18, 9);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      roundRect(ctx, cx + 22, cy - 11, 66, 15, 8);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 4. 遠山富士山影剪影（極淡遠景，和風韻味滿點！）
    ctx.fillStyle = activeEvent && activeEvent.id === 'moonlit_sea'
      ? 'rgba(15, 23, 42, 0.55)'
      : 'rgba(110, 48, 42, 0.24)';
    ctx.beginPath();
    ctx.moveTo(vw * 0.02, surfaceY + 4);
    ctx.quadraticCurveTo(vw * 0.14, surfaceY - 22, vw * 0.2, surfaceY - 96);
    ctx.lineTo(vw * 0.23, surfaceY - 96);
    ctx.quadraticCurveTo(vw * 0.29, surfaceY - 22, vw * 0.42, surfaceY + 4);
    ctx.closePath();
    ctx.fill();
    // 山頂殘雪
    ctx.fillStyle = 'rgba(255, 248, 235, 0.42)';
    ctx.beginPath();
    ctx.moveTo(vw * 0.2, surfaceY - 96);
    ctx.lineTo(vw * 0.23, surfaceY - 96);
    ctx.lineTo(vw * 0.246, surfaceY - 70);
    ctx.lineTo(vw * 0.225, surfaceY - 77);
    ctx.lineTo(vw * 0.215, surfaceY - 68);
    ctx.lineTo(vw * 0.203, surfaceY - 76);
    ctx.lineTo(vw * 0.184, surfaceY - 70);
    ctx.closePath();
    ctx.fill();

    // 5. 遠處海鳥剪影
    ctx.strokeStyle = activeEvent && activeEvent.id === 'moonlit_sea'
      ? 'rgba(226, 232, 240, 0.5)'
      : 'rgba(56, 26, 22, 0.58)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const gx = ((i * 360 + time * (28 + i * 7)) % (vw + 160)) - 80;
      const gy = surfaceY - 175 - i * 44 + Math.sin(time * 2.8 + i) * 7;
      const flap = Math.sin(time * 6.5 + i * 2) * 5;
      ctx.beginPath();
      ctx.moveTo(gx - 11, gy + flap);
      ctx.quadraticCurveTo(gx - 4, gy - 4, gx, gy);
      ctx.quadraticCurveTo(gx + 4, gy - 4, gx + 11, gy + flap);
      ctx.stroke();
    }

    // 6. 和風木舟與斗笠浪人（隨 boatTier 與 bladeLv 進化！）
    const bobY = Math.sin(time * 2.4) * 5;
    const tilt = Math.sin(time * 2.4 - 0.5) * 0.05 + rodTension * 0.085;
    const bx = boatX;
    const by = surfaceY + bobY - 4;

    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(tilt);

    // Tier 5: 神龍金光護舟
    if (boatTier >= 5) {
      const aura = ctx.createRadialGradient(0, -18, 12, 0, -18, 92);
      aura.addColorStop(0, 'rgba(254, 240, 138, 0.36)');
      aura.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, -18, 92, 0, Math.PI * 2);
      ctx.fill();
    }

    // Tier 3+: 船尾「大漁」旗幟
    if (boatTier >= 3) {
      ctx.strokeStyle = '#3b2412';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-46, -12);
      ctx.lineTo(-54, -74);
      ctx.stroke();
      const waveFlag = Math.sin(time * 5.2) * 4;
      ctx.fillStyle = '#b91c1c';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-54, -72);
      ctx.quadraticCurveTo(-76, -74 + waveFlag, -94, -68 + waveFlag);
      ctx.lineTo(-92, -46 + waveFlag);
      ctx.quadraticCurveTo(-74, -50 + waveFlag, -51, -48);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.font = '900 11px serif';
      ctx.textAlign = 'center';
      ctx.fillText('大漁', -73, -55 + waveFlag * 0.7);
    }

    // 斗笠浪人漁夫（藍色和風羽織＋朱紅腰帶＋竹編斗笠）
    ctx.fillStyle = boatTier >= 4 ? '#7f1d1d' : '#1e3a5f';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    roundRect(ctx, -17, -42, 26, 29, 6);
    ctx.fill();
    ctx.stroke();
    // 朱紅腰帶
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(-17, -24, 26, 5);
    // 浪人頭臉
    ctx.fillStyle = '#fde6c4';
    ctx.beginPath();
    ctx.arc(-4, -50, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // 經典尖頂竹編斗笠（笠）
    ctx.fillStyle = '#d9a452';
    ctx.beginPath();
    ctx.moveTo(-28, -53);
    ctx.quadraticCurveTo(-4, -73, 20, -53);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // 斗笠紋線
    ctx.strokeStyle = 'rgba(60,36,18,0.5)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-4, -63);
    ctx.lineTo(-14, -53);
    ctx.moveTo(-4, -63);
    ctx.lineTo(6, -53);
    ctx.stroke();

    // 空中斬擊階段：浪人拔出居合太刀擺架式！
    if (phase === 'sky') {
      ctx.save();
      ctx.translate(10, -34);
      ctx.rotate(-0.65 + Math.sin(time * 18) * 0.2);
      ctx.strokeStyle = bladeLv >= 3 ? '#fef08a' : '#f8fafc';
      ctx.shadowColor = '#fbbf24';
      ctx.shadowBlur = bladeLv >= 2 ? 12 : 4;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(22, -16, 46, -24);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.restore();
    }

    // 和風黑漆竹釣竿（隨拉力真實彎曲）
    const tipX = 56;
    const tipY = -68 + rodTension * 32;
    ctx.strokeStyle = boatTier >= 2 ? '#b45309' : '#3b2412';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(6, -30);
    ctx.quadraticCurveTo(36, -60, tipX, tipY);
    ctx.stroke();

    // 浮世繪和船木舟本體
    ctx.fillStyle = boatTier >= 1 ? '#5c331c' : '#6e4228';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-58, -14);
    ctx.lineTo(54, -14);
    ctx.lineTo(66, -22); // 船頭和風翹首
    ctx.lineTo(44, 13);
    ctx.lineTo(-42, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 船身飾條（Tier 1+ 鑲金邊）
    ctx.fillStyle = boatTier >= 1 ? '#fbbf24' : CREAM;
    ctx.fillRect(-49, -9, 98, 4.5);

    // Tier 2+: 船頭暖光和風紅提燈
    if (boatTier >= 2) {
      const sway = Math.sin(time * 3.4) * 2.5;
      ctx.strokeStyle = '#3b2412';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(58, -19);
      ctx.lineTo(66, -42);
      ctx.lineTo(72 + sway, -34);
      ctx.stroke();

      const lg = ctx.createRadialGradient(72 + sway, -26, 2, 72 + sway, -26, 26);
      lg.addColorStop(0, 'rgba(254, 215, 170, 0.72)');
      lg.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(72 + sway, -26, 26, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#dc2626';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(72 + sway, -26, 6.5, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();

    const cosT = Math.cos(tilt);
    const sinT = Math.sin(tilt);
    const localTipX = 56;
    const localTipY = -68 + rodTension * 32;
    return {
      rodTipX: bx + localTipX * cosT - localTipY * sinT,
      rodTipY: by + localTipX * sinT + localTipY * cosT,
    };
  }

  // ===== 5 層海域浮世繪視差背景裝飾（海草/鳥居/沉船/火山/龍宮） =====
  function drawBiomeScenery(ctx, biome, y0, y1, vw, time) {
    ctx.save();
    if (biome.scenery === 'kelp') {
      // 淺海搖曳海帶與珊瑚丘
      ctx.fillStyle = 'rgba(10, 38, 56, 0.42)';
      for (let i = 0; i < 6; i++) {
        const x = vw * (0.06 + i * 0.175);
        const h = 110 + (i % 3) * 45;
        const sway = Math.sin(time * 1.8 + i) * 14;
        ctx.beginPath();
        ctx.moveTo(x - 10, y1);
        ctx.quadraticCurveTo(x + sway, y1 - h * 0.5, x + sway * 0.7, y1 - h);
        ctx.quadraticCurveTo(x + 14 + sway, y1 - h * 0.5, x + 12, y1);
        ctx.closePath();
        ctx.fill();
      }
    } else if (biome.scenery === 'torii') {
      // 沉沒海底朱紅鳥居剪影（兩座左右錯落，超有浮世繪神祕感！）
      drawSunkenTorii(ctx, vw * 0.18, y0 + 280, 1.05, 'rgba(15, 34, 54, 0.52)');
      drawSunkenTorii(ctx, vw * 0.82, y0 + 820, 1.25, 'rgba(13, 28, 46, 0.58)');
    } else if (biome.scenery === 'shipwreck') {
      // 幽藍龍淵：沉沒江戶和船殘骸剪影
      ctx.save();
      ctx.translate(vw * 0.76, y0 + 480);
      ctx.rotate(-0.18);
      ctx.fillStyle = 'rgba(8, 13, 30, 0.56)';
      ctx.beginPath();
      ctx.moveTo(-110, 0);
      ctx.lineTo(120, -10);
      ctx.lineTo(85, 42);
      ctx.lineTo(-85, 42);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(-10, -125, 10, 125);
      ctx.fillRect(-62, -92, 110, 8);
      ctx.restore();
    } else if (biome.scenery === 'volcano') {
      // 赤炎海溝：兩側熔岩火山岩壁與微微發光裂隙
      ctx.fillStyle = 'rgba(30, 7, 10, 0.55)';
      ctx.beginPath();
      ctx.moveTo(0, y0);
      ctx.lineTo(85, y0 + 400);
      ctx.lineTo(40, y0 + 900);
      ctx.lineTo(110, y1);
      ctx.lineTo(0, y1);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(vw, y0);
      ctx.lineTo(vw - 95, y0 + 500);
      ctx.lineTo(vw - 45, y0 + 1000);
      ctx.lineTo(vw - 120, y1);
      ctx.lineTo(vw, y1);
      ctx.closePath();
      ctx.fill();

      // 熔岩橘紅脈動
      ctx.strokeStyle = `rgba(251, 146, 60, ${0.28 + Math.sin(time * 3) * 0.14})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(22, y0 + 360);
      ctx.lineTo(60, y0 + 520);
      ctx.lineTo(32, y0 + 700);
      ctx.moveTo(vw - 26, y0 + 520);
      ctx.lineTo(vw - 68, y0 + 740);
      ctx.stroke();
    } else if (biome.scenery === 'palace') {
      // 失落龍宮：海底龍宮城樓剪影與金色神光微塵（分佈在深淵多個深度）
      for (const offset of [950, 2600, 4400]) {
        const py = y0 + offset;
        if (py > y1) continue;
        ctx.save();
        ctx.translate(vw * (offset === 2600 ? 0.28 : (offset === 4400 ? 0.72 : 0.5)), py);
        ctx.fillStyle = 'rgba(254, 240, 138, 0.08)';
        ctx.beginPath();
        ctx.arc(0, -40, 240, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(18, 12, 30, 0.68)';
        for (let tier = 0; tier < 3; tier++) {
          const w = 220 - tier * 48;
          const ty = -tier * 58;
          ctx.beginPath();
          ctx.moveTo(-w * 0.62, ty);
          ctx.quadraticCurveTo(0, ty - 28, w * 0.62, ty);
          ctx.lineTo(w * 0.48, ty + 16);
          ctx.lineTo(-w * 0.48, ty + 16);
          ctx.closePath();
          ctx.fill();
          ctx.fillRect(-w * 0.36, ty + 16, w * 0.72, 42);
        }
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function drawSunkenTorii(ctx, x, y, scale, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = color;
    // 上方笠木微彎
    ctx.beginPath();
    ctx.moveTo(-88, -14);
    ctx.quadraticCurveTo(0, 4, 88, -14);
    ctx.lineTo(80, 4);
    ctx.quadraticCurveTo(0, 16, -80, 4);
    ctx.closePath();
    ctx.fill();
    // 貫木
    ctx.fillRect(-68, 22, 136, 11);
    // 雙柱
    ctx.fillRect(-52, 4, 15, 145);
    ctx.fillRect(37, 4, 15, 145);
    ctx.restore();
  }

  // ===== 浮世繪捲浪表層 =====
  function drawUkiyoeWaves(ctx, vw, surfaceY, time) {
    ctx.save();
    // 後層深普魯士藍海浪
    ctx.fillStyle = 'rgba(20, 62, 92, 0.55)';
    ctx.beginPath();
    ctx.moveTo(0, surfaceY + 34);
    for (let x = 0; x <= vw + 24; x += 24) {
      const y = surfaceY - 3 + Math.sin(x * 0.014 + time * 2.1) * 7;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(vw, surfaceY + 34);
    ctx.closePath();
    ctx.fill();

    // 前層暖金反光與北齋風浪花白邊
    ctx.fillStyle = 'rgba(247, 236, 213, 0.25)';
    ctx.beginPath();
    ctx.moveTo(0, surfaceY + 26);
    for (let x = 0; x <= vw + 22; x += 22) {
      const y = surfaceY + Math.sin(x * 0.018 + time * 2.7) * 6.5;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(vw, surfaceY + 26);
    ctx.closePath();
    ctx.fill();

    // 粗筆觸和紙白浪線
    ctx.strokeStyle = CREAM;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    for (let x = 0; x <= vw + 20; x += 20) {
      const y = surfaceY + Math.sin(x * 0.018 + time * 2.7) * 6.5;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // 左右角落裝飾性北齋小捲浪花
    drawWaveCrest(ctx, 42, surfaceY + 4 + Math.sin(time * 2.5) * 3, 1);
    drawWaveCrest(ctx, vw - 42, surfaceY + 4 + Math.cos(time * 2.5) * 3, -1);
    ctx.restore();
  }

  function drawWaveCrest(ctx, x, y, dir) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    ctx.fillStyle = '#1d5678';
    ctx.strokeStyle = CREAM;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-36, 12);
    ctx.quadraticCurveTo(-8, -28, 28, -14);
    ctx.quadraticCurveTo(10, -4, 22, 6);
    ctx.quadraticCurveTo(4, 14, -36, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  return {
    getWashiPattern,
    drawFish,
    drawSlicedHalf,
    drawPickup,
    drawSkyAndBoat,
    drawBiomeScenery,
    drawUkiyoeWaves,
    roundRect,
  };
})();
