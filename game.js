// Screen, input, menus and drawing. The rules live in sim.js, the pictures in art.js, the sound in sound.js.
import { newGame, step, T, ROWS, H } from './sim.js';
import { LEVELS } from './levels.js';
import { HEROES } from './heroes.js';
import * as art from './art.js';
import * as sound from './sound.js';

const $ = id => document.getElementById(id), cv = $('c'), c = cv.getContext('2d');
const DT = 1 / 120, STRIDE = 28; // STRIDE: pixels run per leg pose, bigger = calmer legs
const BOSS_TEXT = {
  golem: ['Страж бастиона!', 'Жди, пока устанет'],
  stormgull: ['Штормовая чайка!', 'Жди, пока сядет'],
  digger: ['Бешеный экскаватор!', 'Жди, пока заглохнет'],
  jackpot: ['Однорукий бандит!', 'Жди, пока зависнет'],
  crabking: ['Король крабов!', 'Жди, пока выдохнется'],
};
let g = null, lv = 0, hero = 0, paused = true, acc = 0, prev = 0;
let choosing = true; // the hero menu is open
let W = 640, sc = 1, hud = 0, cam = 0; // view width in game pixels, canvas scale, left edge of the HUD, camera
let parts = [], tip = null, seen = new Set(), run = 0, shake = 0;
let coins = 0, timer = 0; // totals over the finished levels

const store = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem('narva-' + k)) ?? d; } catch { return d; } },
  has: k => { try { return localStorage.getItem('narva-' + k) !== null; } catch { return false; } },
  set: (k, v) => { try { localStorage.setItem('narva-' + k, JSON.stringify(v)); } catch { /* private mode: progress is not kept */ } },
};
const sheets = HEROES.map(h => { const i = new Image(); i.src = `heroes/${h.id}.png`; return i; });

// Progress { level, coins, timer }, or null when there is nothing to continue.
// Before the fifth level only the level number was kept, and 0 was written on beating the fourth: those players go straight to the fifth.
// While Las Vegas was the last level, beating it wrote null into the save: those players go straight to the Maldives.
function progress() {
  const at = level => ({ level, coins: 0, timer: 0 }), old = store.get('level', null);
  const s = store.get('save', null) ?? (store.has('save') ? at(6) : old === null ? null : at(old || 4));
  return s && s.level < LEVELS.length ? s : null;
}

// --- screen size: #app is always landscape on phones (see index.html), the canvas fills it
function resize() {
  const cw = $('app').clientWidth, ch = $('app').clientHeight;
  W = Math.max(400, Math.min(1200, H * cw / ch));
  const k = Math.min(cw / W, ch / H);
  sc = k * Math.min(devicePixelRatio || 1, 2);
  cv.width = Math.round(W * sc); cv.height = Math.round(H * sc);
  cv.style.width = W * k + 'px'; cv.style.height = H * k + 'px';
  hud = Math.max(0, $('b-left').offsetLeft - 16 - cv.offsetLeft) / k; // keeps hearts and coins clear of the camera cutout
}
new ResizeObserver(resize).observe($('app')); resize();

// --- phone: full screen, landscape, no zoom (runs only when installed, see install.js)
const phone = matchMedia('(pointer: coarse)').matches, root = document.documentElement;
function full() { // needs a tap; iPhone has no such API, there the home-screen icon does it
  if (!phone || document.fullscreenElement || !root.requestFullscreen) return;
  root.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => { /* refused: the page still turns itself */ });
}
for (const n of ['gesturestart', 'dblclick']) document.addEventListener(n, e => e.preventDefault());
document.addEventListener('touchstart', e => { if (e.cancelable && !e.target.closest('button, #menu')) e.preventDefault(); }, { passive: false });

