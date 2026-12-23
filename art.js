// All drawings are original vector art made in code. Landmarks stand on y = 0 and grow upwards.
const TAU = Math.PI * 2, INK = '#22303c';
const R = (c, f, x, y, w, h) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
const P = (c, f, ...p) => { c.fillStyle = f; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); };
const O = (c, f, x, y, rx, ry = rx) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); };
const L = (c, s, w, ...p) => { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
const wins = (c, f, x, y, nx, ny, dx, dy, w, h) => { for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) R(c, f, x + i * dx, y + j * dy, w, h); };
const text = (c, s, f, x, y, size) => { c.fillStyle = f; c.font = `800 ${size}px system-ui, sans-serif`; c.textAlign = 'center'; c.fillText(s, x, y); };
const cone = (c, x, y, w, h, roof) => { P(c, roof, x - 4, y, x + w / 2, y - h, x + w + 4, y); L(c, INK, 1.5, x + w / 2, y - h, x + w / 2, y - h - 10); };
const tower = (c, x, w, h, rh, wall = '#cbbf9f', roof = '#c4512d') => { R(c, wall, x, -h, w, h); R(c, 'rgba(0,0,0,.12)', x + w * .7, -h, w * .3, h); R(c, '#6b604a', x + w * .4, -h + 14, 5, 10); cone(c, x, -h, w, rh, roof); };

