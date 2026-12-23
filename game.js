import { newGame, step, T, ROWS, H } from './sim.js';
import { LEVELS } from './levels.js';
import { HEROES } from './heroes.js';
import * as art from './art.js';

const $ = id => document.getElementById(id), cv = $('c'), c = cv.getContext('2d');
let g = null, lv = 0, hero = 0, W = 640, sc = 1, cam = 0, paused = true, parts = [], tip = null, seen = new Set(), run = 0, acc = 0, prev = 0, hud = 0, shake = 0, coins = 0, timer = 0;
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('narva-' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('narva-' + k, JSON.stringify(v)); } catch { /* private mode: progress is not kept */ } } };
const sheets = HEROES.map(h => { const i = new Image(); i.src = `heroes/${h.id}.png`; return i; });

// --- screen size: #app is always landscape on phones (see index.html), the canvas fills it
function resize() {
  const cw = $('app').clientWidth, ch = $('app').clientHeight;
  const viewW = Math.max(400, Math.min(1200, H * cw / ch)), px = Math.min(devicePixelRatio || 1, 2), k = Math.min(cw / viewW, ch / H);
  W = viewW; sc = k * px; cv.width = Math.round(W * sc); cv.height = Math.round(H * sc); cv.style.width = W * k + 'px'; cv.style.height = H * k + 'px';
  hud = Math.max(0, $('b-left').offsetLeft - 16 - cv.offsetLeft) / k; // keeps hearts and coins clear of the camera cutout
}
new ResizeObserver(resize).observe($('app')); resize();

// --- phone: full screen, landscape, no zoom, "install as an app"
const phone = matchMedia('(pointer: coarse)').matches, root = document.documentElement;
const installed = navigator.standalone || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
const pad = /iPad/.test(navigator.userAgent) || (!/Android/.test(navigator.userAgent) && /Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1), ios = pad || /iPhone|iPod/.test(navigator.userAgent);
let install = null, first = phone && !installed && !store.get('seen', false); // first visit on a phone: only the way to install, no "play"
store.set('seen', true);
if (first) document.body.append($('menu')); // outside the turned #app: instructions read the way the phone is held
function full() { // needs a tap; iPhone has no such API, there the home-screen icon does it
  if (!phone || document.fullscreenElement || !root.requestFullscreen) return;
  root.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => { /* refused: the page still turns itself */ });
}
addEventListener('beforeinstallprompt', e => { if (!phone) return; e.preventDefault(); install = e; if (!$('menu').hidden && (first || $('heroes'))) title(); });
addEventListener('appinstalled', () => { install = null; if (first) panel('<h1>Готово!</h1><p>Закрой браузер и открой «Нарву» с иконки на главном экране.</p>', []); });
addEventListener('resize', () => { if (first && document.querySelector('#panel ol')) title(); });
const ask = async () => { const e = install; install = null; await e.prompt(); if ((await e.userChoice).outcome === 'dismissed' && first) title(); };
for (const n of ['gesturestart', 'dblclick']) document.addEventListener(n, e => e.preventDefault());
document.addEventListener('touchstart', e => { if (e.cancelable && !e.target.closest('button, #menu')) e.preventDefault(); }, { passive: false });

