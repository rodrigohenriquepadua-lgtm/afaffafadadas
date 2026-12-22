// O FILME: desenha o quadro t. Tudo é função pura de t (nenhum estado),
// então qualquer quadro pode ser renderizado em qualquer ordem, por qualquer worker.
(function () {
  const U = globalThis.U, G = globalThis.G, S = globalThis.SCORE, Studio = globalThis.Studio, Subs = globalThis.Subs;
  const { clamp, lerp, ease } = U;
  const { clock, ev, david: DV } = S;
  const W = G.W, H = G.H;
  const K = Math.min(W, H) / 1080; // escala base (desenhado para 1080p)
  const GROUND = Math.round((H * 800) / 1080);
  const INK = G.C.ink, SKIN = '#E8B892', HAIR = '#4A2E1B', TUNIC = '#D9C39E', SASH = '#8C3B2B';
  const SCALE = 1.2;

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
    const x = W * 0.86, y = lerp(GROUND - 40, H * 0.2, k);
    G.rays(ctx, x, y, { n: 22, r0: 90, r1: 150, color: G.C.gold, lw: 4, seed: 5, alpha: 0.7, spin: t * 0.05 });
    G.ellipse(ctx, x, y, 70, 70, { fill: G.C.gold, lw: 4, seed: 2 });
  }

  // ---------- montanhas da Judeia ao fundo, em duas camadas ----------
  function hills(ctx) {
    G.poly(ctx, [[-50, GROUND - 120], [W * 0.18, GROUND - 230], [W * 0.42, GROUND - 130], [W * 0.66, GROUND - 260], [W * 0.92, GROUND - 150], [W + 50, GROUND - 180], [W + 50, GROUND + 60], [-50, GROUND + 60]],
      { fill: '#8EB387', lw: 4, seed: 3, hatch: { color: 'rgba(0,0,0,0.10)', gap: 10 } });
    G.poly(ctx, [[-50, GROUND - 40], [W * 0.3, GROUND - 90], [W * 0.6, GROUND - 40], [W + 50, GROUND - 80], [W + 50, GROUND + 60], [-50, GROUND + 60]],
      { fill: '#5B9A5D', lw: 4, seed: 4 });
  }

  // ---------- o campo e a pedra onde Davi descansa ----------
  function field(ctx) {
    G.poly(ctx, [[-50, GROUND], [W + 50, GROUND], [W + 50, H + 50], [-50, H + 50]],
      { fill: '#68A866', lw: 5, seed: 7, hatch: { color: 'rgba(40,90,40,0.16)', gap: 9 } });
    G.ellipse(ctx, W * 0.76, GROUND + 18 * K, 95 * K, 42 * K, { fill: '#9A958B', lw: 4, seed: 18 });
  }

  // ---------- pequenas ovelhas descansando ao fundo ----------
  function miniSheep(ctx, x, y, s, seed) {
    G.ellipse(ctx, x, y, 28 * s, 20 * s, { fill: G.C.cream, lw: 3, seed });
    G.ellipse(ctx, x + 22 * s, y - 6 * s, 11 * s, 9 * s, { fill: '#2A2320', lw: 2, seed: seed + 1 });
  }
  function flock(ctx) {
    miniSheep(ctx, W * 0.74, GROUND - 18 * K, K * 0.9, 71);
    miniSheep(ctx, W * 0.82, GROUND - 10 * K, K * 0.8, 75);
  }

  // ---------- posição horizontal de Davi ----------
  function davidX(t) {
    const k = clamp((t - ev.walk) / (ev.arrive - ev.walk));
    return lerp(W * DV.startX, W * DV.endX, ease.inOutCubic(k));
  }

  // ---------- pulso do acorde brilhante (exatamente em ev.chord) ----------
  function chordFlash(t) {
    if (t < ev.chord || t >= ev.chord + 0.5) return 0;
    return Math.pow(1 - (t - ev.chord) / 0.5, 2);
  }

  // ---------- a harpa ----------
  function drawHarp(ctx, t, playing, chordPulse) {
    if (chordPulse > 0) {
      G.rays(ctx, 56, -150, { n: 18, r0: 45, r1: 140 + chordPulse * 80, color: G.C.gold, lw: 6, seed: 88, alpha: chordPulse * 0.95, spin: t * 0.6 });
    }
    G.line(ctx, [[32, -88], [32, -218]], { color: G.C.wood, lw: 10, seed: 51, amp: 0.4 });
    G.line(ctx, [[32, -218], [76, -212], [108, -172], [90, -108], [32, -88]], { color: G.C.gold, lw: 9, seed: 52, amp: 0.4 });
    for (let i = 0; i < 5; i++) {
      const sx = 44 + i * 11;
      const topY = -212 + i * 7;
      const botY = -94 - i * 4;
      const vib = playing ? Math.sin(t * 36 + i * 1.7) * (3 + chordPulse * 8) : 0;
      G.line(ctx, [[sx, topY], [sx + vib, (topY + botY) * 0.5], [sx, botY]], { color: '#FFF4C2', lw: 2.2, seed: 60 + i, amp: 0.15 });
    }
  }

  // ---------- Davi ----------
  function david(ctx, t) {
    const x = davidX(t);
    const walking = t >= ev.walk && t < ev.arrive;
    // breve pausa antes do acorde final para o movimento ficar calmo antes do pico
    const playing = t >= DV.play && t < ev.chord - 0.35;
    const peaceful = t >= ev.peace;
    const hop = walking ? 12 * K * Math.abs(Math.sin(Math.PI * clock.phase(t))) : 0;
    const walkPhase = walking ? Math.PI * clock.beatPos(t) : 0;
    const chordPulse = chordFlash(t);
    const lift = chordPulse * 42 * K * SCALE;
    const sway = playing ? Math.sin(2 * Math.PI * clock.phase(t)) * 0.04 : 0;

    ctx.save();
    ctx.translate(x, GROUND - hop - lift);
    ctx.scale(K * SCALE, K * SCALE);
    ctx.rotate(sway);

    // pernas
    const sw = walking ? Math.sin(walkPhase) * 24 : 0;
    G.limb(ctx, [[-16, -92], [-16 + sw * 0.6, -46], [-16 + sw, 0]], { color: SKIN, lw: 14, ink: INK, outline: 3, seed: 31 });
    G.limb(ctx, [[16, -92], [16 - sw * 0.6, -46], [16 - sw, 0]], { color: SKIN, lw: 14, ink: INK, outline: 3, seed: 32 });

    // túnica de pastor e faixa
    G.poly(ctx, [[-34, -205], [34, -205], [46, -86], [-46, -86]], { fill: TUNIC, lw: 4, seed: 33 });
    G.line(ctx, [[-36, -138], [36, -138]], { color: SASH, lw: 12, seed: 34, amp: 0.3 });

    // cabeça e cabelo
    G.ellipse(ctx, 0, -242, 34, 36, { fill: SKIN, lw: 4, seed: 35 });
    G.ellipse(ctx, -6, -264, 34, 20, { fill: HAIR, lw: 3, seed: 36 });
    G.ellipse(ctx, -26, -246, 12, 20, { fill: HAIR, lw: 3, seed: 37 });

    // rosto
    if (peaceful) {
      G.line(ctx, [[4, -244], [12, -239], [20, -244]], { color: INK, lw: 3, seed: 38, amp: 0.3, step: 5 });
    } else {
      G.ellipse(ctx, 13, -244, 4.5, 4.5, { fill: INK, lw: 2, seed: 39 });
    }
    G.line(ctx, [[6, -226], [14, -222], [22, -227]], { color: INK, lw: 3, seed: 40, amp: 0.3, step: 5 });

    // harpa
    drawHarp(ctx, t, playing || chordPulse > 0, chordPulse);

    // braço dedilhando as cordas
    const strum = playing ? Math.sin(2 * Math.PI * clock.phase(t)) * 18 : (chordPulse > 0 ? -36 * chordPulse : 0);
    G.limb(ctx, [[12, -190], [42, -162 + strum * 0.4], [66, -156 + strum]], { color: SKIN, lw: 12, ink: INK, outline: 3, seed: 42 });

    ctx.restore();

    // notas musicais subindo da harpa
    DV.notes.forEach((tn, i) => {
      const dt = t - tn;
      if (dt < 0 || dt > 1.8) return;
      const u = dt / 1.8;
      const nx = x + (85 + Math.sin(u * 5 + i) * 26 + i * 6) * K * SCALE;
      const ny = GROUND - (210 + u * 180) * K * SCALE;
      const sym = i % 2 === 0 ? '♪' : '♫';
      G.text(ctx, sym, nx, ny, { size: (54 + 22 * u) * K, fam: 'Caveat', weight: 700, color: G.C.gold, alpha: 1 - u });
    });
  }

  // ---------- clarão dourado suave no instante exato do acorde (sync: 'av') ----------
  function chordGlow(ctx, t) {
    const p = chordFlash(t);
    if (p <= 0) return;
    ctx.save();
    ctx.fillStyle = `rgba(255, 232, 155, ${(0.34 * p).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  // ---------- pássaros voando em v, batendo asas ----------
  function birds(ctx, t) {
    if (t < 5.0 || t > 10.6) return;
    for (let i = 0; i < 3; i++) {
      const u = (t - 5.0 - i * 0.4) / 5.4;
      if (u < 0 || u > 1) continue;
      const x = lerp(-80, W * 0.65, u) + i * 60, y = H * (0.2 + i * 0.05) - Math.sin(u * 3) * 20;
      const flap = Math.sin(t * 14 + i) * 0.5 + 0.5;
      G.line(ctx, [[x - 34 * K, y - flap * 14 * K], [x, y], [x + 34 * K, y - flap * 14 * K]], { color: INK, lw: 5 * K, seed: 90 + i, amp: 0.3, step: 6 });
    }
  }

  // ---------- o final: a frase aparece grande com Davi em paz ----------
  function title(ctx, t) {
    if (t < ev.title) return;
    const a = ease.inOutQuad(clamp((t - ev.title) / 0.8));
    G.text(ctx, 'Uma canção de paz', W / 2, S.SAFE.y + 120 * K, { size: 150 * K, fam: 'Caveat', weight: 700, color: INK, align: 'center', alpha: a });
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
      flock(ctx);
      birds(ctx, t);
      david(ctx, t);
      chordGlow(ctx, t);
      title(ctx, t);
      Subs.draw(ctx, t, SUBS, { style: 'box', size: 54 });
    },
    fadeOut: 0.6, // o título fica visível antes de escurecer
    post: { paper: 0.45, vignette: 0.3, grain: 0.05 },
  });
})();