export const LAND = {
  castle: { n: 'Нарвский замок', w: 400, h: 270, d(c) {
    P(c, '#a99c7c', 0, 0, 40, -70, 130, -78, 130, 0); P(c, '#b8ab8a', 250, 0, 250, -82, 350, -66, 400, 0);
    for (let i = 1; i < 6; i++) L(c, 'rgba(70,60,40,.25)', 1, 40 - i * 7, -70 + i * 12, 130, -78 + i * 13);
    R(c, '#c9bc98', 105, -160, 160, 160); R(c, 'rgba(0,0,0,.1)', 225, -160, 40, 160);
    for (let i = 0; i < 11; i++) R(c, '#c9bc98', 105 + i * 15, -168, 9, 9);
    wins(c, '#5c523d', 125, -130, 5, 2, 25, 42, 7, 12);
    R(c, '#f3efe3', 150, -218, 62, 58); wins(c, '#4b5560', 158, -206, 4, 1, 13, 1, 7, 11);
    P(c, '#b5452c', 142, -217, 162, -250, 200, -250, 220, -217); R(c, '#8f3421', 172, -258, 18, 9); L(c, INK, 2, 181, -258, 181, -270);
    R(c, '#bdb08c', 262, -104, 26, 104); P(c, '#b5452c', 258, -104, 275, -128, 292, -104); } },
  ivangorod: { n: 'Река Нарова, вид на Ивангород', w: 430, h: 150, d(c) {
    P(c, '#6f7f4d', 0, 0, 30, -30, 400, -34, 430, 0); R(c, '#b9ad8f', 40, -82, 350, 50);
    for (let i = 0; i < 24; i++) R(c, '#b9ad8f', 40 + i * 14.8, -88, 8, 7);
    for (const [x, h] of [[30, 112], [130, 100], [235, 118], [350, 106]]) { R(c, '#c6ba9b', x, -h, 44, h - 26); R(c, 'rgba(0,0,0,.12)', x + 31, -h, 13, h - 26); P(c, '#66543f', x - 3, -h, x + 22, -h - 22, x + 47, -h); } } },
  bastion: { n: 'Бастион Виктория', w: 330, h: 130, d(c) {
    P(c, '#9f9477', 0, 0, 34, -92, 296, -92, 330, 0);
    for (let r = 0; r < 6; r++) for (let i = 0; i < 12; i++) R(c, 'rgba(60,50,30,.12)', 42 + i * 21 + (r % 2) * 9, -84 + r * 14, 14, 2);
    P(c, '#6f9a4a', 30, -92, 50, -108, 280, -108, 300, -92); for (const x of [70, 150, 235]) { R(c, '#5d4630', x, -122, 4, 16); O(c, '#5c8a3e', x + 2, -124, 13, 11); }
    c.fillStyle = '#3a3326'; c.beginPath(); c.arc(165, -22, 17, Math.PI, 0); c.lineTo(182, 0); c.lineTo(148, 0); c.fill(); } },
  highrise: { n: 'Нарвская 12-этажка', w: 130, h: 262, d(c) {
    R(c, '#cfc8bb', 10, -204, 52, 204); R(c, '#7b7f86', 62, -204, 58, 204);
    wins(c, '#506273', 16, -196, 3, 12, 15, 16.6, 10, 8); wins(c, '#aab7c2', 68, -196, 4, 12, 13, 16.6, 8, 8);
    for (let i = 0; i < 12; i++) R(c, '#ece7dc', 10, -186 + i * 16.6, 52, 3);
    R(c, '#4d5158', 36, -216, 60, 12); R(c, '#373b44', 22, -256, 88, 41); for (let i = 1; i < 9; i++) L(c, '#565b66', 1, 22 + i * 9.8, -256, 22 + i * 9.8, -215); } },
  townhall: { n: 'Нарвская ратуша', w: 240, h: 262, d(c) {
    R(c, '#e8b063', 15, -92, 210, 92); wins(c, '#fff4dd', 26, -82, 9, 2, 22, 38, 13, 25); wins(c, '#54626d', 28, -80, 9, 2, 22, 38, 9, 21);
    P(c, '#cf6237', 5, -92, 45, -138, 195, -138, 235, -92); P(c, '#f3cf92', 90, -92, 120, -112, 150, -92);
    R(c, '#7a4a2f', 112, -30, 16, 30); P(c, '#a59d8b', 90, 0, 104, -14, 136, -14, 150, 0);
    R(c, '#4a4a48', 108, -176, 24, 40); O(c, '#3f4643', 120, -178, 15, 11); R(c, '#4a4a48', 112, -204, 16, 22); O(c, '#3f4643', 120, -205, 10, 8); P(c, '#3f4643', 115, -210, 120, -250, 125, -210); L(c, '#caa23c', 2, 120, -250, 120, -260); } },
  kreenholm: { n: 'Кренгольмская мануфактура', w: 440, h: 190, d(c) {
    R(c, '#a24b33', 60, -104, 300, 104); R(c, '#8c3e2b', 340, -128, 90, 128); R(c, '#b0553b', 14, -160, 52, 160);
    P(c, '#6d7276', 60, -104, 74, -120, 336, -120, 340, -104); for (let i = 0; i < 4; i++) R(c, '#b0553b', 12 + i * 15, -170, 10, 11);
    wins(c, '#f0d9b5', 74, -92, 13, 4, 20.5, 24, 12, 15); wins(c, '#42525e', 76, -90, 13, 4, 20.5, 24, 8, 12);
    wins(c, '#42525e', 352, -114, 4, 5, 19, 23, 9, 14); wins(c, '#42525e', 26, -146, 2, 5, 18, 28, 9, 17); R(c, '#7c3524', 60, -58, 280, 3); R(c, '#7c3524', 212, -186, 14, 70); } },
  fama: { n: 'Fama Keskus', w: 380, h: 130, d(c) {
    R(c, '#c9a688', 120, -66, 250, 66); R(c, '#5b4a45', 120, -66, 250, 14);
    R(c, '#2c3442', 14, -104, 124, 104); for (let i = 0; i < 6; i++) R(c, '#b98f74', 10 + i * 24, -104, 8, 104); for (let r = 0; r < 3; r++) L(c, '#8d7be0', 1.5, 18, -76 + r * 27, 136, -76 + r * 27);
    R(c, '#e3ded6', 8, -110, 134, 8); wins(c, '#8fc4d8', 150, -42, 8, 1, 27, 1, 19, 34); wins(c, '#e0573a', 150, -48, 8, 1, 27, 1, 19, 5);
    text(c, 'FAMA', '#d5352b', 246, -72, 26); } },
  college: { n: 'Нарвский колледж', w: 230, h: 150, d(c) {
    P(c, '#b84a31', 10, 0, 10, -96, 140, -112, 140, 0); P(c, '#9c3c28', 140, 0, 140, -104, 182, -140, 222, -96, 222, 0);
    wins(c, '#e9eef0', 22, -84, 6, 3, 19, 27, 13, 18); wins(c, '#4e6371', 24, -82, 6, 3, 19, 27, 9, 14); P(c, '#33414c', 150, 0, 182, -84, 214, 0); L(c, '#e7c178', 3, 150, 0, 182, -84, 214, 0); } },
  lasnamae: { n: 'Ласнамяэ', w: 420, h: 215, d(c) {
    const b = (x, w, f, col, acc) => { const h = f * 20; R(c, col, x, -h, w, h); for (let i = 0; i < f; i++) { R(c, 'rgba(0,0,0,.13)', x, -h + i * 20, w, 1.5); for (let k = 0; k * 20 < w - 14; k++) { R(c, k % 3 === 1 ? acc : '#5d7384', x + 6 + k * 20, -h + 5 + i * 20, 12, 10); if ((i * 7 + k * 5) % 9 === 0) R(c, '#ffe08a', x + 6 + k * 20, -h + 5 + i * 20, 12, 10); } } R(c, '#8d8d88', x + w * .4, -h - 8, 18, 8); };
    b(0, 126, 9, '#d8d3c7', '#c98d6b'); b(138, 108, 10, '#c9ccd0', '#7fa3b5'); b(258, 160, 9, '#e0d6c3', '#c7a65d'); } },
  ulemiste: { n: 'Юлемисте Сити', w: 420, h: 220, d(c) {
    const g = (x, w, h, a, b) => { R(c, a, x, -h, w, h); for (let y = 0; y < h; y += 13) R(c, b, x, -h + y, w, 4); for (let i = x; i < x + w; i += 15) R(c, 'rgba(255,255,255,.25)', i, -h, 1.5, h); P(c, 'rgba(255,255,255,.18)', x, -h, x + w * .5, -h, x, -h * .4); };
    g(10, 84, 150, '#4d86a5', '#345f78'); g(104, 70, 206, '#5f9fb5', '#3f7488'); g(296, 110, 164, '#39607c', '#28465c');
    R(c, '#c2b08e', 184, -76, 104, 76); wins(c, '#3f4c55', 194, -64, 5, 2, 19, 30, 11, 19); P(c, '#59616a', 180, -76, 210, -96, 210, -76, 240, -96, 240, -76, 270, -96, 270, -76, 292, -76); text(c, 'ÜLEMISTE', '#fff', 351, -144, 15); } },
  linnahall: { n: 'Линнахалль', w: 340, h: 80, d(c) {
    for (let i = 0; i < 5; i++) { P(c, i % 2 ? '#b8ab93' : '#a2957e', i * 30, -i * 13, i * 30, -i * 13 - 13, 340 - i * 30, -i * 13 - 13, 340 - i * 30, -i * 13); } for (let i = 0; i < 9; i++) R(c, 'rgba(0,0,0,.18)', 130 + i * 9, -65, 3, 65); } },
  viru: { n: 'Ворота Виру', w: 250, h: 190, d(c) {
    R(c, '#b9ad93', 60, -72, 130, 72); c.fillStyle = '#4a4336'; c.beginPath(); c.arc(125, -34, 22, Math.PI, 0); c.lineTo(147, 0); c.lineTo(103, 0); c.fill();
    tower(c, 28, 44, 112, 56); tower(c, 178, 44, 112, 56); for (const x of [32, 182]) O(c, '#5f8f45', x + 18, -8, 26, 12); } },
  oldtown: { n: 'Старый город и церковь Олевисте', w: 440, h: 290, d(c) {
    R(c, '#eee9dc', 196, -140, 44, 140); P(c, '#4d8a78', 190, -140, 218, -276, 246, -140); L(c, INK, 2, 218, -276, 218, -288); wins(c, '#58606a', 206, -128, 2, 3, 16, 34, 7, 18);
    const h = (x, w, t, col, roof) => { R(c, col, x, -t, w, t); P(c, roof, x - 3, -t, x + w / 2, -t - w * .75, x + w + 3, -t); wins(c, '#4d5a63', x + 8, -t + 10, Math.floor((w - 8) / 15), Math.floor((t - 8) / 24), 15, 24, 8, 13); };
    tower(c, 6, 40, 122, 52); h(50, 48, 84, '#e6b8a2', '#a94430'); h(98, 54, 98, '#f0d58c', '#bd5a37'); h(152, 46, 78, '#a9c6b8', '#a94430'); h(240, 52, 92, '#e9e2cf', '#bd5a37'); h(292, 46, 80, '#c8b7d8', '#96402c'); h(338, 48, 100, '#ecc27f', '#bd5a37'); tower(c, 392, 40, 128, 54); } },
  kiek: { n: 'Кик-ин-де-Кёк', w: 120, h: 240, d(c) { tower(c, 22, 76, 160, 66, '#c2b596'); R(c, '#d8cdb0', 18, -160, 84, 26); wins(c, '#5c523d', 30, -120, 3, 3, 24, 34, 7, 12); } },
  nevsky: { n: 'Собор Александра Невского', w: 210, h: 230, d(c) {
    R(c, '#f4efe8', 18, -96, 174, 96); R(c, '#c77a5c', 18, -98, 174, 5); R(c, '#c77a5c', 18, -46, 174, 3); wins(c, '#8a5a49', 30, -84, 8, 2, 20, 42, 9, 24);
    const dome = (x, y, r) => { R(c, '#f4efe8', x - r * .7, y, r * 1.4, 34); R(c, '#8a5a49', x - 3, y + 8, 6, 16); O(c, '#2d2f35', x, y - r * .5, r, r * .9); P(c, '#2d2f35', x - r * .6, y - r, x, y - r * 2, x + r * .6, y - r); L(c, '#e2b13c', 2, x, y - r * 2, x, y - r * 2 - 14); L(c, '#e2b13c', 2, x - 4, y - r * 2 - 9, x + 4, y - r * 2 - 9); };
    dome(42, -128, 16); dome(168, -128, 16); dome(105, -150, 27); P(c, '#f4efe8', 78, 0, 78, -56, 105, -82, 132, -56, 132, 0); R(c, '#6a4334', 95, -34, 20, 34); } },
  teletorn: { n: 'Таллинская телебашня', w: 150, h: 296, d(c) {
    P(c, '#b9b6ae', 62, 0, 68, -176, 82, -176, 88, 0); P(c, '#8f8d87', 78, 0, 77, -176, 82, -176, 88, 0);
    P(c, '#77706a', 48, -196, 62, -172, 88, -172, 102, -196); R(c, '#4c3a38', 44, -208, 62, 12); R(c, '#a9d3e2', 47, -205, 56, 5); P(c, '#8b857d', 50, -208, 62, -224, 88, -224, 100, -208);
    for (let i = 0; i < 5; i++) R(c, i % 2 ? '#f3efe9' : '#c8402f', 73 - (i < 2 ? 1 : 0), -238 - i * 13, i < 2 ? 6 : 4, 14); L(c, INK, 1, 75, -290, 75, -296); for (const x of [6, 26, 104, 126]) P(c, '#40604a', x - 12, 0, x + 4, -40, x + 20, 0); } },
};
const cache = {};
export function landmark(c, id, x, y) {
  const l = LAND[id];
  if (!cache[id]) { const k = cache[id] = document.createElement('canvas'); k.width = (l.w + 20) * 2; k.height = (l.h + 10) * 2; const q = k.getContext('2d'); q.scale(2, 2); q.translate(10, l.h + 8); l.d(q); }
  c.drawImage(cache[id], x - 10, y - l.h - 8, l.w + 20, l.h + 10);
}

