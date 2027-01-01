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

// ---- 13 かけ算 ----
const mulEase = (R, lv) => {
  if (lv === 1) {
    const a = R.int(3, 9), b = R.int(3, 9), up = R.int(0, 1), c = up ? b - 1 : b + 1;
    return num('となりのかけ{算|ざん}から{考|かんが}えよう。', [[`${a} × ${b}`], [`＝ ${a} × ${c} ${up ? '＋' : '−'}`, B(0, 1)], ['＝', B(1)]], [a, a * b], [`${a} × ${b} は、${a}が${b}こぶん。`, `${a} × ${c} は${a}が${c}こぶん。${a * c}から、${a}1こぶんだけ${up ? 'ふやす' : 'へらす'}よ。`], `${a * c} ${up ? '＋' : '−'} ${a} ＝ ${a * b}`, { f: [a, b] });
  }
  if (lv === 2) {
    const t = R.int(1, 4) * 10, o = R.int(2, 9), c = R.int(3, 9), n = t + o;
    return num('{十|じゅう}のまとまりと、のこりにわけてかけよう。', [[`${n} × ${c}`], [`＝ ${t} × ${c} ＋`, B(0, 2)], ['＝', B(1)]], [o * c, n * c], [`${n}は${t}と${o}。どちらも${c}ばいするよ。`, `${t} × ${c} ＝ ${t * c}。のこりは${o} × ${c}だよ。`], `${t * c} ＋ ${o * c} ＝ ${n * c}`, { f: [n, c] });
  }
  if (R.int(0, 1)) {
    const r = R.pick([50, 100, 200, 300]), g = R.int(1, 3), k = R.int(3, 9), n = r - g;
    return num('きりのいい{数|かず}でかけてから、もどそう。', [[`${n} × ${k}`], [`＝ ${r} × ${k} −`, B(0, 2)], ['＝', B(1, 4)]], [g * k, n * k], [`${n}は${r}より${g}{小|ちい}さい。`, `${g}{小|ちい}さいのが${k}こぶんあるから、そのぶんをひくよ。`], `${r * k} − ${g * k} ＝ ${n * k}`, { f: [n, k] });
  }
  const [x, y] = R.pick([[2, 5], [5, 2], [4, 25], [25, 4], [5, 20], [20, 5], [2, 50], [50, 2]]), a = R.int(13, 89);
  return num('かけるじゅんばんをかえると、かんたんになるよ。', [[`${x} × ${a} × ${y}`], [`＝`, B(0, 2), `× ${x * y}`], ['＝', B(1, 4)]], [a, a * x * y], ['かけ{算|ざん}は、どのじゅんばんでかけてもこたえがおなじ。', `さきに ${x} × ${y} を{計算|けいさん}すると${x * y}だよ。`], `${a} × ${x * y} ＝ ${a * x * y}`, { f: [x, a, y] });
};
const DG = [2, 3, 4, 5, 6, 7, 8, 9];
// cl = [たての見出しn, よこの見出しn, 積n*n]。null=空らん
const tableCount = (cl, n, cap = 2) => {
  const P = (r, c) => cl[2 * n + r * n + c]; let found = 0;
  const cols = (c, rs, cs) => { if (found >= cap) return; if (c === n) { found++; return; } for (const v of DG) { if (cs.includes(v) || (cl[n + c] !== null && cl[n + c] !== v) || rs.some((r, i) => P(i, c) !== null && P(i, c) !== r * v)) continue; cols(c + 1, rs, [...cs, v]); } };
  const rows = rs => { const r = rs.length; if (found >= cap) return; if (r === n) return cols(0, rs, []); for (const v of DG) { if (rs.includes(v) || (cl[r] !== null && cl[r] !== v) || range(n).some(c => P(r, c) !== null && (P(r, c) % v || P(r, c) / v < 2 || P(r, c) / v > 9))) continue; rows([...rs, v]); } };
  rows([]); return found;
};
const mulTable = (R, lv) => until(() => {
  const n = lv === 3 ? 4 : 3, rs = R.shuffle(DG).slice(0, n), cs = R.shuffle(DG).slice(0, n), full = [...rs, ...cs, ...rs.flatMap(r => cs.map(c => r * c))], max = [8, 10, 17][lv - 1];
  const clue = hide(R, full, c => tableCount(c, n), max), ans = full.filter((_, i) => clue[i] === null); if (ans.length < max - (lv === 1 ? 0 : 1)) return null;
  const pairs = v => DG.filter(a => v % a === 0 && v / a >= a && v / a <= 9), pr = clue.slice(2 * n).filter(v => v !== null).sort((a, b) => pairs(a).length - pairs(b).length); if (!pr.length) return null;
  const u = n === 4 ? 62 : 70; let b = 0;
  const at = i => i < n ? [0, i + 1] : i < 2 * n ? [i - n + 1, 0] : [(i - 2 * n) % n + 1, Math.floor((i - 2 * n) / n) + 1];
  const cells = full.map((_, i) => { const [x, y] = at(i); return { s: 'box', x: x * u + (x ? 8 : 0), y: y * u + (y ? 8 : 0), w: u - 4, h: u - 4, ...(clue[i] === null ? { b: b++, d: i < 2 * n ? 1 : 2 } : { v: String(clue[i]) }) }; });
  cells.push({ s: 'txt', x: 0, y: 0, w: u - 4, h: u - 4, v: '×' });
  return { q: '{左|ひだり}の{数|かず}と{上|うえ}の{数|かず}をかけると、{表|ひょう}の{中|なか}の{数|かず}になるよ。{左|ひだり}と{上|うえ}には2から9が{入|はい}る。おなじ{列|れつ}におなじ{数|かず}は{入|はい}らないよ。', kind: 'cells', board: fit(cells), ans: ans.map(String),
    hints: ['{表|ひょう}の{中|なか}の{数|かず}が「なにかけるなに」かを{考|かんが}えよう。おなじ{列|れつ}の{数|かず}をくらべてもいいよ。', `${pr[0]}になるかけ{算|ざん}は ${pairs(pr[0]).map(a => `${a}×${pr[0] / a}`).join('、')}（はんたいもある）。`], sol: `{左|ひだり}は ${rs.join('、')}。{上|うえ}は ${cs.join('、')}`, data: { clue, n } };
});
const mulPair = (R, lv) => {
  if (lv === 3) {
    const [a, b, c] = R.shuffle(DG).slice(0, 3);
    return num(`<b>あ × い ＝ ${a * b}<br>い × う ＝ ${b * c}<br>あ × う ＝ ${a * c}</b><br>あ、い、うはいくつ？`, [['あ ＝', B(0, 1), ' い ＝', B(1, 1)], ['う ＝', B(2, 1)]], [a, b, c], ['「い」は1つ{目|め}と2つ{目|め}の{式|しき}の{両方|りょうほう}に{出|で}てくる。どちらもわりきれる{数|かず}だよ。', `あ × い ＝ ${a * b} になるのは ${DG.filter(x => a * b % x === 0 && a * b / x < 10 && a * b / x > 1).map(x => `${x}×${a * b / x}`).join('、')}。じゅんにためそう。`], `あ${a}、い${b}、う${c}`, { eq: (x, y, z) => x * y === a * b && y * z === b * c && x * z === a * c, n: 3 });
  }
  const a = R.int(2, lv === 1 ? 7 : 11), b = R.int(a + 1, lv === 1 ? 9 : 15), P = a * b, ds = range(P + 1).filter(x => x && P % x === 0 && x <= P / x);
  return num(`2つの{数|かず}がある。かけると <b>${P}</b>、${lv === 1 ? `たすと <b>${a + b}</b>` : `ちがいは <b>${b - a}</b>`}。2つの{数|かず}は？`, [['ちいさいほう', B(0, 2)], ['おおきいほう', B(1, 2)]], [a, b], [`かけて${P}になる{組|く}み{合|あ}わせを、ぜんぶ{書|か}き{出|だ}そう。`, `${ds.map(x => `${x}×${P / x}`).join('、')}。このうち、${lv === 1 ? `たして${a + b}` : `ちがいが${b - a}`}になるのは？`], `${a} × ${b} ＝ ${P}`, { eq: (x, y) => x < y && x * y === P && (lv === 1 ? x + y === a + b : y - x === b - a), n: 2 });
};

// ---- 14 わり算 ----
const divide = (R, lv) => {
  const a = R.int(3, 9), b = R.int(2, 9), r = R.int(1, a - 1);
  if (lv === 1) {
    const [t, x, h] = R.pick([[[`${a * b} ÷ ${a} ＝`, B(0, 2)], b, `${a} × □ ＝ ${a * b} とおなじ。`], [[B(0, 2), `÷ ${a} ＝ ${b}`], a * b, `${a}こずつ${b}{人|にん}ぶんだから、かけ{算|ざん}でもどせるよ。`], [[`${a * b} ÷`, B(0, 2), `＝ ${b}`], a, `□ × ${b} ＝ ${a * b} とおなじ。`]]);
    return num('□に{入|はい}る{数|かず}は？', t, [x], ['わり{算|ざん}は、かけ{算|ざん}のはんたい。', h], `${a * b} ÷ ${a} ＝ ${b}`, { a: x === a * b ? a : a * b, x, form: [a * b, a, b] });
  }
  const N = a * b + r;
  if (lv === 2) return num('わり{算|ざん}をして、あまりももとめよう。', [`${N} ÷ ${a} ＝`, B(0, 2), 'あまり', B(1, 1)], [b, r], [`${a}のだんで、${N}をこえないいちばん{大|おお}きい{数|かず}は？ あまりは${a}より{小|ちい}さくなるよ。`, `${a} × ${b > 2 ? b - 1 : 1} ＝ ${a * (b > 2 ? b - 1 : 1)}。まだ${a}がとれるかな？`], `${a} × ${b} ＋ ${r} ＝ ${N}`, { N, a });
  if (R.int(0, 1)) return num('□に{入|はい}る{数|かず}は？', [B(0, 2), `÷ ${a} ＝ ${b} あまり ${r}`], [N], ['「わる{数|かず} × こたえ ＋ あまり」で、もとの{数|かず}にもどるよ。', `まず ${a} × ${b} を{計算|けいさん}しよう。`], `${a} × ${b} ＋ ${r} ＝ ${N}`, { back: [a, b, r] });
  const k = R.int(3, 9), q = R.int(11, Math.floor(99 / 3)), M = k * q + R.int(0, k - 1);
  return num('{十|じゅう}のまとまりから{先|さき}にわけよう。あまりがないときは0を{書|か}いてね。', [`${M} ÷ ${k} ＝`, B(0, 2), 'あまり', B(1, 1)], [q, M - k * q], [`さきに${k} × 10 ＝ ${k * 10}をとろう。`, `${M} − ${k * 10} ＝ ${M - k * 10}。これを${k}でわって、10とあわせるよ。`], `${k} × ${q} ＋ ${M - k * q} ＝ ${M}`, { N: M, a: k });
};
const remain = (R, lv) => until(() => {
  const say = (m, r) => r ? `${m}でわると${r}あまる` : `${m}でわりきれる`;
  let ms, lo, hi;
  if (lv === 1) { ms = [R.int(4, 9)]; lo = R.int(1, 7) * 10; hi = lo + R.int(5, 9); }
  else if (lv === 2) { ms = R.pick([[3, 5], [4, 5], [3, 7], [5, 6], [3, 8], [4, 7], [5, 7]]); lo = R.int(0, 3) * 10 + 1; hi = lo + R.pick([19, 24, 29]); }
  else { ms = R.pick([[3, 4, 5], [2, 5, 7], [3, 5, 7], [4, 5, 7], [3, 4, 7]]); lo = R.pick([1, 10, 30]); hi = R.pick([60, 80, 99]); }
  const n = R.int(lo, hi), rs = lv === 1 ? [R.int(0, 1) ? 0 : n % ms[0]] : ms.map(m => n % m), l = range(hi + 1).filter(x => x >= lo), ok = k => l.filter(x => ms.slice(0, k).every((m, i) => x % m === rs[i])), f = ok(ms.length);
  if (f.length !== 1 || (lv > 1 && ok(ms.length - 1).length < 2)) return null;
  const last = ms.length - 1, s = l.filter(x => x % ms[last] === rs[last]);
  return num(`${lo}から${hi}までの{数|かず}で、つぎにあてはまるのは？<br>・${ms.map((m, i) => say(m, rs[i])).join('<br>・')}`, [B(0, 2)], [f[0]], [`${ms[last]}のだん${rs[last] ? `に${rs[last]}をたした{数|かず}` : ''}を{書|か}き{出|だ}そう。`, lv === 1 ? `${ms[0]}のだんは ${range(3).map(i => ms[0] * (Math.floor(lo / ms[0]) - 1 + i)).filter(x => x > 0).join('、')}… とつづくよ。` : `${s.slice(0, 5).join('、')}${s.length > 5 ? '…' : ''}。ここから、ほかのじょうけんで{消|け}していこう。`], `あてはまるのは${f[0]}だけ`, { ms, rs, lo, hi });
});
const OPS = ['+', '−', '×', '÷'];
const evalOps = (a, o) => { const t = [a[0]], s = []; o.forEach((p, i) => { const x = a[i + 1]; if (p === '×') t.push(t.pop() * x); else if (p === '÷') t.push(t.pop() / x); else { s.push(p); t.push(x); } }); return t.slice(1).reduce((v, x, i) => s[i] === '+' ? v + x : v - x, t[0]); };
const opsList = k => k ? opsList(k - 1).flatMap(l => OPS.map(o => [...l, o])) : [[]];
const ops4 = (R, lv) => until(() => {
  const mk = k => until(() => {
    const o = range(k).map(() => R.pick(OPS)), a = [R.int(2, 9)]; let cur = a[0];
    if (k > 1 && !o.some(x => x === '×' || x === '÷')) return null;
    for (const p of o) { const x = R.int(2, 9); a.push(x); if (p === '÷') { if (cur % x) return null; cur /= x; } else cur = p === '×' ? cur * x : x; }
    if (k === 1 || R.int(0, 1)) { const i = o.indexOf('÷'); if (i === 0) a[0] = a[1] * R.int(2, 9); else if (k === 1) a[0] = o[0] === '×' ? a[0] : R.int(6, 30); }
    const T = evalOps(a, o); if (!Number.isInteger(T) || T < 1 || T > 120) return null;
    return opsList(k).filter(x => Math.abs(evalOps(a, x) - T) < 1e-9).length === 1 && { a, o, T };
  });
  const es = lv === 1 ? [mk(1), mk(1), mk(1)] : [mk(lv)], ans = es.flatMap(e => e.o); let b = 0;
  if (lv === 1 && new Set(ans).size < 3) return null;
  const rows = es.map(e => [...e.a.flatMap((x, i) => i ? [B(b++, 1), String(x)] : [String(x)]), `＝ ${e.T}`]), e = es[0], nm = { '+': 'たし{算|ざん}', '−': 'ひき{算|ざん}', '×': 'かけ{算|ざん}', '÷': 'わり{算|ざん}' };
  const md = ans.findIndex(x => x === '×' || x === '÷');
  return { ...num(`□に ＋ − × ÷ を{入|い}れて、{正|ただ}しい{式|しき}にしよう。${lv > 1 ? '× と ÷ は、＋ と − よりさきに{計算|けいさん}するよ。' : ''}`, rows, ans, [lv === 1 ? 'こたえがもとの{数|かず}より{大|おお}きければ ＋ か ×、{小|ちい}さければ − か ÷。' : 'こたえの{大|おお}きさを{見|み}て、× か ÷ の{場所|ばしょ}からためそう。', lv === 1 ? `いちばん{上|うえ}は${nm[ans[0]]}だよ。` : `${md + 1}ばん{目|め}の□は${nm[ans[md]]}だよ。`], es.map(x => x.a.map((v, i) => i ? `${x.o[i - 1]} ${v}` : v).join(' ') + ` ＝ ${x.T}`).join('<br>'), { es: es.map(x => ({ a: x.a, T: x.T })) }), pad: OPS };
});