// --- sound: original little tune and effects, synthesised
let ac, mute = store.get('mute', false), beat = 0, nextNote = 0;
const TUNES = { 'Нарва': [[62, 0, 65, 69, 0, 67, 65, 0, 60, 0, 64, 67, 0, 65, 64, 0, 58, 0, 62, 65, 0, 69, 67, 65, 64, 0, 61, 0, 57, 0, 0, 0], [38, 45, 36, 43, 34, 41, 33, 45]], 'Таллин': [[67, 71, 0, 74, 72, 0, 71, 0, 69, 0, 71, 72, 0, 67, 0, 0, 64, 67, 0, 71, 69, 0, 67, 0, 66, 0, 69, 0, 62, 0, 0, 0], [43, 50, 45, 52, 40, 47, 38, 50]] };
const hz = n => 440 * 2 ** ((n - 69) / 12);
function tone(f, dur, type = 'square', vol = .06, to = f, when = 0) {
  if (!ac || mute) return;
  const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + when;
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + dur); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + dur);
}
function music() {
  if (!ac || mute || paused) { nextNote = 0; return; }
  if (!nextNote) nextNote = ac.currentTime + .05;
  while (nextNote < ac.currentTime + .15) {
    const [m, b] = TUNES[LEVELS[lv].city], w = nextNote - ac.currentTime, n = m[beat % 32];
    if (n) tone(hz(n), .16, 'triangle', .05, hz(n), w); if (beat % 2 === 0) tone(hz(b[(beat % 32) >> 2]), .14, 'triangle', .06, hz(b[(beat % 32) >> 2]), w);
    beat++; nextNote += g?.boss && !['wait', 'dead'].includes(g.boss.state) ? .115 : .15;
  }
}
const SFX = { jump: () => tone(260, .14, 'square', .035, 520), coin: () => { tone(1180, .06); tone(1570, .12, 'square', .05, 1570, .06); }, crate: () => tone(170, .12, 'sawtooth', .07, 60), stomp: () => tone(320, .12, 'square', .07, 90), clank: () => tone(900, .08, 'triangle', .08, 700), hurt: () => tone(300, .3, 'sawtooth', .07, 80), power: () => [392, 494, 587, 784].forEach((f, i) => tone(f, .12, 'square', .045, f, i * .07)), check: () => [523, 784].forEach((f, i) => tone(f, .15, 'square', .045, f, i * .1)), slam: () => tone(110, .3, 'sawtooth', .12, 35), boss: () => tone(90, .6, 'sawtooth', .1, 60), bossdead: () => [220, 165, 110, 330, 440].forEach((f, i) => tone(f, .2, 'square', .07, f, i * .13)), win: () => [440, 554, 659, 880].forEach((f, i) => tone(f, .2, 'square', .05, f, i * .12)) };

// --- input
const inp = { left: false, right: false, jump: false, press: false };
const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', KeyW: 'jump', Space: 'jump' };
const clear = () => { inp.left = inp.right = inp.jump = inp.press = false; };
addEventListener('keydown', e => { const k = KEYS[e.code]; if (e.code === 'Escape' && g?.state === 'play') return pause(!paused); if (!k || paused) return; e.preventDefault(); if (k === 'jump' && !inp.jump) inp.press = true; inp[k] = true; });
addEventListener('keyup', e => { const k = KEYS[e.code]; if (k) inp[k] = false; });
const touches = new Map();
function pads() { // recomputed from all fingers, so sliding between buttons works
  const on = { left: false, right: false, jump: false };
  for (const [x, y] of touches.values()) for (const k in on) { const r = $('b-' + k).getBoundingClientRect(), m = 14; if (x > r.left - m && x < r.right + m && y > r.top - m && y < r.bottom + m) on[k] = true; }
  if (on.left && on.right) { const [x, y] = [...touches.values()][0], far = k => { const r = $('b-' + k).getBoundingClientRect(); return Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2); }; on[far('left') < far('right') ? 'right' : 'left'] = false; }
  if (on.jump && !inp.jump) inp.press = true;
  for (const k in on) { inp[k] = on[k]; $('b-' + k).classList.toggle('on', on[k]); }
}
addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && !e.target.closest('.pad')) return; document.body.classList.add('touch'); if (paused) return; touches.set(e.pointerId, [e.clientX, e.clientY]); pads(); });
addEventListener('pointermove', e => { if (touches.has(e.pointerId)) { touches.set(e.pointerId, [e.clientX, e.clientY]); pads(); } });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (touches.delete(e.pointerId)) pads(); });
if (phone) document.body.classList.add('touch');
addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden && g?.state === 'play' && !paused) pause(true); });

