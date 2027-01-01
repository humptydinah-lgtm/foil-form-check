// 問題の自動生成（DOMに依存しない）。同じ type・level・seed なら必ず同じ問題になる。
// 出力: { q:問題文, kind:'cells'|'toggle'|'path', board, ans, hints:[考え方, この問題の手がかり], sol:解説, data:検算用 }
// 文中の {漢字|かな} は画面でふりがなになる。
{
const rng = seed => {
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const int = (lo, hi) => lo + Math.floor(f() * (hi - lo + 1));
  const pick = l => l[int(0, l.length - 1)];
  const shuffle = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = int(0, i); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  return { int, pick, shuffle };
};
const range = n => [...Array(n).keys()];
const sum = l => l.reduce((a, b) => a + b, 0);
const perms = l => l.length < 2 ? [l] : l.flatMap((x, i) => perms([...l.slice(0, i), ...l.slice(i + 1)]).map(p => [x, ...p]));
const combos = (n, k, from = 0) => k === 0 ? [[]] : range(n).slice(from).flatMap(i => combos(n, k - 1, i + 1).map(c => [i, ...c]));
// 条件を満たす問題が出るまで作り直す
const until = make => { for (let i = 0; i < 20000; i++) { const r = make(); if (r) return r; } throw new Error('生成できない条件'); };
const rank = rows => {
  const m = rows.map(r => [...r]); let r = 0;
  for (let c = 0; c < m[0].length && r < m.length; c++) {
    const p = m.findIndex((x, i) => i >= r && Math.abs(x[c]) > 1e-9); if (p < 0) continue;
    [m[r], m[p]] = [m[p], m[r]];
    for (let i = 0; i < m.length; i++) if (i !== r) { const k = m[i][c] / m[r][c]; m[i] = m[i].map((x, j) => x - k * m[r][j]); }
    r++;
  }
  return r;
};

// ---- 盤面の部品 ----
// 1行の式を並べる。文字列=そのまま表示、{b,d}=答えを入れるマス(d桁)、{t}=えらぶマス
const width = k => typeof k === 'string' ? [...k].reduce((s, c) => s + (c === ' ' ? 9 : c.charCodeAt(0) > 255 ? 27 : 17), 0) + 6 : k.b !== undefined ? 30 + 17 * (k.d || 1) : 24 + 17 * k.v.length;
const line = (toks, y = 0, x = 0, h = 52) => toks.map(k => {
  const w = width(k), c = typeof k === 'string' ? { s: 'txt', v: k } : { s: 'box', ...k };
  const o = { ...c, x, y, w, h }; x += w + 4; return o;
});
const fit = cells => {
  const x1 = Math.max(...cells.map(c => c.x + c.w)), y1 = Math.max(...cells.map(c => c.y + c.h));
  return { w: x1, h: y1, cells };
};
const lines = rows => fit(rows.flatMap((r, i) => line(r, i * 66)));
const num = (q, toks, ans, hints, sol, data) => ({ q, kind: 'cells', board: lines(Array.isArray(toks[0]) ? toks : [toks]), ans: ans.map(String), hints, sol, data });
const B = (b, d = 3) => ({ b, d });

// 正解の盤面から、答えが1通りのままでいられる範囲で数字をかくす
const hide = (R, full, count, max) => {
  const clue = [...full]; let n = 0;
  for (const i of R.shuffle(range(full.length))) {
    if (n >= max) break;
    const v = clue[i]; clue[i] = null;
    if (count(clue) === 1) n++; else clue[i] = v;
  }
  return clue;
};

// ---- 1 位 ----
const regroup = (R, lv) => {
  if (lv === 1) {
    const a = R.int(2, 7), b = R.int(11, 29), n = a * 10 + b;
    return num(`10が${a}こと、1が${b}こ。あわせていくつ？`, [B(0)], [n], ['1が10こあつまると、10が1こになるよ。', `1が${b}こは、10が${Math.floor(b / 10)}こと1が${b % 10}こ。`], `${a * 10} ＋ ${b} ＝ ${n}`, { n });
  }
  if (lv === 2) {
    const h = R.int(1, 6), t = R.int(11, 24), o = R.int(11, 29), n = h * 100 + t * 10 + o;
    return num(`100が${h}こ、10が${t}こ、1が${o}こ。あわせていくつ？`, [B(0)], [n], ['10が10こで100。1が10こで10。', `10が${t}こで${t * 10}。1が${o}こで${o}。`], `${h * 100} ＋ ${t * 10} ＋ ${o} ＝ ${n}`, { n });
  }
  const n = R.int(21, 89) * 10 + R.int(1, 9), k = R.int(1, 4), o = n % 10 + 10 * k, t = Math.floor(n / 10) - k;
  return num(`${n}は、10が□こと、1が${o}こ。□はいくつ？`, [B(0)], [t], ['さきに1のぶんをとって、のこりを10ずつにわけよう。', `${n} − ${o} ＝ ${n - o}。これは10がいくつ？`], `${n - o} は10が${t}こ`, { n, o });
};

const gridNb = (w, h) => range(w * h).map(i => { const x = i % w, y = Math.floor(i / w), l = []; if (x) l.push(i - 1); if (x < w - 1) l.push(i + 1); if (y) l.push(i - w); if (y < h - 1) l.push(i + w); return l; });
const STEPS = [1, -1, 10, -10, 100, -100];
const near = (a, b) => STEPS.includes(a - b);
const stepCount = (clue, nb, cap = 2) => {
  const g = [...clue]; let c = 0;
  const go = () => {
    let best = -1, bn = 0;
    g.forEach((v, i) => { if (v === null) { const k = nb[i].filter(j => g[j] !== null).length; if (k > bn) { bn = k; best = i; } } });
    if (best < 0) { c++; return; }
    const ns = nb[best].filter(j => g[j] !== null).map(j => g[j]);
    for (const d of STEPS) { const v = ns[0] + d; if (v < 1 || v > 999 || g.includes(v) || !ns.every(n => near(v, n))) continue; g[best] = v; go(); g[best] = null; if (c >= cap) return; }
  };
  go(); return c;
};
const gridCells = (clue, w, u = 74) => { let b = 0; return clue.map((v, i) => ({ s: 'box', x: i % w * u, y: Math.floor(i / w) * u, w: u - 4, h: u - 4, ...(v === null ? { b: b++, d: 3 } : { v: String(v) }) })); };
const stepGrid = (R, lv) => {
  const [w, h, max] = [[3, 2, 3], [3, 3, 5], [3, 3, 9]][lv - 1], nb = gridNb(w, h);
  return until(() => {
    const g = [lv === 1 ? R.int(120, 480) : R.int(120, 870)];
    for (let i = 1; i < w * h; i++) {
      const c = nb[i].filter(j => j < i).map(j => g[j]), o = STEPS.map(d => c[0] + d).filter(v => v > 0 && v < 1000 && !g.includes(v) && c.every(n => near(v, n)));
      if (!o.length) return null; g.push(R.pick(o));
    }
    const clue = hide(R, g, c => stepCount(c, nb), max), ans = g.filter((_, i) => clue[i] === null);
    if (ans.length < [3, 5, 6][lv - 1]) return null;
    const i = clue.findIndex((v, j) => v === null && nb[j].some(k => clue[k] !== null)), k = nb[i].find(j => clue[j] !== null);
    return { q: 'となりのマスとのちがいは、かならず1か10か100。おなじ{数|かず}は1{回|かい}しかつかえないよ。あいているマスをうめよう。', kind: 'cells', board: fit(gridCells(clue, w)), ans: ans.map(String),
      hints: ['{数|かず}がわかっているマス2つにはさまれたマスから{考|かんが}えよう。', `${clue[k]}のとなりに{入|はい}れるのは、${STEPS.map(d => clue[k] + d).filter(v => v > 0 && v < 1000).join('、')}だけ。`], sol: 'となりどうしのちがいが、ぜんぶ1・10・100になっているかたしかめよう。', data: { clue, w, h, full: g } };
  });
};

// ---- 2 くらべる ----
const middle = (R, lv) => {
  if (lv === 3) {
    const m = R.int(120, 480), d = R.int(17, 95), a = m - d, b = m + d, up = R.int(0, 1), [s, t] = up ? [a, b] : [b, a];
    return num(`${s}と□のちょうどまん{中|なか}は${m}。□はいくつ？`, [B(0)], [t], ['まん{中|なか}からは、{両|りょう}はしまでのきょりがおなじ。', `${s}から${m}までは${d}。おなじだけ、はんたいがわへすすもう。`], `${m} ${up ? '＋' : '−'} ${d} ＝ ${t}`, { s, m });
  }
  const d = lv === 1 ? R.int(2, 9) * 5 : R.int(8, 48), a = lv === 1 ? R.int(1, 8) * 5 : R.int(23, 340), b = a + 2 * d;
  return num(`${a}と${b}のちょうどまん{中|なか}の{数|かず}は？`, [B(0)], [a + d], ['{両|りょう}はしからおなじだけあるいて、ぶつかるところがまん{中|なか}。', `${a}と${b}は${2 * d}はなれている。その{半分|はんぶん}だけすすもう。`], `${a} ＋ ${d} ＝ ${a + d}`, { a, b });
};

const HIVE = { s: [3, 4, 3], l: [4, 5, 4] };
const hive = key => {
  const c = []; HIVE[key].forEach((n, r) => range(n).forEach(i => c.push({ x: i * 2 + (Math.max(...HIVE[key]) - n), r })));
  return { c, nb: c.map(a => range(c.length).filter(j => { const b = c[j], dx = Math.abs(a.x - b.x), dr = Math.abs(a.r - b.r); return dr === 0 ? dx === 2 : dr === 1 && dx === 1; })) };
};
const hiveCount = (clue, nb, cap = 2) => { // clue[i]=何番目か(0始まり) or null
  const n = clue.length, at = Array(n).fill(-1), used = Array(n).fill(false); let c = 0;
  clue.forEach((v, i) => { if (v !== null) at[v] = i; });
  const go = (k, p) => {
    if (k === n) { c++; return; }
    for (const i of k ? nb[p] : range(n)) { if (used[i] || (at[k] >= 0 ? at[k] !== i : clue[i] !== null)) continue; used[i] = true; go(k + 1, i); used[i] = false; if (c >= cap) return; }
  };
  go(0, -1); return c;
};
const hivePuzzle = (R, key, step, start, max) => until(() => {
  const { c, nb } = hive(key), n = c.length, ord = [], used = new Set();
  const walk = i => { ord.push(i); used.add(i); if (ord.length === n) return true; for (const j of R.shuffle(nb[i])) if (!used.has(j) && walk(j)) return true; ord.pop(); used.delete(i); return false; };
  if (!walk(R.int(0, n - 1))) return null;
  const idx = Array(n); ord.forEach((i, k) => { idx[i] = k; });
  const clue = hide(R, idx, x => hiveCount(x, nb), max), val = k => start + k * step, end = val(n - 1);
  let b = 0; const u = 38;
  const cells = c.map((p, i) => ({ s: 'hex', x: p.x * u, y: p.r * 66, w: 76, h: 88, ...(clue[i] === null ? { b: b++, d: 3 } : { v: String(val(idx[i])) }) }));
  const ans = idx.filter((_, i) => clue[i] === null).map(k => String(val(k)));
  const gk = range(n - 1).find(k => (clue[ord[k]] === null) !== (clue[ord[k + 1]] === null)), known = clue[ord[gk]] === null ? gk + 1 : gk;
  return { q: `${start}から${end}まで、${step === 1 ? '1つずつ' : `${step}とびの{数|かず}が`}となりどうしでつながる{道|みち}になるように、はちの{巣|す}をうめよう。`, kind: 'cells', board: fit(cells), ans,
    hints: [`つかう{数|かず}は ${range(n).map(val).join('、')}。まだ{出|で}ていない{数|かず}はどれ？`, `${val(known)}のとなりには、${[known - 1, known + 1].filter(k => k >= 0 && k < n).map(val).join('と')}がくるよ。`], sol: `${start}からじゅんに、となりへたどれるかたしかめよう。`, data: { clue, key, ord, step, start } };
});
const honey = (R, lv) => hivePuzzle(R, lv === 3 ? 'l' : 's', 1, lv === 1 ? R.int(1, 30) : R.int(88, 390), [5, 7, 99][lv - 1]);
const honeySkip = (R, lv) => { const s = R.pick([[2, 5, 10], [3, 4, 20], [6, 7, 8, 9]][lv - 1]); return hivePuzzle(R, lv === 3 ? 'l' : 's', s, s, [5, 7, 99][lv - 1]); };

const cards = (R, lv) => until(() => {
  const k = [3, 4, 5][lv - 1], n = [3, 3, 4][lv - 1];
  const w = [60, 45, 30][lv - 1], from = R.int(11, 99 - w), v = range(n).map(() => R.int(from, from + w)).sort((a, b) => a - b);
  if (new Set(v).size < n) return null;
  const s = v.join('').split(''), pos = R.shuffle(range(s.length)).slice(0, k).sort((a, b) => a - b), d = pos.map(i => s[i]);
  if (d.includes('0') || new Set(d).size < k) return null;
  const ok = p => { const t = [...s]; pos.forEach((i, j) => { t[i] = p[j]; }); const m = range(n).map(i => +(t[2 * i] + t[2 * i + 1])); return m.every((x, i) => !i || m[i - 1] < x); };
  if (perms(d).filter(ok).length !== 1) return null;
  const toks = []; range(n).forEach(i => { if (i) toks.push('＜'); [2 * i, 2 * i + 1].forEach(j => toks.push(pos.includes(j) ? B(pos.indexOf(j), 1) : s[j])); });
  const set = [...d].sort();
  return { ...num(`カード ${set.map(x => `[${x}]`).join(' ')} を1まいずつつかって、{正|ただ}しい{式|しき}にしよう。`, toks, d, ['まず{十|じゅう}のくらいをくらべよう。おなじときは{一|いち}のくらいをくらべるよ。', `いちばん{小|ちい}さい{数|かず}の{十|じゅう}のくらいは${s[0]}だよ。`], v.join(' ＜ '), { s: s.map((c, i) => pos.includes(i) ? null : c), cards: set }) };
});

// ---- 3 たし算 ----
const pyramid = (R, lv) => until(() => {
  const tall = lv === 3 && R.int(0, 1), n = tall ? 4 : 3, base = range(n).map(() => lv === 1 ? R.int(8, 39) : tall ? R.int(5, 40) : R.int(12, 95));
  const rows = [base], co = [range(n).map(i => range(n).map(j => +(i === j)))];
  while (rows.at(-1).length > 1) { const p = rows.at(-1), q = co.at(-1); rows.push(p.slice(1).map((x, i) => x + p[i])); co.push(q.slice(1).map((x, i) => x.map((y, j) => y + q[i][j]))); }
  const all = rows.flat(), cof = co.flat(), pos = rows.flatMap((r, y) => r.map((_, x) => ({ x, y })));
  const show = lv === 1 ? range(n) : lv === 3 && !tall ? [0, 2, 5] : R.shuffle(range(all.length)).slice(0, n);
  if (rank(show.map(i => cof[i])) < n) return null;
  const kn = new Set(show), id = (x, y) => pos.findIndex(p => p.x === x && p.y === y);
  let order = [], go = true;
  while (go) { go = false; rows.slice(1).forEach((r, y) => r.forEach((_, x) => { const t = [id(x, y + 1), id(x, y), id(x + 1, y)], m = t.filter(i => !kn.has(i)); if (m.length === 1) { kn.add(m[0]); order.push(m[0]); go = true; } })); }
  const chain = kn.size === all.length;
  if (lv > 1 && (lv === 2 || tall) && (!chain || show.every(i => i < n))) return null;
  let b = 0; const W = 84;
  const cells = all.map((v, i) => ({ s: 'box', x: (pos[i].x + pos[i].y / 2) * W, y: (n - 1 - pos[i].y) * 62, w: W - 4, h: 58, ...(show.includes(i) ? { v: String(v) } : { b: b++, d: 3 }) }));
  return { q: 'となりあう2つをたすと、{上|うえ}のブロックの{数|かず}になるよ。ピラミッドをかんせいさせよう。', kind: 'cells', board: fit(cells), ans: all.filter((_, i) => !show.includes(i)).map(String),
    hints: ['{上|うえ}と{下|した}の1つがわかっていれば、ひき{算|ざん}でのこりがわかるよ。', chain ? `さいしょにわかるブロックは${all[order[0]]}だよ。` : `{下|した}のまん{中|なか}は、てっぺんまでに2{回|かい}たされる。${all[5]} − ${base[0]} − ${base[2]} ＝ ${2 * base[1]} の{半分|はんぶん}だよ。`], sol: `いちばん{下|した}は ${base.join('、')}`, data: { n, show, cof, all } };
});

const smartAdd = (R, lv) => {
  if (lv === 1) {
    const r = R.pick([40, 50, 90, 100, 200]), g = R.int(1, 4), a = R.int(35, 380), n = r - g;
    return num('くふうしてたそう。', [[`${a} ＋ ${n}`], [`＝ ${a} ＋ ${r} −`, B(0, 1)], ['＝', B(1)]], [g, a + n], [`${n}は、きりのいい${r}にちかいね。`, `${r}をたすと${g}{多|おお}い。だから${g}ひいてもどすよ。`], `${a + r} − ${g} ＝ ${a + n}`, { expr: [a, n], total: a + n });
  }
  const k = lv === 2 ? 3 : 5, rs = range(k).map(() => R.int(lv === 2 ? 2 : 1, 9) * 10), gs = range(k).map(() => R.int(1, lv === 2 ? 2 : 3) * (lv === 3 && R.int(0, 1) ? -1 : 1)), ns = rs.map((r, i) => r - gs[i]), g = sum(gs), t = sum(ns);
  const hint = `きりのいい{数|かず}でたすと ${rs.join(' ＋ ')} ＝ ${sum(rs)}。`;
  if (lv === 2) return num('くふうしてたそう。', [[ns.join(' ＋ ')], [`＝ ${sum(rs)} −`, B(0, 1)], ['＝', B(1)]], [g, t], ['どの{数|かず}も、きりのいい{数|かず}のすこし{手前|てまえ}。', hint], `${sum(rs)} − ${g} ＝ ${t}`, { expr: ns, total: t });
  return num('ひっ{算|さん}をつかわずに、くふうしてたそう。', [[ns.join(' ＋ ')], ['＝', B(0)]], [t], ['それぞれ、ちかくの「きりのいい{数|かず}」になおそう。たりないぶんと、{多|おお}いぶんは、あとでまとめるよ。', hint], g === 0 ? `ずれはさしひき0。こたえは${t}` : `${sum(rs)} ${g > 0 ? '−' : '＋'} ${Math.abs(g)} ＝ ${t}`, { expr: ns, total: t });
};

// ---- 4 ひき算 ----
const xoutSolve = (g, n, T, cap = 2) => {
  const opts = range(n).map(r => range(1 << n).filter(m => m && sum(range(n).filter(c => m >> c & 1).map(c => g[r * n + c])) === T)), out = [];
  const go = (r, col, ms) => {
    if (out.length >= cap) return;
    if (r === n) { if (col.every(x => x === T)) out.push(ms); return; }
    for (const m of opts[r]) { const c = col.map((x, i) => x + (m >> i & 1 ? g[r * n + i] : 0)); if (c.every(x => x <= T)) go(r + 1, c, [...ms, m]); }
  };
  go(0, Array(n).fill(0), []); return out;
};
const xout = (R, lv) => until(() => {
  const n = lv === 1 ? 3 : 4, T = [R.int(10, 20), R.int(20, 40), R.int(40, 99)][lv - 1], k = lv === 3 ? 3 : 2;
  const cut = R.shuffle(range(T - 1).map(i => i + 1)).slice(0, k - 1).sort((a, b) => a - b), wt = [...cut, T].map((c, i) => c - (i ? cut[i - 1] : 0));
  const g = Array(n * n).fill(0); wt.forEach(w => R.shuffle(range(n)).forEach((c, r) => { g[r * n + c] += w; }));
  const keep = g.map(v => v > 0), cross = range(n * n).filter(i => !keep[i]);
  if (range(n).some(r => keep.slice(r * n, r * n + n).every(Boolean)) || keep.filter(Boolean).length < [5, 7, 9][lv - 1]) return null;
  cross.forEach(i => { g[i] = R.int(Math.max(1, Math.floor(T / 8)), Math.floor(T * .8)); });
  if (xoutSolve(g, n, T).length !== 1) return null;
  const r = range(n).find(y => cross.filter(i => Math.floor(i / n) === y).length === 1) ?? 0, rv = g.slice(r * n, r * n + n), ex = cross.filter(i => Math.floor(i / n) === r).map(i => g[i]);
  return { q: `いらない{数|かず}をタップして{消|け}そう。のこった{数|かず}をたすと、たても、よこも、ぜんぶ <b>${T}</b> になるように。`, kind: 'toggle', board: fit(g.map((v, i) => ({ s: 'box', x: i % n * 74, y: Math.floor(i / n) * 74, w: 70, h: 70, v: String(v), t: i }))), ans: cross,
    hints: [`1れつぜんぶの{合計|ごうけい}から${T}をひくと、{消|け}す{数|かず}の{合計|ごうけい}がわかるよ。`, `${r + 1}だん{目|め}は ${rv.join('＋')} ＝ ${sum(rv)}。${sum(rv)} − ${T} ＝ ${sum(ex)} のぶんを{消|け}そう。`], sol: `{消|け}す{数|かず}は ${cross.map(i => g[i]).join('、')}`, data: { g, n, T } };
});

const hop = (R, lv) => until(() => {
  const n = lv + 2, p = R.shuffle(range(96).map(i => i + 2)).slice(0, n).sort((a, b) => a - b);
  if (p.some((v, i) => i && v - p[i - 1] < 9)) return null;
  const all = perms(range(n)), ds = o => o.slice(1).map((x, i) => Math.abs(p[x] - p[o[i]])), o = R.pick(all), d = ds(o);
  if (all.filter(q => ds(q).every((x, i) => x === d[i])).length !== 1) return null;
  const X = v => 20 + v * 4.1, h = 200;
  const cells = [{ s: 'line', x: 0, y: h, w: 450, h: 0 }, ...p.map((v, i) => ({ s: 'dot', x: X(v) - 17, y: h - 17, w: 34, h: 34, v: String(v), p: i }))];
  const big = d.indexOf(Math.max(...d)), pr = [o[big], o[big + 1]].sort((a, b) => a - b).map(i => p[i]);
  return { q: `バッタが、すべての{点|てん}を1{回|かい}ずつとんだよ。とんだきょりは、じゅんばんに <b>${d.join(' → ')}</b>。とまった{点|てん}をじゅんにタップしよう。`, kind: 'path', free: true, board: { w: 450, h: 250, cells }, ans: o,
    hints: ['いちばん{長|なが}いジャンプから{考|かんが}えると、{組|く}み{合|あ}わせがすくないよ。', `${d[big]}のジャンプは、${pr[0]}と${pr[1]}のあいだ。${pr[1]} − ${pr[0]} ＝ ${d[big]}`], sol: o.map(i => p[i]).join(' → '), data: { p, d } };
});

// ---- 5 式 ----
const signs = (R, lv) => until(() => {
  const k = lv + 1, a = [R.int(12, 60), ...range(k).map(() => R.int(2, lv === 1 ? 20 : 30))], ev = m => a.slice(1).reduce((s, x, i) => s + (m >> i & 1 ? x : -x), a[0]);
  const m = R.int(1, (1 << k) - 2), T = ev(m); let s = a[0];
  if (T < 0 || range(k).some(i => (s += m >> i & 1 ? a[i + 1] : -a[i + 1]) < 0)) return null;
  if (range(1 << k).filter(x => ev(x) === T).length !== 1) return null;
  const toks = [String(a[0])]; range(k).forEach(i => toks.push(B(i, 1), String(a[i + 1]))); toks.push(`＝ ${T}`);
  const ans = range(k).map(i => m >> i & 1 ? '+' : '−'), tot = sum(a), neg = a.slice(1).filter((_, i) => !(m >> i & 1));
  return { ...num('□に ＋ か − を{入|い}れて、{正|ただ}しい{式|しき}にしよう。', toks, ans, [`ぜんぶ ＋ だったら ${tot}。${T}より${tot - T}{大|おお}きい。`, `＋ を − にかえると、その{数|かず}の2つぶんへる。だから − にする{数|かず}の{合計|ごうけい}は${sum(neg)}。`], toks.map(x => typeof x === 'string' ? x : ans[x.b]).join(' '), { a, T }), pad: ['+', '−'] };
});

const symbols = (R, lv) => {
  const S = R.pick(['▲', '●', '■', '★']);
  if (lv < 3) {
    const s = R.int(3, lv === 1 ? 12 : 25), a = R.int(2, 15), f = R.int(0, 2);
    // c*S + k = 0 の形で検算する
    const [e, c, k, h] = lv === 1
      ? [[`${S} ＋ ${S} ＋ ${a} ＝ ${2 * s + a}`, 2, -2 * s, `${S} ＋ ${S} は ${2 * s + a} − ${a} ＝ ${2 * s}。`], [`${2 * s + a} − ${S} − ${S} ＝ ${a}`, 2, -2 * s, `${2 * s + a}から${a}になるまで、ぜんぶで${2 * s}へった。`], [`${S} ＋ ${S} ＋ ${S} ＝ ${3 * s}`, 3, -3 * s, `おなじ{数|かず}3つで${3 * s}だよ。`]][f]
      : [[`${3 * s} − ${S} ＝ ${S} ＋ ${S}`, 3, -3 * s, `{両方|りょうほう}に${S}をたすと、${3 * s} ＝ ${S} ＋ ${S} ＋ ${S}。`], [`${S} ＋ ${S} ＋ ${a} ＝ ${S} ＋ ${s + a}`, 1, -s, `{両方|りょうほう}から${S}を1つとると、${S} ＋ ${a} ＝ ${s + a}。`], [`${2 * s + a} − ${S} ＝ ${S} ＋ ${a}`, 2, -2 * s, `{両方|りょうほう}に${S}をたすと、${2 * s + a} ＝ ${S} ＋ ${S} ＋ ${a}。`]][f];
    return num(`おなじしるしは、おなじ{数|かず}。${S}はいくつ？`, [[e], [`${S} ＝`, B(0)]], [s], ['＝ の{左|ひだり}と{右|みぎ}は、てんびんみたいにつりあっているよ。', h], `${S} ＝ ${s}`, { c, k });
  }
  const [x, y] = until(() => { const p = [R.int(2, 15), R.int(2, 15)]; return p[0] !== p[1] && p; }), f = R.int(0, 2), P = '▲', Q = '●';
  const [e1, e2, m, h] = [
    [`${P} ＋ ${P} ＋ ${Q} ＝ ${2 * x + y}`, `${P} ＋ ${Q} ＋ ${Q} ＝ ${x + 2 * y}`, [[2, 1], [1, 2]], `2つの{式|しき}をぜんぶたすと、${P}3つと${Q}3つで${3 * (x + y)}。だから ${P} ＋ ${Q} ＝ ${x + y}。`],
    [`${P} ＋ ${Q} ＝ ${x + y}`, `${P} ＋ ${P} ＋ ${Q} ＝ ${2 * x + y}`, [[1, 1], [2, 1]], `2つ{目|め}の{式|しき}は、1つ{目|め}より${P}が1つ{多|おお}いだけ。`],
    [`${P} ＋ ${P} ＋ ${P} ＝ ${3 * x}`, `${P} ＋ ${Q} ＋ ${Q} ＝ ${x + 2 * y}`, [[3, 0], [1, 2]], `1つ{目|め}の{式|しき}だけで${P}がわかるよ。おなじ{数|かず}3つで${3 * x}。`]][f];
  return num(`おなじしるしは、おなじ{数|かず}。${P}と${Q}はいくつ？`, [[e1], [e2], [`${P} ＝`, B(0, 2), `  ${Q} ＝`, B(1, 2)]], [x, y], ['2つの{式|しき}をくらべて、ちがうところをさがそう。', h], `${P} ＝ ${x}、${Q} ＝ ${y}`, { m });
};

// ---- 6 ためして考える ----
const symSum = (R, lv) => until(() => {
  const n = lv === 3 ? 4 : 3, S = ['▲', '●', '■', '★'].slice(0, n), v = S.map(() => R.int(1, lv === 1 ? 9 : 12));
  if (new Set(v).size < n) return null;
  const g = range(n * n).map(() => R.int(0, n - 1)), ls = [...range(n).map(r => range(n).map(c => r * n + c)), ...range(n).map(c => range(n).map(r => r * n + c))];
  const cf = ls.map(l => range(n).map(s => l.filter(i => g[i] === s).length)), mono = cf.some(c => c.includes(n));
  if (rank(cf) < n || (lv === 1) !== mono) return null;
  const sums = ls.map(l => sum(l.map(i => v[g[i]]))), u = 62, cells = g.map((s, i) => ({ s: 'box', x: i % n * u, y: Math.floor(i / n) * u, w: u - 4, h: u - 4, v: S[s] }));
  range(n).forEach(i => { cells.push({ s: 'txt', x: n * u + 2, y: i * u, w: 50, h: u - 4, v: String(sums[i]) }, { s: 'txt', x: i * u, y: n * u - 4, w: u - 4, h: 44, v: String(sums[n + i]) }); });
  let x = 0; const y = n * u + 52; S.forEach((s, i) => { const col = i % 2, row = Math.floor(i / 2); x = col * 130; cells.push(...line([`${s}＝`, B(i, 2)], y + row * 62, x)); });
  const mi = cf.findIndex(c => c.includes(n)), simple = cf.map((c, i) => [c.filter(Boolean).length, i]).sort((a, b) => a[0] - b[0])[0][1], nm = i => i < n ? `よこの${i + 1}だん{目|め}` : `たての${i - n + 1}れつ{目|め}`;
  let pr = null; cf.forEach((c, i) => cf.forEach((d, j) => { const df = c.map((a, k) => a - d[k]); if (!pr && df.filter(Boolean).length === 2 && df.every(a => Math.abs(a) < 2)) pr = [i, j, df]; }));
  const big = pr && (sums[pr[0]] > sums[pr[1]] ? 1 : -1), cmp = pr && `${nm(pr[0])}と${nm(pr[1])}をくらべると、${S[pr[2].indexOf(big)]}は${S[pr[2].indexOf(-big)]}より${Math.abs(sums[pr[0]] - sums[pr[1]])}{大|おお}きい。`;
  return { q: 'おなじしるしは、おなじ{数|かず}。{右|みぎ}と{下|した}の{数|かず}は、その{列|れつ}の{合計|ごうけい}だよ。しるしの{数|かず}をあてよう。', kind: 'cells', board: fit(cells), ans: v.map(String),
    hints: [mono ? 'おなじしるしだけの{列|れつ}をさがそう。' : 'にている{列|れつ}を2つくらべよう。だめなら、{数|かず}を1つきめて、ためしてみよう。', mono ? `${nm(mi)}は${S[cf[mi].indexOf(n)]}が${n}つで${sums[mi]}。` : cmp || `${nm(simple)}からためそう。{合計|ごうけい}は${sums[simple]}だよ。`], sol: S.map((s, i) => `${s} ＝ ${v[i]}`).join('、'), data: { cf, sums } };
});

const guess = (R, lv) => {
  if (lv === 1) {
    const b = R.int(6, 30), d = R.int(2, 12), [p, q] = R.shuffle(['リス', 'キツネ', 'タヌキ', 'ウサギ', 'ヤマネ']);
    return num(`${p}は${q}より${d}こ{多|おお}く、どんぐりをひろった。2ひきあわせて${2 * b + d}こ。${q}は{何|なん}こひろった？`, [B(0), 'こ'], [b], ['{数|かず}を1つきめて、ためしてみよう。{合計|ごうけい}が{大|おお}きすぎたらへらす。', `${p}が{多|おお}くひろった${d}こをのけると、2ひきはおなじ{数|かず}。のこりは${2 * b}こ。`], `${q}${b}こ、${p}${b + d}こ。あわせて${2 * b + d}こ`, { eq: x => x + x + d === 2 * b + d });
  }
  if (lv === 2) {
    const k = R.int(2, 3), b = R.int(5, 18);
    return num(`{大|おお}きいかごのまつぼっくりは、{小|ちい}さいかごの${k}ばい。あわせて${(k + 1) * b}こ。{小|ちい}さいかごには{何|なん}こある？`, [B(0), 'こ'], [b], ['「{小|ちい}さいかごが10こだったら？」とためしてみよう。', `{小|ちい}さいかご${k + 1}つぶんで、${(k + 1) * b}こになるよ。`], `{小|ちい}さいかご${b}こ、{大|おお}きいかご${k * b}こ`, { eq: x => x + k * x === (k + 1) * b });
  }
  const c = R.int(3, 9), s = R.int(2, 9), n = c + s, L = 6 * c + 8 * s;
  return num(`カブトムシの{足|あし}は6{本|ぽん}、クモの{足|あし}は8{本|ほん}。あわせて${n}ひきいて、{足|あし}はぜんぶで${L}{本|ほん}。クモは{何|なん}びき？`, [B(0), 'ひき'], [s], [`ぜんぶカブトムシだったら、{足|あし}は{何本|なんぼん}？ ${Array(n).fill(6).join('＋')}`, `ぜんぶカブトムシなら${6 * n}{本|ほん}。${L}{本|ほん}には${L - 6 * n}{本|ほん}たりない。1ぴきクモにかえると2{本|ほん}ふえるよ。`], `クモ${s}ひき、カブトムシ${c}ひき`, { eq: x => x <= n && 6 * (n - x) + 8 * x === L });
};

// ---- 7 長さ ----
const mc = v => `${v >= 100 ? `${Math.floor(v / 100)}m` : ''}${v % 100 || v < 100 ? `${v % 100}cm` : ''}`;
const MC = [B(0, 2), 'm', B(1, 2), 'cm'], mcAns = v => [Math.floor(v / 100), v % 100];
const length = (R, lv) => {
  if (lv === 1) {
    const v = R.int(1, 9) * 100 + R.pick([R.int(1, 9), R.int(10, 99)]);
    return R.int(0, 1) ? num(`${mc(v)}は{何|なん}cm？`, [B(0), 'cm'], [v], ['1mは100cm。', `${Math.floor(v / 100)}mは${Math.floor(v / 100) * 100}cm。`], `${v}cm`, { v }) : num(`${v}cmは{何|なん}m{何|なん}cm？`, MC, mcAns(v), ['100cmで1m。', `${v}の{中|なか}に100は${Math.floor(v / 100)}こあるよ。`], mc(v), { v });
  }
  if (lv === 2) {
    const a = R.int(1, 5) * 100 + R.int(5, 9) * 10, b = R.int(1, 4) * 100 + R.int(5, 9) * 10 + R.pick([0, 5]), t = a + b;
    return num(`{長|なが}さ${mc(a)}の{枝|えだ}と、${mc(b)}の{枝|えだ}をまっすぐつなぐ。ぜんぶで{何|なん}m{何|なん}cm？`, MC, mcAns(t), ['mはm、cmはcmでたそう。', `cmだけたすと${a % 100 + b % 100}cm。100cmをこえたぶんは1mになるよ。`], mc(t), { v: t });
  }
  const c = R.int(1, 2) * 100 + R.int(3, 9) * 10 + R.pick([0, 5]), k = R.int(2, 3), t = k * c + R.int(4, 28) * 5;
  return num(`${mc(t)}のロープから、${mc(c)}のロープを${k}{本|ほん}{切|き}りとる。のこりは{何|なん}m{何|なん}cm？`, MC, mcAns(t - k * c), ['ぜんぶcmになおすと{計算|けいさん}しやすいよ。', `${mc(t)}は${t}cm。{切|き}りとるのは${Array(k).fill(c).join('＋')} ＝ ${k * c}cm。`], `${t} − ${k * c} ＝ ${t - k * c}cm ＝ ${mc(t - k * c)}`, { v: t - k * c });
};
const longer = (R, lv) => until(() => {
  const T = R.int(2, 6) * 100 + R.int(1, 9) * 10, dev = R.shuffle([-90, -45, -20, -5, 5, 15, 35, 80]).slice(0, 6), v = dev.map(d => T + d), ans = range(6).filter(i => v[i] > T);
  if (ans.length < 2 || ans.length > 4) return null;
  const lab = v.map(x => { if (lv === 1 || (lv === 2 && R.int(0, 1))) return R.int(0, 1) ? `${x}cm` : mc(x); const a = R.int(5, Math.min(19, Math.floor(x / 10) - 2)) * 10, r = x - a; return lv === 2 || R.int(0, 1) ? `${mc(r)}＋${a}cm` : `${mc(x + a)}−${a}cm`; });
  const w = lv === 1 ? 130 : 210, per = lv === 1 ? 3 : 2;
  return { q: `<b>${mc(T)}</b>より{長|なが}いものを、ぜんぶえらぼう。`, kind: 'toggle', board: fit(lab.map((s, i) => ({ s: 'box', x: i % per * (w + 6), y: Math.floor(i / per) * 66, w, h: 60, v: s, t: i }))), ans, mark: true,
    hints: ['ぜんぶおなじたんい（cm）にそろえてくらべよう。', `${mc(T)}は${T}cm。ひとつ{目|め}の${lab[0]}は${v[0]}cmだよ。`], sol: `{長|なが}いのは ${ans.map(i => lab[i]).join('、')}`, data: { v, T } };
});

// ---- 8 くふう ----
const cancel = (R, lv) => {
  const a = R.int(25, 180), b = R.int(23, 89), c = R.int(11, 60);
  if (lv === 1) {
    const e = R.pick([[a, b, c, -b], [a, c, b, -b], [b, a, c, -b]]), t = a + c, s = e.map((x, i) => (i ? (x < 0 ? ' − ' : ' ＋ ') : '') + Math.abs(x)).join('');
    return num('ぜんぶ{計算|けいさん}しなくてもできるよ。', [[s], ['＝', B(0)]], [t], ['たしてからおなじ{数|かず}をひくと、もとどおり。', `＋${b}と−${b}は、うちけしあって0。`], `${a} ＋ ${c} ＝ ${t}`, { e });
  }
  if (lv === 2) {
    const d = R.pick([-3, -2, -1, 1, 2, 3]), e = [a, b, -(b + d), c], t = a - d + c;
    return num('うまくへらしてから{計算|けいさん}しよう。', [[`${a} ＋ ${b} − ${b + d} ＋ ${c}`], ['＝', B(0)]], [t], [`＋${b}と−${b + d}は、ほとんどうちけしあう。`, `${b}ふえて${b + d}へるから、あわせて${Math.abs(d)}${d > 0 ? 'へる' : 'ふえる'}。`], `${a} ${d > 0 ? '−' : '＋'} ${Math.abs(d)} ＋ ${c} ＝ ${t}`, { e });
  }
  const k = R.int(4, 7), s = R.int(21, 80), step = R.pick([1, 2, 3]), up = range(k).map(i => s + i * 5 + step), dn = range(k).map(i => s + i * 5), t = k * step;
  return num('（ ）の{中|なか}をさきにぜんぶたすのはたいへん。うまいやりかたは？', [[`（${up.join('＋')}）`], [`−（${dn.join('＋')}）`], ['＝', B(0)]], [t], ['{上|うえ}と{下|した}で、にている{数|かず}をペアにしよう。', `${up[0]} − ${dn[0]} ＝ ${step}。このペアが${k}{組|くみ}あるよ。`], `${Array(k).fill(step).join(' ＋ ')} ＝ ${t}`, { e: [...up, ...dn.map(x => -x)] });
};
const simplePaths = (nb, end) => { const out = [], go = p => { const i = p.at(-1); if (i === end) { out.push([...p]); return; } for (const j of nb[i]) if (!p.includes(j)) { p.push(j); go(p); p.pop(); } }; go([0]); return out; };
const sg = v => (v < 0 ? '−' : '＋') + Math.abs(v);
const mazeCache = {};
const maze = (R, lv) => until(() => {
  const n = lv === 3 ? 4 : 3, end = n * n - 1, nb = gridNb(n, n), ps = mazeCache[n] ||= simplePaths(nb, end), m = [20, 30, 40][lv - 1];
  const s = R.int(30, 100), g = range(n * n).map(i => i ? R.int(1, m) * (R.int(0, 2) ? 1 : -1) : s), p = R.pick(ps);
  if (lv === 1 ? p.length > 7 : lv === 2 ? p.length < 7 : p.length < 9) return null;
  const run = q => { let t = 0; return q.map(i => (t += g[i])); }, T = run(p).at(-1);
  if (run(p).some(x => x < 0) || ps.filter(q => run(q).at(-1) === T).length !== 1) return null;
  const cells = g.map((v, i) => ({ s: 'box', x: i % n * 74, y: Math.floor(i / n) * 74, w: 70, h: 70, v: i ? sg(v) : String(s), p: i }));
  cells.push({ s: 'txt', x: n * 74, y: (n - 1) * 74, w: 90, h: 70, v: `＝ ${T}` });
  return { q: `${s}からスタート。たてよこにすすみ、{通|とお}ったマスを{計算|けいさん}して、{右下|みぎした}で <b>${T}</b> になる{道|みち}をさがそう。おなじマスは1{回|かい}だけ。`, kind: 'path', nb, start: 0, end, board: fit(cells), ans: p,
    hints: [`スタートの${s}から${T}まで、あわせていくつ${T >= s ? 'ふやせば' : 'へらせば'}いい？`, `{道|みち}は${p.length}マス。さいごのひとつ{前|まえ}は「${sg(g[p.at(-2)])}」のマスだよ。`], sol: p.map(i => i ? sg(g[i]) : s).join(' ') + ` ＝ ${T}`, data: { g, n, T } };
});

// ---- 9 偶数・奇数 ----
const parity = (R, lv) => until(() => {
  const even = R.int(0, 1), ex = range(6).map(() => {
    if (lv === 1) return [R.int(100, 9999)];
    if (lv === 2) { const a = R.int(300, 989), b = R.int(101, 299); return [a, R.int(0, 1) ? b : -b]; }
    const a = R.int(500, 999); return [a, R.int(101, 399), -R.int(11, 199), R.int(11, 99)];
  }), v = ex.map(sum), ans = range(6).filter(i => (v[i] % 2 === 0) === !!even);
  if (ans.length < 2 || ans.length > 4) return null;
  const lab = ex.map(e => e.map((x, i) => i ? sg(x) : x).join('')), w = lv === 3 ? 250 : 170, nm = even ? '{偶数|ぐうすう}' : '{奇数|きすう}';
  const o = ex[0].filter(x => x % 2).length;
  return { q: `${lv === 1 ? '' : '{計算|けいさん}しないで、こたえが'}${nm}になるものを、ぜんぶえらぼう。`, kind: 'toggle', mark: true, board: fit(lab.map((s, i) => ({ s: 'box', x: i % 2 * (w + 6), y: Math.floor(i / 2) * 66, w, h: 60, v: s, t: i }))), ans,
    hints: ['{偶数|ぐうすう}は2つずつペアにできる{数|かず}（0、2、4、6、8でおわる）。{奇数|きすう}は1つあまる{数|かず}。', lv === 1 ? '{一|いち}のくらいだけ{見|み}ればわかるよ。' : `{奇数|きすう}の「あまり1」が{何|なん}こあるかかぞえよう。ひとつ{目|め}の{式|しき}には{奇数|きすう}が${o}こ。`], sol: `${nm}は ${ans.map(i => lab[i]).join('、')}`, data: { v, even } };
});
const CLUES = [
  ['{偶数|ぐうすう}', n => n % 2 === 0], ['{奇数|きすう}', n => n % 2 === 1], ['{十|じゅう}のくらいは{一|いち}のくらいより{大|おお}きい', n => Math.floor(n / 10) > n % 10], ['{十|じゅう}のくらいは{一|いち}のくらいより{小|ちい}さい', n => Math.floor(n / 10) < n % 10],
  ['50より{大|おお}きい', n => n > 50], ['50より{小|ちい}さい', n => n < 50], ['5とびでかぞえると{出|で}てくる', n => n % 5 === 0], ['2つのくらいの{数字|すうじ}は、どちらも{偶数|ぐうすう}', n => n % 2 === 0 && Math.floor(n / 10) % 2 === 0], ['2つのくらいの{数字|すうじ}は、どちらも{奇数|きすう}', n => n % 2 === 1 && Math.floor(n / 10) % 2 === 1]];
const detective = (R, lv) => {
  if (lv === 1) { const h = R.int(12, 95), n = 2 * h; return num(`${n}の{半分|はんぶん}は？`, [B(0)], [h], ['{十|じゅう}のまとまりと、{一|いち}のくらいにわけて、{半分|はんぶん}ずつにしよう。', `${n - n % 20}の{半分|はんぶん}は${(n - n % 20) / 2}。のこりは${n % 20}。`], `${h} ＋ ${h} ＝ ${n}`, { eq: x => x + x === n }); }
  if (lv === 2) {
    const a = R.int(11, 60), b = a + R.int(12, 45), odd = R.int(0, 1), l = range(b - a + 1).map(i => a + i).filter(x => x % 2 === odd);
    return num(`${a}から${b}までに、${odd ? '{奇数|きすう}' : '{偶数|ぐうすう}'}は{何|なん}こある？（${a}と${b}もいれてかぞえる）`, [B(0, 2), 'こ'], [l.length], [`さいしょは${l[0]}、さいごは${l.at(-1)}。`, `${l[0]}から${l.at(-1)}まで、2ずつ{何回|なんかい}ジャンプする？ それに1をたすよ。`], `${l[0]}、${l[1]}、…、${l.at(-1)} で${l.length}こ`, { a, b, odd });
  }
  return until(() => {
    const n = R.int(10, 99), d = Math.floor(n / 10) + n % 10, pool = [...CLUES, [`2つのくらいの{数字|すうじ}をたすと${d}`, x => Math.floor(x / 10) + x % 10 === d]].filter(c => c[1](n)), cs = [pool.at(-1), ...R.shuffle(pool.slice(0, -1)).slice(0, 2)];
    const all = range(90).map(i => i + 10), ok = l => all.filter(x => l.every(c => c[1](x)));
    if (ok(cs).length !== 1 || cs.some((_, i) => ok(cs.filter((_, j) => j !== i)).length === 1)) return null;
    const s = ok([cs[0]]);
    return num(`2けたのかくれた{数|かず}はいくつ？<br>・${R.shuffle(cs).map(c => c[0]).join('<br>・')}`, [B(0, 2)], [n], ['まず「たすと○」になる{数|かず}をぜんぶ{書|か}き{出|だ}そう。', `たすと${d}になるのは ${s.join('、')}。ここから、ほかのヒントで{消|け}していこう。`], `すべてにあてはまるのは${n}だけ`, { test: cs.map(c => c[1]) });
  });
};

// ---- 10 大きい数 ----
const KD = '〇一二三四五六七八九';
const kan4 = (n, big) => [[1000, '千'], [100, '百'], [10, '十'], [1, '']].map(([u, k]) => { const d = Math.floor(n / u) % 10; return d ? (d === 1 && u > 1 && !(big && u === 1000) ? '' : KD[d]) + k : ''; }).join('');
const kanji = n => [[1e8, '億'], [1e4, '万'], [1, '']].map(([u, k]) => { const g = Math.floor(n / u) % 1e4; return g ? kan4(g, u > 1) + k : ''; }).join('');
const bigRead = (R, lv) => until(() => {
  const len = lv === 1 ? 5 : lv === 2 ? R.int(6, 7) : R.int(8, 9), d = range(len).map(i => i ? (R.int(0, 9) < 5 ? 0 : R.int(1, 9)) : R.int(1, 9)), n = +d.join('');
  if (d.filter(x => !x).length < 2 || d.filter(Boolean).length < 3) return null;
  const a = Math.floor(n / 1e4), lo = n % 1e4, hi = a >= 1e4 ? `{億|おく}が${Math.floor(a / 1e4)}、{万|まん}が${a % 1e4}` : `{万|まん}が${a}`;
  return num(`{数字|すうじ}で{書|か}こう。<br><b class="kan">${kanji(n)}</b>`, [B(0, len)], [n], ['{読|よ}んでいないくらいには、0を{書|か}くよ。「{万|まん}」より{下|した}は、かならず4けた。', `${hi}、{万|まん}より{下|した}は${lo ? `「${kan4(lo)}」。4けたで{書|か}くと？` : 'なにもない。0を4つ{書|か}こう。'}`], n.toLocaleString('ja-JP'), { n });
});
const strike = (R, lv) => until(() => {
  const k = lv === 3 ? 2 : 1, lens = [[5, 4], [4, 5, 4], R.pick([[4, 6, 4], [5, 5, 4]])][lv - 1], s = lens.map(l => range(l).map(() => R.int(1, 6)).join('')), at = lens.flatMap((l, i) => range(l).map(j => [i, j]));
  const val = c => s.map((w, i) => +[...w].filter((_, j) => !c.some(x => at[x][0] === i && at[x][1] === j)).join('')), inc = v => v.every((x, i) => !i || v[i - 1] < x);
  if (inc(s.map(Number))) return null;
  const ok = combos(at.length, k).filter(c => inc(val(c))); if (ok.length !== 1) return null;
  const c = ok[0], cells = [], tall = at.length > 9; let x = 0, y = 0, t = 0; // 桁が多いときは縦に積む
  s.forEach((w, i) => { if (tall) { x = 0; y = i * 62; } if (tall && !i) x = 28; if (i) { cells.push({ s: 'txt', x, y, w: 26, h: 52, v: '＜' }); x += 28; } [...w].forEach(ch => { cells.push({ s: 'box', x, y, w: 42, h: 52, v: ch, t: t++ }); x += 44; }); x += 2; });
  const cnt = s.map((_, i) => c.filter(z => at[z][0] === i).length);
  return { q: `{数字|すうじ}を<b>${k}こ</b>だけ{消|け}して、{正|ただ}しい{式|しき}にしよう。{消|け}したあとは、のこった{数字|すうじ}をつめて{読|よ}むよ。`, kind: 'toggle', board: fit(cells), ans: c,
    hints: ['{数|かず}の{大|おお}きさは、まずけたの{数|かず}できまる。{1|ひと}つ{消|け}すとけたがへるよ。', `はじめの{数|かず}からじゅんに、${cnt.join('こ、')}こ{消|け}すよ。`], sol: val(c).join(' ＜ '), data: { s, k } };
});

// ---- 11 ひっ算 ----
const colCount = (rows, tot, cap = 2) => { // rows/tot は右から並べた桁。null=空らん
  let c = 0;
  const go = (col, r, acc) => {
    if (c >= cap) return;
    if (col === tot.length) { if (acc === 0) c++; return; }
    if (r === rows.length) { const d = acc % 10, t = tot[col]; if ((t === null || t === d) && !(t === null && d === 0 && col === tot.length - 1)) go(col + 1, 0, Math.floor(acc / 10)); return; }
    const x = rows[r][col];
    if (x === undefined) go(col, r + 1, acc);
    else if (x !== null) go(col, r + 1, acc + x);
    else for (let d = col === rows[r].length - 1 ? 1 : 0; d < 10; d++) go(col, r + 1, acc + d);
  };
  go(0, 0, 0); return c;
};
const column = (rows, tot, label, extra = []) => { // 各行は左からの並び
  const u = 46, n = Math.max(tot.length, ...rows.map(r => r.length)), cells = [];
  [...rows, tot].forEach((r, y) => r.forEach((v, i) => cells.push({ x: (n - r.length + i + 1) * u, y: y * 54 + (y === rows.length ? 10 : 0), w: u - 4, h: 50, ...label(v) })));
  cells.push({ s: 'txt', x: 0, y: (rows.length - 1) * 54, w: u - 4, h: 50, v: '＋' }, { s: 'line', x: 0, y: rows.length * 54 + 2, w: (n + 1) * u, h: 0 }, ...extra);
  return fit(cells);
};
const digs = n => String(n).split('').map(Number);
const bugEaten = (R, lv) => until(() => {
  const k = lv === 1 ? 2 : 3, m = lv === 3 ? 3 : 2, ns = range(m).map(() => R.int(10 ** (k - 1) + 1, 10 ** k - 1)), all = [...ns, sum(ns)].map(digs), flat = all.flat(), want = [3, 4, 5][lv - 1];
  const split = f => { let i = 0; return all.map(r => r.map(() => f[i++])); }, cnt = f => { const s = split(f).map(r => [...r].reverse()); return colCount(s.slice(0, -1), s.at(-1)); };
  const clue = hide(R, flat, cnt, want), ans = flat.filter((_, i) => clue[i] === null); if (ans.length < want) return null;
  let b = 0; const rows = split(clue), one = ns.map(n => n % 10), lo = sum(one);
  return { q: '{虫|むし}に{食|た}べられた{数字|すうじ}をもとにもどそう。', kind: 'cells', board: column(rows.slice(0, -1), rows.at(-1), v => v === null ? { s: 'box', b: b++, d: 1 } : { s: 'txt', v: String(v) }), ans: ans.map(String),
    hints: ['{一|いち}のくらいからじゅんに{考|かんが}えよう。くり{上|あ}がりをわすれずに。', `{一|いち}のくらいは ${one.join(' ＋ ')} ＝ ${lo}。くり{上|あ}がりは${Math.floor(lo / 10)}だよ。`], sol: `${ns.join(' ＋ ')} ＝ ${sum(ns)}`, data: { rows } };
});
const crypt = (R, lv) => until(() => {
  const nl = lv + 1, x = R.int(11, lv === 1 ? 99 : 999), y = R.int(11, lv === 1 ? 99 : 999), rows = [x, y, x + y].map(digs), fl = rows.flat(), cnt = d => fl.filter(z => z === d).length;
  if (lv > 1 && (x < 100 || (lv === 3 && y < 100))) return null;
  const ds = [...new Set(fl)].sort((a, b) => cnt(b) - cnt(a)).slice(0, nl); if (ds.length < nl || cnt(ds[0]) < 2 || (lv > 1 && cnt(ds[1]) < 2)) return null;
  const sorted = fl.filter((d, i) => ds.includes(d) && fl.indexOf(d) === i), L = 'ABCD', rep = rows.map(r => r.map(d => ds.includes(d) ? L[sorted.indexOf(d)] : d));
  if (lv === 3 && rep.flat().filter(z => typeof z === 'number').length > 3) return null;
  let c = 0, one = null; const val = (r, m) => +r.map(z => typeof z === 'number' ? z : m[L.indexOf(z)]).join('');
  const go = m => { if (c > 1) return; if (m.length === nl) { if (rep.every(r => typeof r[0] === 'number' || m[L.indexOf(r[0])] > 0) && val(rep[0], m) + val(rep[1], m) === val(rep[2], m)) { c++; one = m; } return; } for (let d = 0; d < 10; d++) if (!m.includes(d)) go([...m, d]); };
  go([]); if (c !== 1) return null;
  const extra = range(nl).flatMap(i => line([`${L[i]}＝`, B(i, 1)], 180 + Math.floor(i / 2) * 58, i % 2 * 120, 50));
  const lst = rep.map(r => r.at(-1)), ca = Math.floor((x % 10 + y % 10) / 10);
  return { q: 'おなじ{文字|もじ}はおなじ{数字|すうじ}、ちがう{文字|もじ}はちがう{数字|すうじ}。どの{数字|すうじ}かな？（いちばん{左|ひだり}に0はこない。{書|か}いてある{数字|すうじ}とおなじになることもあるよ）', kind: 'cells', board: column(rep.slice(0, 2), rep[2], v => ({ s: 'txt', v: String(v) }), extra), ans: one.map(String),
    hints: [`{一|いち}のくらいは ${lst[0]} ＋ ${lst[1]} で、{一|いち}のくらいが ${lst[2]} になる{数|かず}。あてはまる{数字|すうじ}をさがそう。`, `{一|いち}のくらいのくり{上|あ}がりは${ca ? 'ある' : 'ない'}。それに、2つの{数|かず}をたしてくり{上|あ}がるのは、1だけだよ。`], sol: `${x} ＋ ${y} ＝ ${x + y}`, data: { rep, nl } };
});

// ---- 12 せいりして数える ----
const taxi = (R, lv) => until(() => {
  const [w, h] = R.pick([[[2, 2], [3, 1], [3, 2], [2, 3], [4, 1], [1, 4], [5, 1]], [[3, 2], [3, 3]], [[3, 3], [4, 3]]][lv - 1]), id = (x, y) => y * (w + 1) + x, E = [];
  range(h + 1).forEach(y => range(w + 1).forEach(x => { if (x < w) E.push([id(x, y), id(x + 1, y)]); if (y < h) E.push([id(x, y), id(x, y + 1)]); }));
  const gone = new Set(R.shuffle(range(E.length)).slice(0, R.int(...[[0, 3], [2, 3], [2, 4]][lv - 1]))), e = E.filter((_, i) => !gone.has(i)), ways = Array((w + 1) * (h + 1)).fill(0); ways[0] = 1;
  range(ways.length).forEach(i => e.forEach(([a, b]) => { if (a === i) ways[b] += ways[a]; }));
  const n = ways.at(-1), [lo, hi] = [[3, 7], [5, 12], [8, 25]][lv - 1]; if (n < lo || n > hi) return null;
  // スタートから行けない・ゴールにつながらない交差点があると図が読みにくいので除く
  if (range(ways.length - 1).some(i => !ways[i] || !e.some(([a]) => a === i))) return null;
  const u = 68, o = 26, P = i => [o + i % (w + 1) * u, o + Math.floor(i / (w + 1)) * u], cells = e.map(([a, b]) => { const p = P(a), q = P(b); return { s: 'road', x: p[0], y: p[1], w: q[0] - p[0], h: q[1] - p[1] }; }), g = P(ways.length - 1);
  cells.push({ s: 'pin', x: o - 20, y: o - 20, w: 40, h: 40, v: 'S' }, { s: 'pin', x: g[0] - 20, y: g[1] - 20, w: 40, h: 40, v: 'G' }, ...line([B(0, 2), 'とおり'], g[1] + 44, 0));
  const f = fit(cells.filter(c => c.s !== 'road')); 
  return { q: 'Sから、{右|みぎ}か{下|した}だけにすすんでGへ{行|い}く。{道|みち}じゅんは{何|なん}とおり？', kind: 'cells', board: { ...f, w: Math.max(f.w, g[0] + 26), cells }, ans: [String(n)],
    hints: ['さいしょに{右|みぎ}へ{行|い}く{道|みち}と、{下|した}へ{行|い}く{道|みち}にわけて、もれなくかぞえよう。', '{交差点|こうさてん}ごとに「そこまで{何|なん}とおりで{行|い}けるか」を{書|か}こう。{左|ひだり}からの{数|かず}と{上|うえ}からの{数|かず}をたせばいいよ。'], sol: `ぜんぶで${n}とおり`, data: { e, last: ways.length - 1 } };
});
const arrange = (R, lv) => until(() => {
  const mk = (ds, k) => [...new Set(perms(ds).map(p => p.slice(0, k)).filter(p => p[0] !== 0).map(p => +p.join('')))].sort((a, b) => a - b), show = ds => [...ds].sort().map(x => `[${x}]`).join(' ');
  if (lv === 1) {
    const ds = R.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4), T = R.int(3, 7) * 10, l = mk(ds, 2), a = l.filter(x => x > T); if (a.length < 3 || a.length > 9) return null;
    return num(`カード ${show(ds)} から2まいならべて、2けたの{数|かず}をつくる。${T}より{大|おお}きい{数|かず}は{何|なん}こできる？`, [B(0, 2), 'こ'], [a.length], ['{十|じゅう}のくらいをきめてから、{一|いち}のくらいをじゅんにかえよう。', `いちばん{小|ちい}さいのは${a[0]}。つぎは${a[1]}。`], `${a.join('、')} の${a.length}こ`, { l, T });
  }
  const zero = lv === 2 && R.int(0, 1), ds = [...(zero ? [0] : []), ...R.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, zero ? 3 : lv === 2 ? 3 : 4)], l = mk(ds, 3);
  if (lv === 2 || R.int(0, 1)) {
    const i = R.int(2, Math.min(l.length - 1, 11)), pre = l.slice(0, i + 1);
    return num(`カード ${show(ds)} から3まいならべて、3けたの{数|かず}をつくる。{小|ちい}さいほうから${i + 1}ばん{目|め}は？`, [B(0)], [l[i]], ['{百|ひゃく}のくらいが{小|ちい}さいものから、じゅんに{書|か}き{出|だ}そう。0は{百|ひゃく}のくらいにおけないよ。', `1ばん{目|め}は${l[0]}、2ばん{目|め}は${l[1]}。`], pre.join('、'), { l, i });
  }
  const T = R.int(3, 8) * 100, df = l.map(x => Math.abs(x - T)), m = Math.min(...df); if (df.filter(x => x === m).length !== 1 || m === 0) return null;
  const under = l.filter(x => x < T).at(-1), over = l.find(x => x > T); if (!under || !over) return null;
  return num(`カード ${show(ds)} から3まいならべて、${T}にいちばんちかい3けたの{数|かず}をつくろう。`, [B(0)], [l[df.indexOf(m)]], [`${T}より{小|ちい}さくていちばんちかい{数|かず}と、{大|おお}きくていちばんちかい{数|かず}をくらべよう。`, `{小|ちい}さいほうは${under}。ちがいは${T - under}。`], `${under}（ちがい${T - under}）と${over}（ちがい${over - T}）`, { l, T, near: true });
});