// ---- 文章題 ----
// 型は [問題文, 単位, 答え, ヒント1, ヒント2, 解説, 答えxの検算] を返す。検算は話のとおりに計算して確かめる。
const story = lists => (R, lv) => {
  const l = lists[lv - 1], tpl = R.int(0, l.length - 1), [q, unit, ans, h1, h2, sol, eq] = until(() => l[tpl](R));
  return num(q, [B(0, 4), unit], [ans], [h1, h2], sol, { eq, tpl, of: l.length });
};
const NIN = '{人|にん}', DRAW = '{図|ず}や{線|せん}をかいて{考|かんが}えよう。';
const guess = story([[
  R => { const b = R.int(6, 30), d = R.int(2, 12), [p, q] = R.shuffle(['リス', 'キツネ', 'タヌキ', 'ウサギ', 'ヤマネ']), t = 2 * b + d; return [`${p}は${q}より${d}こ{多|おお}く、どんぐりをひろった。2ひきあわせて${t}こ。${q}は{何|なん}こひろった？`, 'こ', b, '{数|かず}を1つきめて、ためしてみよう。{合計|ごうけい}が{大|おお}きすぎたらへらす。', `${p}が{多|おお}くひろった${d}こをのけると、2ひきはおなじ{数|かず}。のこりは${2 * b}こ。`, `${q}${b}こ、${p}${b + d}こ。あわせて${t}こ`, x => x + (x + d) === t]; },
  R => { const m = R.int(5, 40); return [`つづいた3つの{数|かず}（たとえば 4、5、6）をたすと${3 * m}になった。まん{中|なか}の{数|かず}は？`, '', m, 'てきとうな3つでためして、{合計|ごうけい}をくらべよう。', 'いちばん{大|おお}きい{数|かず}から1を、いちばん{小|ちい}さい{数|かず}にうつすと、3つともまん{中|なか}の{数|かず}になるよ。', `${m - 1} ＋ ${m} ＋ ${m + 1} ＝ ${3 * m}`, x => (x - 1) + x + (x + 1) === 3 * m]; },
  R => { const a = R.int(4, 30), d = R.int(2, 15), s = 2 * a + d; return [`2つの{数|かず}がある。たすと${s}、ちがいは${d}。{大|おお}きいほうの{数|かず}は？`, '', a + d, 'たして' + s + 'になる2つをえらんで、ちがいをしらべよう。', `もし2つとも{大|おお}きいほうの{数|かず}だったら、{合計|ごうけい}は${s + d}だよ。`, `${a + d} と ${a}`, x => x + (x - d) === s]; },
  R => { const y = R.int(4, 12), d = R.int(2, 7); return [`あには、おとうとより${d}さい{年上|としうえ}。2${NIN}の{年|とし}をあわせると${2 * y + d}さい。おとうとは{何|なん}さい？`, 'さい', y, 'おとうとの{年|とし}をきめて、ためしてみよう。', `あにの${d}さいぶんをのけると、2${NIN}はおなじ{年|とし}。あわせて${2 * y}さい。`, `おとうと${y}さい、あに${y + d}さい`, x => x + x + d === 2 * y + d]; },
], [
  R => { const k = R.int(2, 4), b = R.int(5, 25), t = (k + 1) * b; return [`{大|おお}きいかごのまつぼっくりは、{小|ちい}さいかごの${k}ばい。あわせて${t}こ。{小|ちい}さいかごには{何|なん}こある？`, 'こ', b, '「{小|ちい}さいかごが10こだったら？」とためしてみよう。', `{小|ちい}さいかご${k + 1}つぶんで、${t}こになるよ。`, `{小|ちい}さいかご${b}こ、{大|おお}きいかご${k * b}こ`, x => x + k * x === t]; },
  R => { const b = R.int(5, 30), c = R.int(1, 12), t = 3 * b + c; return [`{赤|あか}い{花|はな}は、{白|しろ}い{花|はな}の2ばいより${c}{本|ほん}{多|おお}い。あわせて${t}{本|ほん}。{白|しろ}い{花|はな}は{何本|なんぼん}？`, '本', b, '{白|しろ}い{花|はな}の{数|かず}をきめて、{赤|あか}い{花|はな}を{計算|けいさん}してみよう。', `{多|おお}い${c}{本|ほん}をのけると、{白|しろ}い{花|はな}3つぶんで${3 * b}{本|ほん}。`, `{白|しろ}${b}{本|ほん}、{赤|あか}${2 * b + c}{本|ほん}`, x => x + 2 * x + c === t]; },
  R => { const n = R.int(5, 15), h = R.int(1, n - 1), t = 50 * (n - h) + 100 * h; return [`50{円玉|えんだま}と100{円玉|えんだま}が、あわせて${n}まいで${t}{円|えん}。100{円玉|えんだま}は{何|なん}まい？`, 'まい', h, `もし${n}まいとも50{円玉|えんだま}だったら、{何円|なんえん}になる？`, `ぜんぶ50{円玉|えんだま}なら${50 * n}{円|えん}。1まい100{円玉|えんだま}にかえると50{円|えん}ふえるよ。`, `100{円玉|えんだま}${h}まい、50{円玉|えんだま}${n - h}まい`, x => x <= n && 100 * x + 50 * (n - x) === t]; },
  R => { const a = R.int(8, 30), d = R.int(2, 9), e = R.int(2, 9), t = 3 * a + 2 * d + e; return [`いす{取|と}りの{組|くみ}わけ。{白組|しろぐみ}は{青組|あおぐみ}より${d}${NIN}{多|おお}く、{赤組|あかぐみ}は{白組|しろぐみ}より${e}${NIN}{多|おお}い。3つの{組|くみ}で${t}${NIN}。{青組|あおぐみ}は{何人|なんにん}？`, '人', a, '{青組|あおぐみ}の{人数|にんずう}をきめて、ためしてみよう。', `{赤組|あかぐみ}は{青組|あおぐみ}より${d + e}${NIN}{多|おお}い。{多|おお}いぶんを{全部|ぜんぶ}のけると${3 * a}${NIN}。`, `{青|あお}${a}、{白|しろ}${a + d}、{赤|あか}${a + d + e}`, x => x + (x + d) + (x + d + e) === t]; },
], [
  R => { const c = R.int(3, 12), s = R.int(2, 12), n = c + s, L = 6 * c + 8 * s; return [`カブトムシの{足|あし}は6{本|ぽん}、クモの{足|あし}は8{本|ほん}。あわせて${n}ひきいて、{足|あし}はぜんぶで${L}{本|ほん}。クモは{何|なん}びき？`, 'ひき', s, `ぜんぶカブトムシだったら、{足|あし}は{何本|なんぼん}？`, `ぜんぶカブトムシなら${6 * n}{本|ほん}。${L}{本|ほん}には${L - 6 * n}{本|ほん}たりない。1ぴきクモにかえると2{本|ほん}ふえるよ。`, `クモ${s}ひき、カブトムシ${c}ひき`, x => x <= n && 6 * (n - x) + 8 * x === L]; },
  R => { const n = R.int(6, 20), t = R.int(2, n - 2), w = 2 * n + t; return [`{自転車|じてんしゃ}（タイヤ2つ）と{三輪車|さんりんしゃ}（タイヤ3つ）が、あわせて${n}{台|だい}。タイヤはぜんぶで${w}こ。{三輪車|さんりんしゃ}は{何台|なんだい}？`, 'だい', t, 'ぜんぶ{自転車|じてんしゃ}だったら、タイヤはいくつ？', `ぜんぶ{自転車|じてんしゃ}なら${2 * n}こ。1{台|だい}かえるとタイヤが1つふえるよ。`, `{三輪車|さんりんしゃ}${t}{台|だい}、{自転車|じてんしゃ}${n - t}{台|だい}`, x => x <= n && 2 * (n - x) + 3 * x === w]; },
  R => { const n = R.pick([10, 12, 15, 20]), m = R.int(1, Math.floor(n * .6)), s = 5 * (n - m) - 2 * m; return [`クイズは${n}もん。{正|せい}かいすると5{点|てん}もらえ、まちがえると2{点|てん}ひかれる。ぜんぶこたえて${s}{点|てん}だった。{何|なん}もんまちがえた？`, 'もん', m, `ぜんぶ{正|せい}かいなら${5 * n}{点|てん}。`, `1もんまちがえると、もらえるはずの5{点|てん}がなくなり、2{点|てん}ひかれる。あわせて7{点|てん}へるよ。`, `5{点|てん}が${n - m}もん、−2{点|てん}が${m}もん`, x => x <= n && 5 * (n - x) - 2 * x === s]; },
  R => { const n = R.int(5, 16), c = R.int(1, n - 1), [p, q] = R.pick([[30, 50], [40, 70], [20, 50], [60, 80]]), t = p * (n - c) + q * c; return [`1こ${p}{円|えん}のあめと、1こ${q}{円|えん}のチョコを、あわせて${n}こ{買|か}って${t}{円|えん}だった。チョコは{何|なん}こ？`, 'こ', c, 'ぜんぶあめだったら{何円|なんえん}？', `ぜんぶあめなら${p * n}{円|えん}。1こチョコにかえると${q - p}{円|えん}ふえるよ。`, `チョコ${c}こ、あめ${n - c}こ`, x => x <= n && p * (n - x) + q * x === t]; },
]]);
const storyAdd = story([[
  R => { const a = R.int(8, 30), b = R.int(15, 60); return [`どんぐりをひろった。リスに${a}こあげたら、${b}このこった。はじめに{何|なん}こあった？`, 'こ', a + b, 'あげるまえは、のこりより{多|おお}い？ {少|すく}ない？', `のこった${b}こに、あげた${a}こをもどそう。`, `${b} ＋ ${a} ＝ ${a + b}`, x => x - a === b]; },
  R => { const a = R.int(30, 80), d = R.int(6, 25); return [`{赤|あか}い{葉|は}は${a}まい。{黄色|きいろ}い{葉|は}は、{赤|あか}い{葉|は}より${d}まい{少|すく}ない。{黄色|きいろ}い{葉|は}は{何|なん}まい？`, 'まい', a - d, '{多|おお}いのはどちらの{葉|は}？', `${a}まいから、{少|すく}ないぶんの${d}まいをひこう。`, `${a} − ${d} ＝ ${a - d}`, x => x + d === a]; },
  R => { const a = R.int(25, 70), d = R.int(4, 19); return [`きょうは{本|ほん}を${a}ページ{読|よ}んだ。これは、きのうより${d}ページ{多|おお}い。きのうは{何|なん}ページ{読|よ}んだ？`, 'ページ', a - d, '「{多|おお}い」ということばだけで、たし{算|ざん}にきめないこと。{多|おお}いのはきょう？ きのう？', `きのうは、きょうより${d}ページ{少|すく}ないよ。`, `${a} − ${d} ＝ ${a - d}`, x => x + d === a]; },
  R => { const a = R.int(20, 45), b = R.int(5, 18), c = R.int(3, 20); return [`バスに${a}${NIN}のっていた。つぎのバスていで${b}${NIN}おりて、${c}${NIN}のってきた。いま{何人|なんにん}のっている？`, '人', a - b + c, 'おきたことを、じゅんばんに{式|しき}にしよう。', `おりたあとは ${a} − ${b} ＝ ${a - b}${NIN}。`, `${a - b} ＋ ${c} ＝ ${a - b + c}`, x => x - c + b === a]; },
  R => { const a = R.int(10, 35), b = R.int(10, 35), c = R.int(8, 30); return [`{赤|あか}、{白|しろ}、{青|あお}のビー{玉|だま}が、あわせて${a + b + c}こ。{赤|あか}は${a}こ、{白|しろ}は${b}こ。{青|あお}は{何|なん}こ？`, 'こ', c, 'ぜんぶから、{赤|あか}と{白|しろ}をのけよう。', `{赤|あか}と{白|しろ}で${a + b}こ。`, `${a + b + c} − ${a + b} ＝ ${c}`, x => a + b + x === a + b + c]; },
  R => { const g = R.int(5, 9) * 10, a = R.int(2, 3) * 10 + 5, b = R.int(1, g / 10 - a / 10 | 0) * 5, r = g - a - b; if (r < 5) return null; return [`プールで${g}m{泳|およ}ぐのがもくひょう。はじめに${a}m、{休|やす}んでから${b}m{泳|およ}いだ。あと{何|なん}mでもくひょうにとどく？`, 'm', r, 'もう{泳|およ}いだ{長|なが}さをさきにたそう。', `{泳|およ}いだのは ${a} ＋ ${b} ＝ ${a + b}m。`, `${g} − ${a + b} ＝ ${r}`, x => a + b + x === g]; },
], [
  R => { const m = R.pick([500, 1000]), a = R.int(12, 30) * 10, b = R.int(8, 19) * 10; return [`${m}{円|えん}もって、${a}{円|えん}のふでと${b}{円|えん}のすみを{買|か}った。のこりは{何円|なんえん}？`, '円', m - a - b, '{買|か}ったものをさきにまとめよう。', `あわせて ${a} ＋ ${b} ＝ ${a + b}{円|えん}。`, `${m} − ${a + b} ＝ ${m - a - b}`, x => x + a + b === m]; },
  R => { const b = R.int(30, 90), d = R.int(11, 40), e = R.int(5, 30); return [`ハルは{石|いし}を${b}こあつめた。アキはハルより${d}こ{多|おお}く、ナツはアキより${e}こ{少|すく}ない。ナツは{何|なん}こ？`, 'こ', b + d - e, 'ハル→アキ→ナツのじゅんにもとめよう。', `アキは ${b} ＋ ${d} ＝ ${b + d}こ。`, `${b + d} − ${e} ＝ ${b + d - e}`, x => x + e - d === b]; },
  R => { const a = R.int(25, 90), d = R.int(5, 35); return [`{赤組|あかぐみ}の{玉入|たまい}れは${a}こ。{白組|しろぐみ}は{赤組|あかぐみ}より${d}こ{多|おお}く{入|い}れた。あわせて{何|なん}こ{入|はい}った？`, 'こ', 2 * a + d, 'もとめるのは{白組|しろぐみ}の{数|かず}ではなく「あわせた{数|かず}」だよ。', `{白組|しろぐみ}は ${a} ＋ ${d} ＝ ${a + d}こ。`, `${a} ＋ ${a + d} ＝ ${2 * a + d}`, x => x - a === a + d]; },
  R => { const a = R.int(25, 60), d = R.int(5, 20), r = R.int(20, 90), t = 2 * a + d + r; return [`${t}ページの{本|ほん}がある。きのうは${a}ページ{読|よ}み、きょうはきのうより${d}ページ{多|おお}く{読|よ}んだ。のこりは{何|なん}ページ？`, 'ページ', r, 'まず、きょう{読|よ}んだページ{数|すう}をもとめよう。', `きょうは${a + d}ページ。2{日|か}で${2 * a + d}ページ。`, `${t} − ${2 * a + d} ＝ ${r}`, x => x + a + (a + d) === t]; },
  R => { const s = R.int(40, 150), a = R.int(12, 35), b = R.int(12, 45), c = s - a + b; return [`{池|いけ}にカモがいた。${a}わ{飛|と}んでいき、そのあと${b}わ{来|き}たので、${c}わになった。はじめは{何|なん}わいた？`, 'わ', s, 'さいごから、じゅんばんにもどしてみよう。', `${b}わ{来|く}るまえは ${c} − ${b} ＝ ${c - b}わ。`, `${c - b} ＋ ${a} ＝ ${s}`, x => x - a + b === c]; },
  R => { const b = R.int(20, 50), g = R.int(3, 12), d = R.int(3, 20), a = b + 2 * g + d; return [`あにはカードを${a}まい、おとうとは${b}まいもっている。あにがおとうとに${g}まいあげた。まだあには{何|なん}まい{多|おお}い？`, 'まい', d, 'あげたあとの、2{人|にん}の{数|かず}をそれぞれもとめよう。', `あには${a - g}まい、おとうとは${b + g}まい。`, `${a - g} − ${b + g} ＝ ${d}`, x => (b + g) + x === a - g]; },
], [
  R => { const b = R.int(15, 60), g = R.int(4, 25), a = b + 2 * g; return [`あねはシールを${a}まい、いもうとは${b}まいもっている。あねがいもうとに{何|なん}まいあげると、2${NIN}はおなじ{数|かず}になる？`, 'まい', g, 'ちがいのぶんをぜんぶあげると、こんどはいもうとが{多|おお}くなってしまうよ。', `ちがいは${a - b}まい。1まいあげると、ちがいは2まいちぢまる。`, `どちらも${a - g}まいになる`, x => a - x === b + x]; },
  R => { const r = R.int(8, 40), w = R.int(8, 40), b = R.int(8, 40); return [`{赤|あか}と{白|しろ}の{花|はな}をあわせると${r + w}{本|ほん}、{白|しろ}と{青|あお}をあわせると${w + b}{本|ほん}。3{色|しょく}ぜんぶで${r + w + b}{本|ほん}。{白|しろ}は{何本|なんぼん}？`, '本', w, `${r + w} ＋ ${w + b} には、{白|しろ}が2{回|かい}{入|はい}っているよ。`, `2つをたすと${r + 2 * w + b}。ぜんぶの${r + w + b}とくらべよう。`, `${r + 2 * w + b} − ${r + w + b} ＝ ${w}`, x => (r + w - x) + x + (w + b - x) === r + w + b]; },
  R => { const o = R.int(3, 10), a = R.int(4, 14), c = R.int(4, 14), z = R.int(1, 8), n = a + c + o + z; return [`${n}${NIN}のクラス。{犬|いぬ}がすきな{人|ひと}は${a + o}${NIN}、ねこがすきな{人|ひと}は${c + o}${NIN}、{両方|りょうほう}すきな{人|ひと}は${o}${NIN}。どちらもすきでない{人|ひと}は{何人|なんにん}？`, '人', z, `{両方|りょうほう}すきな{人|ひと}は、{犬|いぬ}とねこの{両方|りょうほう}でかぞえられているよ。${DRAW}`, `どちらかがすきな{人|ひと}は ${a + o} ＋ ${c + o} − ${o} ＝ ${a + c + o}${NIN}。`, `${n} − ${a + c + o} ＝ ${z}`, x => (a + o) + (c + o) - o + x === n]; },
  R => { const a = R.int(3, 9) * 10 + 5, k = R.int(3, 4), d = R.int(2, 9), t = k * a - (k - 1) * d; return [`{長|なが}さ${a}cmのテープ${k}{本|ほん}を、つなぎ{目|め}を${d}cmずつかさねて、1{本|ぽん}にした。ぜんたいの{長|なが}さは{何|なん}cm？`, 'cm', t, `つなぎ{目|め}は${k}つではないよ。${DRAW}`, `つなぎ{目|め}は${k - 1}つ。かさなって{短|みじか}くなるのは、あわせて${(k - 1) * d}cm。`, `${k * a} − ${(k - 1) * d} ＝ ${t}`, x => x + (k - 1) * d === Array(k).fill(a).reduce((p, q) => p + q)]; },
  R => { const m = R.int(30, 42), c = R.int(5, 12), y = R.int(3, 15), t = m + c + 2 * y; return [`おかあさんは${m}さい、{子|こ}どもは${c}さい。2${NIN}の{年|とし}をあわせて${t}さいになるのは、{何年|なんねん}あと？`, '年', y, '1{年|ねん}たつと、2{人|にん}あわせて{何|なん}さいふえる？', `いまはあわせて${m + c}さい。あと${t - m - c}さい。1{年|ねん}で2さいふえるよ。`, `${m + y}さいと${c + y}さい`, x => (m + x) + (c + x) === t]; },
  R => { const u = R.int(4, 9), dn = R.int(1, u - 2), n = R.int(4, 9), h = (n - 1) * (u - dn) + u; return [`カタツムリが${h}mの{木|き}をのぼる。ひるに${u}mのぼり、よるに${dn}mずりおちる。てっぺんにつくのは{何日目|なんにちめ}？`, '日目', n, 'さいごの{日|ひ}は、てっぺんについたらもうずりおちないよ。', `1{日|にち}で${u - dn}mずつすすむ。さいごの{日|ひ}の${u}mをのけた${h - u}mまでは{何日|なんにち}かかる？`, `${n - 1}{日|にち}で${h - u}m。つぎの{日|ひ}に${u}mのぼってとうちゃく`, x => { let p = 0, d = 0; while (p < h) { d++; p += u; if (p >= h) break; p -= dn; } return d === x; }]; },
]]);
const storyMul = story([[
  R => { const a = R.int(2, 9), b = R.int(3, 9); return [`{長|なが}いすが${a}こある。1こに${b}${NIN}ずつすわると、ぜんぶで{何人|なんにん}すわれる？`, '人', a * b, '「1つぶん」が「いくつぶん」あるかな？', `${b}${NIN}が${a}こぶんだよ。`, `${b} × ${a} ＝ ${a * b}`, x => x / a === b]; },
  R => { const k = R.int(2, 9), b = R.int(2, 9); return [`クリが${k * b}こある。${k}ひきのリスでおなじ{数|かず}ずつわけると、1ぴきぶんは{何|なん}こ？`, 'こ', b, 'おなじ{数|かず}ずつわけるときは、わり{算|ざん}。', `${k}ひき × □こ ＝ ${k * b}こ になる□をさがそう。`, `${k * b} ÷ ${k} ＝ ${b}`, x => x * k === k * b]; },
  R => { const k = R.int(2, 9), b = R.int(2, 9); return [`たねが${k * b}つぶある。1つのはちに${b}つぶずつまくと、はちは{何|なん}こいる？`, 'こ', k, `${k * b}の{中|なか}に、${b}がいくつあるかな？`, `${b}のだんで、${k * b}になるのは？`, `${k * b} ÷ ${b} ＝ ${k}`, x => x * b === k * b]; },
  R => { const a = R.int(2, 9), k = R.int(2, 9); return [`{小|ちい}さい{木|き}の{高|たか}さは${a}m。{大|おお}きい{木|き}は、その${k}ばいの{高|たか}さ。{大|おお}きい{木|き}は{何|なん}m？`, 'm', a * k, `${k}ばいは、おなじ{長|なが}さが${k}こぶん。`, `${a}mが${k}こぶんだよ。`, `${a} × ${k} ＝ ${a * k}`, x => x / k === a]; },
  R => { const a = R.int(2, 9), k = R.int(2, 9); return [`おとうさんが{釣|つ}った{魚|さかな}は${a * k}ひき。これは、{子|こ}どもが{釣|つ}った{数|かず}の${k}ばい。{子|こ}どもは{何|なん}びき{釣|つ}った？`, 'ひき', a, '{多|おお}いのはどっち？ 「ばい」でも、いつもかけ{算|ざん}とはかぎらないよ。', `□ × ${k} ＝ ${a * k} の□をもとめよう。`, `${a * k} ÷ ${k} ＝ ${a}`, x => x * k === a * k]; },
  R => { const a = R.int(3, 8), b = R.int(3, 9), c = R.int(1, b - 1); return [`{子|こ}どもが1{列|れつ}に${b}${NIN}ずつ、${a}{列|れつ}ならんでいる。うしろにあと${c}${NIN}いる。ぜんぶで{何人|なんにん}？`, '人', a * b + c, 'ならんでいる{人|ひと}を、かけ{算|ざん}でもとめよう。', `${b} × ${a} ＝ ${a * b}${NIN}。あと${c}${NIN}をわすれずに。`, `${a * b} ＋ ${c} ＝ ${a * b + c}`, x => x - c === a * b]; },
], [
  R => { const b = R.int(3, 9), q = R.int(3, 9), r = R.int(1, b - 1), n = b * q + r; return [`{花|はな}が${n}{本|ほん}ある。${b}{本|ほん}ずつの{花|はな}たばを、できるだけたくさんつくる。{花|はな}は{何本|なんぼん}あまる？`, '本', r, 'きかれているのは、{花|はな}たばの{数|かず}ではなく「あまり」だよ。', `${b} × ${q} ＝ ${b * q}{本|ほん}をつかうよ。`, `${n} ÷ ${b} ＝ ${q} あまり ${r}`, x => x < b && (n - x) % b === 0]; },
  R => { const b = R.int(3, 8), q = R.int(3, 9), r = R.int(1, b - 1), n = b * q + r; return [`${n}${NIN}がボートにのる。1そうに${b}${NIN}までのれる。ぜんいんがのるには、ボートは{何|なん}そういる？`, 'そう', q + 1, 'あまった{人|ひと}も、ボートにのせるよ。', `${n} ÷ ${b} ＝ ${q} あまり ${r}。のこりの${r}${NIN}はどうする？`, `${q}そうではのれない。もう1そうで${q + 1}そう`, x => x * b >= n && (x - 1) * b < n]; },
  R => { const a = R.int(3, 9), b = R.int(2, 9), c = R.int(3, 9), d = R.int(2, 9); return [`{赤|あか}い{箱|はこ}にはボールが${a}こずつ、{青|あお}い{箱|はこ}には${c}こずつ{入|はい}っている。{赤|あか}い{箱|はこ}が${b}こ、{青|あお}い{箱|はこ}が${d}こあると、ボールはぜんぶで{何|なん}こ？`, 'こ', a * b + c * d, '{赤|あか}い{箱|はこ}と{青|あお}い{箱|はこ}をべつべつにもとめよう。', `{赤|あか}い{箱|はこ}のボールは ${a} × ${b} ＝ ${a * b}こ。`, `${a * b} ＋ ${c * d} ＝ ${a * b + c * d}`, x => x - c * d === a * b]; },
  R => { const a = R.int(4, 9), b = R.int(4, 9), c = R.int(3, a * b - 5); return [`1ふくろに${a}まい{入|い}りのクッキーを${b}ふくろ{買|か}って、${c}まい{食|た}べた。のこりは{何|なん}まい？`, 'まい', a * b - c, 'まず、{買|か}ったクッキーの{数|かず}をもとめよう。', `${a} × ${b} ＝ ${a * b}まい{買|か}ったよ。`, `${a * b} − ${c} ＝ ${a * b - c}`, x => x + c === a * b]; },
  R => { const a = R.int(3, 9) * 10, k = R.int(3, 9), m = a * k < 500 ? 500 : 1000; return [`1こ${a}{円|えん}のパンを${k}こ{買|か}って、${m}{円|えん}{出|だ}した。おつりは{何円|なんえん}？`, '円', m - a * k, 'さきに、パンの{代金|だいきん}をもとめよう。', `${a} × ${k} は、10{円玉|えんだま}が ${a / 10} × ${k} ＝ ${a / 10 * k}こぶん。`, `${m} − ${a * k} ＝ ${m - a * k}`, x => x + a * k === m]; },
  R => { const u = R.int(3, 12) * 5, k = R.int(2, 5), m = R.int(6, 9); return [`えんぴつ${k}{本|ほん}で${u * k}{円|えん}。おなじえんぴつを${m}{本|ほん}{買|か}うと{何円|なんえん}？`, '円', u * m, 'まず、1{本|ぽん}のねだんをもとめよう。', `1{本|ぽん}は ${u * k} ÷ ${k} ＝ ${u}{円|えん}。`, `${u} × ${m} ＝ ${u * m}`, x => x * k === u * k * m]; },
], [
  R => { const a = R.int(3, 7), e = R.int(1, 3), n = R.int(4, 12), s = R.int(1, n * e - 1), r = n * e - s, t = a * n + r; return [`{子|こ}どもたちにミカンをくばる。1${NIN}に${a}こずつだと${r}こあまり、${a + e}こずつだと${s}こたりない。{子|こ}どもは{何人|なんにん}？`, '人', n, 'くばる{数|かず}をかえると、ひつようなミカンは{何|なん}こふえた？', `あまり${r}こと、たりない${s}こで、ちがいは${r + s}こ。1${NIN}ぶんのちがいは${e}こだよ。`, `${r + s} ÷ ${e} ＝ ${n}${NIN}（ミカンは${t}こ）`, x => a * x + r === (a + e) * x - s]; },
  R => { const p = R.int(1, 4), q = R.int(2, 4), c = p + q, k = R.int(4, 9), m = R.int(0, c - 1), n = c * k + m; return [`ビーズを「{赤|あか}${p}こ、{白|しろ}${q}こ」のじゅんに、くりかえしならべる。${n}こならべたとき、{赤|あか}は{何|なん}こ？`, 'こ', p * k + Math.min(m, p), `くりかえしの1{組|くみ}は${c}こ。`, `${n} ÷ ${c} ＝ ${k} あまり ${m}。あまりの${m}こにも{赤|あか}があるかな？`, `${p} × ${k} ＋ ${Math.min(m, p)} ＝ ${p * k + Math.min(m, p)}`, x => Array.from({ length: n }, (_, i) => i % c < p).filter(Boolean).length === x]; },
  R => { const x0 = R.int(4, 19), k = R.int(3, 9), b = R.int(3, 30); return [`ある{数|かず}に${k}をかけて、${b}をたすと${x0 * k + b}になった。ある{数|かず}は？`, '', x0, 'さいごからもどろう。たしたらひく、かけたらわる。', `たすまえは ${x0 * k + b} − ${b} ＝ ${x0 * k}。`, `${x0 * k} ÷ ${k} ＝ ${x0}`, x => x * k + b === x0 * k + b]; },
  R => { const [a, b, c] = R.pick([[4, 6, 3], [6, 4, 8], [3, 8, 6], [5, 6, 3], [6, 6, 4], [2, 9, 3], [4, 9, 6], [3, 12, 4], [8, 3, 4], [6, 8, 4], [4, 10, 5], [5, 8, 4], [3, 10, 6], [9, 4, 6], [7, 6, 3], [5, 9, 3]]); return [`${a}${NIN}ですると${b}{日|にち}かかる{草|くさ}とりがある。${c}${NIN}ですると{何日|なんにち}かかる？（みんなおなじはやさではたらく）`, '日', a * b / c, `1${NIN}だけでしたら{何日|なんにち}かかる？`, `1${NIN}なら ${a} × ${b} ＝ ${a * b}{日|にち}。`, `${a * b} ÷ ${c} ＝ ${a * b / c}`, x => x * c === a * b]; },
  R => { const a = R.int(3, 6), b = R.int(3, 6), k = R.int(2, 4), c = R.int(5, a * b * k - 10); return [`{箱|はこ}の{中|なか}に、チョコがたてに${a}こ、よこに${b}こならんでいる。この{箱|はこ}を${k}{箱|はこ}あけて、${c}こ{食|た}べた。のこりは{何|なん}こ？`, 'こ', a * b * k - c, 'まず1{箱|はこ}ぶん、つぎに{全部|ぜんぶ}の{箱|はこ}。', `1{箱|はこ}は ${a} × ${b} ＝ ${a * b}こ。${k}{箱|はこ}で${a * b * k}こ。`, `${a * b * k} − ${c} ＝ ${a * b * k - c}`, x => x + c === a * b * k]; },
  R => { const a = R.int(2, 9), b = R.int(a + 1, 12); if (b % a === 0) return null; let l = b; while (l % a) l += b; return [`ヒマワリには${a}{日|にち}ごと、サボテンには${b}{日|にち}ごとに{水|みず}をやる。きょうは{両方|りょうほう}にやった。つぎに{両方|りょうほう}いっしょになるのは{何日|なんにち}あと？`, '日', l, `${a}とびと${b}とびで、どちらにも{出|で}てくる{数|かず}をさがそう。`, `サボテンは ${b}、${2 * b}、${3 * b}…{日|にち}あと。この{中|なか}で、${a}でわりきれるのは？`, `${l}は${a}でも${b}でもわりきれる、いちばん{小|ちい}さい{数|かず}`, x => { if (!x) return false; for (let d = 1; d <= x; d++) if (d % a === 0 && d % b === 0) return d === x; return false; }]; },
]]);
const storyLine = story([[
  R => { const a = R.int(3, 15), b = R.int(3, 15); return [`{一列|いちれつ}にならんでいる。アオイは、まえから${a}ばん{目|め}、うしろから${b}ばん{目|め}。ぜんぶで{何人|なんにん}？`, '人', a + b - 1, DRAW + 'アオイを2{回|かい}かぞえていないかな？', `${a} ＋ ${b} ＝ ${a + b} には、アオイが2{回|かい}{入|はい}っているよ。`, `${a} ＋ ${b} − 1 ＝ ${a + b - 1}`, x => x - a + 1 === b]; },
  R => { const a = R.int(3, 18), b = R.int(3, 18); return [`{一列|いちれつ}にならんでいる。ソラのまえに${a}${NIN}、うしろに${b}${NIN}いる。ぜんぶで{何人|なんにん}？`, '人', a + b + 1, DRAW + 'ソラじしんもかぞえた？', `まえとうしろで${a + b}${NIN}。それにソラがいるよ。`, `${a} ＋ ${b} ＋ 1 ＝ ${a + b + 1}`, x => x - 1 - a === b]; },
  R => { const n = R.int(12, 35), a = R.int(3, n - 3); return [`${n}${NIN}が{一列|いちれつ}にならんでいる。ヒナタはまえから${a}ばん{目|め}。うしろからは{何|なん}ばん{目|め}？`, 'ばん目', n - a + 1, 'ヒナタのうしろには{何人|なんにん}いる？', `うしろには ${n} − ${a} ＝ ${n - a}${NIN}。ヒナタはそのつぎだよ。`, `${n - a} ＋ 1 ＝ ${n - a + 1}`, x => a + x - 1 === n]; },
  R => { const n = R.int(4, 20); return [`{長|なが}い{丸太|まるた}を、まっすぐ{切|き}って${n}この{丸太|まるた}にわける。{何回|なんかい}{切|き}ればいい？`, 'かい', n - 1, '1{回|かい}{切|き}ると{何|なん}こになる？ 2{回|かい}だと？', '1{回|かい}で2こ、2{回|かい}で3こ。{切|き}る{回数|かいすう}と{数|かず}のちがいは？', `${n} − 1 ＝ ${n - 1}`, x => { let p = 1, c = 0; while (p < n) { p++; c++; } return c === x; }]; },
  R => { const d = R.int(1, 7), k = R.int(3, 4); return [`ある{月|つき}の、さいしょの{土|ど}ようびは${d === 1 ? '{1日|ついたち}' : `${d}{日|にち}`}。${k}かい{目|め}の{土|ど}ようびは{何日|なんにち}？`, '日', d + 7 * (k - 1), 'おなじようびは7{日|か}ごとにくるよ。', `2かい{目|め}は${d + 7}{日|にち}。`, `${Array.from({ length: k }, (_, i) => d + 7 * i).join('、')}`, x => x <= 31 && x % 7 === d % 7 && Math.ceil(x / 7) === k]; },
  R => { const a = R.int(8, 60), n = R.int(6, 30), b = a + n - 1; return [`{本|ほん}の${a}ページから${b}ページまで{読|よ}んだ。{何|なん}ページ{読|よ}んだ？（${a}ページも${b}ページも{読|よ}んだ）`, 'ページ', n, '3ページから5ページまでなら、3・4・5で3ページ。ひき{算|ざん}だけでは1たりないよ。', `${b} − ${a} ＝ ${b - a}。これに1をたそう。`, `${b - a} ＋ 1 ＝ ${n}`, x => { let c = 0; for (let i = a; i <= b; i++) c++; return c === x; }]; },
], [
  R => { const d = R.int(2, 9), k = R.int(4, 9); return [`{長|なが}さ${d * k}mのまっすぐな{道|みち}に、はしからはしまで${d}mごとに{木|き}をうえる。{両|りょう}はしにもうえる。{木|き}は{何本|なんぼん}いる？`, '本', k + 1, `${DRAW}{木|き}の{数|かず}と、あいだの{数|かず}はおなじ？`, `あいだは ${d * k} ÷ ${d} ＝ ${k}こ。{木|き}はそれより1{本|ぽん}{多|おお}いよ。`, `${k} ＋ 1 ＝ ${k + 1}`, x => { let c = 0; for (let p = 0; p <= d * k; p += d) c++; return c === x; }]; },
  R => { const d = R.int(2, 9), k = R.int(4, 12); return [`まわりの{長|なが}さが${d * k}mの{丸|まる}い{池|いけ}がある。まわりに${d}mごとに{旗|はた}を{立|た}てると、{旗|はた}は{何本|なんぼん}いる？`, '本', k, '{丸|まる}くならべるときは、はしがないよ。', `さいしょの{旗|はた}にもどってくるから、{旗|はた}の{数|かず}とあいだの{数|かず}はおなじ。`, `${d * k} ÷ ${d} ＝ ${k}`, x => { let c = 0; for (let p = 0; p < d * k; p += d) c++; return c === x; }]; },
  R => { const n = R.int(4, 10), t = R.int(2, 9); return [`{丸太|まるた}を1{回|かい}{切|き}るのに${t}{分|ふん}かかる。1{本|ぽん}の{丸太|まるた}を${n}こにわけるには{何分|なんぷん}かかる？`, '分', (n - 1) * t, `${n}こにわけるには、{何回|なんかい}{切|き}る？`, `{切|き}るのは${n - 1}{回|かい}だよ。`, `${t} × ${n - 1} ＝ ${(n - 1) * t}`, x => { let c = 0; for (let p = 1; p < n; p++) c += t; return c === x; }]; },
  R => { const n = R.int(3, 9), s = R.int(6, 15); return [`あるビルは、1かいぶんのぼるのに${s}だんの{階段|かいだん}がある。1かいから${n}${n === 3 ? 'がい' : 'かい'}までのぼると、{何|なん}だん？`, 'だん', (n - 1) * s, '1かいから2かいまでで、{何|なん}かいぶんのぼった？', `1かいから${n}${n === 3 ? 'がい' : 'かい'}までは${n - 1}かいぶん。`, `${s} × ${n - 1} ＝ ${(n - 1) * s}`, x => { let c = 0; for (let f = 1; f < n; f++) c += s; return c === x; }]; },
  R => { const a = R.int(3, 9), b = R.int(3, 9), m = R.int(2, 12), n = a + b + m; return [`${n}${NIN}が{一列|いちれつ}にならんでいる。メイはまえから${a}ばん{目|め}、リクはうしろから${b}ばん{目|め}で、メイのほうがまえにいる。2${NIN}のあいだには{何人|なんにん}いる？`, '人', m, DRAW, `メイまでで${a}${NIN}、リクからうしろで${b}${NIN}。`, `${n} − ${a} − ${b} ＝ ${m}`, x => (n - b + 1) - a - 1 === x]; },
  R => { const d = R.int(2, 9), k = R.int(4, 10); return [`2つの{家|いえ}が${d * k}mはなれている。そのあいだに${d}mごとに{木|き}をうえる。{家|いえ}のところにはうえない。{木|き}は{何本|なんぼん}いる？`, '本', k - 1, `${DRAW}{両|りょう}はしは{家|いえ}だよ。`, `あいだは ${d * k} ÷ ${d} ＝ ${k}こ。`, `${k} − 1 ＝ ${k - 1}`, x => { let c = 0; for (let p = d; p < d * k; p += d) c++; return c === x; }]; },
], [
  R => { const n = R.int(4, 9), t = R.int(3, 9), r = R.int(1, 4), a = (n - 1) * t + (n - 2) * r; return [`{丸太|まるた}を1{回|かい}{切|き}るのに${t}{分|ふん}かかり、{切|き}るたびに${r}{分|ぷん}{休|やす}む。さいごに{切|き}ったあとは{休|やす}まない。1{本|ぽん}を${n}こにわけるのに{何分|なんぷん}かかる？`, '分', a, '{切|き}る{回数|かいすう}と{休|やす}む{回数|かいすう}を、べつべつにかぞえよう。', `{切|き}るのは${n - 1}{回|かい}、{休|やす}むのは${n - 2}{回|かい}。`, `${(n - 1) * t} ＋ ${(n - 2) * r} ＝ ${a}`, x => { let c = 0, p = 1; while (p < n) { c += t; p++; if (p < n) c += r; } return c === x; }]; },
  R => { const n = R.int(4, 10); return [`${n}${NIN}が、ほかのぜんいんと1{回|かい}ずつあくしゅする。あくしゅはぜんぶで{何回|なんかい}？`, 'かい', n * (n - 1) / 2, '{人数|にんずう}を3{人|にん}、4{人|にん}とふやして、きまりをさがそう。', `1${NIN}{目|め}は${n - 1}{回|かい}。2${NIN}{目|め}は、1${NIN}{目|め}とのぶんをのけて${n - 2}{回|かい}。`, `${Array.from({ length: n - 1 }, (_, i) => n - 1 - i).join('＋')} ＝ ${n * (n - 1) / 2}`, x => { let c = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) c++; return c === x; }]; },
  R => { const n = R.int(6, 40); return [`フェンシングの{大会|たいかい}に${n}${NIN}が{出|で}る。{負|ま}けたらおわりの{勝|か}ちぬき{戦|せん}で、1{試合|しあい}で1${NIN}が{負|ま}ける。{優勝|ゆうしょう}がきまるまでに、ぜんぶで{何試合|なんしあい}？`, 'しあい', n - 1, '{勝|か}つ{人|ひと}ではなく、{負|ま}ける{人|ひと}をかぞえよう。', `{優勝|ゆうしょう}する1${NIN}のほかは、みんな1{回|かい}ずつ{負|ま}けるよ。`, `${n} − 1 ＝ ${n - 1}`, x => { let p = n, c = 0; while (p > 1) { p--; c++; } return c === x; }]; },
  R => { const n = R.int(6, 20); return [`{石|いし}を、いちばん{上|うえ}のだんに1こ、つぎに2こ、そのつぎに3こ…と、{下|した}へいくほど1こずつふやしてならべる。${n}だんならべるには、ぜんぶで{何|なん}こいる？`, 'こ', n * (n + 1) / 2, 'いちばん{上|うえ}といちばん{下|した}をペアにしてみよう。', `1 ＋ ${n} ＝ ${n + 1}、2 ＋ ${n - 1} ＝ ${n + 1}…。おなじ{数|かず}のペアがいくつできる？`, `1から${n}までたすと${n * (n + 1) / 2}`, x => { let c = 0; for (let i = 1; i <= n; i++) c += i; return c === x; }]; },
  R => { const k = R.int(3, 5), g = R.int(2, 6), m = R.int(k + 1, 12); return [`かねが、おなじ{間|ま}をあけて{鳴|な}る。1{回目|かいめ}から${k}{回目|かいめ}までに${(k - 1) * g}{秒|びょう}かかった。1{回目|かいめ}から${m}{回目|かいめ}までには{何秒|なんびょう}かかる？`, 'びょう', (m - 1) * g, `${k}{回|かい}{鳴|な}るとき、{間|ま}はいくつ？ ${k}つではないよ。`, `{間|ま}は${k - 1}つで${(k - 1) * g}{秒|びょう}。1つの{間|ま}は${g}{秒|びょう}。`, `${g} × ${m - 1} ＝ ${(m - 1) * g}`, x => x * (k - 1) === (k - 1) * g * (m - 1)]; },
  R => { const n = R.int(15, 60); return [`1から${n}までの{数|かず}を、じゅんに{紙|かみ}に{書|か}く。{数字|すうじ}はぜんぶで{何|なん}こ{書|か}く？（12は「1」と「2」で2こ）`, 'こ', 9 + 2 * (n - 9), '1けたの{数|かず}と2けたの{数|かず}にわけよう。', `1けたは9こ。2けたは10から${n}まで${n - 9}こあるよ。`, `9 ＋ 2 × ${n - 9} ＝ ${9 + 2 * (n - 9)}`, x => Array.from({ length: n }, (_, i) => String(i + 1)).join('').length === x]; },
]]);

