// Game rules only: no DOM here, so test.mjs can play the levels in Node.
export const T = 30, ROWS = 12, H = ROWS * T;
const G = 1500, JUMP = 570, RUN = 215, COYOTE = 0.09, BUFFER = 0.12;
const FOES = {
  rat: { w: 28, h: 18, v: 55 }, robot: { w: 28, h: 26, v: 45 },
  scooter: { w: 34, h: 30, v: 135 }, gull: { w: 30, h: 20, v: 60, fly: true },
};
const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

export function newGame(level, hearts = 3, speed = 1) {
  const w = level.w, grid = Array.from({ length: ROWS }, () => Array(w).fill(0)); // 1 ground, 2 crate, 3 one-way
  for (const [a, b, row] of level.ground) for (let x = a; x < b; x++) for (let r = row; r < ROWS; r++) grid[r][x] = 1;
  for (const [x, row, n] of level.plats) for (let i = 0; i < n; i++) grid[row][x + i] = 3;
  const crates = {};
  for (const [x, row, item] of level.crates) { grid[row][x] = 2; crates[x + ',' + row] = item; }
  const coins = [];
  for (const [x, row, n, arc] of level.coins) for (let i = 0; i < n; i++) {
    const lift = arc ? Math.sin(Math.PI * (i + 0.5) / n) * 45 : 0;
    coins.push({ x: (x + i) * T + 7, y: row * T + 7 - lift, w: 16, h: 16 });
  }
  const foes = level.foes.map(([type, x, row]) => {
    const f = FOES[type];
    return { type, ...f, x: x * T, y: row * T - f.h, x0: x * T, y0: row * T - f.h, dir: -1, t: x, alive: true };
  });
  const g = {
    level, speed, grid, crates, coins, foes, items: [], waves: [], ev: [], t: 0, got: 0, total: coins.length, state: 'play',
    cp: { x: 2 * T, y: 10 * T - 44 }, cpOn: false, hearts, maxHearts: 5,
    p: { x: 2 * T, y: 10 * T - 44, w: 20, h: 44, vx: 0, vy: 0, dir: 1, ground: true, air: 0, buf: 0, inv: 0, hurt: 0, coffee: 0, dbl: false },
    boss: null, goal: level.goal ? { x: level.goal * T, y: 10 * T - 66, w: 130, h: 66 } : null,
  };
  if (level.boss) {
    const a = level.arena * T, golem = level.boss === 'golem';
    g.boss = { type: level.boss, w: golem ? 58 : 76, h: golem ? 70 : 42, x: a + 480, y: golem ? 10 * T - 70 : 70, vx: 0, vy: 0, dir: -1,
      hp: golem ? 4 : 5, max: golem ? 4 : 5, state: 'wait', t: 0, a, b: w * T, inv: 0 };
  }
  return g;
}

const at = (g, x, y) => {
  const c = Math.floor(x / T), r = Math.floor(y / T);
  if (c < 0 || c >= g.level.w) return 1;
  return r < 0 || r >= ROWS ? 0 : g.grid[r][c];
};
const solid = v => v === 1 || v === 2;

// Moves a body through the tiles. Returns what it touched.
function move(g, b, dt) {
  const res = { wall: false, ground: false, head: null };
  b.x += b.vx * dt;
  for (let y = b.y + 1; ; y = Math.min(y + T / 2, b.y + b.h - 1)) {
    const side = b.vx > 0 ? b.x + b.w : b.x;
    if (b.vx && solid(at(g, side, y))) {
      const c = Math.floor(side / T);
      b.x = b.vx > 0 ? c * T - b.w - 0.01 : (c + 1) * T + 0.01; b.vx = 0; res.wall = true; break;
    }
    if (y >= b.y + b.h - 1) break;
  }
  const foot = b.y + b.h;
  b.y += b.vy * dt;
  const xs = [b.x + 1, b.x + b.w / 2, b.x + b.w - 1];
  if (b.vy >= 0) {
    const r = Math.floor((b.y + b.h) / T);
    for (const x of xs) {
      const v = at(g, x, b.y + b.h);
      if (solid(v) || (v === 3 && foot <= r * T + 0.5)) { b.y = r * T - b.h; b.vy = 0; res.ground = true; break; }
    }
  } else for (const x of [xs[1], xs[0], xs[2]]) if (solid(at(g, x, b.y))) {
    const r = Math.floor(b.y / T);
    res.head = [Math.floor(x / T), r]; b.y = (r + 1) * T + 0.01; b.vy = 0; break;
  }
  return res;
}