// --- menus
function panel(html, buttons) {
  $('panel').innerHTML = html; const row = document.createElement('div'); row.className = 'row';
  for (const [label, fn] of buttons) { const b = document.createElement('button'); b.textContent = label; b.onclick = fn; row.append(b); }
  $('panel').append(row); $('menu').hidden = false; row.querySelector('button')?.focus({ preventScroll: true });
}
function start(n, keep) { full(); ac ??= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); lv = n; g = newGame(LEVELS[n], keep ? Math.max(3, g.hearts) : 3, HEROES[hero].speed); parts = []; seen = new Set(); cam = 0; beat = 0; clear(); touches.clear(); $('menu').hidden = true; paused = false; tip = { s: `${LEVELS[n].city} · ${LEVELS[n].name}`, t: 2.6 }; }
function pause(on) { if (first) return; paused = on; clear(); touches.clear(); if (on) panel('<h2>Пауза</h2>', [['Продолжить', () => { full(); pause(false); }], ['Сначала уровень', () => start(lv)], ['Выбор героя', title]]); else $('menu').hidden = true; }
function howto() { // where the browser can't ask by itself (always on iPhone), show the way
  const upright = innerHeight > innerWidth && !pad, share = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-4px"><path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2"/></svg>';
  const steps = ios ? `<ol>${upright ? `<li>Открой меню слева от адреса и нажми ${share} «Поделиться»</li><li>Нажми «Ещё» в нижнем ряду</li>` : `<li>Нажми ${share} «Поделиться» вверху справа</li><li>Пролистай меню вниз, под круглые значки</li>`}<li>Выбери «На экран „Домой“» и нажми «Добавить»</li></ol>` : '<ol><li>Открой меню браузера ⋮</li><li>Выбери «Установить приложение» или «Добавить на главный экран»</li><li>Подтверди и открой игру с иконки</li></ol>';
  const note = `<p class="small">${ios ? 'Нужен Safari. ' : install ? '' : 'Нужен Chrome. '}Игра появится среди приложений и откроется на весь экран.</p>`;
  if (first) panel(`<h1>Нарва Экспресс</h1><p><b>Сначала установи игру на телефон</b></p>${install ? '' : steps}${note}`, install ? [['📲 Установить', ask]] : []);
  else panel(`<h2>Как установить игру</h2>${steps}${note}`, [['Понятно', title]]);
}
function title() {
  paused = true; if (first) return howto(); const saved = Math.min(store.get('level', 0), LEVELS.length - 1);
  panel('<h1>Нарва Экспресс</h1><p>Из Нарвы в Таллин бегом. Выбери героя:</p><div id="heroes" role="radiogroup" aria-label="Герой"></div><p class="small">' + (phone ? '◀ ▶ бег, ▲ прыжок.' : '⬅️ ➡️ бег, пробел или ⬆️ прыжок.') + ' Прыгай врагам на голову, ящики разбивай снизу.<br>Лисичка: +1 жизнь. Кофе: скорость и двойной прыжок.</p>',
    [...(saved ? [[`Продолжить: ${LEVELS[saved].name}`, () => start(saved)]] : []), [saved ? 'Начать заново' : 'Играть', () => { coins = timer = 0; start(0); }], ...(install ? [['📲 Установить', ask]] : phone && !installed && ios ? [['📲 Установить', howto]] : [])]);
  HEROES.forEach((h, i) => { const b = document.createElement('button'), k = document.createElement('canvas'); k.width = 200; k.height = 200; b.className = 'card'; b.setAttribute('role', 'radio'); b.append(k, h.name); const pick = () => { hero = i; store.set('hero', h.id); mark(); }; b.onclick = pick; const d = () => k.getContext('2d').drawImage(sheets[i], 0, 0); sheets[i].complete ? d() : sheets[i].addEventListener('load', d); $('heroes').append(b); });
  const soon = document.createElement('div'); soon.className = 'card soon'; soon.innerHTML = '<b>?</b>Скоро'; $('heroes').append(soon);
  const mark = () => document.querySelectorAll('button.card').forEach((b, i) => b.setAttribute('aria-checked', i === hero)); mark();
  $('heroes').children[hero].scrollIntoView({ block: 'nearest', inline: 'center' });
}
function finish() {
  paused = true; clear();
  if (g.state === 'lost') return panel('<h2>Не добежал!</h2><p>Попробуем ещё раз?</p>', [['Ещё раз', () => start(lv)], ['Выбор героя', title]]);
  coins += g.got; timer += g.t; const time = `${Math.floor(timer / 60)}:${String(Math.floor(timer % 60)).padStart(2, '0')}`;
  if (lv + 1 < LEVELS.length) { store.set('level', lv + 1); const next = LEVELS[lv + 1]; panel(`<h2>${next.city !== LEVELS[lv].city ? 'Страж повержен! Автобус едет в Таллин 🚌' : 'Уровень пройден!'}</h2><p>Монеты: ${g.got} из ${g.total}</p>`, [[`Дальше: ${next.name}`, () => start(lv + 1, true)]]); }
  else { store.set('level', 0); panel(`<h1>Победа! 🏆</h1><p>Штормовая чайка побеждена, Таллин спасён.<br>Монеты: ${coins}, время: ${time}</p>`, [['Сыграть ещё', title]]); }
}
$('b-pause').onclick = () => { if (g?.state === 'play') pause(!paused); };
const muteIcon = () => { $('b-mute').textContent = mute ? '🔇' : '🔊'; }; $('b-mute').onclick = e => { mute = !mute; store.set('mute', mute); muteIcon(); e.currentTarget.blur(); }; muteIcon();