// ---- 図と分数の部品 ----
const gcd = (a, b) => b ? gcd(b, a % b) : a;
const r1 = v => Math.round(v * 10) / 10;
const poly = (pts, f) => { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x = Math.min(...xs), y = Math.min(...ys); return { s: 'poly', f, pts: pts.map(p => p.map(r1)), x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y }; };
const rect = (x, y, w, h, f) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], f);
const seg = (x1, y1, x2, y2, c = '') => ({ s: 'seg', c, x1: r1(x1), y1: r1(y1), x2: r1(x2), y2: r1(y2), x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1) });
const label = (v, x, y, w = 56) => ({ s: 'txt', v: String(v), x: x - w / 2, y: y - 17, w, h: 34 });
const shift = (cells, dx, dy) => cells.map(c => ({ ...c, x: c.x + dx, y: c.y + dy, ...(c.pts ? { pts: c.pts.map(p => [r1(p[0] + dx), r1(p[1] + dy)]) } : {}), ...(c.s === 'seg' ? { x1: r1(c.x1 + dx), x2: r1(c.x2 + dx), y1: r1(c.y1 + dy), y2: r1(c.y2 + dy) } : {}) }));
// 図の左上を0にそろえ、下に答えのマスを置く
const figure = (cells, toks) => { const x0 = Math.min(...cells.map(c => c.x)), y0 = Math.min(...cells.map(c => c.y)), f = fit(shift(cells, -x0, -y0)), a = fit(line(toks, f.h + 18)), dx = Math.max(0, (f.w - a.w) / 2), ex = Math.max(0, (a.w - f.w) / 2); return fit([...shift(f.cells, ex, 0), ...shift(a.cells, dx, 0)]); };
const fr = (a, b) => `<span class="fr"><i>${a}</i><i>${b}</i></span>`;
// 分数の式。'3/4'=分数、[分子,分母]=マスつきの分数({b,d}か数字)、そのほかは文字
const fline = (toks, x = 0, y = 0) => toks.flatMap(k => {
  if (Array.isArray(k)) {
    const w = Math.max(...k.map(v => typeof v === 'object' ? width(v) : 40)), one = (v, yy) => typeof v === 'object' ? { s: 'box', ...v, x, y: yy, w, h: 46 } : { s: 'txt', v: String(v), x, y: yy, w, h: 46 };
    const o = [one(k[0], y), seg(x - 2, y + 51, x + w + 2, y + 51), one(k[1], y + 56)]; x += w + 10; return o;
  }
  const isF = /^\d+\/\d+$/.test(k), w = isF ? 42 : width(k), o = { s: 'txt', v: k, x, y: y + (isF ? 6 : 25), w, h: isF ? 90 : 52 }; x += w + 8; return [o];
});

