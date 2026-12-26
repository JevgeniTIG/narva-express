// Original little tunes and effects, all synthesised. A browser lets sound start only from a tap: call unlock() there.
const TUNES = { // per city: 32 melody notes (0 = rest) and 8 bass notes, as MIDI numbers
  'Нарва': [[62, 0, 65, 69, 0, 67, 65, 0, 60, 0, 64, 67, 0, 65, 64, 0, 58, 0, 62, 65, 0, 69, 67, 65, 64, 0, 61, 0, 57, 0, 0, 0], [38, 45, 36, 43, 34, 41, 33, 45]],
  'Таллин': [[67, 71, 0, 74, 72, 0, 71, 0, 69, 0, 71, 72, 0, 67, 0, 0, 64, 67, 0, 71, 69, 0, 67, 0, 66, 0, 69, 0, 62, 0, 0, 0], [43, 50, 45, 52, 40, 47, 38, 50]],
  'Саарбург': [[65, 0, 69, 72, 0, 69, 65, 0, 67, 0, 70, 74, 0, 70, 67, 0, 69, 0, 72, 77, 0, 74, 72, 0, 70, 69, 67, 64, 65, 0, 0, 0], [41, 48, 43, 50, 45, 53, 36, 41]],
  'Лас-Вегас': [[60, 63, 0, 65, 66, 67, 0, 70, 0, 72, 0, 70, 67, 0, 63, 0, 65, 68, 0, 70, 72, 0, 68, 0, 67, 65, 63, 0, 60, 0, 58, 0], [36, 43, 39, 46, 41, 48, 43, 43]],
  'Мальдивы': [[72, 0, 76, 0, 79, 76, 0, 74, 0, 72, 74, 0, 69, 0, 67, 0, 69, 0, 72, 0, 77, 76, 0, 74, 0, 71, 74, 0, 72, 0, 0, 0], [48, 43, 45, 52, 41, 48, 43, 48]],
};
let ac = null, muted = false, beat = 0, nextNote = 0;

export function unlock() { // also wakes the sound after a call or after the app was in the background
  ac ??= new (window.AudioContext || window.webkitAudioContext)();
  ac.resume();
}
export const setMuted = on => { muted = on; };
export const restartTune = () => { beat = 0; };

const hz = n => 440 * 2 ** ((n - 69) / 12);
function tone(from, dur, type = 'square', vol = .06, to = from, when = 0) {
  if (!ac || muted) return;
  const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + when;
  o.type = type;
  o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
  v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(v).connect(ac.destination); o.start(t); o.stop(t + dur);
}
const tune = (notes, gap, dur, vol) => notes.forEach((f, i) => tone(f, dur, 'square', vol, f, i * gap));

const SFX = {
  jump: () => tone(260, .14, 'square', .035, 520),
  coin: () => { tone(1180, .06); tone(1570, .12, 'square', .05, 1570, .06); },
  crate: () => tone(170, .12, 'sawtooth', .07, 60),
  stomp: () => tone(320, .12, 'square', .07, 90),
  clank: () => tone(900, .08, 'triangle', .08, 700),
  hurt: () => tone(300, .3, 'sawtooth', .07, 80),
  power: () => tune([392, 494, 587, 784], .07, .12, .045),
  check: () => tune([523, 784], .1, .15, .045),
  slam: () => tone(110, .3, 'sawtooth', .12, 35),
  boss: () => tone(90, .6, 'sawtooth', .1, 60),
  bossdead: () => tune([220, 165, 110, 330, 440], .13, .2, .07),
  win: () => tune([440, 554, 659, 880], .12, .2, .05),
};
export const sfx = name => SFX[name]?.();

export function music(city, playing, fast) { // call every frame: queues the notes of the next 0.15 s
  if (!ac || muted || !playing) { nextNote = 0; return; }
  if (!nextNote) nextNote = ac.currentTime + .05;
  const [melody, bass] = TUNES[city];
  while (nextNote < ac.currentTime + .15) {
    const when = nextNote - ac.currentTime, i = beat % 32, n = melody[i], b = bass[i >> 2];
    if (n) tone(hz(n), .16, 'triangle', .05, hz(n), when);
    if (i % 2 === 0) tone(hz(b), .14, 'triangle', .06, hz(b), when);
    beat++; nextNote += fast ? .115 : .15;
  }
}