// --- drawing
const puff = (x, y, n, col, v = 120) => { for (let i = 0; i < n; i++) parts.push({ x, y, vx: (Math.random() - .5) * v * 2, vy: -Math.random() * v * 1.5, t: .5 + Math.random() * .3, col }); };
function events() {
  for (const [e, x, y, a] of g.ev) {
    SFX[e]?.();
    if (e === 'coin') puff(x, y, 5, '#ffe27a', 60); if (e === 'crate') puff(x, y, 12, '#b98549'); if (e === 'stomp') puff(x, y, 9, '#fff'); if (e === 'slam') { puff(x, y, 16, '#cbbf9f', 170); shake = .3; } if (e === 'bossdead') { puff(x, y, 50, '#ffd45e', 260); shake = .6; }
    if (e === 'power') tip = { s: a === 'm' ? 'Лисичка: +1 жизнь' : 'Кофе: двойной прыжок!', t: 1.8 }; if (e === 'check') tip = { s: 'Контрольная точка', t: 1.5 }; if (e === 'boss') tip = { s: g.boss.type === 'golem' ? 'Страж бастиона! Жди, пока устанет' : 'Штормовая чайка! Жди, пока сядет', t: 3.5 }; if (e === 'clank' && g.boss && !['wait', 'dead', 'tired'].includes(g.boss.state)) tip = { s: g.boss.type === 'golem' ? 'Рано! Жди, пока устанет' : 'Рано! Жди, пока сядет', t: 1.5 };
  }
  g.ev = [];
}
function draw() {
  const th = art.THEMES[LEVELS[lv].theme], p = g.p, max = g.level.w * T - W, t = g.t;
  cam += (Math.max(0, Math.min(max, p.x - W * .4 + p.dir * 20)) - cam) * .12; const sx = shake > 0 ? (Math.random() - .5) * 8 : 0;
  c.setTransform(sc, 0, 0, sc, sx * sc, 0);
  const s = c.createLinearGradient(0, 0, 0, 300); s.addColorStop(0, th.sky[0]); s.addColorStop(1, th.sky[1]); c.fillStyle = s; c.fillRect(-8, 0, W + 16, H);
  c.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 7; i++) { const x = ((i * 190 - cam * .15 + t * 4) % 1330 + 1330) % 1330 - 100, y = 35 + i * 47 % 80; c.beginPath(); c.ellipse(x, y, 34, 11, 0, 0, 7); c.ellipse(x + 18, y - 8, 20, 12, 0, 0, 7); c.fill(); }
  c.fillStyle = th.far; c.beginPath(); c.moveTo(-8, 300); for (let x = -8; x <= W + 20; x += 20) c.lineTo(x, 235 + Math.sin((x + cam * .25) * .011) * 16 + Math.sin((x + cam * .25) * .029) * 7); c.lineTo(W + 20, 300); c.fill();
  for (const [id, x] of g.level.marks) { const X = x - cam * .5, l = art.LAND[id]; if (X > W + 20 || X < -l.w - 20) continue; art.landmark(c, id, X, 296); if (!seen.has(id) && Math.abs(X + l.w / 2 - W / 2) < W * .25 && !(tip?.t > 0)) { seen.add(id); tip = { s: l.n, t: 2.2 }; } }
  c.fillStyle = th.hedge; c.fillRect(-8, 302, W + 16, 22); for (let i = Math.floor(cam * .7 / 34) - 1; i < (cam * .7 + W) / 34 + 1; i++) { c.beginPath(); c.arc(i * 34 - cam * .7 + 17, 304, 17 + (i * 7919 % 7 + 7) % 7, 0, 7); c.fill(); }
  c.fillStyle = th.water; c.fillRect(-8, 322, W + 16, 40); c.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 20; i++) c.fillRect((i * 57 - cam + t * 14) % (W + 60) + (((i * 57 - cam + t * 14) % (W + 60)) < -40 ? W + 60 : 0), 328 + i % 3 * 10, 22, 2);
  c.translate(-cam, 0);
  for (let x = Math.max(0, Math.floor(cam / T)); x < Math.min(g.level.w, (cam + W) / T + 1); x++) for (let r = 0; r < ROWS; r++) {
    const v = g.grid[r][x], X = x * T, Y = r * T; if (!v) continue;
    if (v === 1) { const up = r && g.grid[r - 1][x] === 1; c.fillStyle = th.body; c.fillRect(X, Y, T + .6, T + .6); c.fillStyle = th.line; c.fillRect(X, Y + 14, T, 1.5); c.fillRect(X, Y + 28.5, T, 1.5); c.fillRect(X + 8, Y, 1.5, 14); c.fillRect(X + 22, Y + 15, 1.5, 14); if (!up) { c.fillStyle = th.top; c.fillRect(X, Y, T + .6, 8); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(X, Y, T + .6, 2); } }
    if (v === 2) { c.fillStyle = '#b98549'; c.fillRect(X + 1, Y + 1, 28, 28); c.strokeStyle = '#7c5228'; c.lineWidth = 3; c.strokeRect(X + 2.5, Y + 2.5, 25, 25); c.beginPath(); c.moveTo(X + 4, Y + 26); c.lineTo(X + 26, Y + 4); c.stroke(); }
    if (v === 3) { c.fillStyle = '#8a6540'; c.fillRect(X, Y, T + .6, 9); c.fillStyle = '#c69a63'; c.fillRect(X, Y, T + .6, 4); c.fillStyle = '#6b4c2e'; c.fillRect(X + 13, Y + 9, 4, 5); }
  }
  { const X = g.level.check * T, Y = g.level.checkRow * T; c.fillStyle = '#4b5560'; c.fillRect(X, Y - 62, 3, 62); c.fillStyle = g.cpOn ? '#ffd23f' : '#9aa4ad'; c.beginPath(); c.arc(X + 1.5, Y - 66, 8, 0, 7); c.fill(); if (g.cpOn) { c.fillStyle = 'rgba(255,220,90,.25)'; c.beginPath(); c.arc(X + 1.5, Y - 66, 20, 0, 7); c.fill(); } }
  if (g.goal) art.bus(c, g.goal.x, 10 * T);
  for (const k of g.coins) if (k.x > cam - 20 && k.x < cam + W) art.coin(c, k, t);
  g.items.forEach(i => art.item(c, i, t)); g.foes.forEach(f => f.alive && f.x > cam - 60 && f.x < cam + W + 20 && art.foe(c, f, t)); if (g.boss) art.boss(c, g.boss, t); g.waves.forEach(w => art.wave(c, w));
  // hero: 6 poses of 200x200, feet on the bottom edge
  const f = p.hurt ? 5 : !p.ground ? 4 : Math.abs(p.vx) > 25 ? [1, 2, 3, 2][Math.floor(run / STRIDE) % 4] : 0;
  if (!(p.inv && !p.hurt && Math.sin(t * 40) > 0)) { c.save(); c.translate(p.x + p.w / 2, p.y + p.h + 1); if (p.dir < 0) c.scale(-1, 1); if (p.coffee) { c.fillStyle = 'rgba(255,214,90,.35)'; c.beginPath(); c.ellipse(0, -27, 26, 34, 0, 0, 7); c.fill(); } const im = sheets[hero]; if (im.naturalWidth) c.drawImage(im, f * 200, 0, 200, 200, -32, -64, 64, 64); c.restore(); }
  for (const q of parts) { c.globalAlpha = Math.min(1, q.t * 3); c.fillStyle = q.col; c.fillRect(q.x - 2, q.y - 2, 4, 4); } c.globalAlpha = 1;
  // HUD
  c.setTransform(sc, 0, 0, sc, 0, 0); c.textAlign = 'left'; c.lineJoin = 'round'; const label = (s, x, y, size, al = 'left') => { c.font = `800 ${size}px system-ui, sans-serif`; c.textAlign = al; c.lineWidth = 4; c.strokeStyle = 'rgba(20,30,40,.75)'; c.strokeText(s, x, y); c.fillStyle = '#fff'; c.fillText(s, x, y); };
  for (let i = 0; i < Math.max(3, g.hearts); i++) { const x = hud + 14 + i * 21, y = 13; c.fillStyle = i < g.hearts ? '#ef4b4b' : 'rgba(20,30,40,.35)'; c.beginPath(); c.moveTo(x + 8, y + 15); c.bezierCurveTo(x - 6, y + 4, x + 2, y - 5, x + 8, y + 2); c.bezierCurveTo(x + 14, y - 5, x + 22, y + 4, x + 8, y + 15); c.fill(); }
  art.coin(c, { x: hud + 13, y: 35 }, 0); label(g.got, hud + 34, 49, 15); if (p.coffee) label(`☕ ${Math.ceil(p.coffee)}`, hud + 14, 72, 14);
  const b = g.boss; if (b && !['wait', 'dead'].includes(b.state)) { c.fillStyle = 'rgba(20,30,40,.6)'; c.fillRect(W / 2 - 82, 14, 164, 12); c.fillStyle = b.state === 'tired' ? '#ffd23f' : '#ef4b4b'; c.fillRect(W / 2 - 80, 16, 160 * b.hp / b.max, 8); if (b.state === 'tired') label('Прыгай на голову!', Math.max(80, Math.min(W - 80, b.x + b.w / 2 - cam)), b.y - 26, 15, 'center'); }
  if (tip?.t > 0) { c.globalAlpha = Math.min(1, tip.t * 2); label(tip.s, W / 2, 62, 18, 'center'); c.globalAlpha = 1; }
}
const DT = 1 / 120, STRIDE = 28; // STRIDE: pixels run per leg pose, bigger = calmer legs
function frame(now) {
  const dt = Math.min(.05, (now - prev) / 1000); prev = now;
  if (g) {
    if (!paused) { acc += dt; while (acc >= DT) { step(g, inp, DT); inp.press = false; acc -= DT; } events(); if (g.p.ground) run += Math.abs(g.p.vx) * dt; if (tip) tip.t -= dt; shake -= dt; if (g.state !== 'play') { draw(); finish(); } }
    parts = parts.filter(q => (q.t -= dt) > 0 && (q.vy += 600 * dt, q.x += q.vx * dt, q.y += q.vy * dt, true)); draw();
  }
  music(); requestAnimationFrame(frame);
}
hero = Math.max(0, HEROES.findIndex(h => h.id === store.get('hero')));
g = newGame(LEVELS[0]); title(); requestAnimationFrame(frame);
if (['localhost', '127.0.0.1'].includes(location.hostname)) window.dbg = { start, get g() { return g; }, inp };