// --- input
const inp = { left: false, right: false, jump: false, press: false };
const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', KeyW: 'jump', Space: 'jump' };
const clear = () => { inp.left = inp.right = inp.jump = inp.press = false; };
addEventListener('keydown', e => {
  const k = KEYS[e.code];
  if (e.code === 'Escape') return togglePause();
  if (!k) return;
  if (paused) { if (e.repeat) e.preventDefault(); return; } // a jump still held when a menu opens must not press its button
  e.preventDefault();
  if (k === 'jump' && !inp.jump) inp.press = true;
  inp[k] = true;
});
addEventListener('keyup', e => { const k = KEYS[e.code]; if (k) inp[k] = false; });
addEventListener('blur', clear); // the key-up goes to the other window, the hero would run on by himself

const touches = new Map();
function pads() { // recomputed from all fingers, so sliding between buttons works
  const on = { left: false, right: false, jump: false }, box = k => $('b-' + k).getBoundingClientRect();
  for (const [x, y] of touches.values()) for (const k in on) {
    const r = box(k), m = 14;
    if (x > r.left - m && x < r.right + m && y > r.top - m && y < r.bottom + m) on[k] = true;
  }
  if (on.left && on.right) { // between the two: the nearer one wins
    const [x, y] = [...touches.values()][0], far = k => { const r = box(k); return Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2); };
    on[far('left') < far('right') ? 'right' : 'left'] = false;
  }
  if (on.jump && !inp.jump) inp.press = true;
  for (const k in on) { inp[k] = on[k]; $('b-' + k).classList.toggle('on', on[k]); }
}
addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' && !e.target.closest('.pad')) return;
  document.body.classList.add('touch');
  if (paused) return;
  touches.set(e.pointerId, [e.clientX, e.clientY]); pads();
});
addEventListener('pointermove', e => { if (touches.has(e.pointerId)) { touches.set(e.pointerId, [e.clientX, e.clientY]); pads(); } });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (touches.delete(e.pointerId)) pads(); });
if (phone) document.body.classList.add('touch');
addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden && g.state === 'play' && !paused) pause(true); });

