// 生成エンジンの検証: node math/test.mjs [1種類1レベルあたりの問題数]
// エンジンの解法とは別に書いた総当たりで、「答えが条件を満たす」「答えが1通り」を確かめる。
import './engine.js';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
const { CHAPTERS, make, check } = globalThis.MORI, N = +process.argv[2] || 200;
const R = n => [...Array(n).keys()], S = l => l.reduce((a, b) => a + b, 0);
const product = (n, vals) => n ? product(n - 1, vals).flatMap(p => vals.map(v => [...p, v])) : [[]];
const permute = l => l.length ? l.flatMap((x, i) => permute(l.filter((_, j) => j !== i)).map(p => [x, ...p])) : [[]];
const det = m => m.length === 1 ? m[0][0] : S(m[0].map((v, c) => (c % 2 ? -v : v) * det(m.slice(1).map(r => r.filter((_, j) => j !== c)))));
const polys = p => p.board.cells.filter(c => c.s === 'poly'), areaOf = q => Math.abs(S(q.map(([x, y], i) => { const [X, Y] = q[(i + 1) % q.length]; return x * Y - X * y; }))) / 2, near = (a, b, e) => assert(Math.abs(a - b) < e, `図から計算すると${a}、答えは${b}`);
// ふりがな: 数につく語の読みを、答え合わせ用の表と比べる。ふりがなのない漢字と、同梱フォントにない字も見つける
const glyphs = new Set(readFileSync(new URL('./fonts/chars.txt', import.meta.url), 'utf8')), noFont = s => [...s].filter(c => c > '~' && !glyphs.has(c));
const HON = ['ぽん', 'ぽん', 'ほん', 'ぼん', 'ほん', 'ほん', 'ぽん', 'ほん', 'ぽん', 'ほん'], FUN = ['ぷん', 'ぷん', 'ふん', 'ぷん', 'ぷん', 'ふん', 'ぷん', 'ふん', 'ぷん', 'ふん'], HIKI = ['ぴき', 'ぴき', 'ひき', 'びき', 'ひき', 'ひき', 'ぴき', 'ひき', 'ぴき', 'ひき'];
const reading = p => { for (const s of [p.q, ...p.hints, p.sol]) {
  for (const [, n, k, y] of s.matchAll(/(\d+)\{(本|分|日|人)\|([^}]+)\}/g)) { if (k === '本') assert.equal(y, HON[n % 10], s); if (k === '分' && y !== 'ぶん') assert.equal(y, FUN[n % 10], s); if (k === '人') assert(+n > 2 && y === 'にん', s); if (k === '日') assert(y === 'にち' && +n > 10 && ![14, 20, 24].includes(+n), s); }
  for (const [, n, y] of s.matchAll(/(\d+)([ひびぴ]き)/g)) assert.equal(y, HIKI[n % 10], s);
  assert.deepEqual(s.replace(/<b class="kan">.*?<\/b>/, '').replace(/\{[^}]+\}/g, '').replace(/「[一二三四五六七八九十百千万]+」/g, '').match(/[一-龥]+/g), null, `ふりがななし: ${s}`);
  assert.deepEqual(noFont(s), [], 'フォントにない字');
} assert.deepEqual(noFont(p.board.cells.map(c => c.v || '').join('')), [], 'フォントにない字'); };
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
  // 図形は、画面にかいた図の座標から答えを計算し直す
  fracRead: p => { const a = polys(p), tot = S(a.map(c => areaOf(c.pts))), on = S(a.filter(c => c.f === 'sun').map(c => areaOf(c.pts))); assert(Math.abs(on / tot - p.ans[0] / p.ans[1]) < .003); let x = +p.ans[0], y = +p.ans[1]; while (y) [x, y] = [y, x % y]; assert.equal(x, 1); },
  fracOf: (p, d) => uniq(R(500).filter(x => x && d.ok(x)).map(x => [x]), p.ans),
  fracCalc: p => { const c = p.board.cells.filter(x => x.s !== 'seg'), v = x => x.b === 0 ? +p.ans[0] : +x.v, e = c.findIndex(x => x.v === '＝'), f = x => { const [a, b = 1] = x.v.split('/'); return a / b; }, l = c.slice(0, e); let t = f(l[0]); if (l.length > 1) t += (l[1].v === '＋' ? 1 : -1) * f(l[2]); assert(Math.abs(t - v(c[e + 1]) / v(c[e + 2])) < 1e-9); },
  fracBig: (p, { tn, td }) => assert.deepEqual(p.ans, p.board.cells.filter(c => { const [a, b] = c.v.split('/'); return a * td > b * tn; }).map(c => c.t)),
  decRead: (p, d) => d.back ? assert.equal(n0(p), Math.round(parseFloat(p.q) * 10)) : assert.equal(Math.round(n0(p) * 100), S([...p.q.matchAll(/([\d.]+)が(\d+)こ/g)].map(m => Math.round(m[1] * 100) * m[2]))),
  decLine: p => { const l = p.board.cells.filter(c => c.v !== undefined).map(c => [c.x + c.w / 2, +c.v]), m = p.board.cells.find(c => c.mark).pts[0][0], [[x, a], [y, b]] = l; assert(Math.abs(a + (b - a) * (m - x) / (y - x) - n0(p)) < (b - a) / 200); assert(p.board.cells.some(c => c.s === 'seg' && c.x1 === c.x2 && Math.abs(c.x1 - m) < .2)); },
  decCalc: p => { const s = p.board.cells.filter(c => c.v && c.v !== '＝').map(c => c.v.replace('＝', '')).join('').replaceAll('＋', '+').replaceAll('−', '-').replace(/ /g, ''); assert.equal(Math.round(S(s.match(/[+-]?[\d.]+/g).map(Number)) * 10), Math.round(n0(p) * 10)); },
  decMagic: (p, { v, clue, known, S: T }) => { let i = 0; const g = clue.map(x => x === null ? Math.round(p.ans[i++] * 10) : x); assert.deepEqual(g, v); const L = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]; L.forEach(l => assert.equal(S(l.map(j => g[j])), T));
    // 魔方陣は(まん中,左上,上)の3つで全部決まる。手がかりに合う3つ組を総当たりする
    const f = [[0, 1, 0], [0, 0, 1], [3, -1, -1], [4, -2, -1], [1, 0, 0], [-2, 2, 1], [-1, 1, 1], [2, 0, -1], [2, -1, 0]], ok = []; for (let c = -5; c < 60; c++) { if (known && 3 * c !== T) continue; for (let a = -40; a < 90; a++) for (let b = -40; b < 90; b++) if (f.every((k, j) => clue[j] === null || clue[j] === k[0] * c + k[1] * a + k[2] * b)) ok.push([c, a, b]); } assert.equal(ok.length, 1); },
  perim: (p, { u }) => { const q = polys(p)[0].pts; near(S(q.map((a, i) => Math.hypot(a[0] - q[(i + 1) % q.length][0], a[1] - q[(i + 1) % q.length][1]))) / u, n0(p), .15); p.board.cells.filter(c => /cm$/.test(c.v) && c.w > 60).forEach(c => assert(Number.isInteger(parseInt(c.v)))); },
  area: (p, { u }) => near(S(polys(p).map(c => areaOf(c.pts))) / u / u, n0(p), .25),
  angle: (p, { i }) => { const q = polys(p)[0].pts, n = q.length, at = k => { const [a, v, b] = [q[(k + n - 1) % n], q[k], q[(k + 1) % n]], x = [a[0] - v[0], a[1] - v[1]], y = [b[0] - v[0], b[1] - v[1]]; return Math.acos((x[0] * y[0] + x[1] * y[1]) / Math.hypot(...x) / Math.hypot(...y)) * 180 / Math.PI; }; near(at(i), n0(p), .3); p.board.cells.filter(c => /^\d+°$/.test(c.v)).forEach(c => assert([...R(n).map(at), ...R(n).map(k => 180 - at(k))].some(a => Math.abs(a - parseInt(c.v)) < .3))); },
  mirror: (p, { mode, W, H }) => { const c = p.board.cells.filter(x => x.s === 'box'), ce = x => [x.x + x.w / 2, x.y + x.h / 2], img = c.filter(x => x.fx === 1).map(x => { const [a, b] = ce(x); return mode === 'v' ? [W - a, b] : mode === 'h' ? [a, H - b] : mode === 'd' ? [b, a] : [W - a, H - b]; }); assert.deepEqual(p.ans, c.filter(x => x.t !== undefined && img.some(q => Math.hypot(q[0] - ce(x)[0], q[1] - ce(x)[1]) < 3)).map(x => x.t)); c.filter(x => x.fx === 0).forEach(x => assert(!(img.some(q => Math.hypot(q[0] - ce(x)[0], q[1] - ce(x)[1]) < 3)))); },
  countShape: (p, d) => { if (d.m) { let c = 0; for (let y = 0; y < d.h; y++) for (let a = 0; a < d.m + 2; a++) for (let b = a + 1; b < d.m + 2; b++) c++; assert.equal(p.board.cells.filter(x => x.s === 'seg').length, d.m + d.h - 1); assert.equal(c, n0(p)); return; } const a = polys(p).map(x => [Math.round(x.x), Math.round(x.y)]), xs = [...new Set(a.flatMap(q => [q[0], q[0] + 54]))], ys = [...new Set(a.flatMap(q => [q[1], q[1] + 54]))]; let n = 0; for (const x of xs) for (const X of xs) for (const y of ys) for (const Y of ys) if (X > x && Y > y && (!d.sq || X - x === Y - y) && a.filter(q => q[0] >= x && q[0] < X && q[1] >= y && q[1] < Y).length === (X - x) * (Y - y) / 54 ** 2) n++; assert.equal(n, n0(p)); },
  cubes: (p, { h, box }) => { const t = S(h.flat()); assert.equal(n0(p), box ? box - t : t); h.forEach((r, i) => r.forEach((x, j) => assert((!i || h[i - 1][j] >= x) && (!j || r[j - 1] >= x)))); assert.equal(p.board.cells.filter(c => c.face).length, h.flat().filter(Boolean).length); },
  dice: (p, { net, S: T }) => { // 各マスを3次元で折り、外向きの法線が逆になる面を向かい合わせとする
    const N = Array(6), neg = a => a.map(x => -x), go = (i, n, ex, ey) => { if (N[i]) return; N[i] = n; net.forEach(([x, y], j) => { const dx = x - net[i][0], dy = y - net[i][1]; if (Math.abs(dx) + Math.abs(dy) !== 1) return; if (dx) go(j, dx > 0 ? ex : neg(ex), dx > 0 ? neg(n) : n, ey); else go(j, dy > 0 ? ey : neg(ey), ex, dy > 0 ? neg(n) : n); }); }; go(0, [0, 0, 1], [1, 0, 0], [0, 1, 0]);
    const v = p.board.cells.map(c => +(c.v ?? p.ans[c.b])); assert.equal(new Set(N.map(n => n.map(x => x + 0).join())).size, 6); N.forEach((n, i) => { const j = N.findIndex(m => m.every((x, k) => x + n[k] === 0)); assert(j >= 0); assert.equal(v[i] + v[j], T); }); const g = p.board.cells.map((c, i) => c.v ? i : -1).filter(i => i >= 0), pair = i => N.findIndex(m => m.every((x, k) => x + N[i][k] === 0)); if (p.lv === 3) assert(g.some(i => g.includes(pair(i)))); R(6).forEach(i => assert(g.includes(i) || g.includes(pair(i)))); },
};
V.honeySkip = V.honey; V.storyAdd = V.storyMul = V.storyLine = V.guess;

const only = process.argv[3]?.split(','); let total = 0; assert.deepEqual(noFont(readFileSync(new URL('./index.html', import.meta.url), 'utf8')), [], 'フォントにない字'); const weak = [];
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
        reading(p);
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