// ---- 16 分数 ----
const fracRead = (R, lv) => until(() => {
  let parts = [], k, n;
  if (lv === 1) {
    n = R.int(3, 8); k = R.int(1, n - 1);
    if (R.int(0, 1)) parts = range(n).map(i => [[i * 200 / n, 10], [(i + 1) * 200 / n, 10], [(i + 1) * 200 / n, 100], [i * 200 / n, 100]]);
    else parts = range(n).map(i => [[100, 100], ...range(13).map(j => { const t = (i + j / 12) / n * 2 * Math.PI - Math.PI / 2; return [100 + 95 * Math.cos(t), 100 + 95 * Math.sin(t)]; })]);
  } else if (lv === 2) {
    const [w, h] = R.pick([[3, 2], [4, 2], [3, 3], [4, 3], [5, 2], [4, 4], [5, 3], [5, 4]]), u = 200 / w; n = w * h; k = R.int(2, n - 2);
    parts = range(n).map(i => { const x = i % w * u, y = Math.floor(i / w) * 46; return [[x, y], [x + u, y], [x + u, y + 46], [x, y + 46]]; });
  } else {
    let rs = [[0, 0, 192, 192]]; const m = R.int(5, 7);
    while (rs.length < m) { const i = R.int(0, rs.length - 1), [x, y, w, h] = rs[i]; if (w * h <= 192 * 192 / 16) continue; const v = w > h || (w === h && R.int(0, 1)); rs.splice(i, 1, ...(v ? [[x, y, w / 2, h], [x + w / 2, y, w / 2, h]] : [[x, y, w, h / 2], [x, y + h / 2, w, h / 2]])); }
    if (new Set(rs.map(r => r[2] * r[3])).size < 2) return null;
    parts = rs.map(([x, y, w, h]) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]); k = R.int(1, 3);
  }
  const on = new Set(lv === 1 ? range(k) : R.shuffle(range(parts.length)).slice(0, k));
  const sz = parts.map(p => lv === 3 ? Math.round((p[1][0] - p[0][0]) * (p[2][1] - p[1][1]) / 2304) : 1), tot = sum(sz), got = sum(sz.filter((_, i) => on.has(i))), g = gcd(got, tot);
  if (lv < 3 ? (lv === 1) !== (g === 1) : got === tot) return null;
  const a = got / g, b = tot / g, cells = [...parts.map((p, i) => poly(p, on.has(i) ? 'sun' : 'card')), ...fline([[B(0, 2), B(1, 2)]], 225, 45)];
  return { q: `{色|いろ}のところは、{全体|ぜんたい}の{何分|なんぶん}のいくつ？${lv === 1 ? '' : 'いちばんかんたんな{分数|ぶんすう}（できるだけ{小|ちい}さい{数|かず}）でこたえよう。'}`, kind: 'cells', board: fit(cells), ans: [String(a), String(b)],
    hints: lv === 1 ? ['{下|した}の{数|かず}（{分母|ぶんぼ}）は、{全体|ぜんたい}をいくつにわけたか。{上|うえ}の{数|かず}（{分子|ぶんし}）は、{色|いろ}のところがいくつか。', `{全体|ぜんたい}は${n}つにわかれているよ。`] : lv === 2 ? ['{色|いろ}のマスと{全体|ぜんたい}のマスをかぞえてから、{両方|りょうほう}をおなじ{数|かず}でわろう。', `かぞえると ${fr(got, tot)}。{上|うえ}も{下|した}も${g}でわれるよ。`] : ['おなじ{大|おお}きさにわけなおして{考|かんが}えよう。いちばん{小|ちい}さい{四角|しかく}が{全体|ぜんたい}にいくつ{入|はい}る？', `{全体|ぜんたい}をおなじ{大|おお}きさの16こにわけると、{色|いろ}のところは${got}こぶん。`], sol: `${g > 1 ? `${fr(got, tot)} ＝ ` : ''}${fr(a, b)}`, data: {} };
});
const fracOf = (R, lv) => until(() => {
  const n = R.int(2, lv === 1 ? 6 : 9), a = lv === 1 ? 1 : R.int(2, n - 1), u = R.int(2, 9), T = n * u, th = R.pick(['どんぐり', 'クッキー', 'ビー{玉|だま}', 'まつぼっくり']);
  if (n <= a || gcd(a, n) > 1) return null;
  if (lv < 3) return num(`${th}が${T}こある。その ${fr(a, n)} は{何|なん}こ？`, [B(0), 'こ'], [a * u], [`${fr(1, n)} は、${n}つにおなじようにわけた1つぶん。`, lv === 1 ? `${T}こを${n}つにわけよう。` : `${fr(1, n)} は ${T} ÷ ${n} ＝ ${u}こ。それが${a}つぶんだよ。`], lv === 1 ? `${T} ÷ ${n} ＝ ${u}` : `${u} × ${a} ＝ ${a * u}`, { ok: x => x * n === T * a });
  const left = R.int(0, 1);
  if (left) return num(`${th}の ${fr(a, n)} をあげたら、${(n - a) * u}このこった。はじめは{何|なん}こあった？`, [B(0), 'こ'], [T], [`のこりは、{全体|ぜんたい}の{何分|なんぶん}のいくつ？`, `のこりは ${fr(n - a, n)}。${n - a}つぶんが${(n - a) * u}こだから、1つぶんは${u}こ。`], `${u} × ${n} ＝ ${T}`, { ok: x => (x - (n - a) * u) * n === x * a });
  return num(`ふくろの{中|なか}の${th}の ${fr(a, n)} は${a * u}こ。ふくろには{全部|ぜんぶ}で{何|なん}こある？`, [B(0), 'こ'], [T], [`${fr(a, n)} は、${n}つにわけたうちの${a}つぶん。まず1つぶんをもとめよう。`, `1つぶんは ${a * u} ÷ ${a} ＝ ${u}こ。`], `${u} × ${n} ＝ ${T}`, { ok: x => x * a === a * u * n });
});
const fracCalc = (R, lv) => until(() => {
  const mk = (q, toks, ans, hints, sol) => ({ q, kind: 'cells', board: fit(fline(toks)), ans: [String(ans)], hints, sol, data: {} });
  if (lv === 1) {
    const n = R.int(4, 11), a = R.int(1, n - 1), b = R.int(1, n - 1), plus = R.int(0, 1), t = plus ? a + b : a - b; if (t < 1 || t > n) return null;
    return mk('{上|うえ}の{数|かず}はいくつ？', [`${a}/${n}`, plus ? '＋' : '−', `${b}/${n}`, '＝', [B(0, 2), n]], t, ['{分母|ぶんぼ}がおなじときは、1つぶんの{大|おお}きさがおなじ。{分子|ぶんし}だけ{計算|けいさん}するよ。', `${fr(1, n)} が ${a}こと、${fr(1, n)} が ${b}こ。`], `${a} ${plus ? '＋' : '−'} ${b} ＝ ${t} なので ${fr(t, n)}${t === n ? ' ＝ 1' : ''}`);
  }
  if (lv === 2) {
    if (R.int(0, 2) === 0) { const n = R.int(4, 12), a = R.int(1, n - 1); return mk('{上|うえ}の{数|かず}はいくつ？', ['1', '−', `${a}/${n}`, '＝', [B(0, 2), n]], n - a, ['1を{分数|ぶんすう}になおそう。', `1 ＝ ${fr(n, n)} だよ。`], `${fr(n, n)} − ${fr(a, n)} ＝ ${fr(n - a, n)}`); }
    const n = R.int(2, 9), a = R.int(1, n - 1), k = R.int(2, 6), up = R.int(0, 1); if (gcd(a, n) > 1 || n * k > 48) return null;
    return mk('おなじ{大|おお}きさの{分数|ぶんすう}にしよう。', [`${a}/${n}`, '＝', up ? [B(0, 2), n * k] : [a * k, B(0, 2)]], up ? a * k : n * k, ['{分母|ぶんぼ}と{分子|ぶんし}におなじ{数|かず}をかけても、{大|おお}きさはかわらないよ。', up ? `{分母|ぶんぼ}は ${n} → ${n * k} で${k}ばい。` : `{分子|ぶんし}は ${a} → ${a * k} で${k}ばい。`], `${fr(a, n)} ＝ ${fr(a * k, n * k)}`);
  }
  const n = R.int(2, 6), k = R.int(2, 4), m = n * k, a = R.int(1, n - 1), b = R.int(1, m - 1), plus = R.int(0, 1), t = plus ? a * k + b : a * k - b;
  if (gcd(a, n) > 1 || gcd(b, m) > 1 || t < 1 || t > m) return null;
  return mk('{分母|ぶんぼ}をそろえてから{計算|けいさん}しよう。', [`${a}/${n}`, plus ? '＋' : '−', `${b}/${m}`, '＝', [B(0, 2), m]], t, [`${fr(a, n)} の{分母|ぶんぼ}を${m}にしよう。`, `${fr(a, n)} ＝ ${fr(a * k, m)}。`], `${fr(a * k, m)} ${plus ? '＋' : '−'} ${fr(b, m)} ＝ ${fr(t, m)}`);
});
const fracBig = (R, lv) => until(() => {
  const [tn, td] = lv < 3 ? [1, 2] : R.pick([[2, 3], [3, 4], [1, 3], [1, 4]]), all = new Map();
  while (all.size < 6) { const b = lv === 1 ? R.int(3, 9) : R.int(5, 15), a = R.int(1, b - 1); if (gcd(a, b) > 1) continue; const d = a / b - tn / td; if (Math.abs(d) < 1e-9 || (lv > 1 && Math.abs(d) > .17)) continue; all.set(`${a}/${b}`, d); }
  const l = [...all.keys()], ans = range(6).filter(i => all.get(l[i]) > 0); if (ans.length < 2 || ans.length > 4) return null;
  const [a0, b0] = l[0].split('/').map(Number), u = b0 * tn;
  return { q: `${fr(tn, td)} より{大|おお}きい{分数|ぶんすう}を、ぜんぶえらぼう。`, kind: 'toggle', mark: true, board: fit(l.map((v, i) => ({ s: 'box', x: i % 3 * 100, y: Math.floor(i / 3) * 100, w: 94, h: 94, v, t: i }))), ans,
    hints: [lv < 3 ? '{分子|ぶんし}が{分母|ぶんぼ}の{半分|はんぶん}より{大|おお}きければ、2{分|ぶん}の1より{大|おお}きいよ。' : `{分母|ぶんぼ}を${td}つにわけた${tn > 1 ? `${tn}つぶん` : '1つぶん'}と、{分子|ぶんし}をくらべよう。`, `${fr(a0, b0)} は、${a0} × ${td} ＝ ${a0 * td} と ${tn === 1 ? `${b0}` : `${b0} × ${tn} ＝ ${u}`} をくらべると、${a0 * td > u ? '{大|おお}きい' : '{小|ちい}さい'}ことがわかる。`], sol: `{大|おお}きいのは ${ans.map(i => fr(...l[i].split('/'))).join('、')}`, data: { tn, td } };
});

