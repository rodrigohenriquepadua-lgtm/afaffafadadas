// CAST: biblioteca reutilizável de personagens do canal/projeto.
//   - Humanos: estilo palito-cartoon (cabeça branca grande, contorno grosso, roupas detalhadas)
//   - Animais: estilo redondinho fofo com cel-shading suave e sombra no chão
//   - Reações: coração, notas musicais, brilho e marca de raiva
// Tudo é função pura (nenhum estado), compatível com renderização paralela.
(function () {
  const INK = '#171717';
  const WHITE_HEAD = '#FAF9F5';

  // ---------- utilitários ----------
  function rrectPath(ctx, x, y, w, h, r) {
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
  }

  function shadow(ctx, x, y, rx, ry, alpha = 0.28) {
    ctx.save();
    ctx.fillStyle = `rgba(28, 24, 18, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Elipse com cel-shading suave (luz vinda de lightDir: 1 = direita, -1 = esquerda)
  function celEllipse(ctx, cx, cy, rx, ry, opts = {}) {
    if (rx <= 0 || ry <= 0) return;
    const {
      fill = WHITE_HEAD,
      ink = INK,
      lw = 5,
      lightDir = 1,
      shade = 'rgba(55, 50, 44, 0.22)',
      highlight = 0.22,
      rot = 0,
      stroke = true,
    } = opts;
    ctx.save();
    ctx.translate(cx, cy);
    if (rot) ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();

    if (shade) {
      ctx.save();
      ctx.clip();
      const lx = lightDir * rx * 0.34;
      const ly = -ry * 0.36;
      const sx = -lightDir * rx * 0.14;
      const sy = ry * 0.18;
      const g = ctx.createRadialGradient(lx, ly, Math.min(rx, ry) * 0.12, sx, sy, Math.max(rx, ry) * 1.32);
      g.addColorStop(0, `rgba(255, 255, 255, ${highlight})`);
      g.addColorStop(0.50, 'rgba(255, 255, 255, 0)');
      g.addColorStop(0.56, shade);
      g.addColorStop(1, shade);
      ctx.fillStyle = g;
      ctx.fillRect(-rx - 6, -ry - 6, rx * 2 + 12, ry * 2 + 12);
      ctx.restore();
    }

    if (stroke && lw > 0) {
      ctx.lineWidth = lw;
      ctx.strokeStyle = ink;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
    ctx.restore();
  }

  // Membro palito suave com pontas arredondadas (p0 -> p1 -> p2)
  function stickLimb(ctx, p0, p1, p2, lw = 11, color = INK) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(p0[0], p0[1]);
    ctx.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1]);
    ctx.stroke();
    ctx.restore();
  }

  function stickFoot(ctx, x, y, dir = 1, lw = 11, color = INK) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - dir * 2, y);
    ctx.lineTo(x + dir * 15, y);
    ctx.stroke();
    ctx.restore();
  }

  // ---------- olhos / expressões dos humanos palito-cartoon ----------
  function drawStickFace(ctx, fx, fy, expr, blink, glasses, ink, lw) {
    const lx = fx - 14;
    const rx = fx + 15;
    const ey = fy - 4;
    ctx.save();
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const closed = blink || expr === 'peaceful';

    // Olhos
    if (closed) {
      ctx.lineWidth = Math.max(3, lw * 0.72);
      [lx, rx].forEach((ex) => {
        ctx.beginPath();
        ctx.moveTo(ex - 7, ey + 1);
        ctx.quadraticCurveTo(ex, ey + (expr === 'peaceful' ? 6 : 2), ex + 7, ey + 1);
        ctx.stroke();
      });
    } else if (expr === 'sad' || expr === 'tired') {
      // Olho semicerrado com pálpebra reta (expressão clássica de tristeza/cansaço)
      [lx, rx].forEach((ex) => {
        ctx.beginPath();
        ctx.arc(ex, ey + 2, 5.2, 0, Math.PI, false);
        ctx.closePath();
        ctx.fill();
        ctx.lineWidth = Math.max(2.6, lw * 0.55);
        ctx.beginPath();
        ctx.moveTo(ex - 8, ey + 1);
        ctx.lineTo(ex + 8, ey + 1);
        ctx.stroke();
      });
    } else if (expr === 'surprised') {
      [lx, rx].forEach((ex) => {
        ctx.fillStyle = '#FFFFFF';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(ex, ey, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = ink;
        ctx.beginPath();
        ctx.arc(ex, ey, 3.3, 0, Math.PI * 2);
        ctx.fill();
      });
    } else {
      [lx, rx].forEach((ex) => {
        ctx.beginPath();
        ctx.ellipse(ex, ey, 4.6, expr === 'happy' || expr === 'singing' ? 6.2 : 5.6, 0, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Óculos redondos opcionais (ex.: vovô/sábio)
    if (glasses) {
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(lx, ey + 1, 11.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rx, ey + 1, 11.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(lx + 11.5, ey);
      ctx.lineTo(rx - 11.5, ey);
      ctx.stroke();
    }

    // Sobrancelhas (carregam a emoção)
    ctx.lineWidth = Math.max(3.2, lw * 0.78);
    if (expr === 'angry' || expr === 'determined') {
      ctx.beginPath();
      ctx.moveTo(lx - 9, ey - 17);
      ctx.lineTo(lx + 7, ey - 11);
      ctx.moveTo(rx + 9, ey - 17);
      ctx.lineTo(rx - 7, ey - 11);
      ctx.stroke();
    } else if (expr === 'sad' || expr === 'tired') {
      ctx.beginPath();
      ctx.moveTo(lx - 8, ey - 12);
      ctx.lineTo(lx + 7, ey - 17);
      ctx.moveTo(rx + 8, ey - 12);
      ctx.lineTo(rx - 7, ey - 17);
      ctx.stroke();
    } else if (expr === 'surprised') {
      ctx.beginPath();
      ctx.moveTo(lx - 7, ey - 19);
      ctx.quadraticCurveTo(lx, ey - 24, lx + 7, ey - 19);
      ctx.moveTo(rx - 7, ey - 19);
      ctx.quadraticCurveTo(rx, ey - 24, rx + 7, ey - 19);
      ctx.stroke();
    } else if (expr === 'peaceful' || expr === 'happy' || expr === 'singing') {
      ctx.beginPath();
      ctx.moveTo(lx - 7, ey - 14);
      ctx.quadraticCurveTo(lx, ey - 18, lx + 7, ey - 14);
      ctx.moveTo(rx - 7, ey - 14);
      ctx.quadraticCurveTo(rx, ey - 18, rx + 7, ey - 14);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(lx - 7, ey - 14);
      ctx.lineTo(lx + 7, ey - 14);
      ctx.moveTo(rx - 7, ey - 14);
      ctx.lineTo(rx + 7, ey - 14);
      ctx.stroke();
    }

    // Boca
    const mx = fx + 1;
    const my = fy + 19;
    ctx.lineWidth = Math.max(3, lw * 0.72);
    if (expr === 'happy' || expr === 'peaceful') {
      ctx.beginPath();
      ctx.moveTo(mx - 10, my - 2);
      ctx.quadraticCurveTo(mx, my + 8, mx + 11, my - 3);
      ctx.stroke();
    } else if (expr === 'singing') {
      ctx.fillStyle = '#6E2828';
      ctx.beginPath();
      ctx.ellipse(mx, my + 2, 7.5, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2.8;
      ctx.stroke();
    } else if (expr === 'sad') {
      ctx.beginPath();
      ctx.moveTo(mx - 9, my + 4);
      ctx.quadraticCurveTo(mx, my - 4, mx + 9, my + 4);
      ctx.stroke();
    } else if (expr === 'angry') {
      ctx.beginPath();
      ctx.moveTo(mx - 10, my + 3);
      ctx.quadraticCurveTo(mx, my - 2, mx + 10, my + 2);
      ctx.stroke();
    } else if (expr === 'surprised') {
      ctx.fillStyle = '#5B2222';
      ctx.beginPath();
      ctx.ellipse(mx, my + 2, 6, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(mx - 8, my);
      ctx.lineTo(mx + 8, my);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---------- cabelos e chapéus ----------
  function drawHair(ctx, hy, style, color, ink, lw) {
    if (!style || style === 'none') return;
    ctx.save();
    ctx.fillStyle = color;
    ctx.strokeStyle = ink;
    ctx.lineWidth = lw;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (style === 'shepherd' || style === 'curly') {
      ctx.beginPath();
      ctx.moveTo(-45, hy + 6);
      ctx.quadraticCurveTo(-56, hy - 18, -42, hy - 34);
      ctx.quadraticCurveTo(-30, hy - 54, -8, hy - 51);
      ctx.quadraticCurveTo(10, hy - 60, 28, hy - 44);
      ctx.quadraticCurveTo(50, hy - 36, 46, hy - 14);
      ctx.quadraticCurveTo(28, hy - 28, 12, hy - 22);
      ctx.quadraticCurveTo(-6, hy - 34, -22, hy - 18);
      ctx.quadraticCurveTo(-36, hy - 8, -38, hy + 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (style === 'grandpa') {
      ctx.beginPath();
      ctx.moveTo(-45, hy + 4);
      ctx.quadraticCurveTo(-55, hy - 20, -38, hy - 36);
      ctx.quadraticCurveTo(-22, hy - 56, 2, hy - 50);
      ctx.quadraticCurveTo(26, hy - 56, 42, hy - 36);
      ctx.quadraticCurveTo(55, hy - 20, 44, hy + 2);
      ctx.quadraticCurveTo(32, hy - 22, 16, hy - 28);
      ctx.quadraticCurveTo(0, hy - 32, -16, hy - 28);
      ctx.quadraticCurveTo(-32, hy - 22, -45, hy + 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawHat(ctx, hy, hat, hatColor, ink, lw) {
    if (!hat || hat === 'none') return;
    ctx.save();
    ctx.strokeStyle = ink;
    ctx.lineWidth = lw;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (hat === 'beanie') {
      ctx.fillStyle = hatColor || '#E8C538';
      ctx.beginPath();
      ctx.arc(0, hy - 18, 46, Math.PI, 0, false);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // barra do gorro
      rrectPath(ctx, -49, hy - 26, 98, 18, 8);
      ctx.fill();
      ctx.stroke();
      // riscos do tricô
      ctx.lineWidth = 2.4;
      for (let x = -34; x <= 34; x += 14) {
        ctx.beginPath();
        ctx.moveTo(x, hy - 26);
        ctx.lineTo(x, hy - 9);
        ctx.stroke();
      }
    } else if (hat === 'cap') {
      // quepe (estilo policial)
      ctx.fillStyle = hatColor || '#2C426B';
      ctx.beginPath();
      ctx.moveTo(-46, hy - 22);
      ctx.lineTo(-56, hy - 48);
      ctx.lineTo(2, hy - 64);
      ctx.lineTo(54, hy - 44);
      ctx.lineTo(44, hy - 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // aba preta brilhante
      ctx.fillStyle = '#181C24';
      ctx.beginPath();
      ctx.ellipse(6, hy - 20, 48, 10, 0.04, 0, Math.PI, false);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // brasão dourado
      ctx.fillStyle = '#F2C14E';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(6, hy - 48);
      ctx.lineTo(14, hy - 44);
      ctx.lineTo(12, hy - 33);
      ctx.lineTo(6, hy - 29);
      ctx.lineTo(0, hy - 33);
      ctx.lineTo(-2, hy - 44);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (hat === 'miner') {
      ctx.fillStyle = hatColor || '#7E5E3E';
      // aba
      ctx.beginPath();
      ctx.ellipse(2, hy - 24, 62, 14, -0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // copa
      ctx.beginPath();
      ctx.moveTo(-36, hy - 26);
      ctx.quadraticCurveTo(-30, hy - 64, 0, hy - 60);
      ctx.quadraticCurveTo(32, hy - 64, 38, hy - 26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // lanterna
      ctx.fillStyle = '#FFF2A8';
      ctx.beginPath();
      ctx.arc(28, hy - 42, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---------- roupas no torso ----------
  function drawOutfit(ctx, shY, hipY, outfit, shirtColor, accentColor, lightDir, ink, lw) {
    const h = hipY - shY;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const buildPath = () => {
      ctx.beginPath();
      if (outfit === 'tunic') {
        ctx.moveTo(-26, shY + 6);
        ctx.quadraticCurveTo(0, shY - 4, 26, shY + 6);
        ctx.lineTo(39, hipY + 18);
        ctx.quadraticCurveTo(0, hipY + 26, -39, hipY + 18);
        ctx.closePath();
      } else {
        ctx.moveTo(-26, shY + 6);
        ctx.quadraticCurveTo(0, shY - 4, 26, shY + 6);
        ctx.lineTo(32, hipY + 4);
        ctx.quadraticCurveTo(0, hipY + 10, -32, hipY + 4);
        ctx.closePath();
      }
    };

    buildPath();
    ctx.fillStyle = shirtColor;
    ctx.fill();

    // clip para estampas, dobras e sombra
    ctx.save();
    ctx.clip();

    if (outfit === 'plaid') {
      ctx.fillStyle = 'rgba(20, 12, 12, 0.72)';
      for (let x = -30; x <= 30; x += 18) ctx.fillRect(x, shY - 6, 7, h + 30);
      for (let y = shY + 8; y <= hipY + 10; y += 18) ctx.fillRect(-45, y, 90, 6);
    } else if (outfit === 'tunic') {
      // faixa diagonal e cinto de pastor
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.moveTo(-30, shY + 2);
      ctx.lineTo(-14, shY + 2);
      ctx.lineTo(34, hipY - 12);
      ctx.lineTo(22, hipY - 2);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = ink;
      ctx.stroke();

      // faixa na cintura
      ctx.fillStyle = accentColor;
      ctx.fillRect(-44, hipY - 20, 88, 16);
      ctx.strokeRect(-44, hipY - 20, 88, 16);

      // pequenas dobras verticais na barra
      ctx.strokeStyle = 'rgba(60, 42, 24, 0.35)';
      ctx.lineWidth = 2.4;
      [-14, 2, 18].forEach((fx) => {
        ctx.beginPath();
        ctx.moveTo(fx, hipY - 1);
        ctx.lineTo(fx + fx * 0.14, hipY + 22);
        ctx.stroke();
      });
    } else if (outfit === 'uniform') {
      // gravata, bolsos e cinto com fivela dourada
      ctx.fillStyle = '#151924';
      ctx.beginPath();
      ctx.moveTo(-5, shY + 6);
      ctx.lineTo(5, shY + 6);
      ctx.lineTo(8, hipY - 22);
      ctx.lineTo(0, hipY - 12);
      ctx.lineTo(-8, hipY - 22);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(-40, hipY - 14, 80, 14);
      ctx.fillStyle = '#F2C14E';
      ctx.fillRect(-8, hipY - 12, 16, 10);
      // distintivo
      ctx.beginPath();
      ctx.arc(16, shY + 34, 6.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (outfit === 'sweater') {
      // gola branca de camisa por baixo do suéter
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-16, shY);
      ctx.lineTo(0, shY + 14);
      ctx.lineTo(16, shY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // cel-shade sutil lateral do tronco
    ctx.fillStyle = 'rgba(20, 18, 15, 0.14)';
    if (lightDir >= 0) ctx.fillRect(-45, shY - 8, 32, h + 40);
    else ctx.fillRect(13, shY - 8, 32, h + 40);
    ctx.restore();

    // contorno grosso final do torso
    buildPath();
    ctx.strokeStyle = ink;
    ctx.lineWidth = lw;
    ctx.stroke();

    // pontinha solta da faixa da túnica
    if (outfit === 'tunic') {
      ctx.fillStyle = accentColor;
      ctx.strokeStyle = ink;
      ctx.lineWidth = Math.max(2.6, lw * 0.65);
      ctx.beginPath();
      ctx.moveTo(-14, hipY - 5);
      ctx.lineTo(-22, hipY + 26);
      ctx.lineTo(-10, hipY + 22);
      ctx.lineTo(-4, hipY - 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---------- 1. HUMANO PALITO-CARTOON ----------
  function stickman(ctx, o = {}) {
    const {
      x = 0, y = 0, scale = 1, flip = 1,
      lw = 5.5, limbLw = 10.5, ink = INK,
      headColor = WHITE_HEAD,
      shirtColor = '#D9C39E', accentColor = '#8C3B2B',
      outfit = 'tunic',
      hairStyle = 'shepherd', hairColor = '#4A2E1B',
      hat = 'none', hatColor = '#2C426B',
      glasses = false, expr = 'happy', blink = false,
      lean = 0, bob = 0, walkPhase = null, sit = false,
      leftArm = null, rightArm = null,
      lightDir = 1, drawShadow = true,
      drawProp = null, drawFront = null,
    } = o;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    if (drawShadow) shadow(ctx, 0, 2, sit ? 42 : 38, 10, 0.25);

    ctx.save();
    ctx.translate(0, -bob);
    ctx.scale(flip, 1);
    if (lean) ctx.rotate(lean);

    const hipY = sit ? -46 : -88;
    const shY = hipY - 90;
    const headY = shY - 50;

    // pernas
    if (sit) {
      stickLimb(ctx, [-14, hipY], [22, hipY + 4], [24, 0], limbLw, ink);
      stickFoot(ctx, 24, 0, 1, limbLw, ink);
      stickLimb(ctx, [12, hipY], [44, hipY + 6], [46, 0], limbLw, ink);
      stickFoot(ctx, 46, 0, 1, limbLw, ink);
    } else if (walkPhase !== null) {
      const s = Math.sin(walkPhase);
      const liftL = Math.max(0, s) * 10;
      const liftR = Math.max(0, -s) * 10;
      const fxL = -10 + s * 28;
      const fxR = 10 - s * 28;
      stickLimb(ctx, [-12, hipY], [-12 + s * 16, hipY * 0.48 - liftL * 0.5], [fxL, -liftL], limbLw, ink);
      stickFoot(ctx, fxL, -liftL, 1, limbLw, ink);
      stickLimb(ctx, [12, hipY], [12 - s * 16, hipY * 0.48 - liftR * 0.5], [fxR, -liftR], limbLw, ink);
      stickFoot(ctx, fxR, -liftR, 1, limbLw, ink);
    } else {
      stickLimb(ctx, [-14, hipY], [-16, hipY * 0.5], [-16, 0], limbLw, ink);
      stickFoot(ctx, -16, 0, -1, limbLw, ink);
      stickLimb(ctx, [14, hipY], [16, hipY * 0.5], [16, 0], limbLw, ink);
      stickFoot(ctx, 16, 0, 1, limbLw, ink);
    }

    // braço de trás (esquerdo)
    const swing = walkPhase !== null ? Math.sin(walkPhase) * 20 : 0;
    const lA = leftArm || { elbow: [-22 - swing * 0.4, 34], hand: [-12 - swing, 68] };
    stickLimb(ctx, [-24, shY + 14], [-24 + lA.elbow[0], shY + 14 + lA.elbow[1]], [-24 + lA.hand[0], shY + 14 + lA.hand[1]], limbLw * 0.92, ink);

    // tronco / roupa
    drawOutfit(ctx, shY, hipY, outfit, shirtColor, accentColor, lightDir, ink, lw);

    // prop (ex.: harpa na frente do corpo, atrás do braço direito)
    if (drawProp) drawProp(ctx, { shY, hipY, headY });

    // braço da frente (direito)
    const rA = rightArm || { elbow: [22 + swing * 0.4, 34], hand: [14 + swing, 68] };
    stickLimb(ctx, [22, shY + 14], [22 + rA.elbow[0], shY + 14 + rA.elbow[1]], [22 + rA.hand[0], shY + 14 + rA.hand[1]], limbLw * 0.92, ink);

    // cabeça branca grande
    celEllipse(ctx, 0, headY, 48, 46, {
      fill: headColor,
      ink,
      lw,
      lightDir: lightDir * flip,
      shade: 'rgba(130, 138, 152, 0.16)',
      highlight: 0.12,
    });

    // rosto em 3/4 (voltado para +X)
    drawStickFace(ctx, 8, headY + 4, expr, blink, glasses, ink, lw);

    // cabelo e chapéu
    drawHair(ctx, headY, hairStyle, hairColor, ink, lw * 0.85);
    drawHat(ctx, headY, hat, hatColor, ink, lw * 0.9);

    if (drawFront) drawFront(ctx, { shY, hipY, headY });

    ctx.restore();
    ctx.restore();
  }

  // ---------- 2. PROPS ----------
  const props = {
    // harpa dourada estilo lira (kinnor) para Davi
    harp(ctx, x, y, opts = {}) {
      const { t = 0, playing = false, pulse = 0, lw = 4.6, scale = 1 } = opts;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // base/caixa de ressonância
      celEllipse(ctx, 4, 24, 30, 17, { fill: '#B57B3A', ink: INK, lw, lightDir: 1, shade: 'rgba(55,28,8,0.28)' });

      // braços laterais e barra superior dourada
      ctx.strokeStyle = INK;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(-20, 20);
      ctx.quadraticCurveTo(-30, -28, -14, -74);
      ctx.lineTo(28, -68);
      ctx.quadraticCurveTo(38, -26, 28, 20);
      ctx.stroke();

      ctx.strokeStyle = '#E6B348';
      ctx.lineWidth = 7;
      ctx.stroke();

      // 5 cordas vibrantes
      for (let i = 0; i < 5; i++) {
        const sx = -12 + i * 9;
        const topY = -69 + i * 1.4;
        const botY = 12;
        const vib = playing ? Math.sin(t * 38 + i * 1.6) * (2.4 + pulse * 6) : 0;
        ctx.strokeStyle = pulse > 0.1 ? '#FFFFFF' : '#FFF4C8';
        ctx.lineWidth = 2.4 + pulse * 1.2;
        ctx.beginPath();
        ctx.moveTo(sx, topY);
        ctx.quadraticCurveTo(sx + vib, (topY + botY) * 0.5, sx, botY);
        ctx.stroke();
      }
      ctx.restore();
    },
  };

  // ---------- 3. ANIMAIS REDONDINHOS CEL-SHADED ----------
  function drawCuteFace(ctx, fx, fy, species, resting, blink, noseColor, ink) {
    const closed = resting || blink;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // bochechas rosadas
    ctx.fillStyle = 'rgba(240, 122, 134, 0.45)';
    ctx.beginPath();
    ctx.ellipse(fx - 15, fy + 6, 7, 4.2, 0, 0, Math.PI * 2);
    ctx.ellipse(fx + 15, fy + 6, 7, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // olhos pretos grandes com brilho
    [-12, 12].forEach((dx) => {
      if (closed) {
        ctx.strokeStyle = ink;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(fx + dx - 5, fy - 1);
        ctx.quadraticCurveTo(fx + dx, fy + 4, fx + dx + 5, fy - 1);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#181414';
        ctx.beginPath();
        ctx.arc(fx + dx, fy - 2, species === 'bunny' ? 5.6 : 5.0, 0, Math.PI * 2);
        ctx.fill();
        // pontinho de brilho branco
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(fx + dx + 1.8, fy - 4, 2.0, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // focinho / narizinho
    ctx.fillStyle = noseColor;
    ctx.beginPath();
    ctx.ellipse(fx, fy + 5, 4.2, 3.0, 0, 0, Math.PI * 2);
    ctx.fill();

    // boquinha 'w' discreta
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(fx - 5, fy + 10);
    ctx.quadraticCurveTo(fx - 2.5, fy + 13, fx, fy + 9.5);
    ctx.quadraticCurveTo(fx + 2.5, fy + 13, fx + 5, fy + 10);
    ctx.stroke();
    ctx.restore();
  }

  function roundCritter(ctx, o = {}) {
    const {
      species = 'bunny', // 'bunny' | 'sheep'
      x = 0, y = 0, scale = 1, flip = 1,
      fur = '#FAF8F2', faceColor = null,
      shade = 'rgba(65, 62, 56, 0.24)',
      earInner = '#F2B5BE', noseColor = '#D98C98',
      resting = false, blink = false, hop = 0, tilt = 0,
      hat = false, hatColor = '#23232A',
      lw = 4.2, lightDir = 1,
    } = o;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    shadow(ctx, 0, 2, species === 'sheep' ? 44 : 38, 10, 0.28);

    ctx.save();
    ctx.translate(0, -hop);
    ctx.scale(flip, 1);
    if (tilt) ctx.rotate(tilt);

    const ld = lightDir * flip;

    if (species === 'bunny') {
      // orelhas longas arredondadas atrás da cabeça
      [-13, 13].forEach((ex, i) => {
        const rot = i === 0 ? -0.14 : 0.14;
        celEllipse(ctx, ex, -104, 10.5, 29, { fill: fur, lw, rot, lightDir: ld, shade });
        celEllipse(ctx, ex, -102, 5.2, 18, { fill: earInner, lw: 0, rot, shade: null, stroke: false });
      });

      // pezinhos redondos
      celEllipse(ctx, -18, -5, 11, 7, { fill: fur, lw: lw * 0.85, lightDir: ld, shade });
      celEllipse(ctx, 18, -5, 11, 7, { fill: fur, lw: lw * 0.85, lightDir: ld, shade });

      // corpo bolinha sentado
      celEllipse(ctx, 0, -32, 36, 30, { fill: fur, lw, lightDir: ld, shade });

      // patinhas dobradas no peito
      celEllipse(ctx, -11, -34, 9, 13, { fill: fur, lw: lw * 0.72, rot: 0.2, lightDir: ld, shade: 'rgba(65,62,56,0.12)' });
      celEllipse(ctx, 11, -34, 9, 13, { fill: fur, lw: lw * 0.72, rot: -0.2, lightDir: ld, shade: 'rgba(65,62,56,0.12)' });

      // cabeça redonda fofa
      celEllipse(ctx, 0, -68, 30, 25, { fill: fur, lw, lightDir: ld, shade });
      drawCuteFace(ctx, 0, -64, 'bunny', resting, blink, noseColor, INK);

      // boina/chapeuzinho opcional (estilo protagonista da referência)
      if (hat) {
        ctx.save();
        ctx.fillStyle = hatColor;
        ctx.strokeStyle = INK;
        ctx.lineWidth = lw * 0.8;
        ctx.beginPath();
        ctx.ellipse(0, -88, 22, 8, 0, Math.PI, 0, false);
        ctx.quadraticCurveTo(0, -100, -22, -88);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    } else if (species === 'sheep') {
      const fCol = faceColor || '#433833';
      const squashY = resting ? 0.86 : 1;

      // patinhas / casquinhos
      if (!resting) {
        celEllipse(ctx, -22, -6, 8, 8, { fill: '#332A26', lw: lw * 0.8, shade: null });
        celEllipse(ctx, -6, -5, 8, 8, { fill: '#332A26', lw: lw * 0.8, shade: null });
        celEllipse(ctx, 12, -5, 8, 8, { fill: '#332A26', lw: lw * 0.8, shade: null });
        celEllipse(ctx, 26, -6, 8, 8, { fill: '#332A26', lw: lw * 0.8, shade: null });
      }

      // corpinho fofo de lã em nuvem arredondada
      ctx.save();
      ctx.scale(1, squashY);
      celEllipse(ctx, -2, -34, 42, 32, { fill: fur, lw, lightDir: ld, shade });
      // rabinho bolinha
      celEllipse(ctx, -41, -34, 11, 10, { fill: fur, lw: lw * 0.85, lightDir: ld, shade });

      // orelhinhas caídas laterais
      celEllipse(ctx, 4, -64, 14, 7.5, { fill: fCol, lw: lw * 0.8, rot: -0.45, shade: null });
      celEllipse(ctx, 48, -64, 14, 7.5, { fill: fCol, lw: lw * 0.8, rot: 0.45, shade: null });

      // rosto redondinho da ovelha
      celEllipse(ctx, 26, -60, 26, 23, { fill: fCol, lw, lightDir: ld, shade: 'rgba(15,10,8,0.28)', highlight: 0.14 });
      // rostinho interno claro suave ou olhos brilhantes + bochechas
      const eyeShade = fCol === '#433833' || fCol === '#2A2320' ? '#FAF8F2' : '#181414';
      drawSheepFace(ctx, 28, -58, resting, blink, eyeShade, noseColor);

      // topete fofo de lã no alto da testa
      celEllipse(ctx, 26, -80, 17, 10.5, { fill: fur, lw: lw * 0.85, lightDir: ld, shade });
      ctx.restore();
    }

    ctx.restore();
    ctx.restore();
  }

  function drawSheepFace(ctx, fx, fy, resting, blink, eyeColor, noseColor) {
    const closed = resting || blink;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.fillStyle = 'rgba(242, 130, 142, 0.48)';
    ctx.beginPath();
    ctx.ellipse(fx - 13, fy + 6, 6.5, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(fx + 13, fy + 6, 6.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    [-10, 10].forEach((dx) => {
      if (closed) {
        ctx.strokeStyle = eyeColor;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(fx + dx - 4.5, fy);
        ctx.quadraticCurveTo(fx + dx, fy + 4.5, fx + dx + 4.5, fy);
        ctx.stroke();
      } else {
        ctx.fillStyle = eyeColor;
        ctx.beginPath();
        ctx.arc(fx + dx, fy - 2, 4.8, 0, Math.PI * 2);
        ctx.fill();
        if (eyeColor !== '#FAF8F2') {
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(fx + dx + 1.6, fy - 3.6, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });

    ctx.fillStyle = noseColor;
    ctx.beginPath();
    ctx.ellipse(fx, fy + 5, 3.8, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ---------- 4. REAÇÕES / EMOTES (coração, nota, brilho, raiva) ----------
  function emote(ctx, type, x, y, opts = {}) {
    const { size = 1, alpha = 1, rot = 0, color = null } = opts;
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(size, size);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (type === 'heart') {
      ctx.fillStyle = color || '#EC4E6D';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.bezierCurveTo(-20, 2, -20, -16, 0, -6);
      ctx.bezierCurveTo(20, -16, 20, 2, 0, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (type === 'note' || type === 'notes') {
      ctx.fillStyle = color || '#F2C14E';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      const drawOne = (ox, oy) => {
        ctx.beginPath();
        ctx.ellipse(ox - 5, oy + 8, 7.5, 5.8, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(ox + 2, oy + 6);
        ctx.lineTo(ox + 2, oy - 16);
        if (type === 'note') {
          ctx.quadraticCurveTo(ox + 14, oy - 12, ox + 10, oy - 2);
        }
        ctx.stroke();
      };
      if (type === 'notes') {
        drawOne(-8, 2);
        drawOne(10, -2);
        ctx.beginPath();
        ctx.moveTo(-6, -14);
        ctx.lineTo(12, -18);
        ctx.lineWidth = 5;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = color || '#F2C14E';
        ctx.stroke();
      } else {
        drawOne(0, 0);
      }
    } else if (type === 'spark') {
      ctx.fillStyle = color || '#FFF4B0';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.quadraticCurveTo(2, -2, 14, 0);
      ctx.quadraticCurveTo(2, 2, 0, 14);
      ctx.quadraticCurveTo(-2, 2, -14, 0);
      ctx.quadraticCurveTo(-2, -2, 0, -14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (type === 'anger') {
      ctx.strokeStyle = color || '#DF4A4A';
      ctx.lineWidth = 4;
      [[-8, -8, -2, -2], [8, -8, 2, -2], [-8, 8, -2, 2], [8, 8, 2, 2]].forEach(([x1, y1, cx, cy]) => {
        ctx.beginPath();
        ctx.moveTo(x1, cy);
        ctx.quadraticCurveTo(cx, cy, cx, y1);
        ctx.stroke();
      });
    }
    ctx.restore();
  }

  // ---------- 5. PRESETS PRONTOS ----------
  function david(ctx, opts = {}) {
    const {
      t = 0, playing = false, peaceful = false, chordPulse = 0,
      walkPhase = null, bob = 0, lean = 0,
      ...rest
    } = opts;
    const strum = playing ? Math.sin(t * Math.PI * 3.2) * 18 : (chordPulse > 0 ? -34 * chordPulse : 0);
    const expr = peaceful ? 'peaceful' : (playing ? 'singing' : 'happy');
    const blink = !peaceful && (t % 3.6) > 3.46;

    stickman(ctx, {
      outfit: 'tunic',
      shirtColor: '#E5D3B3',
      accentColor: '#9C4230',
      hairStyle: 'shepherd',
      hairColor: '#4E2F1B',
      expr,
      blink,
      walkPhase,
      bob,
      lean,
      leftArm: { elbow: [14, 34], hand: [34, 48] },
      rightArm: { elbow: [22, 28 + strum * 0.3], hand: [42, 34 + strum] },
      drawProp: (c, { shY }) => {
        props.harp(c, 50, shY + 56, { t, playing: playing || chordPulse > 0, pulse: chordPulse, scale: 0.92 });
      },
      ...rest,
    });
  }

  const sheep = (ctx, opts = {}) => roundCritter(ctx, { species: 'sheep', ...opts });
  const bunny = (ctx, opts = {}) => roundCritter(ctx, { species: 'bunny', ...opts });

  globalThis.CAST = {
    INK, WHITE_HEAD,
    shadow, celEllipse, stickLimb,
    stickman, roundCritter, props, emote,
    david, sheep, bunny,
  };
})();