function breakCrate(g, x, r) {
  const item = g.crates[x + ',' + r];
  g.grid[r][x] = 0;
  g.ev.push(['crate', x * T + 15, r * T + 15]);
  if (item === 'c') { g.got += 3; g.total += 3; g.ev.push(['coin', x * T + 15, r * T]); }
  else if (item) g.items.push({ type: item, x: x * T + 4, y: r * T + 2, w: 22, h: 24, vx: 45, vy: -240 });
}

function hurt(g, fromX, fell) {
  const p = g.p;
  if (!fell && p.inv > 0) return;
  g.hearts--; g.ev.push(['hurt', p.x, p.y]);
  p.inv = 1.8; p.hurt = 0.35; p.coffee = 0;
  if (g.hearts <= 0) { g.state = 'lost'; return; }
  if (fell) Object.assign(p, { x: g.cp.x, y: g.cp.y, vx: 0, vy: 0 });
  else { p.vy = -260; p.vx = fromX > p.x ? -190 : 190; }
}

export function step(g, inp, dt) {
  if (g.state !== 'play') return;
  g.t += dt;
  const p = g.p;
  for (const k of ['inv', 'hurt', 'coffee', 'buf', 'air']) p[k] = Math.max(0, p[k] - dt);
  // --- hero
  const want = (inp.right ? 1 : 0) - (inp.left ? 1 : 0), top = RUN * g.speed * (p.coffee ? 1.2 : 1);
  if (!p.hurt) {
    if (want) p.dir = want;
    const acc = (p.ground ? 1500 : 1050) * dt, d = want * top - p.vx;
    p.vx += Math.abs(d) < acc ? d : Math.sign(d) * acc;
  }
  if (inp.press) p.buf = BUFFER;
  if (p.buf && (p.air || (p.coffee && p.dbl))) {
    if (!p.air) p.dbl = false;
    p.vy = -JUMP; p.buf = p.air = 0; p.ground = false; p.cut = true; g.ev.push(['jump', p.x + 10, p.y + 44]);
  }
  if (p.cut && !inp.jump && p.vy < -200) { p.vy = -200; p.cut = false; }
  p.vy = Math.min(p.vy + G * dt, 700);
  const foot = p.y + p.h, m = move(g, p, dt);
  if (m.head && g.grid[m.head[1]][m.head[0]] === 2) breakCrate(g, ...m.head);
  p.ground = m.ground;
  if (m.ground) { p.air = COYOTE; p.dbl = true; p.cut = false; }
  if (p.y > H + 40) { hurt(g, 0, true); return; }
  if (!g.cpOn && p.x > g.level.check * T) {
    g.cpOn = true; g.cp = { x: g.level.check * T, y: g.level.checkRow * T - 44 }; g.ev.push(['check', p.x, p.y]);
  }
  // --- pickups
  g.coins = g.coins.filter(c => !hit(p, c) || (g.got++, g.ev.push(['coin', c.x + 8, c.y + 8]), false));
  for (const i of g.items) { i.vy = Math.min(i.vy + G * dt, 600); if (move(g, i, dt).ground) i.vx = 0; }
  g.items = g.items.filter(i => {
    if (i.y > H) return false;
    if (!hit(p, i) || i.vy < 0) return true;
    if (i.type === 'm') g.hearts = Math.min(g.maxHearts, g.hearts + 1); else p.coffee = 12;
    g.ev.push(['power', i.x, i.y, i.type]);
    return false;
  });
  // --- foes
  const stomp = e => p.vy > 0 && foot <= e.y + 14;
  const bounce = () => { p.vy = inp.jump ? -500 : -330; p.dbl = true; p.cut = false; };
  for (const f of g.foes) {
    if (!f.alive || Math.abs(f.x - p.x) > 900) continue;
    f.t += dt;
    if (f.fly) {
      f.x += f.dir * f.v * dt; f.y = f.y0 + Math.sin(f.t * 2.4) * 22;
      if (Math.abs(f.x - f.x0) > 90) f.dir = Math.sign(f.x0 - f.x);
    } else {
      const nx = f.x + f.dir * f.v * dt, lead = f.dir > 0 ? nx + f.w : nx;
      if (solid(at(g, lead, f.y + 4)) || !at(g, lead, f.y + f.h + 3)) f.dir *= -1; else f.x = nx;
    }
    if (hit(p, f)) {
      if (stomp(f)) { f.alive = false; bounce(); g.ev.push(['stomp', f.x + f.w / 2, f.y]); } else hurt(g, f.x);
    }
  }
  if (g.boss) boss(g, dt, stomp, bounce);
  for (const w of g.waves) { w.x += (w.vx || 0) * dt; w.y += (w.vy || 0) * dt; w.t -= dt; if (hit(p, w)) hurt(g, w.x); }
  g.waves = g.waves.filter(w => w.t > 0 && w.y < 10 * T - w.h + 2);
  if (g.state === 'play' && g.goal && hit(p, g.goal)) { g.state = 'won'; g.ev.push(['win', p.x, p.y]); }
}