// ---- 17 小数 ----
const dec = (n, p = 1) => String(Number((n / 10 ** p).toFixed(p)));
const dnum = (...a) => ({ ...num(...a), dec: true });
const decRead = (R, lv) => {
  if (lv === 1) { const a = R.int(1, 9), b = R.int(1, 9), c = a * 10 + b; return dnum(`1が${a}こ、0.1が${b}こ。あわせていくつ？`, [B(0, 4)], [dec(c)], ['0.1は、1を10こにわけた1つぶん。', `0.1が${b}こで0.${b}。`], `${a} ＋ 0.${b} ＝ ${dec(c)}`, { v: [[a, 100], [b, 10]] }); }
  if (lv === 2) { const n = R.int(11, 98); if (R.int(0, 1)) return dnum(`0.1が${n}こでいくつ？`, [B(0, 4)], [dec(n)], ['0.1が10こで1。', `${n}こは、10こが${Math.floor(n / 10)}くみと${n % 10}こ。`], `${dec(n)}`, { v: [[n, 10]] }); return dnum(`${dec(n)}は、0.1を{何|なん}こあつめた{数|かず}？`, [B(0, 3), 'こ'], [n], ['1は、0.1が10こ。', `${Math.floor(n / 10)}は0.1が${Math.floor(n / 10) * 10}こ。`], `${n}こ`, { back: n }); }
  const a = R.int(1, 8), b = R.int(11, 19), c = R.int(1, 19), n = a * 100 + b * 10 + c;
  return dnum(`1が${a}こ、0.1が${b}こ、0.01が${c}こ。あわせていくつ？`, [B(0, 5)], [dec(n, 2)], ['0.1が10こで1、0.01が10こで0.1。', `0.1が${b}こで${dec(b)}。0.01が${c}こで${dec(c, 2)}。`], `${a} ＋ ${dec(b)} ＋ ${dec(c, 2)} ＝ ${dec(n, 2)}`, { v: [[a, 100], [b, 10], [c, 1]] });
};
const decLine = (R, lv) => until(() => {
  // from, 目もり1つ分は 0.01 単位。数字は major 目もりごと
  const [from, step, n, major] = lv === 1 ? [R.int(0, 8) * 100, 10, 20, 10] : lv === 2 ? R.pick([[R.int(0, 9) * 100, 20, 15, 5], [R.int(0, 9) * 100, 50, 12, 4], [R.int(0, 9) * 100, 25, 12, 4]]) : [R.int(1, 95) * 10, 1, 20, 10];
  const k = R.int(1, n - 1); if (k % major === 0) return null;
  const X = i => 25 + i * 400 / n, cells = [seg(0, 60, 450, 60), ...range(n + 1).map(i => seg(X(i), i % major ? 53 : 46, X(i), i % major ? 67 : 74)), ...range(n + 1).filter(i => i % major === 0).map(i => label(dec(from + i * step, 2), X(i), 92, 60)), { ...poly([[X(k), 44], [X(k) - 9, 20], [X(k) + 9, 20]], 'hot'), mark: 1 }];
  const v = from + k * step, m0 = Math.floor(k / major);
  return { q: 'やじるしがさしている{数|かず}は？', kind: 'cells', dec: true, board: figure(cells, [B(0, 5)]), ans: [dec(v, 2)], hints: ['{数字|すうじ}と{数字|すうじ}のあいだが、いくつにわかれているかかぞえよう。', `${dec(from, 2)}から${dec(from + major * step, 2)}までが${major}つにわかれている。1{目|め}もりは${dec(step, 2)}。`], sol: `${dec(from + m0 * major * step, 2)}から${k % major}{目|め}もりすすんで${dec(v, 2)}`, data: {} };
});
const decCalc = (R, lv) => until(() => {
  if (lv < 3) {
    const plus = R.int(0, 1), a = R.int(11, 89), b = R.int(3, 69), carry = plus ? a % 10 + b % 10 >= 10 : a % 10 < b % 10, t = plus ? a + b : a - b; if (t < 1 || carry !== (lv === 2) || b % 10 === 0) return null;
    return dnum('{計算|けいさん}しよう。', [[`${dec(a)} ${plus ? '＋' : '−'} ${dec(b)} ＝`, B(0, 4)]], [dec(t)], ['{小数点|しょうすうてん}のいちをそろえて{考|かんが}えよう。0.1がいくつぶんかな？', `0.1が${a}こと${b}こ。${a} ${plus ? '＋' : '−'} ${b} を{計算|けいさん}しよう。`], `0.1が${t}こで${dec(t)}`, {});
  }
  const s = R.int(3, 9) * 10, a = R.int(11, s - 11), b = s - a, c = R.int(11, 79); if (a % 10 === 0 || c % 10 === 0) return null;
  const minus = R.int(0, 1), [l, t, h] = minus ? [[c + 40, -a, -b], c + 40 - s, `${dec(a)}と${dec(b)}をまとめてひくと、ちょうど${s / 10}。`] : [[a, c, b], s + c, `${dec(a)} ＋ ${dec(b)} ＝ ${s / 10} になるよ。`]; if (t < 1) return null;
  return dnum('じゅんばんをくふうして{計算|けいさん}しよう。', [[l.map((x, i) => i ? `${x < 0 ? '−' : '＋'} ${dec(Math.abs(x))}` : dec(x)).join(' ')], ['＝', B(0, 4)]], [dec(t)], ['あわせると、ちょうどの{数|かず}になる2つをさがそう。', h], minus ? `${dec(c + 40)} − ${s / 10} ＝ ${dec(t)}` : `${s / 10} ＋ ${dec(c)} ＝ ${dec(t)}`, {});
});
const LINES3 = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const decMagic = (R, lv) => until(() => {
  let m = [2, 7, 6, 9, 5, 1, 4, 3, 8]; range(R.int(0, 3)).forEach(() => { m = range(9).map(i => m[(2 - i % 3) * 3 + Math.floor(i / 3)]); }); if (R.int(0, 1)) m = range(9).map(i => m[Math.floor(i / 3) * 3 + 2 - i % 3]);
  const k = R.int(1, lv), c = R.int(0, 12), v = m.map(x => x * k + c), S = sum(v.slice(0, 3)); if (v.every(x => x % 10 === 0)) return null;
  const known = lv < 3, nv = known ? 9 : 10, rows = LINES3.map(l => range(nv).map(i => l.includes(i) ? 1 : i === 9 ? -1 : 0));
  const clue = hide(R, v, cl => rank([...rows, ...cl.flatMap((x, i) => x === null ? [] : [range(nv).map(j => +(i === j))])]) === nv ? 1 : 2, lv === 1 ? 5 : 9), ans = v.filter((_, i) => clue[i] === null);
  if (ans.length < [5, 6, 6][lv - 1]) return null;
  let b = 0; const u = 82, mid = v[4];
  return { q: `たて、よこ、ななめ、どの3つをたしても${known ? ` <b>${dec(S)}</b> ` : 'おなじ{数|かず}'}になるように、マスをうめよう。`, kind: 'cells', dec: true, board: fit(v.map((_, i) => ({ s: 'box', x: i % 3 * u, y: Math.floor(i / 3) * u, w: u - 4, h: u - 4, ...(clue[i] === null ? { b: b++, d: 4 } : { v: dec(clue[i]) }) }))), ans: ans.map(x => dec(x)),
    hints: ['まん{中|なか}のマスは、いつも1{列|れつ}の{合計|ごうけい}を3つにわけた1つぶんになるよ。', known ? `まん{中|なか}は、3{回|かい}たすと${dec(S)}になる{数|かず}。` : clue[4] === null ? `まん{中|なか}をはさんでむかいあう2つをたすと、まん{中|なか}の2つぶん。ここでは${dec(2 * mid)}だよ。` : `まん{中|なか}が${dec(mid)}だから、1{列|れつ}の{合計|ごうけい}は${dec(S)}。`], sol: `まん{中|なか}は${dec(mid)}、1{列|れつ}の{合計|ごうけい}は${dec(S)}`, data: { v, clue, known, S } };
});