export const THEMES = {
  day: { sky: ['#6fc3ee', '#dff3f7'], far: '#a9cfc0', hedge: '#6faa5a', top: '#74b04f', body: '#a9623f', line: '#8b4c30', water: '#3f86a8' },
  sunset: { sky: ['#5a6fb0', '#ffc48c'], far: '#8d86ad', hedge: '#5b7f55', top: '#8aa14c', body: '#94876a', line: '#776b50', water: '#4c6f9b' },
  morning: { sky: ['#8ccbe8', '#fdeedb'], far: '#b5c8cf', hedge: '#7da56b', top: '#a9aeb2', body: '#7c848b', line: '#666e75', water: '#5b8ea4' },
  evening: { sky: ['#2b2f63', '#e58a7b'], far: '#5d5583', hedge: '#465d55', top: '#b7a88f', body: '#776b70', line: '#5f555b', water: '#3b4a7d' },
};

export function foe(c, f, t) {
  c.save(); c.translate(f.x + f.w / 2, f.y + f.h); if (f.dir > 0) c.scale(-1, 1); // drawn facing left
  const s = Math.sin(t * 14);
  if (f.type === 'rat') { L(c, '#d98f93', 3, 12, -5, 20, -8 + s * 2, 25, -3); O(c, '#6e6a72', 2, -8, 13, 8); O(c, '#7d7982', -9, -9, 7, 6); O(c, '#d98f93', -5, -15, 4); O(c, '#d98f93', -16, -8, 2); O(c, '#fff', -10, -11, 2.4); O(c, '#111', -11, -11, 1.3); L(c, INK, 2, -5, -2, -5 + s * 3, 0); L(c, INK, 2, 7, -2, 7 - s * 3, 0); }
  if (f.type === 'gull') { O(c, '#fbfbf8', 2, -9, 13, 7); O(c, '#fbfbf8', -10, -13, 6); P(c, '#f0a52c', -15, -14, -23, -11, -15, -10); O(c, '#111', -12, -14, 1.4); P(c, '#aab6c2', -4, -11, 12, -11, 10, -13 - s * 15, 2, -14 - s * 12); P(c, '#4b5560', 13, -11, 21, -13, 14, -6); }
  if (f.type === 'robot') { R(c, '#f4f5f4', -14, -22, 28, 15); R(c, '#2f3b45', -14, -13, 28, 6); for (const x of [-9, 0, 9]) O(c, '#22282e', x, -4, 4.4); O(c, '#ff6b4a', -10, -17, 2.4); O(c, '#ff6b4a', -3, -17, 2.4); L(c, '#ff8b2e', 1.5, 11, -22, 11, -36); P(c, '#ff8b2e', 11, -36, 20, -33, 11, -30); }
  if (f.type === 'scooter') { O(c, '#22282e', -12, -5, 5); O(c, '#22282e', 12, -5, 5); L(c, '#48c27c', 5, -11, -8, 13, -8); L(c, '#2f3b45', 3.5, -11, -8, -7, -29); L(c, '#2f3b45', 3.5, -12, -29, -1, -29); O(c, '#ffe27a', -10, -23, 3); L(c, '#c8402f', 2, -6, -21, -1, -19); }
  c.restore();
}

