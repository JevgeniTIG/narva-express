// node test.mjs — a simple bot must finish every level at every hero's speed.
import assert from 'node:assert';
import { newGame, step, T } from './sim.js';
import { LEVELS } from './levels.js';
import { HEROES } from './heroes.js';
import { readFileSync } from 'node:fs';
import { offline } from './make_offline.mjs';
const DT = 1 / 120, bad = [];

assert(readFileSync(new URL('sw.js', import.meta.url), 'utf8') === offline(), 'sw.js is out of date, players would keep the old version: run node make_offline.mjs');

// Level data: every foe, friend and checkpoint must stand on something, and nothing may be buried in the ground.
for (const L of LEVELS) {
  const { grid, foes } = newGame(L), on = (x, row, what) => assert([1, 3].includes(grid[row]?.[Math.floor(x)]), `${L.name}: ${what} at ${x} has no ground on row ${row}`);
  L.foes.forEach(([type, x, row], i) => { if (!foes[i].fly) on(x, row, type); });
  for (const [id, x, row] of L.friends ?? []) { on(x, row, id); assert(HEROES.some(h => h.id === id), `no hero ${id}`); }
  for (const [x, row] of L.checks) on(x, row, 'checkpoint'); on(L.goal ?? L.arena, 10, 'goal or arena');
  for (const [x, row, n] of L.coins) for (let i = 0; i < n; i++) assert(![1, 2].includes(grid[row][x + i]), `${L.name}: coin at ${x + i} is inside a wall`);
}
for (const L of LEVELS) (L.lifts ?? []).forEach(([, r1, , r2], n) => { // a lift carries whoever stands on it all the way there and back (a ferry is tried without its shores: touching one means stepping off)
  const g = newGame({ ...L, foes: [], boss: null, ground: r1 === r2 ? [] : L.ground }), l = g.lifts[n], p = g.p;
  for (const off of [-10, 20, 50]) {
    step(g, {}, DT); Object.assign(p, { x: l.x + off, y: l.y - p.h, vx: 0, vy: 0 });
    for (let i = 0; i < l.period / DT; i++) step(g, {}, DT);
    assert(p.lift === l && Math.abs(p.x - l.x - off) < 1, `${L.name}: the hero slid off lift ${n + 1}`);
  }
});
for (const [had, item, now, says] of [[1, 'm', 2, 'm'], [4, 'm', 5, 'm'], [5, 'm', 5, 'full'], [3, 'k', 3, 'k']]) { // a mushroom adds one heart, up to five
  const g = newGame(LEVELS[0], had);
  g.items.push({ type: item, x: g.p.x, y: g.p.y, w: 22, h: 24, vx: 0, vy: 0 }); step(g, {}, DT);
  assert.deepEqual([g.hearts, g.ev.find(([e]) => e === 'power')?.[3], g.items.length], [now, says, 0], `${item} picked up with ${had} hearts`);
}
for (const speed of [...new Set(HEROES.map(h => h.speed))].sort()) LEVELS.forEach((L, n) => {
  const g = newGame(L, 3, speed); let falls = 0, hits = 0, held = 0, last = 3;
  for (let i = 0; i < 400 / DT && g.state === 'play'; i++) {
    const p = g.p, b = g.boss, fight = b && b.state !== 'wait' && b.state !== 'dead';
    const inp = { left: false, right: true, jump: held > 0, press: false };
    const solid = (x, y) => { const c = g.grid[Math.floor(y / T)]?.[Math.floor(x / T)]; return c === 1 || c === 2 || c === 3; };
    const below = x => { for (let y = p.y + 46; y < 360; y += 15) if (solid(x, y)) return true; return false; };
    let jump = false;
    // a gap no jump can cross: wait for the lift, ride it, step off on the other side
    const col = Math.floor((p.x + 10) / T), land = n => [...Array(n)].some((_, k) => g.grid.some(r => r[col + 1 + k] === 1));
    if (fight) {
      const d = b.x + b.w / 2 - p.x - 10;
      const away = d > 0 ? p.x > b.a + 40 : p.x > b.b - 60;
      const go = b.state === 'tired' ? d > 0 : away ? d < 0 : d > 0;
      inp.right = go; inp.left = !go;
      jump = (b.state === 'tired' && Math.abs(d) < 110) || g.waves.some(w => ['wave', 'sand'].includes(w.type) && Math.abs(w.x - p.x) < 60);
    } else {
      const wall = [p.y + 40, p.y + 12].some(y => { const c = g.grid[Math.floor(y / T)]?.[Math.floor((p.x + 45) / T)]; return c === 1; });
      const wait = !below(p.x + 28) && !land(p.lift ? 2 : 6), l = wait && g.lifts.find(l => Math.abs(l.y - p.y - p.h) < 4 && p.x + 30 > l.x && p.x < l.x + 5);
      if (wait) { if (p.lift ? p.x > p.lift.x + 12 : !l) inp.right = false; if (l || p.lift) { step(g, inp, DT); continue; } if (p.ground) { inp.left = p.vx > 20; step(g, inp, DT); continue; } }
      jump = !below(p.x + 28) || wall || g.foes.some(f => f.alive && f.x - p.x > 0 && f.x - p.x < 75 && Math.abs(f.y - p.y) < 60);
    }
    if (jump && p.ground) { inp.press = true; held = 60; }
    inp.jump = held-- > 0;
    step(g, inp, DT);
    for (const [e] of g.ev) if (e === 'hurt') p.y === g.cp.y && p.x === g.cp.x ? falls++ : hits++;
    g.ev = [];
    if (g.hearts < 3) g.hearts = 3; // measures whether it can be finished, not whether the bot is careful
  }
  console.log(`x${speed} ${n + 1}. ${L.name}: ${g.state}, ${g.t.toFixed(0)}s, x=${(g.p.x / T).toFixed(0)}/${L.w}, falls ${falls}, hits ${hits}, coins ${g.got}/${g.total}, boss hp ${g.boss?.hp ?? '-'}`);
  if (g.state !== 'won') bad.push(`${L.name} x${speed}`);
});
assert.deepEqual(bad, [], 'some level cannot be finished');
