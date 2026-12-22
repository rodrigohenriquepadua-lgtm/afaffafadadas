// SCENES: biblioteca reutilizável de cenários do canal/projeto.
//   - SCENES.camp(ctx, t, opts): aldeia no topo da colina, poço de pedra e tenda de pastor
//   - SCENES.palace(ctx, t, opts): pátio do palácio real com muralha, colunas e tapete vermelho
//   - Peças modulares expostas para compor novos cenários facilmente.
// Tudo é função pura (nenhum estado), compatível com renderização paralela.
(function () {
  const INK = '#1E1915';

  // ---------- utilitários ----------
  const lerp = (a, b, k) => a + (b - a) * k;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mixHex = (a, b, k) => {
    const A = hex(a), B = hex(b);
    return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], k))).join(',')})`;
  };

  function metric(ctx, opts = {}) {
    const W = opts.W ?? ctx.canvas.width;
    const H = opts.H ?? ctx.canvas.height;
    const K = opts.K ?? Math.max(0.68, Math.min(W / 1920, H / 1080));
    const groundY = opts.groundY ?? Math.round((H * 800) / 1080);
    return { W, H, K, groundY };
  }

  function poly(ctx, pts, fill, lw = 4, stroke = INK) {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (lw > 0 && stroke) {
      ctx.lineWidth = lw;
      ctx.strokeStyle = stroke;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }

  function rrect(ctx, x, y, w, h, r, fill, lw = 4, stroke = INK) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (lw > 0 && stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
  }

  function ellipse(ctx, cx, cy, rx, ry, fill, lw = 0, rot = 0, stroke = INK) {
    ctx.save();
    ctx.translate(cx, cy);
    if (rot) ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (lw > 0 && stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
    ctx.restore();
  }

  // ---------- céu, sol e nuvens ----------
  function sky(ctx, W, H, groundY, opts = {}) {
    const day = clamp(opts.daylight ?? 1);
    const topCol = mixHex('#F0B384', '#1885E8', day);
    const midCol = mixHex('#F7CFA1', '#45AEF5', day);
    const botCol = mixHex('#FCE6C2', '#A8E5FC', day);
    const g = ctx.createLinearGradient(0, 0, 0, Math.max(10, groundY));
    g.addColorStop(0, topCol);
    g.addColorStop(0.55, midCol);
    g.addColorStop(1, botCol);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  function sun(ctx, x, y, r, t = 0, opts = {}) {
    const pulse = 1 + 0.03 * Math.sin(t * 2.1);
    const glow = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 2.7 * pulse);
    glow.addColorStop(0, 'rgba(255, 246, 178, 0.92)');
    glow.addColorStop(0.45, 'rgba(255, 232, 130, 0.42)');
    glow.addColorStop(1, 'rgba(255, 232, 130, 0)');
    ctx.save();
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, r * 2.7 * pulse, 0, Math.PI * 2);
    ctx.fill();

    const disk = ctx.createRadialGradient(x - r * 0.15, y - r * 0.15, r * 0.1, x, y, r);
    disk.addColorStop(0, '#FFFBE0');
    disk.addColorStop(0.75, '#FFEC8A');
    disk.addColorStop(1, mixHex('#FCD26A', '#FFE37A', clamp(opts.daylight ?? 1)));
    ctx.fillStyle = disk;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function cloud(ctx, x, y, s = 1, alpha = 0.96) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.globalAlpha = alpha;
    // base reta recortada acima de y = 16
    ctx.beginPath();
    ctx.rect(-140, -100, 280, 118);
    ctx.clip();

    const puffs = [[-54, 6, 30], [-18, -14, 40], [22, -4, 34], [58, 10, 26]];
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    puffs.forEach(([px, py, pr]) => {
      ctx.moveTo(px + pr, py);
      ctx.arc(px, py, pr, 0, Math.PI * 2);
    });
    ctx.rect(-72, 2, 144, 24);
    ctx.fill();

    // leve sombreado azulado na base plana
    ctx.fillStyle = '#D5F0FB';
    ctx.fillRect(-100, 10, 200, 12);
    ctx.restore();
  }

  // ---------- vegetação (arbustos cel-shaded, cipreste, palmeira) ----------
  function bush(ctx, x, y, s = 1, opts = {}) {
    const {
      dark = '#2B6130',
      mid = '#4C9B3A',
      hi = '#77C24B',
      lw = 4.2,
      flip = 1,
      puffs = [[-48, -6, 34], [-18, -32, 38], [20, -28, 36], [52, -4, 32], [0, 4, 44]],
    } = opts;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s * flip, s);

    // 1. silhueta unificada de contorno (sem linhas internas entre bolas)
    if (lw > 0) {
      ctx.fillStyle = INK;
      puffs.forEach(([px, py, pr]) => {
        ctx.beginPath();
        ctx.arc(px, py, pr + lw, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    // 2. sombra base
    ctx.fillStyle = dark;
    puffs.forEach(([px, py, pr]) => {
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    });
    // 3. tom médio deslocado para cima
    ctx.fillStyle = mid;
    puffs.forEach(([px, py, pr]) => {
      ctx.beginPath();
      ctx.arc(px - 2, py - 5, pr * 0.84, 0, Math.PI * 2);
      ctx.fill();
    });
    // 4. brilho solar superior
    ctx.fillStyle = hi;
    puffs.slice(1, 4).forEach(([px, py, pr]) => {
      ctx.beginPath();
      ctx.arc(px + 2, py - pr * 0.34, pr * 0.44, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function cypress(ctx, x, y, h = 150, s = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    // tronco
    rrect(ctx, -6, -24, 12, 26, 2, '#5F3A1D', 3);
    // copa afunilada em gota
    ctx.beginPath();
    ctx.moveTo(0, -h);
    ctx.bezierCurveTo(26, -h * 0.65, 32, -h * 0.25, 10, -18);
    ctx.lineTo(-10, -18);
    ctx.bezierCurveTo(-32, -h * 0.25, -26, -h * 0.65, 0, -h);
    ctx.closePath();
    ctx.fillStyle = '#2A6332';
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#4B9642';
    ctx.beginPath();
    ctx.ellipse(8, -h * 0.56, 16, h * 0.38, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.lineWidth = 3.6;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.restore();
  }

  function palm(ctx, x, y, h = 290, bend = 26, t = 0, s = 1) {
    const sway = Math.sin(t * 1.4 + x * 0.01) * 6;
    const topX = bend + sway;
    const topY = -h;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);

    // tronco curvo segmentado
    ctx.beginPath();
    ctx.moveTo(-16, 0);
    ctx.quadraticCurveTo(bend * 0.2 - 12, -h * 0.55, topX - 9, topY);
    ctx.lineTo(topX + 9, topY);
    ctx.quadraticCurveTo(bend * 0.2 + 16, -h * 0.55, 18, 0);
    ctx.closePath();
    ctx.fillStyle = '#9D6633';
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#754821';
    ctx.fillRect(-40, -h - 10, 44, h + 20);
    ctx.strokeStyle = '#533115';
    ctx.lineWidth = 2.6;
    for (let i = 1; i < 11; i++) {
      const k = i / 11;
      const sy = -h * k;
      const sx = bend * 0.2 * 2 * (1 - k) * k + topX * k * k;
      ctx.beginPath();
      ctx.moveTo(sx - 24, sy + 4);
      ctx.quadraticCurveTo(sx, sy - 2, sx + 24, sy + 4);
      ctx.stroke();
    }
    ctx.restore();
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    ctx.beginPath();
    ctx.moveTo(-16, 0);
    ctx.quadraticCurveTo(bend * 0.2 - 12, -h * 0.55, topX - 9, topY);
    ctx.lineTo(topX + 9, topY);
    ctx.quadraticCurveTo(bend * 0.2 + 16, -h * 0.55, 18, 0);
    ctx.closePath();
    ctx.stroke();

    // folhas (frondes)
    const fronds = [-2.65, -2.05, -1.25, -0.5, 0.08, 0.58, 2.75];
    fronds.forEach((ang, i) => {
      const len = (i % 2 === 0 ? 112 : 96);
      const a = ang + Math.sin(t * 1.6 + i) * 0.035;
      const dir = Math.cos(a) >= 0 ? 1 : -1;
      const tipX = topX + Math.cos(a) * len;
      const tipY = topY + Math.sin(a) * len * 0.72 + 24;
      const cx1 = topX + Math.cos(a) * len * 0.45;
      const cy1 = topY + Math.sin(a) * len * 0.45 - 24;
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      ctx.quadraticCurveTo(cx1, cy1, tipX, tipY);
      ctx.quadraticCurveTo(cx1 + dir * 4, cy1 + 26, topX, topY + 6);
      ctx.closePath();
      ctx.fillStyle = i % 2 === 0 ? '#4B9B3A' : '#357A2E';
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = INK;
      ctx.stroke();
    });

    // cocos
    [[-8, 6], [6, 8], [0, 14]].forEach(([dx, dy]) => {
      ellipse(ctx, topX + dx, topY + dy, 8, 8.5, '#6C3F1E', 2.8);
    });
    ctx.restore();
  }

  // ---------- peças do cenário: poço, tenda, estandarte, vaso ----------
  function well(ctx, x, y, t = 0, s = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);

    // sombra de contato
    ellipse(ctx, 4, 4, 134, 24, 'rgba(65, 38, 18, 0.28)');

    // postes laterais de madeira
    rrect(ctx, -104, -296, 22, 186, 4, '#8A5124', 4.5);
    rrect(ctx, 82, -296, 22, 186, 4, '#8A5124', 4.5);
    // mão-francesa simples nos apoios
    poly(ctx, [[-82, -242], [-56, -276], [-44, -276], [-82, -222]], '#74421D', 3.5);
    poly(ctx, [[82, -242], [56, -276], [44, -276], [82, -222]], '#74421D', 3.5);
    // travessa horizontal
    rrect(ctx, -130, -296, 260, 22, 6, '#9B5E2A', 4.5);

    // corda enrolada e balde pendurado
    for (let i = -2; i <= 2; i++) {
      rrect(ctx, i * 10 - 5, -300, 10, 30, 4, '#D9B16C', 2.6);
    }
    const swing = Math.sin(t * 1.8) * 0.04;
    ctx.save();
    ctx.translate(0, -272);
    ctx.rotate(swing);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 74); ctx.stroke();
    ctx.strokeStyle = '#DFBA73';
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 74); ctx.stroke();
    // alça e balde
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.arc(0, 96, 23, Math.PI, 0, false); ctx.stroke();
    poly(ctx, [[-24, 96], [24, 96], [19, 134], [-19, 134]], '#8C5427', 3.8);
    ctx.strokeStyle = '#33261E';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-22, 108); ctx.lineTo(22, 108);
    ctx.moveTo(-20, 124); ctx.lineTo(20, 124);
    ctx.stroke();
    ctx.restore();

    // abertura escura interna e parede cilíndrica do poço
    ellipse(ctx, 0, -124, 118, 28, '#293740', 4.5);

    ctx.beginPath();
    ctx.moveTo(-124, -124);
    ctx.lineTo(-124, -22);
    ctx.quadraticCurveTo(0, 34, 124, -22);
    ctx.lineTo(124, -124);
    ctx.closePath();
    const wg = ctx.createLinearGradient(-124, 0, 124, 0);
    wg.addColorStop(0, '#9E968A');
    wg.addColorStop(0.32, '#CFC8BA');
    wg.addColorStop(0.75, '#DCD6CA');
    wg.addColorStop(1, '#ADA498');
    ctx.fillStyle = wg;
    ctx.fill();

    // blocos de pedra em fileiras
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = 'rgba(42, 34, 28, 0.72)';
    ctx.lineWidth = 3;
    const rows = [-96, -66, -36];
    rows.forEach((ry, ri) => {
      ctx.beginPath();
      ctx.moveTo(-132, ry);
      ctx.quadraticCurveTo(0, ry + 26, 132, ry);
      ctx.stroke();
      const offset = ri % 2 === 0 ? 0 : 28;
      for (let bx = -100 + offset; bx < 110; bx += 54) {
        const yOff = (1 - Math.abs(bx) / 132) * 14;
        ctx.beginPath();
        ctx.moveTo(bx, ry - 26 + yOff);
        ctx.lineTo(bx, ry + 4 + yOff);
        ctx.stroke();
      }
    });
    ctx.restore();

    ctx.lineWidth = 4.6;
    ctx.strokeStyle = INK;
    ctx.stroke();

    // borda superior espessa de pedra
    ctx.beginPath();
    ctx.ellipse(0, -124, 134, 30, 0, 0, Math.PI * 2);
    ctx.ellipse(0, -124, 96, 18, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#EAE4D8';
    ctx.fill('evenodd');
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = INK;
    ctx.beginPath(); ctx.ellipse(0, -124, 134, 30, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -124, 96, 18, 0, 0, Math.PI * 2); ctx.stroke();

    // ânfora de terracota na frente direita
    ctx.save();
    ctx.translate(92, 6);
    ellipse(ctx, 2, 16, 46, 11, 'rgba(65, 38, 18, 0.28)');
    ctx.beginPath();
    ctx.moveTo(-22, -74);
    ctx.bezierCurveTo(-58, -46, -54, 16, 0, 16);
    ctx.bezierCurveTo(54, 16, 58, -46, 22, -74);
    ctx.closePath();
    const jg = ctx.createLinearGradient(-46, -50, 46, 10);
    jg.addColorStop(0, '#E38C4D');
    jg.addColorStop(0.55, '#C0612A');
    jg.addColorStop(1, '#823D19');
    ctx.fillStyle = jg;
    ctx.fill();
    ctx.lineWidth = 4.2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ellipse(ctx, 0, -76, 28, 9, '#C0612A', 4);
    ellipse(ctx, 0, -77, 17, 5, '#4A2411', 2.4);
    // brilho
    ellipse(ctx, -20, -34, 8, 22, 'rgba(255, 224, 182, 0.36)', 0, 0.22);
    ctx.restore();

    ctx.restore();
  }

  function tent(ctx, x, y, s = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);

    // sombra no chão
    ellipse(ctx, 14, 12, 240, 26, 'rgba(72, 42, 18, 0.26)');

    // estacas inclinadas esquerda e direita
    ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-206, -180); ctx.lineTo(-278, 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(192, -182); ctx.lineTo(258, 12); ctx.stroke();
    ctx.strokeStyle = '#8F5627'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-206, -180); ctx.lineTo(-278, 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(192, -182); ctx.lineTo(258, 12); ctx.stroke();

    // barraca/lona principal
    poly(ctx, [[-216, -24], [-194, -180], [0, -296], [202, -176], [228, -14], [-216, -24]], '#E9D3A6', 4.8);
    // face direita mais sombreada
    poly(ctx, [[0, -296], [202, -176], [228, -14], [52, -18], [0, -296]], '#D8BB86', 3.6);
    // faixa frontal esquerda iluminada
    poly(ctx, [[-216, -24], [-194, -180], [0, -296], [-48, -18]], '#F4E3BF', 3.6);
    // abertura escura triangular
    poly(ctx, [[-58, -18], [-12, -176], [56, -18]], '#381E11', 4.2);
    // dobra/linhas sutis da lona
    ctx.strokeStyle = 'rgba(130, 92, 48, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -296); ctx.lineTo(-104, -22);
    ctx.moveTo(0, -296); ctx.lineTo(136, -16);
    ctx.stroke();

    // barra horizontal frontal e manta vermelha listrada
    ctx.strokeStyle = INK; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(138, -206); ctx.lineTo(144, 10); ctx.stroke();
    ctx.strokeStyle = '#7D4920'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(138, -206); ctx.lineTo(144, 10); ctx.stroke();

    ctx.save();
    ctx.translate(106, -198);
    rrect(ctx, -38, 0, 76, 136, 6, '#A62B24', 4);
    ctx.fillStyle = '#E5B248';
    ctx.fillRect(-35, 22, 70, 10);
    ctx.fillRect(-35, 92, 70, 12);
    ctx.fillStyle = '#6E1915';
    ctx.fillRect(-35, 42, 70, 16);
    ctx.fillRect(-35, 110, 70, 8);
    // franjas inferiores
    ctx.strokeStyle = '#E5B248';
    ctx.lineWidth = 3;
    for (let fx = -28; fx <= 28; fx += 9) {
      ctx.beginPath(); ctx.moveTo(fx, 136); ctx.lineTo(fx, 149); ctx.stroke();
    }
    ctx.restore();

    // dois barris à esquerda
    [[-248, 12, 0.85], [-198, 22, 1]].forEach(([bx, by, bs]) => {
      ctx.save();
      ctx.translate(bx, by);
      ctx.scale(bs, bs);
      rrect(ctx, -28, -74, 56, 76, 16, '#9B5B2A', 4);
      ctx.strokeStyle = '#36271F'; ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(-27, -54); ctx.lineTo(27, -54);
      ctx.moveTo(-27, -20); ctx.lineTo(27, -20);
      ctx.stroke();
      ctx.restore();
    });

    // banquinho de madeira
    ctx.save();
    ctx.translate(58, 42);
    poly(ctx, [[-34, -44], [-42, 4], [-32, 4], [-24, -44]], '#7D4B24', 3.5);
    poly(ctx, [[34, -44], [42, 4], [32, 4], [24, -44]], '#7D4B24', 3.5);
    rrect(ctx, -46, -56, 92, 18, 4, '#B5763D', 4);
    ctx.restore();

    // cesto de vime trançado
    ctx.save();
    ctx.translate(154, 48);
    poly(ctx, [[-44, -64], [44, -64], [34, 8], [-34, 8]], '#CA8F46', 4);
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = 'rgba(92, 56, 20, 0.55)';
    ctx.lineWidth = 2.6;
    for (let cy = -50; cy <= 0; cy += 12) {
      ctx.beginPath(); ctx.moveTo(-48, cy); ctx.lineTo(48, cy); ctx.stroke();
    }
    for (let cx = -32; cx <= 32; cx += 14) {
      ctx.beginPath(); ctx.moveTo(cx, -64); ctx.lineTo(cx, 12); ctx.stroke();
    }
    ctx.restore();
    ellipse(ctx, 0, -64, 44, 9, '#B27A37', 3.8);
    ctx.restore();

    ctx.restore();
  }

  function banner(ctx, x, y, w, h, t = 0) {
    const sway = Math.sin(t * 2.0 + x * 0.02) * 5;
    ctx.save();
    ctx.translate(x, y);

    // haste horizontal dourada
    rrect(ctx, -w * 0.62, -6, w * 1.24, 10, 4, '#D9A43D', 3.2);

    // corpo vermelho com ponta em V
    ctx.beginPath();
    ctx.moveTo(-w / 2, 0);
    ctx.lineTo(w / 2, 0);
    ctx.lineTo(w / 2 + sway, h * 0.78);
    ctx.lineTo(sway * 1.2, h);
    ctx.lineTo(-w / 2 + sway, h * 0.78);
    ctx.closePath();
    ctx.fillStyle = '#C82222';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    ctx.stroke();

    // moldura dourada interna
    const m = w * 0.11;
    ctx.beginPath();
    ctx.moveTo(-w / 2 + m, m);
    ctx.lineTo(w / 2 - m, m);
    ctx.lineTo(w / 2 - m + sway * 0.85, h * 0.74);
    ctx.lineTo(sway * 1.1, h - m * 1.5);
    ctx.lineTo(-w / 2 + m + sway * 0.85, h * 0.74);
    ctx.closePath();
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = '#F2C14E';
    ctx.stroke();

    // coroa dourada central
    const cy = h * 0.44;
    const cs = w * 0.3;
    ctx.save();
    ctx.translate(sway * 0.45, cy);
    poly(ctx, [
      [-cs, cs * 0.45],
      [-cs * 1.12, -cs * 0.38],
      [-cs * 0.42, cs * 0.04],
      [0, -cs * 0.56],
      [cs * 0.42, cs * 0.04],
      [cs * 1.12, -cs * 0.38],
      [cs, cs * 0.45],
    ], '#F7CE5B', 2.2, '#7D4E11');
    rrect(ctx, -cs * 0.96, cs * 0.46, cs * 1.92, cs * 0.24, 2, '#E8AE3B', 1.8, '#7D4E11');
    ctx.restore();

    ctx.restore();
  }

  function potPlant(ctx, x, y, s = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ellipse(ctx, 0, 2, 54, 10, 'rgba(65, 38, 18, 0.24)');
    // arbusto redondo
    bush(ctx, 0, -78, 0.88, { lw: 3.8, puffs: [[-34, -8, 28], [-12, -26, 30], [18, -22, 28], [38, -6, 26], [0, 0, 34]] });
    // vaso dourado arredondado
    ctx.beginPath();
    ctx.moveTo(-58, -64);
    ctx.quadraticCurveTo(-60, 0, -28, 4);
    ctx.lineTo(28, 4);
    ctx.quadraticCurveTo(60, 0, 58, -64);
    ctx.closePath();
    const pg = ctx.createLinearGradient(-58, -40, 58, 0);
    pg.addColorStop(0, '#F5BD4E');
    pg.addColorStop(0.55, '#DB8D32');
    pg.addColorStop(1, '#9E581A');
    ctx.fillStyle = pg;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    ctx.stroke();
    rrect(ctx, -64, -74, 128, 14, 7, '#F0B347', 3.8);
    ctx.restore();
  }

  // ---------- CENÁRIO 1: ALDEIA & ACAMPAMENTO NO CAMPO ----------
  function camp(ctx, t = 0, opts = {}) {
    const { W, H, K, groundY } = metric(ctx, opts);
    const daylight = clamp(opts.daylight ?? 1);
    const rise = clamp(opts.sunRise ?? 1);
    const showFg = opts.foreground ?? true;

    // 1. céu
    sky(ctx, W, H, groundY, { daylight });

    // 2. sol (sobe do horizonte se sunRise < 1)
    const sx = W * 0.64;
    const sy = lerp(groundY - 40 * K, H * 0.145, rise);
    sun(ctx, sx, sy, 68 * K, t, { daylight });

    // 3. nuvens suaves passando no céu
    const drift = (t * 8) % (W + 400);
    cloud(ctx, ((W * 0.32 + drift * 0.25) % (W + 320)) - 160, H * 0.17, 1.05 * K);
    cloud(ctx, ((W * 0.78 + drift * 0.18) % (W + 320)) - 160, H * 0.14, 0.92 * K);

    // 4. montanhas azuladas distantes
    poly(ctx, [
      [-40, groundY - 120 * K], [W * 0.24, groundY - 190 * K], [W * 0.56, groundY - 160 * K],
      [W * 0.78, groundY - 210 * K], [W + 40, groundY - 150 * K], [W + 40, groundY + 40], [-40, groundY + 40],
    ], mixHex('#CFA89E', '#7ABBE0', daylight), 0);

    // 5. colina ensolarada central + vilarejo de Belém no topo
    const vx = W * 0.46;
    const vy = groundY - 212 * K;
    const houses = [
      [-150, -34, 46, 56], [-108, -68, 52, 88], [-64, -46, 50, 68],
      [-24, -84, 58, 108], [26, -108, 66, 132], [78, -68, 54, 88], [122, -40, 48, 62],
    ];
    houses.forEach(([hx, hy, hw, hh]) => {
      rrect(ctx, vx + hx * K, vy + hy * K, hw * K, hh * K, 2, '#F2D8A6', 3.2 * K);
      ctx.fillStyle = '#C9A172';
      ctx.fillRect(vx + (hx + hw * 0.65) * K, vy + hy * K + 2, hw * 0.35 * K, hh * K - 4);
      // janelinha
      ctx.fillStyle = '#6B4E34';
      ctx.fillRect(vx + (hx + hw * 0.24) *
