// A TRILHA: todo som vem de um evento em score.js.
//   node song.js     (STEMS=1 grava os stems; LUFS=-16 ajusta o volume final)
const path = require('path');
const { SR, Bus, reverb } = require('./engine/audio/dsp');
const I = require('./engine/audio/instruments');
const MIX = require('./engine/audio/mix');
const Voice = require('./engine/audio/voice');
const U = require('./engine/util');
const sc = require('./score');
const { T, BEAT, DURATION, m, ev, clock } = sc;

const N = Math.ceil(DURATION * SR);
const bus = () => new Bus(N);
const harpArp = bus(), bass = bus(), shk = bus(), melody = bus(), pad = bus(), birds = bus(), fx = bus(), verb = bus();
const rng = U.mulberry32(11);
const OUT = path.join(__dirname, 'out');

// breve respiro musical antes do acorde final para destacar a entrada em ev.chord
const breath = ev.chord - 0.45;

// ---------- harpa (arpejos): dedilhado em colcheias durante a caminhada e o solo ----------
clock.eachStep(0, 4, 8, (t, b, s) => {
  if (t >= breath) return;
  const c = sc.chordAt(t);
  if (!c) return;
  const note = c.notes[s % c.notes.length] + (s % 4 === 3 ? 12 : 0);
  const vol = t >= ev.arrive ? 0.16 : 0.10;
  const x = I.pizz(note);
  harpArp.addMono(x, t, vol, (s % 2 ? 0.28 : -0.28));
  verb.addMono(x, t, vol * 0.65);
});

// ---------- baixo: a nota da raiz nas batidas 1 e 3 até o respiro ----------
clock.eachStep(0, 4, 4, (t, b, s) => {
  if (t >= breath) return;
  const c = sc.chordAt(t);
  if (!c) return;
  if (s === 0 || s === 2) bass.addMono(I.bass(c.bass + 12, BEAT * 1.4), t, 0.5);
});

// ---------- chocalho leve: marca os passos de Davi até ele parar ----------
const SH = [I.shaker(1, 15), I.shaker(1, 16)];
clock.eachStep(0, 2, 8, (t, b, s) => {
  if (t >= ev.arrive) return;
  shk.addMono(SH[s % 2], t, 0.10, s % 2 ? 0.35 : -0.35);
});

// ---------- melodia da harpa: dedilhado destacado com brilho ----------
for (const n of sc.harp) {
  if (n.t >= breath) continue;
  const x = I.pizz(n.midi + 12);
  melody.addMono(x, n.t, 0.34, -0.1);
  verb.addMono(x, n.t, 0.24);
}

// ---------- pad: os acordes sustentados (calor e paz ao fundo) ----------
for (const c of sc.chords) {
  const t0 = c.t0;
  if (t0 >= sc.ev.end) continue;
  const t1 = Math.min(c.t1, DURATION);
  for (const n of c.notes) {
    const { L, R } = I.padNote(n, t1 - t0, { cutoff: 1100, attack: 0.5, release: 1.2 });
    pad.addStereo(L, R, t0, 0.06);
  }
}

// ---------- pássaros: pios suaves acompanhando a harpa ----------
const chirps = [5.4, 6.2, 7.1, 8.0, 10.1];
chirps.forEach((t) => {
  const f = 2600 + rng() * 900;
  birds.addMono(I.bell(f, 0.07, 1.6, 2.1), t, 0.06, (rng() - 0.5) * 1.2);
  birds.addMono(I.bell(f * 1.25, 0.05, 1.6, 2.1), t + 0.09, 0.035, (rng() - 0.5) * 1.2);
});

// ---------- o amanhecer: um sopro suave de vento ----------
fx.addMono(I.noiseSweep(2.4, 300, 1400, { q: 0.8, pink: true, shape: (x) => Math.sin(Math.PI * x) }), ev.sun, 0.12);

// ---------- o acorde brilhante da harpa (sync: 'av' em ev.chord) ----------
// ataque nítido + acorde cheio exatamente em ev.chord para o verify medir com clareza
fx.addMono(I.noiseSweep(0.035, 2400, 600, { q: 1.0, seed: 33 }), ev.chord, 0.75);
['F4', 'A4', 'C5', 'F5'].forEach((note, i) => {
  const x = I.pizz(m(note));
  fx.addMono(x, ev.chord, 0.55, -0.3 + i * 0.2);
  verb.addMono(x, ev.chord, 0.35);
});
fx.addMono(I.bell(1046.5, 0.85, 1.4, 2.0), ev.chord, 0.48, 0.0);
['A5', 'C6'].forEach((note, i) => {
  const x = I.pizz(m(note));
  fx.addMono(x, ev.chord + 0.045 * (i + 1), 0.45, 0.2 + i * 0.15);
  verb.addMono(x, ev.chord + 0.045 * (i + 1), 0.35);
});

// ---------- a narração ----------
const vo = Voice.speak(sc.vo, {
  out: OUT,
  length: DURATION,
  engine: 'espeak-ng', // no CI: espeak-ng (já instalado), voz pt-br
  voice: 'pt-br',
  rate: 150,
});

// a música abaixa um pouco enquanto a voz fala
const music = [harpArp, bass, shk, melody, pad];
MIX.duck(music, vo.bus, { depth: 0.45 });

const room = reverb(verb, { room: 0.78, damp: 0.3 });
const stems = { harpArp, bass, shk, melody, pad, birds, fx, voice: vo.bus, verb: room };
const GAIN = { harpArp: 1.0, bass: 0.65, shk: 0.7, melody: 1.15, pad: 1.8, birds: 0.9, fx: 1.15, voice: 1.2, verb: 1.0 };
const mix = MIX.mixdown(stems, GAIN, { stemDir: process.env.STEMS ? OUT : null });
MIX.highpass(mix, 30);
MIX.fadeOut(mix, DURATION - 1.6, DURATION);
const M = MIX.master(mix, 0.8, undefined, { lufs: process.env.LUFS ? parseFloat(process.env.LUFS) : -16 });
MIX.writeWav(path.join(OUT, 'music.wav'), mix);
console.log(`out/music.wav (${DURATION.toFixed(2)}s, ${M.lufs !== undefined ? M.lufs.toFixed(1) + ' LUFS' : ''}, ${vo.lines ? vo.lines.length : '?'} fala(s))`);