// ---- 18 図形をはかる ----
// 図は実寸の比でかく。data.u = 1cm あたりの長さ
const CM = [B(0, 3), 'cm'], CM2 = [B(0, 3), 'cm²'];
const perim = (R, lv) => until(() => {
  const W = R.int(5, 12), H = R.int(4, 10), u = Math.min(22, 250 / W), P = l => l.map(([x, y]) => [x * u, y * u]);
  if (lv === 1) { const sq = R.int(0, 3) === 0, h = sq ? W : H; if (!sq && W === H) return null; return { q: `この${sq ? '{正方形|せいほうけい}' : '{長方形|ちょうほうけい}'}の、まわりの{長|なが}さは{何|なん}cm？`, kind: 'cells', board: figure([rect(0, 0, W * u, h * u, 'sun'), label(`${W}cm`, W * u / 2, h * u + 20, 70), ...(sq ? [] : [label(`${h}cm`, W * u + 38, h * u / 2, 66)])], CM), ans: [String(2 * (W + h))], hints: ['むかいあう{辺|へん}の{長|なが}さはおなじ。まわりには{辺|へん}が4つあるよ。', sq ? `{正方形|せいほうけい}の{辺|へん}は、4つとも${W}cm。` : `${W}cmが2つと、${h}cmが2つ。`], sol: sq ? `${W} × 4 ＝ ${4 * W}` : `${W} ＋ ${h} ＋ ${W} ＋ ${h} ＝ ${2 * (W + h)}`, data: { u } }; }
  const a = R.int(2, W - 3), b = R.int(2, H - 2);
  if (lv === 2) return { q: 'かどはぜんぶ{直角|ちょっかく}。この{形|かたち}の、まわりの{長|なが}さは{何|なん}cm？', kind: 'cells', board: figure([poly(P([[0, 0], [W - a, 0], [W - a, b], [W, b], [W, H], [0, H]]), 'sun'), label(`${W}cm`, W * u / 2, H * u + 20, 70), label(`${H}cm`, -38, H * u / 2, 66)], CM), ans: [String(2 * (W + H))], hints: ['{長|なが}さがわからない{辺|へん}を、{外|そと}がわへうごかしてみよう。', 'へこんだところの{辺|へん}をうごかすと、ちょうど{長方形|ちょうほうけい}のまわりになるよ。'], sol: `${W} ＋ ${H} ＋ ${W} ＋ ${H} ＝ ${2 * (W + H)}`, data: { u } };
  const e = R.int(2, W - 4), x = R.int(1, W - e - 1), d = R.int(2, H - 2); if (W - e - x < 1) return null;
  return { q: 'かどはぜんぶ{直角|ちょっかく}。この{形|かたち}の、まわりの{長|なが}さは{何|なん}cm？', kind: 'cells', board: figure([poly(P([[0, 0], [x, 0], [x, d], [x + e, d], [x + e, 0], [W, 0], [W, H], [0, H]]), 'sun'), label(`${W}cm`, W * u / 2, H * u + 20, 70), label(`${H}cm`, -38, H * u / 2, 66), seg((x + e) * u, d * u, W * u + 22, d * u, 'dash'), seg(W * u, 0, W * u + 22, 0, 'dash'), seg(W * u + 14, 2, W * u + 14, d * u - 2), label(`${d}cm`, W * u + 50, d * u / 2, 66)], CM), ans: [String(2 * (W + H + d))], hints: ['へこみのそこの{辺|へん}を{上|うえ}にうごかすと、{長方形|ちょうほうけい}になる。でも、あまる{辺|へん}があるよ。', `{長方形|ちょうほうけい}のまわりは${2 * (W + H)}cm。へこみのたての{辺|へん}${d}cmが2つのこっている。`], sol: `${2 * (W + H)} ＋ ${d} ＋ ${d} ＝ ${2 * (W + H + d)}`, data: { u } };
});
const grid = (w, h, u) => [...range(w + 1).map(i => seg(i * u, 0, i * u, h * u, 'thin')), ...range(h + 1).map(i => seg(0, i * u, w * u, i * u, 'thin'))];
const shoelace = p => Math.abs(sum(p.map(([x, y], i) => { const [X, Y] = p[(i + 1) % p.length]; return x * Y - X * y; }))) / 2;
const area = (R, lv) => until(() => {
  if (lv === 1) {
    const u = 46, w = 5, h = 4, cells = [], full = new Set([R.int(0, 19)]); const n = R.int(5, 9);
    while (full.size < n) { const o = R.pick([...full]), q = R.pick(gridNb(w, h)[o]); full.add(q); }
    const free = R.shuffle(range(20).filter(i => !full.has(i) && gridNb(w, h)[i].some(j => full.has(j)))).slice(0, R.pick([0, 2, 2, 4])); if (free.length % 2) return null;
    full.forEach(i => cells.push(rect(i % w * u, Math.floor(i / w) * u, u, u, 'sun')));
    free.forEach(i => { const x = i % w * u, y = Math.floor(i / w) * u, c = [[x, y], [x + u, y], [x + u, y + u], [x, y + u]]; c.splice(R.int(0, 3), 1); cells.push(poly(c, 'sun')); });
    const t = n + free.length / 2;
    return { q: '1マスは1cm²（1{辺|ぺん}が1cmの{正方形|せいほうけい}）。{色|いろ}のところの{広|ひろ}さは{何|なん}cm²？', kind: 'cells', board: figure([...cells, ...grid(w, h, u)], CM2), ans: [String(t)], hints: [free.length ? '{三角|さんかく}は、2つあわせると1マスになるよ。' : 'マスの{数|かず}をかぞえよう。', `まるごとのマスは${n}こ。${free.length ? `{三角|さんかく}は${free.length}こ。` : ''}`], sol: free.length ? `${n} ＋ ${free.length / 2} ＝ ${t}` : `${n}マスで${n}cm²`, data: { u } };
  }
  if (lv === 2) {
    const W = R.int(5, 10), H = R.int(4, 8), a = R.int(2, W - 2), b = R.int(1, H - 2), u = Math.min(24, 240 / W), t = W * H - a * b;
    return { q: 'かどはぜんぶ{直角|ちょっかく}。この{形|かたち}の{広|ひろ}さは{何|なん}cm²？', kind: 'cells', board: figure([poly([[0, 0], [W - a, 0], [W - a, b], [W, b], [W, H], [0, H]].map(p => p.map(v => v * u)), 'sun'), label(`${W}cm`, W * u / 2, H * u + 20, 70), label(`${H}cm`, -38, H * u / 2, 66), label(`${W - a}cm`, (W - a) * u / 2, -20, 66), label(`${H - b}cm`, W * u + 36, (b + H) * u / 2, 66)], CM2), ans: [String(t)], hints: ['{線|せん}を1{本|ぽん}ひいて、2つの{長方形|ちょうほうけい}にわけよう。{長方形|ちょうほうけい}の{広|ひろ}さは、たて×よこ。', `{下|した}の{長方形|ちょうほうけい}は ${H - b} × ${W} ＝ ${(H - b) * W}。{上|うえ}の{長方形|ちょうほうけい}は、よこ${W - a}cm、たて${b}cm。`], sol: `${(H - b) * W} ＋ ${b * (W - a)} ＝ ${t}`, data: { u } };
  }
  const u = 42, n = 6, k = R.int(3, 4), c = [R.int(20, 40) / 10, R.int(20, 40) / 10], p = range(k).map(() => [R.int(0, n), R.int(0, n)]).sort((a, b) => Math.atan2(a[1] - c[1], a[0] - c[0]) - Math.atan2(b[1] - c[1], b[0] - c[0]));
  const cr = p.map((a, i) => { const b = p[(i + 1) % k], d = p[(i + 2) % k]; return (b[0] - a[0]) * (d[1] - b[1]) - (b[1] - a[1]) * (d[0] - b[0]); }), A = shoelace(p);
  if (cr.some(x => x <= 0) || !Number.isInteger(A) || A < 5 || A > 24 || !p.some((a, i) => { const b = p[(i + 1) % k]; return a[0] !== b[0] && a[1] !== b[1]; })) return null;
  const xs = p.map(q => q[0]), ys = p.map(q => q[1]), bw = Math.max(...xs) - Math.min(...xs), bh = Math.max(...ys) - Math.min(...ys); if (bw * bh === A) return null;
  return { q: '1マスは1cm²。{色|いろ}の{形|かたち}の{広|ひろ}さは{何|なん}cm²？', kind: 'cells', board: figure([poly(p.map(q => [q[0] * u, q[1] * u]), 'sun'), ...grid(n, n, u)], CM2), ans: [String(A)], hints: ['{形|かたち}がちょうど{入|はい}る{長方形|ちょうほうけい}でかこんで、まわりのいらないところをひこう。', `かこむ{長方形|ちょうほうけい}は ${bh} × ${bw} ＝ ${bw * bh}cm²。まわりの{三角形|さんかくけい}は、{長方形|ちょうほうけい}の{半分|はんぶん}だよ。`], sol: `${bw * bh} − ${bw * bh - A} ＝ ${A}`, data: { u } };
});
const turn = (p, t) => p.map(([x, y]) => [x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t)]);
const angle = (R, lv) => until(() => {
  const rad = d => d * Math.PI / 180, tri = (A, B) => { const C = 180 - A - B, c = 250, b = c * Math.sin(rad(B)) / Math.sin(rad(C)); return [[0, 0], [c, 0], [b * Math.cos(rad(A)), -b * Math.sin(rad(A))]]; };
  const scale = p => { const w = Math.max(...p.map(q => q[0])) - Math.min(...p.map(q => q[0])), h = Math.max(...p.map(q => q[1])) - Math.min(...p.map(q => q[1])), k = Math.min(300 / w, 230 / h); return p.map(q => q.map(v => v * k)); };
  const tag = (p, i, s, deg) => { const n = p.length, a = p[(i + n - 1) % n], b = p[(i + 1) % n], v = p[i], un = q => { const d = Math.hypot(q[0] - v[0], q[1] - v[1]); return [(q[0] - v[0]) / d, (q[1] - v[1]) / d]; }, m = [un(a)[0] + un(b)[0], un(a)[1] + un(b)[1]], l = Math.hypot(...m), r = Math.min(70, 20 / Math.sin(rad(deg / 2)) + 8); return label(s, v[0] + m[0] / l * r, v[1] + m[1] / l * r, 46); };
  const DEG = [B(0, 3), '°'], mk = (q, cells, ans, hints, sol, data) => ({ q, kind: 'cells', board: figure(cells, DEG), ans: [String(ans)], hints, sol, data });
  const SUM = '{三角形|さんかくけい}の3つの{角|かく}をたすと、いつも180°。';
  if (lv === 1) {
    const A = R.int(7, 20) * 5, Bd = R.int(7, 20) * 5, C = 180 - A - Bd; if (C < 35) return null;
    const p = scale(turn(tri(A, Bd), rad(R.pick([0, 0, 180, 20, -15]))));
    return mk('「？」の{角度|かくど}は{何度|なんど}？', [poly(p, 'sun'), tag(p, 0, `${A}°`, A), tag(p, 1, `${Bd}°`, Bd), { ...tag(p, 2, '？', C), ask: 2 }], C, [SUM, `わかっている2つの{角|かく}で ${A} ＋ ${Bd} ＝ ${A + Bd}°。`], `180 − ${A + Bd} ＝ ${C}`, { i: 2 });
  }
  if (lv === 2) {
    const b = R.int(8, 14) * 5, t = 180 - 2 * b, up = R.int(0, 1), p = scale(tri(b, b)), i = up ? 2 : 0; if (t < 35 || t === b) return null;
    const tick = (a, c) => { const m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], d = Math.hypot(c[0] - a[0], c[1] - a[1]), n = [-(c[1] - a[1]) / d * 9, (c[0] - a[0]) / d * 9]; return seg(m[0] - n[0], m[1] - n[1], m[0] + n[0], m[1] + n[1]); };
    return mk('しるしのついた2つの{辺|へん}は、おなじ{長|なが}さ。「？」の{角度|かくど}は{何度|なんど}？', [poly(p, 'sun'), tick(p[0], p[2]), tick(p[1], p[2]), up ? tag(p, 0, `${b}°`, b) : tag(p, 2, `${t}°`, t), tag(p, i, '？', up ? t : b)], up ? t : b, [`{二等辺三角形|にとうへんさんかくけい}の、{下|した}の2つの{角|かく}はおなじ{大|おお}きさ。${SUM}`, up ? `{下|した}の{角|かく}は2つとも${b}°。あわせて${2 * b}°。` : `のこりの2つの{角|かく}で ${180 - t}°。おなじ{大|おお}きさだから{半分|はんぶん}ずつ。`], up ? `180 − ${2 * b} ＝ ${t}` : `${180 - t} ÷ 2 ＝ ${b}`, { i });
  }
  if (R.int(0, 1)) { // 外角
    const A = R.int(7, 16) * 5, Bd = R.int(8, 24) * 5, C = 180 - A - Bd, ex = 180 - Bd; if (C < 35 || ex < 45) return null;
    const p = scale(tri(A, Bd)).map(q => q.map(v => v * .8)), e = [p[1][0] + 75, 0], f = [p[2], p[1], e];
    return mk('まっすぐな{線|せん}の{上|うえ}に{三角形|さんかくけい}がある。「？」の{角度|かくど}は{何度|なんど}？', [poly(p, 'sun'), seg(p[1][0], 0, e[0], 0), tag(p, 0, `${A}°`, A), tag(f, 1, `${ex}°`, ex), tag(p, 2, '？', C)], C, ['まっすぐな{線|せん}は180°。まず、{三角形|さんかくけい}の{右下|みぎした}の{角|かく}をもとめよう。', `{右下|みぎした}の{角|かく}は 180 − ${ex} ＝ ${Bd}°。`], `180 − ${A} − ${Bd} ＝ ${C}`, { i: 2 });
  }
  const p0 = range(4).map(i => { const t = rad(i * 90 + 225 + R.int(-25, 25)), r = R.int(80, 130); return [r * Math.cos(t), r * Math.sin(t)]; }), deg = (p, i) => { const a = p[(i + 3) % 4], v = p[i], b = p[(i + 1) % 4], d = Math.abs(Math.atan2(a[1] - v[1], a[0] - v[0]) - Math.atan2(b[1] - v[1], b[0] - v[0])) * 180 / Math.PI; return d > 180 ? 360 - d : d; };
  // 角度が5°きざみになるように、3つの角から四角形を作り直す
  const g = range(4).map(i => Math.round(deg(p0, i) / 5) * 5); g[3] = 360 - g[0] - g[1] - g[2]; if (g.some(x => x < 50 || x > 135)) return null;
  const a = 200, b = R.int(110, 190), P = [0, 0], Q = [a, 0], S = [b * Math.cos(rad(g[0])), -b * Math.sin(rad(g[0]))], d1 = [-Math.cos(rad(g[1])), -Math.sin(rad(g[1]))], th = rad(-g[0] + 180 - g[3]), d2 = [Math.cos(th), Math.sin(th)], dt = d1[0] * -d2[1] + d2[0] * d1[1], bx = S[0] - Q[0], by = S[1] - Q[1], t = (bx * -d2[1] + d2[0] * by) / dt, s2 = (d1[0] * by - d1[1] * bx) / dt;
  if (!(t > 70 && t < 320 && s2 > 70 && s2 < 320)) return null;
  const p = scale([P, Q, [Q[0] + t * d1[0], Q[1] + t * d1[1]], S]), o = [g[0], g[1], g[2], g[3]];
  return mk('「？」の{角度|かくど}は{何度|なんど}？', [poly(p, 'sun'), ...[0, 1, 3].map(i => tag(p, i, `${o[i]}°`, o[i])), tag(p, 2, '？', o[2])], o[2], ['{四角形|しかくけい}は、{線|せん}を1{本|ぽん}ひくと2つの{三角形|さんかくけい}になるよ。', `{四角形|しかくけい}の4つの{角|かく}の{合計|ごうけい}は 180 ＋ 180 ＝ 360°。わかっている3つで${o[0] + o[1] + o[3]}°。`], `360 − ${o[0] + o[1] + o[3]} ＝ ${o[2]}`, { i: 2 });
});