// --- menus
function panel(html, buttons) {
  $('panel').innerHTML = html;
  const row = document.createElement('div'); row.className = 'row';
  for (const [label, fn] of buttons) { const b = document.createElement('button'); b.textContent = label; b.onclick = fn; row.append(b); }
  $('panel').append(row); $('menu').hidden = false;
  row.querySelector('button').focus({ preventScroll: true });
}
function start(n, hearts = 3) {
  full(); sound.unlock(); sound.restartTune();
  lv = n; g = newGame(LEVELS[n], hearts, HEROES[hero].speed);
  parts = []; seen = new Set(); cam = 0; shake = 0; clear(); touches.clear();
  $('menu').hidden = true; paused = choosing = false;
  tip = { s: `${LEVELS[n].city} · ${LEVELS[n].name}`, t: 2.6 };
}
function pause(on) {
  paused = on; clear(); touches.clear();
  if (on) panel('<h2>Пауза</h2>', [['Продолжить', () => pause(false)], ['Сначала уровень', () => start(lv)], ['Выбор героя', title]]);
  else { full(); sound.unlock(); $('menu').hidden = true; }
}
function togglePause() { if (g.state === 'play' && !choosing) pause(!paused); }
function title() {
  paused = choosing = true;
  const saved = progress(), fresh = () => { coins = timer = 0; start(0); };
  const buttons = saved ? [[`Продолжить: ${LEVELS[saved.level].name}`, () => { ({ coins, timer } = saved); start(saved.level); }], ['Начать заново', fresh]] : [['Играть', fresh]];
  panel(`<h1>Нарва Экспресс</h1><p>Нарва, Таллин, Саарбург, Лас-Вегас, Мальдивы. Нажми на героя, чтобы познакомиться:</p><div id="heroes"></div>
    <p class="small">${phone ? '◀ ▶ бег, ▲ прыжок.' : '⬅️ ➡️ бег, пробел или ⬆️ прыжок.'} Прыгай врагам на голову, ящики разбивай снизу.<br>Лисичка: +1 жизнь. Кофе: скорость и двойной прыжок.</p>`, buttons);
  const cards = HEROES.map((h, i) => {
    const b = document.createElement('button'), k = document.createElement('canvas'), img = sheets[i];
    k.width = k.height = 200; b.className = 'card'; b.append(k, h.name);
    if (i === hero) b.setAttribute('aria-current', 'true');
    b.onclick = () => profile(i);
    const paint = () => k.getContext('2d').drawImage(img, 0, 0);
    if (img.complete) paint(); else img.addEventListener('load', paint);
    return b;
  });
  $('heroes').append(...cards);
  cards[hero].scrollIntoView({ block: 'nearest', inline: 'center' });
}
function profile(i) { // the hero's own page: portrait, a few words, speed
  const h = HEROES[i], bolts = Math.round((h.speed - 1) * 10) + 3;
  panel(`<div id="profile"><img src="heroes/${h.id}_face.webp" width="480" height="480" alt="${h.name}"><div><h1>${h.name}</h1>
    ${h.about ? `<p>${h.about}</p>` : ''}<p class="small">Скорость: <span aria-label="${bolts} из 5">${'⚡'.repeat(bolts)}<i>${'⚡'.repeat(5 - bolts)}</i></span></p></div></div>`,
  [['Выбрать', () => { hero = i; store.set('hero', h.id); title(); }], ['Назад', title]]);
}
function finish() {
  paused = true; clear();
  if (g.state === 'lost') return panel('<h2>Не добежал!</h2><p>Попробуем ещё раз?</p>', [['Ещё раз', () => start(lv)], ['Выбор героя', title]]);
  coins += g.got; timer += g.t;
  const next = LEVELS[lv + 1], won = LEVELS[lv].won ?? 'Уровень пройден!', hearts = Math.max(3, g.hearts);
  store.set('save', { level: lv + 1, coins, timer }); // also after the last level: when a new one is added, the player goes on from there
  if (next) {
    panel(`<h2>${won}</h2><p>Монеты: ${g.got} из ${g.total}</p>`, [[`Дальше: ${next.name}`, () => start(lv + 1, hearts)]]);
  } else {
    const time = `${Math.floor(timer / 60)}:${String(Math.floor(timer % 60)).padStart(2, '0')}`;
    panel(`<h1>Победа! 🏆</h1><p>${won}<br>Монеты: ${coins}, время: ${time}</p>`, [['Сыграть ещё', title]]);
  }
}
$('b-pause').onclick = togglePause;
let mute = store.get('mute', false);
const applyMute = () => { sound.setMuted(mute); $('b-mute').textContent = mute ? '🔇' : '🔊'; };
$('b-mute').onclick = e => { mute = !mute; store.set('mute', mute); applyMute(); e.currentTarget.blur(); };
applyMute();

// --- what just happened in the rules: sound, sparks, hints
const say = (s, t) => { tip = { s, t }; };
const puff = (x, y, n, col, v = 120) => { for (let i = 0; i < n; i++) parts.push({ x, y, vx: (Math.random() - .5) * v * 2, vy: -Math.random() * v * 1.5, t: .5 + Math.random() * .3, col }); };
const fighting = () => g.boss && !['wait', 'dead'].includes(g.boss.state);
const REACT = {
  coin: (x, y) => puff(x, y, 5, '#ffe27a', 60),
  crate: (x, y) => puff(x, y, 12, '#b98549'),
  stomp: (x, y) => puff(x, y, 9, '#fff'),
  slam: (x, y) => { puff(x, y, 16, '#cbbf9f', 170); shake = .3; },
  bossdead: (x, y) => { puff(x, y, 50, '#ffd45e', 260); shake = .6; },
  power: (x, y, item) => say({ m: 'Лисичка: +1 жизнь', full: 'Лисичка: жизней уже максимум', k: 'Кофе: двойной прыжок!' }[item], 1.8),
  check: () => say('Контрольная точка', 1.5),
  boss: () => say(BOSS_TEXT[g.boss.type].join(' '), 3.5),
  clank: () => { if (fighting() && g.boss.state !== 'tired') say(`Рано! ${BOSS_TEXT[g.boss.type][1]}`, 1.5); },
};
function events() {
  for (const [e, x, y, a] of g.ev) { sound.sfx(e); REACT[e]?.(x, y, a); }
  g.ev = [];
}

