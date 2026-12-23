// node test.mjs — a simple bot must finish every level at every hero's speed.
import assert from 'node:assert';
import { newGame, step, T } from './sim.js';
import { LEVELS } from './levels.js';
import { HEROES } from './heroes.js';
const DT = 1 / 120, bad = [];
for (const speed of [...new Set(HEROES.map(h => h.speed))].sort()) LEVELS.forEach((L, n) => {
  const g = newGame(L, 3, speed); let falls = 0, hits = 0, held = 0, last = 3;
  for (let i = 0; i < 400 / DT && g.state === 'play'; i++) {
    const p = g.p, b = g.boss, fight = b && b.state !== 'wait' && b.state !== 'dead';
    const inp = { left: false, right: true, jump: held > 0, press: false };
    const solid = (x, y) => { const c = g.grid[Math.floor(y / T)]?.[Math.floor(x / T)]; return c === 1 || c === 2 || c === 3; };
    const below = x => { for (let y = p.y + 46; y < 360; y += 15) if (solid(x, y)) return true; return false; };
    let jump = false;
    if (fight) {
      const d = b.x + b.w / 2 - p.x - 10;
      const away = d > 0 ? p.x > b.a + 40 : p.x > b.b - 60;
      const go = b.state === 'tired' ? d > 0 : away ? d < 0 : d > 0;
      inp.right = go; inp.left = !go;
      jump = (b.state === 'tired' && Math.abs(d) < 110) || g.waves.some(w => w.type === 'wave' && Math.abs(w.x - p.x) < 60);
    } else {
      const wall = [p.y + 40, p.y + 12].some(y => { const c = g.grid[Math.floor(y / T)]?.[Math.floor((p.x + 45) / T)]; return c === 1; });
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
