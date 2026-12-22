// A PARTITURA: fonte única de verdade para a música E para a imagem.
// Cada evento visual e sonoro é definido aqui; song.js (som) e film.js (imagem) leem estes mesmos tempos.
(function () {
  const node = typeof require !== 'undefined';
  const U = node ? require('./engine/util') : globalThis.U;
  const MU = node ? require('./engine/music') : globalThis.MUSIC;
  const { m, makeClock, placeBar, makeChords } = MU;

  const FPS = 30;
  // '16:9' por padrão. Troque por '9:16' para Reels/Shorts: o filme se reorganiza sozinho.
  const FORMAT = U.pickFormat('16:9');
  const [W, H] = U.formatSize(FORMAT);
  const SAFE = U.safeArea(W, H);
  const WIDE = W / H > 1.2;

  // 96 BPM: 1 batida = 0.625 s, 1 compasso = 2.5 s. Sem defasagem: o compasso 0 começa em t = 0.
  const clock = makeClock({ bpm: 96, offset: 0 });
  const { T, BEAT } = clock;
  const DURATION = 13;

  // ---------- seções (em segundos) ----------
  const S = {
    amanhecer: [0, 2.5],
    caminhada: [0.8, 5.0],
    pastoreio: [5.0, 9.0],
    soneca: [9.8, 11.4],
    fim: [11.4, DURATION],
  };

  // ---------- harmonia: um acorde por compasso ----------
  const { chords, chordAt } = makeChords(clock, {
    F: { notes: ['A3', 'C4', 'F4'], bass: 'F2' },
    C: { notes: ['G3', 'C4', 'E4'], bass: 'C2' },
    Dm: { notes: ['A3', 'D4', 'F4'], bass: 'D2' },
    Bb: { notes: ['Bb3', 'D4', 'F4'], bass: 'Bb1' },
  }, [
    [0, 0, 4, 'F'], [1, 0, 4, 'C'], [2, 0, 4, 'Dm'], [3, 0, 4, 'Bb'], [4, 0, 4, 'F'], [5, 0, 4, 'C'],
  ]);

  // ---------- a melodia de "dia normal" (grade de colcheias: [nota, início, duração]) ----------
  const TUNE = {
    0: [['A4', 0, 2], ['C5', 2, 1], ['F5', 3, 1], ['E5', 4, 2], ['C5', 6, 2]],
    1: [['G4', 0, 2], ['C5', 2, 2], ['E5', 4, 2], ['G5', 6, 2]],
    2: [['A4', 0, 2], ['D5', 2, 2], ['F5', 4, 2], ['E5', 6, 2]],
    3: [['D5', 0, 2], ['F5', 2, 2], ['D5', 4, 2], ['Bb4', 6, 2]],
    4: [['A4', 0, 4], ['G4', 4, 2], ['F4', 6, 2]],
    5: [['C5', 0, 8]],
  };
  const marimba = [...placeBar(clock, TUNE[0], 0), ...placeBar(clock, TUNE[1], 1), ...placeBar(clock, TUNE[2], 2), ...placeBar(clock, TUNE[3], 3), ...placeBar(clock, TUNE[4], 4), ...placeBar(clock, TUNE[5], 5)];

  // ---------- o carneiro: onde ele anda, para e cochila ----------
  const sheep = {
    startX: -0.18, // fora da tela, à esquerda (fração da largura)
    endX: 0.46, // para no meio do quadro
    graze: S.pastoreio[0], // começa a pastar quando para
    // cada tufo de grama é comido num tempo específico (cada mordida cai sobre uma batida)
    tufts: [5.5, 6.25, 6.875, 7.5, 8.125],
  };

  // ---------- momentos nomeados ----------
  // `render.js stills @bleat` ou `clip @bleat-1 @bleat+2` funcionam em qualquer lugar.
  // sync: 'av' faz o `verify` medir que o som E a imagem caem exatamente no mesmo instante.
  const ev = {
    sun: 0,
    walk: S.caminhada[0],
    arrive: S.caminhada[1],
    bleat: 9.0,
    sleep: S.soneca[0],
    title: S.fim[0],
    end: DURATION,
  };
  const markers = {
    arrive: ev.arrive,
    bleat: { t: ev.bleat, sync: 'av' }, // o "bééé" e a boca que abre no mesmo instante
    title: ev.title,
    end: ev.end,
  };

  // ---------- a narração (pt-br): o texto também vira legenda ----------
  const vo = [
    { at: 1.0, text: 'Só mais um dia normal nesse campo.', voice: 'pt-br', who: 'narrador' },
  ];

  const SCORE = {
    FPS, FORMAT, W, H, SAFE, WIDE, DURATION, clock, T, BEAT, S, m,
    chords, chordAt, marimba, sheep, ev, markers, vo,
  };
  if (node) module.exports = SCORE; else globalThis.SCORE = SCORE;
})();
