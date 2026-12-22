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
    chegada: [0.8, 5.0],
    harpa: [5.0, 9.0],
    paz: [9.8, 11.4],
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

  // ---------- a melodia da harpa (grade de colcheias: [nota, início, duração]) ----------
  const TUNE = {
    0: [['F4', 0, 2], ['A4', 2, 2], ['C5', 4, 2], ['A4', 6, 2]],
    1: [['G4', 0, 2], ['C5', 2, 2], ['E5', 4, 2], ['C5', 6, 2]],
    2: [['A4', 0, 2], ['D5', 2, 1], ['F5', 3, 1], ['E5', 4, 2], ['D5', 6, 2]],
    3: [['D5', 0, 2], ['F5', 2, 2], ['D5', 4, 2], ['C5', 6, 2]],
    4: [['A4', 0, 4], ['C5', 4, 2], ['F5', 6, 2]],
    5: [['E5', 0, 8]],
  };
  const harp = [
    ...placeBar(clock, TUNE[0], 0),
    ...placeBar(clock, TUNE[1], 1),
    ...placeBar(clock, TUNE[2], 2),
    ...placeBar(clock, TUNE[3], 3),
    ...placeBar(clock, TUNE[4], 4),
    ...placeBar(clock, TUNE[5], 5),
  ];

  // ---------- Davi: onde ele caminha, para e toca a harpa ----------
  const david = {
    startX: -0.18, // fora da tela, à esquerda (fração da largura)
    endX: 0.46,    // para no meio do quadro
    play: S.harpa[0], // começa a dedilhar a harpa quando para
    // instantes das notas que sobem da harpa no ar
    notes: [5.3, 5.95, 6.6, 7.25, 7.9, 8.5, 9.0, 9.2],
  };

  // ---------- momentos nomeados ----------
  // sync: 'av' faz o `verify` medir que o som E a imagem caem exatamente no mesmo instante.
  const ev = {
    sun: 0,
    walk: S.chegada[0],
    arrive: S.chegada[1],
    chord: 9.0, // acorde/glissando brilhante da harpa
    peace: S.paz[0],
    title: S.fim[0],
    end: DURATION,
  };
  const markers = {
    arrive: ev.arrive,
    chord: { t: ev.chord, sync: 'av' }, // o acorde da harpa e o brilho dourado no mesmo instante
    title: ev.title,
    end: ev.end,
  };

  // ---------- a narração (pt-br): o texto também vira legenda ----------
  const vo = [
    { at: 1.0, text: 'Davi tocava sua harpa, e o campo encontrava paz.', voice: 'pt-br', who: 'narrador' },
  ];

  const SCORE = {
    FPS, FORMAT, W, H, SAFE, WIDE, DURATION, clock, T, BEAT, S, m,
    chords, chordAt, harp, david, ev, markers, vo,
  };
  if (node) module.exports = SCORE; else globalThis.SCORE = SCORE;
})();