const CHAPTERS = [
  ['くらい', [['regroup', 'まとめてかぞえる', regroup], ['stepGrid', '1・10・100マス', stepGrid]]],
  ['くらべる', [['middle', 'まん{中|なか}の{数|かず}', middle], ['honey', 'はちの{巣|す}の{道|みち}', honey], ['cards', 'カードでくらべっこ', cards]]],
  ['たし{算|ざん}', [['pyramid', 'たし{算|ざん}ピラミッド', pyramid], ['smartAdd', 'くふうしてたす', smartAdd]]],
  ['ひき{算|ざん}', [['xout', 'いらない{数|かず}けし', xout], ['hop', 'バッタのジャンプ', hop]]],
  ['{式|しき}', [['signs', '＋ − さがし', signs], ['symbols', 'しるしの{数|かず}', symbols]]],
  ['ためして{考|かんが}える', [['symSum', 'しるしの{合計|ごうけい}', symSum], ['guess', '{森|もり}の{文章題|ぶんしょうだい}', guess]]],
  ['{長|なが}さ', [['length', 'mとcm', length], ['longer', '{長|なが}いのはどれ', longer]]],
  ['{計算|けいさん}のくふう', [['cancel', 'うちけし{計算|けいさん}', cancel], ['maze', '{計算|けいさん}めいろ', maze], ['honeySkip', 'とびとびはちの{巣|す}', honeySkip]]],
  ['{偶数|ぐうすう}と{奇数|きすう}', [['parity', '{偶数|ぐうすう}・{奇数|きすう}さがし', parity], ['detective', '{数|かず}たんてい', detective]]],
  ['{大|おお}きい{数|かず}', [['bigRead', '{漢字|かんじ}を{数字|すうじ}に', bigRead], ['strike', '{数字|すうじ}けし', strike]]],
  ['ひっ{算|さん}', [['bugEaten', '{虫|むし}くいたし{算|ざん}', bugEaten], ['crypt', '{文字|もじ}のあんごう', crypt]]],
  ['せいりしてかぞえる', [['taxi', '{道|みち}じゅんかぞえ', taxi], ['arrange', 'カードならべ', arrange]]],
].map(([name, types], i) => ({ no: i + 1, name, types: types.map(([id, name]) => ({ id, name })), gens: types }));
const GEN = Object.fromEntries(CHAPTERS.flatMap(c => c.gens.map(([id, , g]) => [id, g])));
CHAPTERS.forEach(c => delete c.gens);

const make = (type, lv, seed) => ({ type, lv, seed, ...GEN[type](rng(seed * 31 + lv), lv) });
const same = (kind, a, b) => kind === 'toggle' ? a.length === b.length && [...a].sort((x, y) => x - y).every((v, i) => v === [...b].sort((x, y) => x - y)[i]) : a.length === b.length && a.every((v, i) => /^\d+$/.test(v) ? Number(v) === Number(b[i]) : v === b[i]);
const check = (p, v) => same(p.kind, v, p.ans);
globalThis.MORI = { CHAPTERS, make, check };
}
