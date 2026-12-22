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
const pizz = bus(), bass = bus(), shk = bus(), marim = bus(), pad = bus(), birds = bus(), fx = bus(), verb = bus();
const rng = U.mulberry32(11);
const OUT = path.join(__dirname, 'out');

// ---------- pizzicato: colcheias por cima dos acordes, até o carneiro parar ----------
const cut = ev.arrive;
clock.eachStep(0, 2, 8, (t, b, s) => {
  if (t >= cut) return;
  const c = sc.chordAt(t);
  if (!c) return;
  const note = c.notes[s % c.notes.length] + (s % 4 === 3 ? 12 : 0);
  pizz.addMono(I.pizz(note), t, 0.11, (s % 2 ? 0.25 : -0.25));
});

// ---------- baixo: a nota da raiz nas batidas 1 e 3 ----------
clock.eachStep(0, 2, 4, (t, b, s) => {
  if (t >= cut) return;
  const c = sc.chordAt(t);
  if (!c) return;
  if (s === 0 || s === 2) bass.addMono(I.bass(c.bass + 12, BEAT * 1.4), t, 0.55);
});

// ---------- chocalho leve nas colcheias: o "tique-taque" de um dia normal ----------
const SH = [I.shaker(1, 15), I.shaker(1, 16)];
clock.eachStep(0, 2, 8, (t, b, s) => {
  if (t >= cut) return;
  shk.addMono(SH[s % 2], t, 0.12, s % 2 ? 0.4 : -0.4);
});

// ---------- marimba: a melodia, a cada nota ----------
for (const n of sc.marimba) {
  if (n.t >= cut) continue;
  const x = I.marimba(n.midi + 12, { thock: 0.2 });
  marim.addMono(x, n.t, 0.42, -0.15);
  verb.addMono(x, n.t, 0.18);
}

// ---------- pad: os acordes sustentados (no pastoreio e no final) ----------
for (const c of sc.chords) {
  const t0 = c.t0;
  if (t0 >= sc.ev.end) continue;
  const t1 = Math.min(c.t1, DURATION);
  for (const n of c.notes) {
    const { L, R } = I.padNote(n, t1 - t0, { cutoff: 1100, attack: 0.5, release: 1.2 });
    pad.addStereo(L, R, t0, 0.06);
  }
}

// ---------- pássaros: pios agudos durante o pastoreio, em cima das mordidas ----------
const chirps = [5.2, 5.75, 6.5, 7.0, 7.75, 8.4, 8.6];
chirps.forEach((t, i) => {
  const f = 2600 + rng() * 900;
  birds.addMono(I.bell(f, 0.07, 1.6, 2.1), t, 0.07, (rng() - 0.5) * 1.2);
  birds.addMono(I.bell(f * 1.25, 0.05, 1.6, 2.1), t + 0.09, 0.04, (rng() - 0.5) * 1.2);
});

// ---------- o amanhecer: um sopro suave de vento ----------
fx.addMono(I.noiseSweep(2.4, 300, 1400, { q: 0.8, pink: true, shape: (x) => Math.sin(Math.PI * x) }), ev.sun, 0.12);

// ---------- o "bééé": a voz de um carneiro, com vibrato (um balido, não uma nota) ----------
// A voz formante da skill imita uma vogal; um vibrato forte e um ataque curto ajudam a soar como balido.
const bleat = I.voice(m('G4'), 0.8, { syl: 'a', type: 'tenor', vib: 0.32, breath: 0.04, shout: 1.0, seed: 4 });
fx.addMono(I.noiseSweep(0.04, 1400, 500, { q: 1.2, seed: 33 }), ev.bleat, 0.7); // a consoante "b": um ataque nítido
fx.addMono(bleat, ev.bleat, 1.2, 0.1);
verb.addMono(bleat, ev.bleat, 0.12);

// ---------- a narração ----------
const vo = Voice.speak(sc.vo, {
  out: OUT,
  length: DURATION,
  engine: 'espeak-ng', // no CI: espeak-ng (já instalado), voz pt-br
  voice: 'pt-br',
  rate: 150,
});

// a música abaixa um pouco enquanto a voz fala
const music = [pizz, bass, shk, marim, pad];
MIX.duck(music, vo.bus, { depth: 0.45 });

const room = reverb(verb, { room: 0.7, damp: 0.35 });
const stems = { pizz, bass, shk, marim, pad, birds, fx, voice: vo.bus, verb: room };
const GAIN = { pizz: 0.9, bass: 0.7, shk: 0.8, marim: 1.1, pad: 1.8, birds: 1, fx: 0.9, voice: 1.2, verb: 0.9 };
const mix = MIX.mixdown(stems, GAIN, { stemDir: process.env.STEMS ? OUT : null });
MIX.highpass(mix, 30);
MIX.fadeOut(mix, DURATION - 1.6, DURATION);
const M = MIX.master(mix, 0.8, undefined, { lufs: process.env.LUFS ? parseFloat(process.env.LUFS) : -16 });
MIX.writeWav(path.join(OUT, 'music.wav'), mix);
console.log(`out/music.wav (${DURATION.toFixed(2)}s, ${M.lufs !== undefined ? M.lufs.toFixed(1) + ' LUFS' : ''}, ${vo.lines ? vo.lines.length : '?'} fala(s))`);
