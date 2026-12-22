// O FILME: desenha o quadro t. Tudo é função pura de t (nenhum estado),
// então qualquer quadro pode ser renderizado em qualquer ordem, por qualquer worker.
(function () {
  const U = globalThis.U, G = globalThis.G, S = globalThis.SCORE, Studio = globalThis.Studio, Subs = globalThis.Subs;
  const { clamp, lerp, ease } = U;
  const { clock, ev, sheep: SH } = S;
  const W = G.W, H = G.H;
  const K = Math.min(W, H) / 1080; // escala do carneiro (desenhado para 1080p)
  const GROUND = Math.round((H * 800) / 1080);
  const INK = G.C.ink, WOOL = G.C.cream, FACE = '#2A2320';
  const SCALE = 1.35; // o carneiro é o protagonista: maior que o desenho base

  let SUBS = [];

  // ---------- cor: interpola duas cores hex (amanhecer -> dia) ----------
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mixHex = (a, b, k) => {
    const A = hex(a), B = hex(b);
    return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], k))).join(',')})`;
  };

  // ---------- o céu: nascer do sol, depois um dia claro ----------
  function sky(ctx, t) {
    const k = ease.inOutQuad(clamp((t - 0.6) / 2.6));
    const g = ctx.createLinearGradient(0, 0, 0, GROUND);
    g.addColorStop(0, mixHex('#F2B98A', '#9FD5DC', k));
    g.addColorStop(1, mixHex('#FBE3BE', '#F4EBD6', k));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  // ---------- o sol sobe no horizonte no início ----------
  function sun(ctx, t) {
    const k = ease.outQuad(clamp(t / 2.5));
    const x = W * 0.88, y = lerp(GROUND - 40, H * 0.2, k);
    G.rays(ctx, x, y, { n: 22, r0: 90, r1: 150, color: G.C.gold, lw: 4, seed: 5, alpha: 0.7, spin: t * 0.05 });
    G.ellipse(ctx, x, y, 70, 70, { fill: G.C.gold, lw: 4, seed: 2 });
  }

  // ---------- montanhas ao fundo, em duas camadas ----------
  function hills(ctx) {
    G.poly(ctx, [[-50, GROUND - 120], [W * 0.18, GROUND - 230], [W * 0.42, GROUND - 130], [W * 0.66, GROUND - 260], [W * 0.92, GROUND - 150], [W + 50, GROUND - 180], [W + 50, GROUND + 60], [-50, GROUND + 60]],
      { fill: '#7FB58A', lw: 4, seed: 3, hatch: { color: 'rgba(0,0,0,0.12)', gap: 10 } });
    G.poly(ctx, [[-50, GROUND - 40], [W * 0.3, GROUND - 90], [W * 0.6, GROUND - 40], [W + 50, GROUND - 80], [W + 50, GROUND + 60], [-50, GROUND + 60]],
      { fill: '#4E9A57', lw: 4, seed: 4 });
  }

  // ---------- o campo: chão e uma cerca de madeira ao fundo ----------
  function field(ctx) {
    G.poly(ctx, [[-50, GROUND], [W + 50, GROUND], [W + 50, H + 50], [-50, H + 50]],
      { fill: '#5FA864', lw: 5, seed: 7, hatch: { color: 'rgba(40,90,40,0.18)', gap: 9 } });
    // cerca
    const fy = GROUND - 150 * K;
    G.line(ctx, [[W * 0.62, fy + 40 * K], [W + 50, fy + 40 * K]], { color: G.C.wood, lw: 9 * K, seed: 8, amp: 0.6 });
    G.line(ctx, [[W * 0.62, fy + 90 * K], [W + 50, fy + 90 * K]], { color: G.C.wood, lw: 9 * K, seed: 9, amp: 0.6 });
    for (let i = 0; i < 6; i++) {
      const x = W * 0.62 + i * (W * 0.07);
      G.rrect(ctx, x, fy, 18 * K, 150 * K, 4, { fill: G.C.wood, lw: 4, seed: 20 + i });
    }
  }

  // ---------- tufos de grama (somem quando o carneiro come) ----------
  function tuft(ctx, x, y, s, seed) {
    G.line(ctx, [[x - 14 * s, y], [x - 6 * s, y - 34 * s], [x, y]], { color: '#3E8549', lw: 4 * s, seed, amp: 0.5, step: 8 });
    G.line(ctx, [[x, y], [x + 4 * s, y - 42 * s], [x + 10 * s, y]], { color: '#3E8549', lw: 4 * s, seed: seed + 1, amp: 0.5, step: 8 });
    G.line(ctx, [[x + 8 * s, y], [x + 18 * s, y - 26 * s], [x + 22 * s, y]], { color: '#3E8549', lw: 4 * s, seed: seed + 2, amp: 0.5, step: 8 });
  }
  function tufts(ctx, t) {
    SH.tufts.forEach((te, i) => {
      if (t >= te) return;
      const x = sheepX(t) + (360 + i * 60) * K * SCALE;
      tuft(ctx, x, GROUND + 4, K * 1.6 * (0.9 + (i % 2) * 0.25), 60 + i);
    });
  }

  // ---------- o carneiro ----------
  // posição horizontal: anda de fora da tela, para no meio do quadro na hora do "arrive"
  function sheepX(t) {
    const k = clamp((t - ev.walk) / (ev.arrive - ev.walk));
    return lerp(W * SH.startX, W * SH.endX, ease.inOutCubic(k));
  }

  // uma mordida por batida: a cabeça desce sobre a batida e sobe logo depois
  function biteAmount(t) {
    if (t < SH.graze) return 0;
    const settle = ease.outQuad(clamp((t - SH.graze) / 0.5));
    return settle * (0.775 + 0.225 * Math.cos(2 * Math.PI * clock.phase(t))); // curva suave: sem salto em cada batida
  }

  function sheep(ctx, t) {
    const x = sheepX(t);
    const walking = t >= ev.walk && t < ev.arrive;
    const grazing = t >= SH.graze && t < ev.sleep;
    const sleeping = t >= ev.sleep;
    // cada passo cai numa batida (um pulinho por batida): o carneiro "dança" no tempo da música
    const hop = walking ? 14 * K * Math.abs(Math.sin(Math.PI * clock.phase(t))) : 0;
    // o balido dá um pulinho: a imagem inteira muda no instante exato do som
    const jump = t >= ev.bleat && t < ev.bleat + 0.35 ? 70 * K * SCALE * Math.pow(1 - (t - ev.bleat) / 0.35, 2) : 0;
    const walkPhase = walking ? Math.PI * clock.beatPos(t) : 0;
    const g = biteAmount(t);
    // a boca abre de repente no instante do balido e fecha no fim dele
    const bleat = t >= ev.bleat && t < ev.bleat + 0.8 ? Math.min(1, (t - ev.bleat) / 0.03) * (1 - clamp((t - ev.bleat - 0.5) / 0.3)) : 0;

    ctx.save();
    ctx.translate(x, GROUND - hop - jump);
    ctx.scale(K * SCALE, K * SCALE * (sleeping ? 0.9 : 1));

    // patas: as diagonais se movem juntas
    const sw = walking ? Math.sin(walkPhase) * 26 : 0;
    const legs = [[-120, -90, sw], [-70, -90, -sw], [55, -90, -sw], [95, -90, sw]];
    for (const [hx, hy, d] of legs) {
      const footY = sleeping ? -6 : 0;
      G.limb(ctx, [[hx, hy], [hx + d * 0.6, -40 + footY * 0.5], [hx + d, footY]], { color: FACE, lw: 16, ink: INK, outline: 3, seed: 40 + hx });
    }

    // lã: um aglomerado de bolas, como um cordeiro de verdade
    const wool = [[-120, -135, 58], [-60, -178, 70], [10, -185, 74], [80, -150, 64], [-100, -88, 52], [-20, -120, 60], [50, -108, 56], [120, -112, 40]];
    for (const [cx, cy, r] of wool) G.ellipse(ctx, cx, cy + (sleeping ? 8 : 0), r, r * 0.92, { fill: WOOL, lw: 4, seed: cx + cy });
    G.ellipse(ctx, -172, -150, 16, 20, { fill: WOOL, lw: 3, seed: 77 }); // rabo

    // cabeça: desce para pastar, levanta para olhar
    const hx = lerp(175, 205, g), hy = lerp(-172, -64, g) + (sleeping ? 20 : 0), rot = lerp(0.08, 0.95, g) + (sleeping ? 0.5 : 0);
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(rot);
    G.ellipse(ctx, 0, 0, 52, 44, { fill: FACE, lw: 4, seed: 9 }); // rosto
    ctx.save(); ctx.translate(-40, -22); ctx.rotate(-0.5); G.ellipse(ctx, 0, 0, 26, 13, { fill: FACE, lw: 3, seed: 11 }); ctx.restore();
    G.ellipse(ctx, -8, -40, 20, 16, { fill: WOOL, lw: 3, seed: 13 }); // topete de lã
    if (sleeping) {
      G.line(ctx, [[10, -10], [22, -4], [34, -10]], { color: INK, lw: 4, seed: 14, amp: 0.4, step: 6 });
    } else {
      G.ellipse(ctx, 24, -8, 11, 11, { fill: WOOL, lw: 3, seed: 15 });
      G.ellipse(ctx, 27, -7, 5, 5, { fill: INK, lw: 2, seed: 16 });
    }
    // boca: abre no instante do balido, fecha no fim
    const mouthOpen = bleat;
    G.ellipse(ctx, 44, 20, 6 + 3 * mouthOpen, 3 + 9 * mouthOpen, { fill: '#7A2E2E', lw: 2, seed: 17 });
    ctx.restore();

    ctx.restore();

    // "zzz" quando dorme
    if (sleeping) {
      const k = (t - ev.sleep) % 1.2;
      const zx = x + 250 * K * SCALE, zy = GROUND - 300 * K * SCALE - k * 90 * K;
      G.text(ctx, 'z', zx, zy, { size: (70 + 40 * k) * K, fam: 'Caveat', weight: 700, color: INK, alpha: 1 - k / 1.2 });
    }
  }

  // ---------- pássaros voando em v, batendo asas ----------
  function birds(ctx, t) {
    if (t < 5.0 || t > 10.2) return;
    for (let i = 0; i < 3; i++) {
      const u = (t - 5.0 - i * 0.4) / 5.2;
      if (u < 0 || u > 1) continue;
      const x = lerp(-80, W * 0.6, u) + i * 60, y = H * (0.2 + i * 0.05) - Math.sin(u * 3) * 20;
      const flap = Math.sin(t * 14 + i) * 0.5 + 0.5;
      G.line(ctx, [[x - 34 * K, y - flap * 14 * K], [x, y], [x + 34 * K, y - flap * 14 * K]], { color: INK, lw: 5 * K, seed: 90 + i, amp: 0.3, step: 6 });
    }
  }

  // ---------- o final: a frase volta, grande, com o carneiro dormindo ----------
  function title(ctx, t) {
    if (t < ev.title) return;
    const a = ease.inOutQuad(clamp((t - ev.title) / 0.8));
    G.text(ctx, 'Só mais um dia normal', W / 2, S.SAFE.y + 120 * K, { size: 150 * K, fam: 'Caveat', weight: 700, color: INK, align: 'center', alpha: a });
  }

  Studio.film({
    async init() {
      // a voz do out/voice.json (gerada pelo song.js) dá as legendas com o tempo de cada palavra
      const VO = await Studio.loadJSON('out/voice.json');
      SUBS = Subs.fromVoice(VO, { maxWords: 6 });
    },
    draw(ctx, t) {
      if (t < 0.25) return; // um instante de preto antes do primeiro quadro
      sky(ctx, t);
      sun(ctx, t);
      hills(ctx);
      field(ctx);
      tufts(ctx, t);
      birds(ctx, t);
      sheep(ctx, t);
      title(ctx, t);
      Subs.draw(ctx, t, SUBS, { style: 'box', size: 54 });
    },
    fadeOut: 0.6, // o título fica visível antes de escurecer
    post: { paper: 0.45, vignette: 0.3, grain: 0.05 },
  });
})();