function boss(g, dt, stomp, bounce) {
  const b = g.boss, p = g.p, floor = 10 * T, mid = b.x + b.w / 2, px = p.x + p.w / 2;
  const go = (s, t) => { b.state = s; b.t = t; };
  if (b.state === 'dead') return;
  if (b.state === 'wait') {
    if (p.x > b.a + 60) { go('walk', 1.2); g.ev.push(['boss', b.x, b.y]); g.cp = { x: b.a + 70, y: floor - 44 }; g.cpOn = true; }
    return;
  }
  if (p.x < b.a) { p.x = b.a; p.vx = Math.max(0, p.vx); }
  b.t -= dt; b.inv = Math.max(0, b.inv - dt);
  const angry = 1 + (b.max - b.hp) * 0.12;
  if (b.state !== 'dive' && b.state !== 'jump') b.dir = px < mid ? -1 : 1;
  if (b.type === 'golem') {
    if (b.state === 'walk') { b.x += b.dir * 60 * angry * dt; if (b.t <= 0) go('warn', 0.55); }
    else if (b.state === 'warn' && b.t <= 0) { b.vy = -560; b.vx = Math.max(-260, Math.min(260, (px - mid) / 0.75)); go('jump', 9); }
    else if (b.state === 'jump') {
      b.vy += G * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.y >= floor - b.h) {
        b.y = floor - b.h; go('tired', 1.9 / angry + 0.4); g.ev.push(['slam', mid, floor]);
        for (const s of [-1, 1]) g.waves.push({ type: 'wave', x: mid - 9 + s * 30, y: floor - 20, w: 18, h: 20, vx: s * 190 * angry, t: 1.6 });
      }
    } else if (b.state === 'tired' && b.t <= 0) go('walk', 1.3 / angry);
  } else {
    if (b.state === 'walk') { // hovering
      b.x += Math.max(-170, Math.min(170, (px - mid) * 2)) * angry * dt; b.y += (70 + Math.sin(g.t * 4) * 10 - b.y) * 3 * dt;
      b.drop = (b.drop ?? 0.9) - dt;
      if (b.drop <= 0) { b.drop = 1 / angry; g.waves.push({ type: 'fish', x: mid - 8, y: b.y + 34, w: 16, h: 20, vy: 210, t: 4 }); }
      if (b.t <= 0) go('warn', 0.6);
    } else if (b.state === 'warn' && b.t <= 0) { b.vx = Math.max(-300, Math.min(300, (px - mid) / 0.5)); go('dive', 9); }
    else if (b.state === 'dive') {
      b.x += b.vx * dt; b.y += 430 * dt;
      if (b.y >= floor - b.h) { b.y = floor - b.h; go('tired', 2 / angry + 0.4); g.ev.push(['slam', mid, floor]); }
    } else if (b.state === 'tired' && b.t <= 0) go('walk', 2.6 / angry);
  }
  b.x = Math.max(b.a, Math.min(b.b - b.w, b.x));
  if (!hit(p, b)) return;
  if (stomp(b)) {
    bounce();
    if (b.state !== 'tired' || b.inv) { g.ev.push(['clank', mid, b.y]); return; }
    b.hp--; b.inv = 0.8; g.ev.push(['stomp', mid, b.y]);
    if (b.hp > 0) go('walk', 1.1);
    else {
      go('dead', 0); g.waves = []; g.ev.push(['bossdead', mid, b.y + 30]);
      g.goal = { x: b.b - 165, y: floor - 66, w: 130, h: 66 };
    }
  } else if (b.state !== 'tired' && !b.inv) hurt(g, mid);
}