// --- drawing
const rect = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const disc = (col, x, y, rx, ry = rx) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); };
const wrap = (v, m) => (v % m + m) % m;
function label(s, x, y, size, align = 'left') {
  c.font = `800 ${size}px system-ui, sans-serif`; c.textAlign = align; c.lineJoin = 'round';
  c.lineWidth = 4; c.strokeStyle = 'rgba(20,30,40,.75)'; c.strokeText(s, x, y, W - 20); c.fillStyle = '#fff'; c.fillText(s, x, y, W - 20);
}
function drawSky(th, t) {
  const s = c.createLinearGradient(0, 0, 0, 300); s.addColorStop(0, th.sky[0]); s.addColorStop(1, th.sky[1]);
  rect(s, -8, 0, W + 16, H);
  if (th.stars) for (let i = 0; i < 60; i++) rect(`rgba(255,255,255,${.35 + .35 * Math.sin(t * 2 + i)})`, wrap(i * 137 - cam * .05, W + 20), i * 71 % 210, 1.6, 1.6);
  else for (let i = 0; i < 7; i++) {
    const x = wrap(i * 190 - cam * .15 + t * 4, 1330) - 100, y = 35 + i * 47 % 80;
    disc('rgba(255,255,255,.7)', x, y, 34, 11); disc('rgba(255,255,255,.7)', x + 18, y - 8, 20, 12);
  }
  if (th.sea) { rect(th.far, -8, 236, W + 16, 70); for (let i = 0; i < 26; i++) rect(th.sea, wrap(i * 83 - cam * .25 + t * 5, W + 60) - 40, 240 + i * 11 % 56, 18 + i % 4 * 8, 1.6); return; } // open sea, no hills
  c.fillStyle = th.far; c.beginPath(); c.moveTo(-8, 300);
  for (let x = -8; x <= W + 20; x += 20) c.lineTo(x, 235 + Math.sin((x + cam * .25) * .011) * 16 + Math.sin((x + cam * .25) * .029) * 7);
  c.lineTo(W + 20, 300); c.fill();
}
function drawTown(th, t) {
  for (const [id, x] of g.level.marks) {
    const X = x - cam * .5, l = art.LAND[id];
    if (X > W + 20 || X < -l.w - 20) continue;
    art.landmark(c, id, X, 296);
    if (!paused && !seen.has(id) && Math.abs(X + l.w / 2 - W / 2) < W * .25 && !(tip?.t > 0)) { seen.add(id); say(l.n, 2.2); }
  }
  rect(th.hedge, -8, 302, W + 16, 22);
  for (let i = Math.floor(cam * .7 / 34) - 1; i < (cam * .7 + W) / 34 + 1; i++) disc(th.hedge, i * 34 - cam * .7 + 17, 304, 17 + wrap(i * 7919, 7));
  rect(th.water, -8, 322, W + 16, 40);
  if (th.glow) for (let i = 0; i < 3; i++) rect(th.glow, -8, 322 + i * 5 + Math.sin(t * 2 + i) * 2, W + 16, 7 - i * 2); // plankton
  for (let i = 0; i < 20; i++) rect(th.glow ? 'rgba(150,245,255,.9)' : 'rgba(255,255,255,.35)', wrap(i * 57 - cam + t * 14, W + 60) - 40, 328 + i % 3 * 10, 22, 2);
}
const TILE = {
  1(X, Y, th, open) { // ground; open: nothing above it
    rect(th.body, X, Y, T + .6, T + .6);
    c.fillStyle = th.line;
    if (th.sea) for (let i = 0; i < 5; i++) c.fillRect(X + (X * 7 + Y * 3 + i * 47) % 27, Y + 10 + (X * 5 + Y + i * 31) % 18, 3, 2); // sand
    else { c.fillRect(X, Y + 14, T, 1.5); c.fillRect(X, Y + 28.5, T, 1.5); c.fillRect(X + 8, Y, 1.5, 14); c.fillRect(X + 22, Y + 15, 1.5, 14); }
    if (open) { rect(th.top, X, Y, T + .6, 8); rect('rgba(255,255,255,.3)', X, Y, T + .6, 2); }
  },
  2(X, Y) { // crate
    rect('#b98549', X + 1, Y + 1, 28, 28); c.strokeStyle = '#7c5228'; c.lineWidth = 3; c.strokeRect(X + 2.5, Y + 2.5, 25, 25);
    c.beginPath(); c.moveTo(X + 4, Y + 26); c.lineTo(X + 26, Y + 4); c.stroke();
  },
  3(X, Y) { rect('#8a6540', X, Y, T + .6, 9); rect('#c69a63', X, Y, T + .6, 4); rect('#6b4c2e', X + 13, Y + 9, 4, 5); }, // platform
};
function drawTiles(th) {
  const from = Math.max(0, Math.floor(cam / T)), to = Math.min(g.level.w, (cam + W) / T + 1);
  for (let x = from; x < to; x++) for (let r = 0; r < ROWS; r++) TILE[g.grid[r][x]]?.(x * T, r * T, th, !r || g.grid[r - 1][x] !== 1);
  g.level.checks.forEach(([x, row], i) => {
    const X = x * T + 1.5, Y = row * T, on = i < g.passed;
    rect('#4b5560', X - 1.5, Y - 62, 3, 62); disc(on ? '#ffd23f' : '#9aa4ad', X, Y - 66, 8);
    if (on) disc('rgba(255,220,90,.25)', X, Y - 66, 20);
  });
}
function sprite(img, pose, x, y, flip) { // 6 poses of 200x200, feet on the bottom edge
  if (!img.naturalWidth) return;
  c.save(); c.translate(x, y); if (flip) c.scale(-1, 1); c.drawImage(img, pose * 200, 0, 200, 200, -32, -64, 64, 64); c.restore();
}
function drawFriends(t) { // heroes who live here come out to say hello
  for (const [id, x, row, words] of g.level.friends ?? []) {
    const i = HEROES.findIndex(h => h.id === id), X = x * T, near = Math.abs(g.p.x - X) < 200;
    if (i === hero || X < cam - 80 || X > cam + W + 80) continue;
    sprite(sheets[i], near ? 4 : 0, X, row * T + 1 - (near ? Math.abs(Math.sin(t * 5 + x)) * 14 : 0), g.p.x < X);
    if (near) label(words, X, row * T - 86, 12, 'center');
  }
}
function drawHero(t) {
  const p = g.p, pose = p.hurt ? 5 : !p.ground ? 4 : Math.abs(p.vx) > 25 ? [1, 2, 3, 2][Math.floor(run / STRIDE) % 4] : 0;
  if (p.inv && !p.hurt && Math.sin(t * 40) > 0) return; // blinks while nothing can hurt him
  if (p.coffee) disc('rgba(255,214,90,.35)', p.x + p.w / 2, p.y + p.h - 26, 26, 34);
  sprite(sheets[hero], pose, p.x + p.w / 2, p.y + p.h + 1, p.dir < 0);
}
function drawHud() {
  for (let i = 0; i < Math.max(3, g.hearts); i++) {
    const x = hud + 14 + i * 21, y = 13;
    c.fillStyle = i < g.hearts ? '#ef4b4b' : 'rgba(20,30,40,.35)'; c.beginPath(); c.moveTo(x + 8, y + 15);
    c.bezierCurveTo(x - 6, y + 4, x + 2, y - 5, x + 8, y + 2); c.bezierCurveTo(x + 14, y - 5, x + 22, y + 4, x + 8, y + 15); c.fill();
  }
  art.coin(c, { x: hud + 13, y: 35 }, 0); label(g.got, hud + 34, 49, 15);
  if (g.p.coffee) label(`☕ ${Math.ceil(g.p.coffee)}`, hud + 14, 72, 14);
  if (fighting()) {
    const b = g.boss, tired = b.state === 'tired';
    rect('rgba(20,30,40,.6)', W / 2 - 82, 14, 164, 12); rect(tired ? '#ffd23f' : '#ef4b4b', W / 2 - 80, 16, 160 * b.hp / b.max, 8);
    if (tired) label('Прыгай на голову!', Math.max(80, Math.min(W - 80, b.x + b.w / 2 - cam)), b.y - 26, 15, 'center');
  }
  if (tip?.t > 0) { c.globalAlpha = Math.min(1, tip.t * 2); label(tip.s, W / 2, 62, 18, 'center'); c.globalAlpha = 1; }
}
function draw() {
  const th = art.THEMES[g.level.theme], p = g.p, t = g.t, visible = o => o.x > cam - 60 && o.x < cam + W + 20;
  let aim = p.x - W * .4 + p.dir * 20;
  if (fighting()) aim = p.x - W / 2 + Math.max(-W * .36, Math.min(W * .36, (g.boss.x + g.boss.w / 2 - p.x) / 2)); // keep both in view
  cam += (Math.max(0, Math.min(g.level.w * T - W, aim)) - cam) * .12;
  c.setTransform(sc, 0, 0, sc, shake > 0 ? (Math.random() - .5) * 8 * sc : 0, 0);
  drawSky(th, t); drawTown(th, t);
  c.translate(-cam, 0);
  drawTiles(th);
  if (g.goal) art[g.level.ride ?? 'bus'](c, g.goal.x, 10 * T);
  for (const l of g.lifts) art.lift(c, l, g.level.theme);
  for (const k of g.coins) if (visible(k)) art.coin(c, k, t);
  for (const i of g.items) art.item(c, i, t);
  drawFriends(t);
  for (const f of g.foes) if (f.alive && visible(f)) art.foe(c, f, t);
  if (g.boss) art.boss(c, g.boss, t);
  for (const w of g.waves) art.wave(c, w, t);
  drawHero(t);
  for (const q of parts) { c.globalAlpha = Math.min(1, q.t * 3); rect(q.col, q.x - 2, q.y - 2, 4, 4); }
  c.globalAlpha = 1; c.setTransform(sc, 0, 0, sc, 0, 0);
  drawHud();
}

function frame(now) {
  const dt = Math.min(.05, (now - prev) / 1000); prev = now;
  if (!paused) {
    for (acc += dt; acc >= DT; acc -= DT) { step(g, inp, DT); inp.press = false; }
    events();
    if (g.p.ground) run += Math.abs(g.p.vx) * dt;
    if (tip) tip.t -= dt;
    shake -= dt;
    if (g.state !== 'play') finish();
  }
  parts = parts.filter(q => (q.t -= dt) > 0);
  for (const q of parts) { q.vy += 600 * dt; q.x += q.vx * dt; q.y += q.vy * dt; }
  draw();
  sound.music(LEVELS[lv].city, !paused, fighting());
  requestAnimationFrame(frame);
}
hero = Math.max(0, HEROES.findIndex(h => h.id === store.get('hero')));
g = newGame(LEVELS[0]); title(); requestAnimationFrame(frame);
if (['localhost', '127.0.0.1'].includes(location.hostname)) window.dbg = { start, get g() { return g; }, inp, art };
