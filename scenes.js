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
      ctx.fillRect(vx + (hx + hw * 0.24) * K, vy + (hy + 16) * K, 9 * K, 12 * K);
    });

    // colina principal dourada-verde
    ctx.beginPath();
    ctx.moveTo(-40, groundY - 40 * K);
    ctx.quadraticCurveTo(W * 0.16, groundY - 170 * K, W * 0.32, groundY - 165 * K);
    ctx.quadraticCurveTo(W * 0.48, groundY - 245 * K, W * 0.65, groundY - 140 * K);
    ctx.quadraticCurveTo(W * 0.85, groundY - 90 * K, W + 40, groundY - 160 * K);
    ctx.lineTo(W + 40, groundY + 60);
    ctx.lineTo(-40, groundY + 60);
    ctx.closePath();
    const hg = ctx.createLinearGradient(0, groundY - 240 * K, 0, groundY);
    hg.addColorStop(0, '#E1DF73');
    hg.addColorStop(0.55, '#B2C354');
    hg.addColorStop(1, '#7CA548');
    ctx.fillStyle = hg;
    ctx.fill();
    ctx.lineWidth = 4 * K;
    ctx.strokeStyle = INK;
    ctx.stroke();

    // linhas sutis das encostas e arbustos espalhados na colina
    ctx.strokeStyle = 'rgba(72, 102, 34, 0.4)';
    ctx.lineWidth = 3 * K;
    ctx.beginPath();
    ctx.moveTo(W * 0.25, groundY - 120 * K);
    ctx.quadraticCurveTo(W * 0.46, groundY - 175 * K, W * 0.62, groundY - 82 * K);
    ctx.stroke();

    cypress(ctx, W * 0.31, groundY - 140 * K, 175 * K, 0.88);
    cypress(ctx, W * 0.64, groundY - 115 * K, 140 * K, 0.78);
    bush(ctx, W * 0.40, groundY - 166 * K, 0.5 * K, { lw: 3 });
    bush(ctx, W * 0.52, groundY - 148 * K, 0.45 * K, { lw: 3 });
    bush(ctx, W * 0.60, groundY - 95 * K, 0.55 * K, { lw: 3 });

    // encosta esquerda mais próxima
    ctx.beginPath();
    ctx.moveTo(-40, groundY - 108 * K);
    ctx.quadraticCurveTo(W * 0.22, groundY - 138 * K, W * 0.46, groundY - 24 * K);
    ctx.lineTo(-40, groundY + 40);
    ctx.closePath();
    ctx.fillStyle = '#6EA644';
    ctx.fill();
    ctx.lineWidth = 4 * K;
    ctx.strokeStyle = INK;
    ctx.stroke();

    // 6. chão de terra arenosa do acampamento
    const fg = ctx.createLinearGradient(0, groundY - 40 * K, 0, H);
    fg.addColorStop(0, '#D49A51');
    fg.addColorStop(0.28, '#F0C579');
    fg.addColorStop(1, '#CE8B45');
    poly(ctx, [[-40, groundY - 36 * K], [W + 40, groundY - 36 * K], [W + 40, H + 40], [-40, H + 40]], fg, 4 * K);

    // tufinhos de grama e pedrinha no chão
    [[0.22, 22], [0.36, 48], [0.54, 18], [0.49, 68]].forEach(([fx, dy]) => {
      const gx = W * fx, gy = groundY + dy * K;
      poly(ctx, [[gx - 12 * K, gy], [gx - 6 * K, gy - 18 * K], [gx, gy - 4 * K], [gx + 6 * K, gy - 22 * K], [gx + 14 * K, gy]], '#528A37', 2.4);
    });
    ellipse(ctx, W * 0.72, groundY + 66 * K, 22 * K, 12 * K, '#A49B8E', 3.4);

    // 7. cerca de madeira atrás do poço
    const fx0 = 395 * K, fx1 = 760 * K, fy = groundY - 40 * K;
    ctx.save();
    for (let r = 0; r < 2; r++) {
      const ry = fy - (34 + r * 36) * K;
      poly(ctx, [[fx0, ry - 8 * K], [fx1, ry + 10 * K], [fx1, ry + 26 * K], [fx0, ry + 8 * K]], '#9E622A', 3.8 * K);
    }
    [0, 0.34, 0.68, 1].forEach((k) => {
      const px = lerp(fx0, fx1, k);
      const py = fy + lerp(-12, 10, k) * K;
      rrect(ctx, px - 10 * K, py - 92 * K, 20 * K, 98 * K, 4, '#8A5123', 3.8 * K);
    });
    ctx.restore();

    // 8. árvore à esquerda + poço de pedra + ânfora
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-20 * K, groundY + 20 * K);
    ctx.quadraticCurveTo(22 * K, groundY - 220 * K, -4 * K, groundY - 420 * K);
    ctx.quadraticCurveTo(75 * K, groundY - 460 * K, 180 * K, groundY - 520 * K);
    ctx.lineTo(158 * K, groundY - 560 * K);
    ctx.quadraticCurveTo(80 * K, groundY - 495 * K, 54 * K, groundY - 340 * K);
    ctx.quadraticCurveTo(96 * K, groundY - 190 * K, 132 * K, groundY + 20 * K);
    ctx.closePath();
    ctx.fillStyle = '#8A5226';
    ctx.fill();
    ctx.lineWidth = 4.6 * K;
    ctx.strokeStyle = INK;
    ctx.stroke();
    bush(ctx, 130 * K, 60 * K, 2.2 * K, {
      dark: '#2A632F', mid: '#4E9938', hi: '#78BF46', lw: 5,
      puffs: [[-105, -20, 56], [-45, -10, 62], [24, 18, 56], [85, -12, 52], [-12, -55, 62], [60, -52, 46]],
    });
    ctx.restore();

    well(ctx, 290 * K, groundY + 12 * K, t, 0.92 * K);

    // 9. palmeira atrás à direita + tenda de pastor + barris + banquinho + cesto
    palm(ctx, W - 40 * K, groundY - 10 * K, 480 * K, -70 * K, t, 1.05 * K);
    tent(ctx, W - 360 * K, groundY + 18 * K, 0.92 * K);

    // 10. folhagem e pedras de primeiro plano nos cantos inferiores
    if (showFg) {
      bush(ctx, 40 * K, H - 10 * K, 1.35 * K, { lw: 4.6 });
      ellipse(ctx, 16 * K, groundY + 110 * K, 78 * K, 52 * K, '#9A9288', 4.2);
      bush(ctx, W - 40 * K, H - 10 * K, 1.35 * K, { lw: 4.6, flip: -1 });
      ellipse(ctx, W - 125 * K, groundY + 115 * K, 64 * K, 42 * K, '#A69F93', 4.2);
    }
  }

  // ---------- CENÁRIO 2: PÁTIO DO PALÁCIO REAL ----------
  function drawColumn(ctx, x, topY, botY, w) {
    // base
    rrect(ctx, x - w * 0.68, botY - 22, w * 1.36, 22, 4, '#E8C592', 3.8);
    // fuste com gradiente cilíndrico
    const cg = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    cg.addColorStop(0, '#B88D68');
    cg.addColorStop(0.32, '#FAE5C1');
    cg.addColorStop(0.76, '#E9C89A');
    cg.addColorStop(1, '#A97F5D');
    rrect(ctx, x - w / 2, topY + 24, w, botY - topY - 46, 2, cg, 3.8);
    // capitel
    rrect(ctx, x - w * 0.68, topY, w * 1.36, 26, 4, '#F2D29E', 3.8);
  }

  function palace(ctx, t = 0, opts = {}) {
    const { W, H, K, groundY } = metric(ctx, opts);
    const daylight = clamp(opts.daylight ?? 1);
    const showFg = opts.foreground ?? true;

    // 1. céu e nuvens
    sky(ctx, W, H, groundY, { daylight });
    const drift = (t * 6) % (W + 400);
    cloud(ctx, ((W * 0.38 + drift * 0.22) % (W + 320)) - 160, H * 0.16, 0.9 * K);
    cloud(ctx, ((W * 0.60 + drift * 0.15) % (W + 320)) - 160, H * 0.25, 0.85 * K);

    // 2. prédios de fundo acima da muralha
    const gx = W * 0.47;
    const wallTop = groundY - 255 * K;
    [[ -80, -80, 62, 100], [-14, -104, 58, 124], [48, -74, 72, 92], [116, -64, 58, 84]].forEach(([dx, dy, bw, bh]) => {
      rrect(ctx, gx + dx * K, wallTop + dy * K, bw * K, bh * K, 2, '#F4DFB8', 3.2 * K);
    });

    // 3. muralha fortificada central + torres + portão em arco
    const mwL = gx - 420 * K, mwR = gx + 420 * K;
    rrect(ctx, mwL, wallTop, mwR - mwL, groundY - wallTop, 2, '#ECC893', 4 * K);
    // ameias da muralha
    for (let ax = mwL + 8 * K; ax < mwR - 20 * K; ax += 48 * K) {
      rrect(ctx, ax, wallTop - 22 * K, 28 * K, 24 * K, 2, '#F1D29F', 3.2 * K);
    }
    // duas torres guardiãs
    [-156, 156].forEach((off) => {
      const tx = gx + off * K;
      const tw = 96 * K;
      const ty = wallTop - 110 * K;
      rrect(ctx, tx - tw / 2, ty, tw, groundY - ty, 2, '#EBC48D', 4 * K);
      for (let i = -1; i <= 1; i++) {
        rrect(ctx, tx + i * 32 * K - 11 * K, ty - 22 * K, 22 * K, 24 * K, 2, '#F2D3A0', 3.2 * K);
      }
      rrect(ctx, tx - 8 * K, ty + 32 * K, 16 * K, 36 * K, 6, '#3B281B', 2.4 * K);
    });

    // portão central em arco
    const gw = 128 * K, gh = 165 * K;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(gx - gw / 2 - 14 * K, groundY);
    ctx.lineTo(gx - gw / 2 - 14 * K, groundY - gh * 0.56);
    ctx.arc(gx, groundY - gh * 0.56, gw / 2 + 14 * K, Math.PI, 0, false);
    ctx.lineTo(gx + gw / 2 + 14 * K, groundY);
    ctx.closePath();
    ctx.fillStyle = '#D9AF79'; ctx.fill();
    ctx.lineWidth = 4 * K; ctx.strokeStyle = INK; ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(gx - gw / 2, groundY);
    ctx.lineTo(gx - gw / 2, groundY - gh * 0.56);
    ctx.arc(gx, groundY - gh * 0.56, gw / 2, Math.PI, 0, false);
    ctx.lineTo(gx + gw / 2, groundY);
    ctx.closePath();
    ctx.fillStyle = '#754422'; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.strokeStyle = '#381D0D'; ctx.lineWidth = 3.2 * K;
    for (let px = -gw / 2 + 24 * K; px < gw / 2; px += 24 * K) {
      ctx.beginPath(); ctx.moveTo(gx + px, groundY - gh); ctx.lineTo(gx + px, groundY); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(gx, groundY - gh); ctx.lineTo(gx, groundY); ctx.stroke();
    ctx.restore();
    ctx.lineWidth = 4 * K; ctx.strokeStyle = INK; ctx.stroke();
    ellipse(ctx, gx - 14 * K, groundY - 68 * K, 5 * K, 5 * K, '#2B1A10', 2);
    ellipse(ctx, gx + 14 * K, groundY - 68 * K, 5 * K, 5 * K, '#2B1A10', 2);
    ctx.restore();

    // palmeiras, ciprestes e arbustos junto à muralha
    palm(ctx, gx - 275 * K, groundY - 12 * K, 270 * K, 36 * K, t, 0.9 * K);
    palm(ctx, gx + 275 * K, groundY - 8 * K, 185 * K, -26 * K, t, 0.78 * K);
    cypress(ctx, gx - 196 * K, groundY - 12 * K, 140 * K, 0.76 * K);
    bush(ctx, gx - 260 * K, groundY - 8 * K, 0.9 * K, { lw: 3.8 });
    bush(ctx, gx + 190 * K, groundY - 8 * K, 0.85 * K, { lw: 3.8 });

    // 4. piso pavimentado do pátio em perspectiva
    const pg = ctx.createLinearGradient(0, groundY, 0, H);
    pg.addColorStop(0, '#F5D59B');
    pg.addColorStop(0.55, '#E4BA82');
    pg.addColorStop(1, '#A98878');
    poly(ctx, [[-40, groundY], [W + 40, groundY], [W + 40, H + 40], [-40, H + 40]], pg, 4 * K);

    ctx.strokeStyle = 'rgba(110, 76, 48, 0.34)';
    ctx.lineWidth = 2.8 * K;
    for (let i = -5; i <= 5; i++) {
      ctx.beginPath();
      ctx.moveTo(gx + i * 70 * K, groundY);
      ctx.lineTo(gx + i * 240 * K, H);
      ctx.stroke();
    }
    [0.2, 0.45, 0.72].forEach((k) => {
      const ly = lerp(groundY, H, k);
      ctx.beginPath(); ctx.moveTo(-20, ly); ctx.lineTo(W + 20, ly); ctx.stroke();
    });

    // muretas baixas de pedra ao fundo
    rrect(ctx, gx - 420 * K, groundY - 56 * K, 220 * K, 58 * K, 2, '#E6BF89', 3.6 * K);
    rrect(ctx, gx + 150 * K, groundY - 56 * K, 180 * K, 58 * K, 2, '#E6BF89', 3.6 * K);

    // 5. ala esquerda: pórtico de colunas com estandartes vermelhos e vasos
    ctx.save();
    // degraus
    for (let i = 0; i < 3; i++) {
      const sy = groundY + (28 - i * 28) * K;
      poly(ctx, [[-20, sy], [(530 - i * 26) * K, sy], [(500 - i * 26) * K, sy + 28 * K], [-20, sy + 28 * K]], i === 0 ? '#E8C592' : '#F3D6A4', 3.6 * K);
    }
    // fundo escuro sombreado do pórtico
    poly(ctx, [[-20, 120 * K], [420 * K, 220 * K], [420 * K, groundY - 28 * K], [-20, groundY - 28 * K]], '#6E4C35', 3.6 * K);
    // colunas
    drawColumn(ctx, 90 * K, 150 * K, groundY - 28 * K, 56 * K);
    drawColumn(ctx, 285 * K, 200 * K, groundY - 28 * K, 48 * K);
    drawColumn(ctx, 438 * K, 236 * K, groundY - 28 * K, 40 * K);
    // cobertura / entablamento
    poly(ctx, [[-20, 50 * K], [472 * K, 198 * K], [472 * K, 240 * K], [-20, 152 * K]], '#F0C87D', 4 * K);
    poly(ctx, [[-20, 22 * K], [488 * K, 182 * K], [472 * K, 206 * K], [-20, 68 * K]], '#D9A04C', 4 * K);
    // estandartes vermelhos reais entre colunas
    banner(ctx, 185 * K, 184 * K, 84 * K, 210 * K, t);
    banner(ctx, 360 * K, 228 * K, 72 * K, 180 * K, t);
    // vasos dourados
    potPlant(ctx, 310 * K, groundY - 12 * K, 0.56 * K);
    potPlant(ctx, 398 * K, groundY - 4 * K, 0.68 * K);
    potPlant(ctx, 92 * K, groundY + 72 * K, 1.1 * K);
    ctx.restore();

    // 6. ala direita: fachada real + escadaria com tapete vermelho
    ctx.save();
    const rx = W - 620 * K;
    const baseY = groundY - 110 * K;
    // fachada e ameias
    rrect(ctx, rx, 95 * K, W - rx + 40, baseY - 95 * K, 2, '#EFC992', 4 * K);
    for (let ax = rx + 12 * K; ax < W; ax += 54 * K) {
      rrect(ctx, ax, 66 * K, 30 * K, 32 * K, 2, '#F4D49F', 3.4 * K);
    }
    // portal escuro
    rrect(ctx, W - 260 * K, 260 * K, 128 * K, baseY - 260 * K, 4, '#4B6378', 4 * K);
    // colunas da ala direita
    drawColumn(ctx, W - 465 * K, 210 * K, baseY, 44 * K);
    drawColumn(ctx, W - 340 * K, 200 * K, baseY, 48 * K);
    drawColumn(ctx, W - 180 * K, 190 * K, baseY, 50 * K);
    drawColumn(ctx, W - 48 * K, 182 * K, baseY, 52 * K);
    // entablamento superior
    poly(ctx, [[rx - 20 * K, 150 * K], [W + 20, 124 * K], [W + 20, 196 * K], [rx - 20 * K, 216 * K]], '#F0C87D', 4 * K);
    // estandartes vermelhos reais
    banner(ctx, W - 535 * K, 240 * K, 72 * K, 180 * K, t);
    banner(ctx, W - 102 * K, 224 * K, 84 * K, 210 * K, t);

    // 4 degraus largos em direção ao pátio
    const stTopL = W - 430 * K, stTopR = W - 110 * K;
    for (let i = 0; i < 4; i++) {
      const ty = baseY + i * 38 * K;
      const sh = 38 * K;
      const xl = stTopL - i * 44 * K;
      const xr = stTopR - i * 24 * K;
      poly(ctx, [[xl, ty], [xr, ty], [xr - 24 * K, ty + sh], [xl - 44 * K, ty + sh]], i % 2 === 0 ? '#F4D5A3' : '#E3BC88', 3.4 * K);
      // tapete vermelho em cima de cada degrau
      const cL = lerp(xl, xr, 0.25), cR = lerp(xl, xr, 0.80);
      poly(ctx, [[cL, ty], [cR, ty], [cR - 20 * K, ty + sh], [cL - 28 * K, ty + sh]], i % 2 === 0 ? '#CC2424' : '#961919', 3 * K);
    }
    // tapete vermelho estendido no chão do pátio
    poly(ctx, [[W - 455 * K, baseY + 152 * K], [W - 220 * K, baseY + 152 * K], [W - 280 * K, baseY + 215 * K], [W - 580 * K, baseY + 215 * K]], '#CC2424', 3.6 * K);

    // vasos dourados flanqueando o alto da escadaria
    potPlant(ctx, W - 440 * K, baseY + 34 * K, 0.72 * K);
    potPlant(ctx, W - 75 * K, baseY + 46 * K, 0.86 * K);
    ctx.restore();

    // 7. folhagem tropical emoldurando os cantos inferiores
    if (showFg) {
      [[0, H, -0.4], [0, H, -0.95], [W, H, -2.1], [W, H, -2.7]].forEach(([fx, fy, ang], i) => {
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(ang);
        poly(ctx, [[0, 0], [100 * K, -32 * K], [200 * K, -8 * K], [110 * K, 36 * K]], i % 2 === 0 ? '#32722E' : '#4E9A3B', 4 * K);
        ctx.restore();
      });
    }
  }

  globalThis.SCENES = {
    INK, sky, sun, cloud, bush, cypress, palm,
    well, tent, banner, potPlant,
    camp, palace,
  };
})();