export function boss(c, b, t) {
  if (b.state === 'dead') return;
  c.save(); c.translate(b.x + b.w / 2, b.y + b.h); if (b.dir > 0) c.scale(-1, 1);
  const tired = b.state === 'tired', warn = b.state === 'warn'; if (warn) c.translate(Math.sin(t * 60) * 2, 0); if (b.inv && Math.sin(t * 50) > 0) c.globalAlpha = .4;
  if (b.type === 'golem') {
    const s = b.state === 'walk' ? Math.sin(t * 9) * 4 : 0;
    R(c, '#46566a', -22, -14, 16, 14 - Math.max(0, s)); R(c, '#46566a', 6, -14, 16, 14 - Math.max(0, -s));
    P(c, INK, -32, -11, -29, -61, 29, -61, 32, -11); P(c, '#66798f', -29, -14, -26, -58, 26, -58, 29, -14); for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) L(c, '#46566a', 1.5, -24 + i * 17 + r % 2 * 6, -50 + r * 13, -14 + i * 17 + r % 2 * 6, -50 + r * 13);
    for (let i = 0; i < 4; i++) R(c, '#66798f', -28 + i * 15.5, -70, 10, 14); P(c, '#6f9a4a', -26, -58, 26, -58, 18, -53, 6, -56, -8, -52);
    const y = tired ? -8 : warn ? -56 : -34 + s; for (const x of [-38, 24]) { R(c, INK, x - 2, y - 2, 18, 26); R(c, '#566880', x, y, 14, 22); }
    for (const x of [-16, 2]) tired ? (L(c, '#2b2418', 2.5, x, -44, x + 8, -37), L(c, '#2b2418', 2.5, x + 8, -44, x, -37)) : (R(c, '#2b2418', x - 1, -46, 11, 9), R(c, warn ? '#ff5a36' : '#ffb52e', x + 1, -44, 6, 5)); L(c, '#2b2418', 3, -14, -26, 10, tired ? -22 : -28);
  } else {
    const f = Math.sin(t * (tired ? 3 : 10)); P(c, '#8592a3', -2, -26, 34, -28, tired ? 40 : 46, tired ? -8 : -30 - f * 34, 14, tired ? -12 : -32 - f * 22);
    O(c, '#f7f7f4', 4, -20, 32, 17); P(c, '#39424d', 32, -24, 48, -30, 36, -12); O(c, '#f7f7f4', -24, -30, 14, 12); P(c, '#f0a52c', -35, -33, -56, -26, -35, -22); L(c, '#b5651d', 1.5, -36, -27, -54, -26);
    P(c, '#5b63d6', -30, -40, -25, -58, -21, -43, -14, -56, -14, -38); tired ? L(c, '#111', 2.5, -30, -33, -23, -30) : (O(c, '#fff', -27, -33, 4.5), O(c, warn ? '#e0322c' : '#111', -28, -33, 2.4), L(c, '#111', 2.5, -34, -40, -22, -36));
    P(c, '#a4b0be', -14, -22, 20, -24, tired ? 6 : 14, tired ? -4 : -28 - f * 30, -2, tired ? -4 : -26 - f * 18); for (const x of [-2, 9]) L(c, '#f0a52c', 3, x, -5, x, 0);
  }
  if (tired) for (let i = 0; i < 3; i++) { const a = t * 4 + i * 2.1; text(c, '✦', '#ffe14d', Math.cos(a) * 24, -b.h - 10 + Math.sin(a) * 5, 13); }
  c.restore();
}

