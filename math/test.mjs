// 生成エンジンの検証: node math/test.mjs [1種類1レベルあたりの問題数]
// エンジンの解法とは別に書いた総当たりで、「答えが条件を満たす」「答えが1通り」を確かめる。
import './engine.js';
import assert from 'node:assert';
const { CHAPTERS, make, check } = globalThis.MORI, N = +process.argv[2] || 200;
const R = n => [...Array(n).keys()], S = l => l.reduce((a, b) => a + b, 0);
const product = (n, vals) => n ? product(n - 1, vals).flatMap(p => vals.map(v => [...p, v])) : [[]];
const permute = l => l.length ? l.flatMap((x, i) => permute(l.filter((_, j) => j !== i)).map(p => [x, ...p])) : [[]];
const det = m => m.length === 1 ? m[0][0] : S(m[0].map((v, c) => (c % 2 ? -v : v) * det(m.slice(1).map(r => r.filter((_, j) => j !== c)))));
const tpls = {}; // 文章題でまだ出ていない型
const n0 = p => +p.ans[0], uniq = (sols, ans) => { assert.equal(sols.length, 1); assert.deepEqual(sols[0].map(String), ans); };

const V = {
  regroup: (p, d) => p.lv < 3 ? assert.equal(n0(p), S([...p.q.matchAll(/(100|10|1)が(\d+)こ/g)].map(m => m[1] * m[2]))) : assert.equal(n0(p) * 10 + d.o, d.n),
  stepGrid: (p, { clue, w, h }) => {
    // 手がかりから遠い順ではなく、行順に全候補を試す
    const near = (a, b) => [1, 10, 100].includes(Math.abs(a - b)), g = [...clue], out = [];
    const nb = i => [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([x, y]) => [i % w + x, Math.floor(i / w) + y]).filter(([x, y]) => x >= 0 && y >= 0 && x < w && y < h).map(([x, y]) => y * w + x);
    const go = () => { if (out.length > 1) return; const i = g.findIndex((v, k) => v === null && nb(k).some(j => g[j] !== null)); if (i < 0) { out.push(g.filter((_, k) => clue[k] === null)); return; } const a = g[nb(i).find(j => g[j] !== null)]; for (const t of [1, 10, 100, -1, -10, -100]) { const v = a + t; if (v > 0 && v < 1000 && !g.includes(v) && nb(i).every(j => g[j] === null || near(g[j], v))) { g[i] = v; go(); g[i] = null; } } };
    go(); uniq(out, p.ans);
  },
  middle: (p, d) => p.lv === 3 ? assert.equal((n0(p) + d.s) / 2, d.m) : assert.equal(n0(p) * 2, d.a + d.b),
  honey: (p, { clue, step, start }) => {
    // となり=中心間の距離で判定
    const c = p.board.cells, n = c.length, nb = (a, b) => a !== b && Math.hypot(c[a].x - c[b].x, c[a].y - c[b].y) < 80, sols = [];
    const go = path => { if (sols.length > 1) return; const k = path.length; if (k === n) { const o = []; path.forEach((i, q) => { if (clue[i] === null) o[i] = start + q * step; }); sols.push(o.filter(x => x !== undefined)); return; } for (const i of R(n)) if (!path.includes(i) && (!k || nb(path[k - 1], i)) && (clue[i] === k || (clue[i] === null && !clue.includes(k)))) go([...path, i]); };
    go([]); uniq(sols, p.ans);
  },
  cards: (p, { s, cards }) => { const f = new Set(permute(cards).map(c => { let i = 0; const t = s.map(x => x ?? c[i++]).join('').match(/../g).map(Number); return t.every((x, j) => !j || t[j - 1] < x) ? c.join() : ''; })); f.delete(''); uniq([...f].map(x => x.split(',')), p.ans); },
  pyramid: (p, { n, show, cof, all }) => { assert.notEqual(Math.round(det(show.map(i => cof[i]))), 0); let k = 0; for (let y = n; y > 1; y--) { for (let x = 0; x < y - 1; x++) assert.equal(all[k + x] + all[k + x + 1], all[k + y + x]); k += y; } assert.deepEqual(p.ans, all.filter((_, i) => !show.includes(i)).map(String)); },
  smartAdd: (p, d) => { assert.equal(+p.ans.at(-1), S(d.expr)); if (p.lv < 3) { const t = p.board.cells.find(c => c.v?.startsWith('＝ ')).v.match(/\d+/g).map(Number); assert.equal(S(t) - p.ans[0], S(d.expr)); } },
  xout: (p, { g, n, T }) => { const s = []; for (let m = 0; m < 1 << n * n; m++) { let ok = true; for (let r = 0; r < n && ok; r++) { let t = 0; for (let c = 0; c < n; c++) if (!(m >> r * n + c & 1)) t += g[r * n + c]; ok = t === T; } for (let c = 0; c < n && ok; c++) { let t = 0; for (let r = 0; r < n; r++) if (!(m >> r * n + c & 1)) t += g[r * n + c]; ok = t === T; } if (ok) s.push(R(n * n).filter(i => m >> i & 1)); } assert.deepEqual(s, [p.ans]); },
  hop: (p, { p: pt, d }) => assert.deepEqual(permute(R(pt.length)).filter(o => d.every((x, i) => Math.abs(pt[o[i]] - pt[o[i + 1]]) === x)), [p.ans]),
  signs: (p, { a, T }) => uniq(product(a.length - 1, ['+', '−']).filter(s => s.reduce((t, x, i) => x === '+' ? t + a[i + 1] : t - a[i + 1], a[0]) === T), p.ans),
  symbols: (p, d) => {
    // 表示している式そのものに答えを代入して左右を比べる
    const names = p.board.cells.filter(c => c.v && /^\s*[▲●■★] ＝$/.test(c.v)).map(c => c.v.trim()[0]), eqs = p.board.cells.filter(c => c.v && /＝ \S/.test(c.v)).map(c => c.v);
    const ev = v => eqs.every(e => { let t = e; names.forEach((s, i) => { t = t.replaceAll(s, v[i]); }); const [l, r] = t.replaceAll('＋', '+').replaceAll('−', '-').split('＝').map(x => (x.match(/[+-]?\s*\d+/g)).reduce((a, y) => a + Number(y.replace(/\s/g, '')), 0)); return l === r; });
    assert(eqs.length); uniq(product(names.length, R(120)).filter(ev), p.ans);
  },
  symSum: (p, { cf, sums }) => { const n = cf[0].length, cap = R(n).map(k => Math.min(...cf.map((c, i) => c[k] ? Math.floor(sums[i] / c[k]) : 999))), s = []; const go = v => { if (v.length === n) { if (cf.every((c, i) => S(c.map((x, k) => x * v[k])) === sums[i])) s.push(v); return; } for (let x = 1; x <= cap[v.length]; x++) go([...v, x]); }; go([]); uniq(s, p.ans); },
  guess: (p, d) => { uniq(R(2000).filter(d.eq).map(x => [x]), p.ans); (tpls[p.type + p.lv] ||= new Set(R(d.of))).delete(d.tpl); },
  mulEase: (p, d) => { const l = p.board.cells.filter(c => c.v).map(c => c.v).join(' '), g = l.replace(/^[^＝]*＝ ?/, '').split('＝')[0].match(/\d+/g).map(Number), m = d.f.reduce((a, b) => a * b); assert.equal(+p.ans[1], m); assert.equal(g.length === 1 ? g[0] * p.ans[0] : g[0] * g[1] + (l.includes('−') ? -1 : 1) * p.ans[0], m); },
  mulTable: (p, { clue, n }) => { const sols = [], ok = h => { for (let a = 0; a < Math.min(n, h.length); a++) for (let b = n; b < h.length; b++) { const c = clue[2 * n + a * n + b - n]; if (c !== null && c !== h[a] * h[b]) return false; } return true; }; const go = h => { if (sols.length > 1) return; const k = h.length; if (k === 2 * n) { const f = [...h]; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) f.push(h[a] * h[n + b]); sols.push(f.filter((_, i) => clue[i] === null)); return; } for (let v = 2; v < 10; v++) if ((clue[k] === null || clue[k] === v) && !h.slice(k < n ? 0 : n).includes(v) && ok([...h, v])) go([...h, v]); }; go([]); uniq(sols, p.ans); },
  mulPair: (p, d) => uniq(d.n === 2 ? R(200).flatMap(x => R(200).filter(y => d.eq(x, y)).map(y => [x, y])) : product(3, R(40)).filter(v => d.eq(...v)), p.ans),
  divide: (p, d) => { if (d.form) { const [N, a, b] = d.form; assert.equal(N / a, b); assert.equal(p.sol, `${N} ÷ ${a} ＝ ${b}`); const e = p.board.cells.map(c => c.v ?? p.ans[c.b]).join(' ').replace(/\s+/g, ' '); assert.equal(e, p.sol); } else if (d.back) { assert.equal(Math.floor(p.ans[0] / d.back[0]), d.back[1]); assert.equal(p.ans[0] % d.back[0], d.back[2]); } else assert.deepEqual(p.ans, [String(Math.floor(d.N / d.a)), String(d.N % d.a)]); },
  remain: (p, d) => uniq(R(d.hi + 1).filter(x => x >= d.lo && d.ms.every((m, i) => x % m === d.rs[i])).map(x => [x]), p.ans),
  ops4: (p, { es }) => { let i = 0; for (const { a, T } of es) { const s = product(a.length - 1, ['+', '−', '×', '÷']).filter(o => Math.abs(Function('return ' + a.map((x, j) => (j ? { '+': '+', '−': '-', '×': '*', '÷': '/' }[o[j - 1]] : '') + x).join(''))() - T) < 1e-9); uniq(s, p.ans.slice(i, i += a.length - 1)); } },
  length: (p, d) => { assert.equal(p.ans.length === 2 ? p.ans[0] * 100 + +p.ans[1] : n0(p), d.v); assert(d.v > 0); if (p.lv === 2) assert.equal(d.v, S([...p.q.matchAll(/(\d+)m(\d+)?/g)].slice(0, 2).map(m => m[1] * 100 + +(m[2] || 0)))); },
  longer: (p, { T }) => { const val = s => { const u = x => { const m = x.match(/^(?:(\d+)m)?(?:(\d+)cm)?$/); return (m[1] || 0) * 100 + +(m[2] || 0); }; const [a, b] = s.split(/[＋−]/); return u(a) + (b ? (s.includes('＋') ? 1 : -1) * u(b) : 0); }; assert.deepEqual(p.ans, p.board.cells.filter(c => val(c.v) > T).map(c => c.t)); },
  cancel: (p, d) => { assert.equal(n0(p), S(d.e)); const s = p.board.cells.filter(c => c.v && c.v !== '＝').map(c => c.v).join(''); let sg = 1, t = 0, g = 1; for (const m of s.matchAll(/\d+|[＋−（）]/g)) { const x = m[0]; if (x === '（') { g = sg; sg = 1; } else if (x === '）') { g = 1; } else if (x === '＋') sg = 1; else if (x === '−') sg = -1; else { t += g * sg * x; sg = 1; } } assert.equal(t, n0(p)); },
  maze: (p, { g, n, T }) => { const s = [], adj = (a, b) => Math.abs(a % n - b % n) + Math.abs(Math.floor(a / n) - Math.floor(b / n)) === 1; const go = (q, t) => { const i = q.at(-1); if (i === n * n - 1) { if (t === T) s.push(q); return; } R(n * n).forEach(j => { if (adj(i, j) && !q.includes(j)) go([...q, j], t + g[j]); }); }; go([0], g[0]); assert.deepEqual(s, [p.ans]); },
  parity: (p, { even }) => assert.deepEqual(p.ans, p.board.cells.filter(c => (S(c.v.replaceAll('＋', ' ').replaceAll('−', ' -').split(' ').map(Number)) % 2 === 0) === !!even).map(c => c.t)),
  detective: (p, d) => uniq((p.lv === 1 ? R(300).filter(d.eq) : p.lv === 2 ? [R(d.b + 1).filter(x => x >= d.a && x % 2 === d.odd).length] : R(100).filter(x => x > 9 && d.test.every(f => f(x)))).map(x => [x]), p.ans),
  bigRead: p => { const k = p.q.match(/"kan">(.+?)</)[1]; let t = 0, g = 0, c = 0; for (const ch of k) { const d = '〇一二三四五六七八九'.indexOf(ch), u = { 十: 10, 百: 100, 千: 1000 }[ch]; if (d > 0) c = d; else if (u) { g += (c || 1) * u; c = 0; } else { t += (g + c) * { 万: 1e4, 億: 1e8 }[ch]; g = c = 0; } } assert.equal(t + g + c, n0(p)); },
  strike: (p, { s, k }) => { const all = s.join(''), L = all.length, o = []; for (let m = 0; m < 1 << L; m++) { const x = R(L).filter(i => m >> i & 1); if (x.length !== k) continue; let i = 0; const v = s.map(w => +[...w].filter(() => !(m >> i++ & 1)).join('')); if (v.every((y, j) => !j || v[j - 1] < y)) o.push(x); } assert.deepEqual(o, [p.ans]); },
  bugEaten: (p, { rows }) => { const nb = rows.flat().filter(x => x === null).length, s = []; for (let t = 0; t < 10 ** nb; t++) { let q = t; const v = R(nb).map(() => { const d = q % 10; q = (q - d) / 10; return d; }); let i = 0, bad = false; const ns = rows.map(r => r.reduce((a, x, j) => { const d = x ?? v[i++]; if (!j && !d) bad = true; return a * 10 + d; }, 0)); if (!bad && S(ns.slice(0, -1)) === ns.at(-1)) s.push(v); } uniq(s, p.ans); },
  crypt: (p, { rep, nl }) => { const s = product(nl, R(10)).filter(v => new Set(v).size === nl).filter(v => { const t = rep.map(r => r.map(x => typeof x === 'number' ? x : v['ABCD'.indexOf(x)])); const [a, b, c] = t.map(r => +r.join('')); return t.every(r => r[0]) && a + b === c; }); uniq(s, p.ans); },
  taxi: (p, { e, last }) => { const go = i => i === last ? 1 : S(e.filter(x => x[0] === i).map(x => go(x[1]))); assert.equal(n0(p), go(0)); },
  arrange: p => { const ds = [...p.q.matchAll(/\[(\d)\]/g)].map(m => m[1]), k = p.lv === 1 ? 2 : 3, l = R(1000).filter(x => x >= 10 ** (k - 1) && x < 10 ** k && new Set(String(x)).size === k && [...String(x)].every(c => ds.includes(c))); let m; if (p.lv === 1) assert.equal(n0(p), l.filter(x => x > +p.q.match(/(\d+)より/)[1]).length); else if ((m = p.q.match(/から(\d+)ばん/))) assert.equal(n0(p), l[m[1] - 1]); else { const T = +p.q.match(/(\d+)にいちばん/)[1], b = l.map(x => Math.abs(x - T)), lo = Math.min(...b); assert.equal(b.filter(x => x === lo).length, 1); assert.equal(n0(p), l[b.indexOf(lo)]); } },
};
V.honeySkip = V.honey; V.storyAdd = V.storyMul = V.storyLine = V.guess;

