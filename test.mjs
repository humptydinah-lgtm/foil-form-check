// Synthetic check of analysis.js: a side-view stick fencer facing right.
// Run: node test.mjs
import { analyze, angle } from './analysis.js';
import assert from 'node:assert/strict';

const Lseg = 0.12; // thigh = shin length in normalized units
function leg(hx, hy, ax, ay) { // knee forward (toward +x); y grows downward
  const dx = ax - hx, dy = ay - hy; let d = Math.min(Math.hypot(dx, dy), 2 * Lseg - 1e-4);
  const th = Math.atan2(dy, dx), a = Math.acos(d / 2 / Lseg);
  return { x: hx + Math.cos(th - a) * Lseg, y: hy + Math.sin(th - a) * Lseg };
}
function pose({ F, B, h, arm }) {
  const gy = 0.9, hip = { x: (F + B) / 2, y: gy - h }, sh = { x: hip.x + 0.01, y: hip.y - 0.15 };
  const fk = leg(hip.x, hip.y, F, gy), bk = leg(hip.x, hip.y, B, gy);
  const el = { x: sh.x + 0.05 + 0.03 * arm, y: sh.y + 0.05 - 0.05 * arm }, wr = { x: sh.x + 0.1 + 0.06 * arm, y: sh.y + 0.02 - 0.02 * arm };
  const lm = Array.from({ length: 33 }, () => ({ x: hip.x, y: hip.y, visibility: 1 }));
  const set = (i, p) => { lm[i] = { x: p.x, y: p.y, visibility: 1 }; };
  set(11, sh); set(12, sh); set(23, hip); set(24, hip);
  set(26, fk); set(28, { x: F, y: gy }); set(32, { x: F + 0.04, y: gy }); set(30, { x: F - 0.01, y: gy });
  set(25, bk); set(27, { x: B, y: gy }); set(31, { x: B + 0.02, y: gy }); set(29, { x: B - 0.01, y: gy });
  set(14, el); set(16, wr); set(13, el); set(15, wr);
  return lm;
}
// keyframes: [time, F, B, h, arm]
const K = [[0, .55, .45, .2, 0], [1, .55, .45, .2, 0],
  [1.3, .55, .45, .2, 1], [1.6, .72, .45, .15, 1], [1.9, .72, .45, .15, 1], [2.3, .55, .45, .2, 0], [3.3, .55, .45, .2, 0], // arm first
  [3.6, .72, .45, .15, 0], [3.8, .72, .45, .15, 1], [4.1, .72, .45, .15, 1], [4.5, .55, .45, .2, 0], [5.5, .55, .45, .2, 0]]; // foot first
const series = [];
for (let t = 0; t <= 5.5; t += 1 / 30) {
  let i = 1; while (K[i][0] < t) i++;
  const a = K[i - 1], b = K[i], u = (t - a[0]) / (b[0] - a[0] || 1), l = (x, y) => x + (y - x) * u;
  series.push({ t, lm: pose({ F: l(a[1], b[1]), B: l(a[2], b[2]), h: l(a[3], b[3]), arm: l(a[4], b[4]) }) });
}
assert.equal(Math.round(angle({ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 })), 90);
const r = analyze(series, { hand: 'R' });
assert.ok(r.ok);
assert.equal(r.dir, 1);
assert.equal(r.lunges.length, 2, 'two lunges');
assert.equal(r.lunges[0].armFirst, true, 'first lunge arm first');
assert.equal(r.lunges[1].armFirst, false, 'second lunge foot first');
assert.ok(r.garde.n > 30);
console.log('lunges', r.lunges.map(l => ({ t: +l.t.toFixed(2), bk: Math.round(l.bk), shin: Math.round(l.shin), armFirst: l.armFirst })));
console.log('garde', { fk: Math.round(r.garde.fk), bk: Math.round(r.garde.bk), w: +r.garde.w.toFixed(2) }, 'bob', r.bob.toFixed(2));
console.log('ok');