export function item(c, i, t) {
  const x = i.x + 11, y = i.y + 24;
  if (i.type === 'm') { P(c, '#f2b134', x - 4, y, x - 5, y - 11, x + 5, y - 11, x + 4, y); P(c, '#e8941a', x - 13, y - 19, x - 5, y - 9, x + 5, y - 9, x + 13, y - 19, x + 6, y - 16, x, y - 18, x - 6, y - 16); for (const d of [-5, 0, 5]) L(c, '#c77812', 1, x + d * .6, y - 9, x + d, y - 15); }
  else { P(c, '#fdfaf3', x - 9, y - 16, x + 9, y - 16, x + 6, y, x - 6, y); R(c, '#8b5a34', x - 8, y - 12, 16, 6); R(c, '#4a3425', x - 10, y - 19, 20, 4); for (const d of [-4, 3]) L(c, 'rgba(255,255,255,.8)', 1.5, x + d, y - 22, x + d + Math.sin(t * 5 + d) * 3, y - 29); }
}
export function wave(c, w) {
  if (w.type === 'wave') { P(c, '#8d8266', w.x, w.y + 20, w.x + 4, w.y + 4, w.x + 9, w.y, w.x + 15, w.y + 7, w.x + 18, w.y + 20); return; }
  O(c, '#8fb0c4', w.x + 8, w.y + 12, 5, 9); P(c, '#6f93a9', w.x + 8, w.y + 5, w.x + 2, w.y - 3, w.x + 14, w.y - 3); O(c, '#111', w.x + 7, w.y + 16, 1.3);
}
export function coin(c, k, t) { const s = Math.abs(Math.cos(t * 3 + k.x * .02)) * 7 + 1.5; O(c, '#b97a12', k.x + 8, k.y + 8, s + 1, 9); O(c, '#ffcf3f', k.x + 8, k.y + 8, s, 7.5); O(c, '#ffe99a', k.x + 7, k.y + 6, s * .4, 3.5); }
export function bus(c, x, y) {
  c.save(); c.translate(x, y); R(c, '#4b5560', 6, -66, 3, 66); R(c, '#2f7fd0', -4, -70, 23, 16); text(c, 'BUSS', '#fff', 7.5, -59, 7);
  c.fillStyle = '#e8573f'; c.beginPath(); c.roundRect(26, -52, 104, 44, 7); c.fill(); R(c, '#fff', 26, -24, 104, 5); for (let i = 0; i < 4; i++) R(c, '#bfe3ee', 32 + i * 20, -46, 16, 16); R(c, '#2c3a46', 112, -46, 14, 36);
  for (const w of [48, 100]) { O(c, '#1f262c', w, -7, 8); O(c, '#aab3ba', w, -7, 3.5); } c.restore();
}