// ---- 19 図形をうごかす ----
const MIRROR = { v: (x, y, n, m) => [n - 1 - x, y], h: (x, y, n, m) => [x, m - 1 - y], d: (x, y) => [y, x], r: (x, y, n, m) => [n - 1 - x, m - 1 - y] };
const mirror = (R, lv) => until(() => {
  const mode = lv === 1 ? 'v' : lv === 2 ? R.pick(['v', 'h']) : R.pick(['d', 'r']), n = 6, m = lv === 1 ? 4 : 6, u = 52, f = MIRROR[mode];
  const own = (x, y) => mode === 'v' ? x < 3 : mode === 'd' ? x <= y : y < m / 2, src = range(n * m).filter(i => own(i % n, Math.floor(i / n)));
  const on = new Set([R.pick(src)]), want = R.int(...[[4, 6], [6, 9], [6, 9]][lv - 1]);
  while (on.size < want) { const c = R.pick([...on].flatMap(i => gridNb(n, m)[i]).filter(i => src.includes(i))); on.add(c); }
  const img = new Set([...on].map(i => { const [x, y] = f(i % n, Math.floor(i / n), n, m); return y * n + x; }));
  let t = 0; const ans = [], cells = range(n * m).map(i => { const x = i % n, y = Math.floor(i / n), o = { s: 'box', v: '', x: x * u, y: y * u, w: u - 3, h: u - 3 }; if (own(x, y)) return { ...o, fx: on.has(i) ? 1 : 0 }; if (img.has(i)) ans.push(t); return { ...o, t: t++ }; });
  if (ans.length < 3) return null;
  const W = n * u - 3, H = m * u - 3; cells.push(...(mode === 'v' ? [seg(W / 2, -6, W / 2, H + 6, 'axis')] : mode === 'h' ? [seg(-6, H / 2, W + 6, H / 2, 'axis')] : mode === 'd' ? [seg(-4, -4, W + 4, H + 4, 'axis')] : [{ s: 'pin', x: W / 2 - 9, y: H / 2 - 9, w: 18, h: 18, v: '' }]));
  return { q: mode === 'r' ? 'まん{中|なか}の{点|てん}を{中心|ちゅうしん}に{半回転|はんかいてん}（180°）させても、おなじもようになるように、のこりのマスをぬろう。' : '{太|ふと}い{線|せん}でおったとき、ぴったりかさなるように、のこりのマスをぬろう。', kind: 'toggle', mark: true, board: { ...fit(cells), w: W, h: H, cells }, ans,
    hints: [mode === 'r' ? '{点|てん}をとおって、はんたいがわのおなじきょりのマスをさがそう。' : '{線|せん}からのきょりが、{両|りょう}がわでおなじになるよ。', `ぬるマスは、ぜんぶで${ans.length}こ。${{ v: 'それぞれのだんで、{線|せん}に{近|ちか}いマスから{考|かんが}えよう。', h: 'それぞれの{列|れつ}で、{線|せん}に{近|ちか}いマスから{考|かんが}えよう。', d: '{左|ひだり}から○ばん{目|め}、{上|うえ}から△ばん{目|め}のマスは、{左|ひだり}から△ばん{目|め}、{上|うえ}から○ばん{目|め}にうつるよ。', r: 'いちばん{左上|ひだりうえ}のマスは、いちばん{右下|みぎした}のマスにうつるよ。' }[mode]}`], sol: `ぬるマスは${ans.length}こ`, data: { mode, u, W, H } };
});
const countShape = (R, lv) => until(() => {
  const u = 54;
  if (lv === 3 && R.int(0, 1)) {
    const m = R.int(1, 3), h = R.int(1, 4), W = 280, H = 210, lx = (i, y) => 140 + (i * W / (m + 1) - 140) * y, t = (m + 2) * (m + 1) / 2 * h;
    return { q: 'いろいろな{大|おお}きさの{三角形|さんかくけい}は、ぜんぶでいくつある？', kind: 'cells', board: figure([poly([[140, 0], [W, H], [0, H]], 'leaf'), ...range(m).map(i => seg(140, 0, lx(i + 1, 1), H)), ...range(h - 1).map(i => { const y = (i + 1) / h; return seg(lx(0, y), y * H, lx(m + 1, y), y * H); })], [B(0, 2), 'こ']), ans: [String(t)], hints: ['{底辺|ていへん}（{下|した}の{辺|へん}）がどの{横線|よこせん}にあるかで、わけてかぞえよう。', `いちばん{上|うえ}の{横線|よこせん}だけでは${(m + 2) * (m + 1) / 2}こ。ほかの{横線|よこせん}でもおなじだよ。`], sol: `${(m + 2) * (m + 1) / 2}こが${h}だんぶんで${t}こ`, data: { m, h } };
  }
  const w = lv === 1 ? R.int(2, 4) : R.int(2, lv === 3 ? 5 : 3), h = lv === 3 ? R.int(2, 3) : R.int(2, lv === 1 ? 4 : 3), cn = R.shuffle([0, w - 1, w * (h - 1), w * h - 1]).slice(0, R.int(0, w * h > 5 ? 2 : 0)), has = (x, y) => x < w && y < h && !cn.includes(y * w + x);
  const cnt = {}; range(h).forEach(y => range(w).forEach(x => range(h - y).forEach(b => range(w - x).forEach(a => { if (lv === 1 && a !== b) return; if (range(b + 1).every(j => range(a + 1).every(i => has(x + i, y + j)))) { const s = lv === 1 ? a + 1 : (a + 1) * (b + 1); cnt[s] = (cnt[s] || 0) + 1; } }))));
  const t = sum(Object.values(cnt)); if (t < 5 || t > 60 || Object.keys(cnt).length < 2) return null;
  return { q: lv === 1 ? 'いろいろな{大|おお}きさの{正方形|せいほうけい}は、ぜんぶでいくつある？' : 'いろいろな{大|おお}きさの{長方形|ちょうほうけい}は、ぜんぶでいくつある？（{正方形|せいほうけい}もいれてかぞえる）', kind: 'cells', board: figure(range(w * h).filter(i => !cn.includes(i)).map(i => rect(i % w * u, Math.floor(i / w) * u, u, u, 'leaf')), [B(0, 2), 'こ']), ans: [String(t)], hints: [lv === 1 ? '1マスの{正方形|せいほうけい}、4マス（2×2）の{正方形|せいほうけい}…と、{大|おお}きさごとにわけてかぞえよう。' : '1マス、2マス、3マス…と、つかうマスの{数|かず}ごとにわけてかぞえよう。', `いちばん{小|ちい}さいのは${cnt[1]}こ。${lv === 1 ? '2×2' : 'マス2つぶん'}は${cnt[2] || 0}こ。`], sol: Object.entries(cnt).map(([s, c]) => `${lv === 1 ? `${s}×${s}` : `${s}マス`}が${c}こ`).join('、') + `。あわせて${t}こ`, data: { w, h, cn, sq: lv === 1 } };
});
const cubes = (R, lv) => until(() => {
  const nr = lv === 1 ? 2 : 3, nc = 3, mx = lv === 1 ? 3 : 4, h = range(nr).map(() => range(nc).map(() => 0)), u = 34;
  // 手前(行・列が大きいほう)ほど低くして、かくれて見えない山ができないようにする
  range(nr).forEach(r => range(nc).forEach(c => { h[r][c] = R.int(r + c ? 0 : 2, Math.min(mx, r ? h[r - 1][c] : mx, c ? h[r][c - 1] : mx)); }));
  const t = sum(h.flat()), top = h[0][0], full = nr * nc * top; if (t < [5, 9, 9][lv - 1] || t > full - (lv === 3 ? 3 : 1)) return null;
  const P = (x, y, z) => [(x - y) * u * .87, (x + y) * u * .5 - z * u], cells = [];
  range(nr).forEach(r => range(nc).forEach(c => range(h[r][c]).forEach(z => {
    if (z === h[r][c] - 1) cells.push({ ...poly([P(c, r, z + 1), P(c + 1, r, z + 1), P(c + 1, r + 1, z + 1), P(c, r + 1, z + 1)], 'sun'), face: 1 });
    if ((h[r + 1]?.[c] || 0) <= z) cells.push(poly([P(c, r + 1, z + 1), P(c + 1, r + 1, z + 1), P(c + 1, r + 1, z), P(c, r + 1, z)], 'wood'));
    if ((h[r][c + 1] || 0) <= z) cells.push(poly([P(c + 1, r, z + 1), P(c + 1, r + 1, z + 1), P(c + 1, r + 1, z), P(c + 1, r, z)], 'ring'));
  })));
  const ly = range(top).map(z => h.flat().filter(x => x > z).length), ans = lv === 3 ? full - t : t;
  return { q: lv === 3 ? `おなじ{大|おお}きさのつみきがある。あと{何|なん}こつむと、たて${nr}こ、よこ${nc}こ、{高|たか}さ${top}この{箱|はこ}の{形|かたち}になる？` : 'つみきは、ぜんぶで{何|なん}こある？ かくれているつみきもかぞえよう。（{上|うえ}のつみきの{下|した}には、かならずつみきがある）', kind: 'cells', board: figure(cells, [B(0, 2), 'こ']), ans: [String(ans)],
    hints: [lv === 3 ? '{箱|はこ}になったときの{数|かず}から、いまある{数|かず}をひこう。' : '1だんずつ、{上|うえ}から{見|み}たときの{数|かず}をかぞえよう。', `いちばん{下|した}のだんは${ly[0]}こ${top > 1 ? `、2だん{目|め}は${ly[1]}こ` : ''}。${lv === 3 ? `{箱|はこ}は ${nr} × ${nc} × ${top} ＝ ${full}こ。` : ''}`], sol: `{下|した}のだんから ${ly.join(' ＋ ')} ＝ ${t}こ${lv === 3 ? `。${full} − ${t} ＝ ${ans}` : ''}`, data: { h, box: lv === 3 ? full : 0 } };
});
// 展開図の上でさいころを転がし、各マスにつく面(0-5、向かいは^1)を求める
const foldNet = net => {
  const key = (x, y) => `${x},${y}`, set = new Set(net.map(p => key(...p))), face = {}, go = (x, y, [d, t, n, s, e, w]) => {
    if (!set.has(key(x, y)) || key(x, y) in face) return; face[key(x, y)] = d;
    go(x + 1, y, [e, w, n, s, t, d]); go(x - 1, y, [w, e, n, s, d, t]); go(x, y + 1, [s, n, d, t, e, w]); go(x, y - 1, [n, s, t, d, e, w]);
  };
  go(...net[0], [0, 1, 2, 3, 4, 5]); return net.map(p => face[key(...p)]);
};
const dice = (R, lv) => until(() => {
  const net = [[0, 0]]; while (net.length < 6) { const [x, y] = R.pick(net), [a, b] = R.pick([[1, 0], [-1, 0], [0, 1], [0, -1]]); if (!net.some(p => p[0] === x + a && p[1] === y + b)) net.push([x + a, y + b]); }
  const f = foldNet(net); if (new Set(f).size < 6) return null;
  const mx = Math.min(...net.map(p => p[0])), my = Math.min(...net.map(p => p[1])), cells0 = net.map(([x, y], i) => ({ x: x - mx, y: y - my, f: f[i] })).sort((a, b) => a.y - b.y || a.x - b.x);
  const S = lv === 1 ? 7 : R.int(12, 30), lo = lv === 1 ? R.shuffle([1, 2, 3]) : R.shuffle(range(Math.ceil(S / 2) - 1).map(i => i + 1)).slice(0, 3), val = Array(6); lo.forEach((v, i) => { const s = R.int(0, 1); val[2 * i + s] = v; val[2 * i + 1 - s] = S - v; });
  const shown = new Set(range(3).map(i => 2 * i + R.int(0, 1))), pr = R.int(0, 2); if (lv === 3) { shown.add(2 * pr); shown.add(2 * pr + 1); }
  let b = 0; const u = 66, cells = cells0.map(c => ({ s: 'box', x: c.x * u, y: c.y * u, w: u - 2, h: u - 2, ...(shown.has(c.f) ? { v: String(val[c.f]) } : { b: b++, d: 2 }) })), ans = cells0.filter(c => !shown.has(c.f)).map(c => String(val[c.f]));
  const g = cells0.find(c => !shown.has(c.f));
  return { q: `くみたてると、さいころの{形|かたち}になるよ。むかいあう{面|めん}の{数|かず}をたすと、どれも${lv === 3 ? 'おなじ{数|かず}' : `<b>${S}</b>`}。あいている{面|めん}の{数|かず}は？`, kind: 'cells', board: fit(cells), ans, hints: ['まっすぐならんだマスは、1つとばしたマスとむかいあうよ。', lv === 3 ? `${val[2 * pr]}と${val[2 * pr + 1]}がむかいあうよ。` : `${val[g.f ^ 1]}とむかいあうのは、さいしょのあいている{面|めん}（いちばん{上|うえ}の、{左|ひだり}から）だよ。`], sol: `むかいあうのは ${range(3).map(i => `${val[2 * i]}と${val[2 * i + 1]}`).join('、')}`, data: { net: cells0.map(c => [c.x, c.y]), S, sum7: lv < 3 } };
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
  ['かけ{算|ざん}', [['mulEase', 'かけ{算|ざん}のくふう', mulEase], ['mulTable', 'かけ{算|ざん}の{表|ひょう}パズル', mulTable], ['mulPair', 'かけてさがす', mulPair]]],
  ['わり{算|ざん}', [['divide', 'わり{算|ざん}とあまり', divide], ['remain', 'あまりたんてい', remain], ['ops4', '＋−×÷さがし', ops4]]],
  ['{文章題|ぶんしょうだい}', [['storyAdd', 'たす・ひくのお{話|はなし}', storyAdd], ['storyLine', 'ならびと{間|あいだ}', storyLine], ['storyMul', 'かける・わるのお{話|はなし}', storyMul]]],
  ['{分数|ぶんすう}', [['fracRead', '{色|いろ}のところの{分数|ぶんすう}', fracRead], ['fracOf', '{何|なん}このうちの{分数|ぶんすう}', fracOf], ['fracCalc', '{分数|ぶんすう}の{計算|けいさん}', fracCalc], ['fracBig', '{分数|ぶんすう}くらべ', fracBig]]],
  ['{小数|しょうすう}', [['decRead', '0.1をあつめる', decRead], ['decLine', '{目|め}もりを{読|よ}む', decLine], ['decCalc', '{小数|しょうすう}の{計算|けいさん}', decCalc], ['decMagic', '{小数|しょうすう}の{魔方陣|まほうじん}', decMagic]]],
  ['{図形|ずけい}をはかる', [['perim', 'まわりの{長|なが}さ', perim], ['area', '{広|ひろ}さ', area], ['angle', '{角度|かくど}', angle]]],
  ['{図形|ずけい}をうごかす', [['mirror', 'ぴったりかさなる{形|かたち}', mirror], ['countShape', 'かくれた{図形|ずけい}かぞえ', countShape], ['cubes', 'つみきかぞえ', cubes], ['dice', 'さいころの{展開図|てんかいず}', dice]]],
].map(([name, types], i) => ({ no: i + 1, name, types: types.map(([id, name]) => ({ id, name })), gens: types }));
const GEN = Object.fromEntries(CHAPTERS.flatMap(c => c.gens.map(([id, , g]) => [id, g])));
CHAPTERS.forEach(c => delete c.gens);

// 数で読みが変わることば（3本=ぼん、4日=よっか、2人=ふたり など）のふりがなを、数に合わせて直す
const DAYS = { 1: 'いちにち', 2: 'ふつか', 3: 'みっか', 4: 'よっか', 5: 'いつか', 6: 'むいか', 7: 'なのか', 8: 'ようか', 9: 'ここのか', 10: 'とおか', 14: 'じゅうよっか', 20: 'はつか', 24: 'にじゅうよっか' };
const p3 = n => [1, 6, 8, 0].includes(n % 10) ? 'ぽ' : n % 10 === 3 ? 'ぼ' : 'ほ';
const yomi = s => s
  .replace(/(\d+)\{本\|[^}]+\}/g, (_, n) => `${n}{本|${p3(+n)}ん}`)
  .replace(/(\d+)\{分\|[ふぷ]ん\}/g, (_, n) => `${n}{分|${[1, 3, 4, 6, 8, 0].includes(n % 10) ? 'ぷん' : 'ふん'}}`)
  .replace(/(\d+)\{日\|(?:にち|か)\}/g, (_, n) => DAYS[n] ? `{${n}日|${DAYS[n]}}` : `${n}{日|にち}`)
  .replace(/(\d+)\{人\|にん\}/g, (m, n) => n === '1' ? '{1人|ひとり}' : n === '2' ? '{2人|ふたり}' : m)
  .replace(/(\d+)\{箱\|はこ\}/g, (m, n) => n % 10 === 3 ? `${n}{箱|ぱこ}` : m)
  .replace(/(\d+)[ひぴび]き(?!ざん)/g, (_, n) => `${n}${{ ぽ: 'ぴ', ぼ: 'び', ほ: 'ひ' }[p3(+n)]}き`);
const make = (type, lv, seed) => { const p = GEN[type](rng(seed * 31 + lv), lv); return { type, lv, seed, ...p, q: yomi(p.q), hints: p.hints.map(yomi), sol: yomi(p.sol) }; };
const same = (kind, a, b) => kind === 'toggle' ? a.length === b.length && [...a].sort((x, y) => x - y).every((v, i) => v === [...b].sort((x, y) => x - y)[i]) : a.length === b.length && a.every((v, i) => /^\d/.test(b[i]) ? Number(v) === Number(b[i]) : v === b[i]);
const check = (p, v) => same(p.kind, v, p.ans);
globalThis.MORI = { CHAPTERS, make, check };
}