const only = process.argv[3]?.split(','); let total = 0; const weak = [];
for (const { id } of CHAPTERS.flatMap(c => c.types)) {
  if (only && !only.includes(id)) continue;
  const t0 = Date.now(); let slow = 0;
  for (const lv of [1, 2, 3]) {
    // 総当たりが重い種類は回数を減らす
    const n = id === 'bugEaten' && lv === 3 ? Math.min(N, 40) : id === 'symbols' && lv === 3 ? Math.min(N, 60) : id === 'xout' && lv > 1 ? Math.min(N, 60) : N, seen = new Set();
    for (let seed = 1; seed <= n; seed++) {
      const a = Date.now(), p = make(id, lv, seed); slow = Math.max(slow, Date.now() - a);
      const at = `${id} Lv${lv} seed${seed}`;
      try {
        V[id](p, p.data); assert(check(p, p.ans)); assert(!check(p, p.kind === 'cells' ? p.ans.map(x => x === '+' ? '−' : x === '−' ? '+' : String(+x + 1)) : []));
        assert.equal(p.hints.length, 2); assert(!/undefined|NaN|null/.test(p.q + p.hints + p.sol + JSON.stringify(p.board)));
        const bl = p.board.cells.filter(c => c.b !== undefined); if (p.kind === 'cells') { assert.deepEqual(bl.map(c => c.b).sort((x, y) => x - y), R(p.ans.length)); p.ans.forEach((x, i) => assert(x.length <= bl.find(c => c.b === i).d, '桁数')); }
      } catch (e) { e.message = `${at}: ${e.message}\n${p.q}`; throw e; }
      seen.add(p.q + JSON.stringify(p.board)); total++;
    }
    if (seen.size < n * .5) weak.push(`${id} Lv${lv}: ${n}問中${seen.size}種類`);
  }
  console.log(`ok ${id} (最遅生成 ${slow}ms, 検証 ${Date.now() - t0}ms)`);
}
if (N >= 200) for (const [k, s] of Object.entries(tpls)) assert.equal(s.size, 0, `${k}: 出ていない型 ${[...s]}`);
console.log(`${total}問すべて合格`); if (weak.length) console.log('重複が多い:', weak.join(' / '));
