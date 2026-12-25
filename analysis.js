// Pure analysis of a pose time series (no DOM). Used by app.js and by test.mjs.
// series: [{t: seconds, lm: [{x,y,visibility}] (33 MediaPipe pose landmarks, normalized) | null}]

export const DEFAULT_TH = {
  gFkMin: 105, gFkMax: 140,   // en garde: front knee angle (deg)
  gBkMin: 115, gBkMax: 155,   // en garde: back knee angle (deg)
  gWMin: 0.6, gWMax: 1.0,     // en garde: foot distance / leg length
  leanMax: 12,                // torso lean from vertical (deg), garde
  lBkMin: 155,                // lunge: back knee at least this straight (deg)
  lShinMax: 15,               // lunge: front shin forward tilt max (deg)
  lKotMax: 0.02,              // lunge: knee ahead of toes, max (x leg length)
  elbowExt: 155,              // weapon arm counts as extended from this elbow angle (deg)
  bobMax: 3.0,                // hip height wobble while moving, std in % of leg length
  hipFkMax: 140,              // hips counted as "not low" when the front knee is straighter than this (deg)
  swordUpMax: 35              // blade estimate counted as "pointing up" above this angle (deg)
};

const SIDES = {
  L: { hip: 23, knee: 25, ank: 27, heel: 29, toe: 31, sh: 11, el: 13, wr: 15 },
  R: { hip: 24, knee: 26, ank: 28, heel: 30, toe: 32, sh: 12, el: 14, wr: 16 }
};

const median = a => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); if (!s.length) return NaN; const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const mean = a => { const s = a.filter(Number.isFinite); return s.length ? s.reduce((x, y) => x + y, 0) / s.length : NaN; };
const std = a => { const s = a.filter(Number.isFinite); if (s.length < 2) return NaN; const m = mean(s); return Math.sqrt(mean(s.map(v => (v - m) ** 2))); };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export function angle(a, b, c) { // angle at b, degrees
  const v1 = { x: a.x - b.x, y: a.y - b.y }, v2 = { x: c.x - b.x, y: c.y - b.y };
  const d = Math.hypot(v1.x, v1.y) * Math.hypot(v2.x, v2.y); if (!d) return NaN;
  return Math.acos(Math.max(-1, Math.min(1, (v1.x * v2.x + v1.y * v2.y) / d))) * 180 / Math.PI;
}
function smooth(arr, k = 2) { // centered moving average, ignores NaN
  return arr.map((_, i) => mean(arr.slice(Math.max(0, i - k), i + k + 1)));
}

// Blade direction estimate: from the weapon-side wrist toward the index-finger knuckle.
// MediaPipe does not see the foil itself. Positive = pointing up, 0 = level toward the opponent.
const IDX = { L: 19, R: 20 };
function swordAngle(P, A, dir) {
  const wr = P[A.wr], ix = P[A.wr === 16 ? IDX.R : IDX.L];
  if (wr.v < 0.5 || ix.v < 0.5 || dist(wr, ix) < 1e-6) return NaN;
  return Math.atan2(-(ix.y - wr.y), (ix.x - wr.x) * dir) * 180 / Math.PI;
}

// One live frame (for spoken / sound cues during a drill). dir: +1 facing right in the picture, -1 left.
export function liveCheck(lm, { dir = 1, hand = 'R', W = 1, H = 1 } = {}) {
  if (!lm) return null;
  const P = lm.map(p => ({ x: p.x * W, y: p.y * H, v: p.visibility ?? 1 }));
  if (![23, 24, 25, 26, 27, 28].every(i => P[i].v >= 0.5)) return null;
  const fs = (P[SIDES.R.ank].x - P[SIDES.L.ank].x) * dir >= 0 ? 'R' : 'L', F = SIDES[fs], Bk = SIDES[fs === 'R' ? 'L' : 'R'];
  const L = (dist(P[23], P[25]) + dist(P[25], P[27]) + dist(P[24], P[26]) + dist(P[26], P[28])) / 2;
  return {
    fk: angle(P[F.hip], P[F.knee], P[F.ank]), bk: angle(P[Bk.hip], P[Bk.knee], P[Bk.ank]),
    w: L ? (P[F.ank].x - P[Bk.ank].x) * dir / L : NaN,
    sw: swordAngle(P, SIDES[hand === 'L' ? 'L' : 'R'], dir)
  };
}

export function analyze(series, { hand = 'R', W = 1, H = 1, th = DEFAULT_TH } = {}) {
  const wsd = hand === 'L' ? 'L' : 'R', osd = wsd === 'R' ? 'L' : 'R';
  const pts = series.map(f => f.lm ? f.lm.map(p => ({ x: p.x * W, y: p.y * H, v: p.visibility ?? 1 })) : null);
  const need = [23, 24, 25, 26, 27, 28];
  const ok = pts.map(P => !!P && need.every(i => P[i].v >= 0.5));
  const nValid = ok.filter(Boolean).length;
  const quality = series.length ? nValid / series.length : 0;
  if (nValid < 10) return { ok: false, quality, reason: 'few' };

  // facing direction: the weapon-side ankle is normally the front one
  // facing direction: where the toes point (toe ahead of heel), which does not depend on left/right labels;
  // fall back to the weapon-side ankle being the front one
  const toeDir = Math.sign(median(pts.map((P, i) => ok[i] && P[31].v >= 0.4 && P[29].v >= 0.4 && P[32].v >= 0.4 && P[30].v >= 0.4 ? (P[31].x - P[29].x) + (P[32].x - P[30].x) : NaN)));
  const dir = toeDir || Math.sign(median(pts.map((P, i) => ok[i] ? P[SIDES[wsd].ank].x - P[SIDES[osd].ank].x : NaN))) || 1;
  const L = median(pts.map((P, i) => ok[i] ? (dist(P[23], P[25]) + dist(P[25], P[27]) + dist(P[24], P[26]) + dist(P[26], P[28])) / 2 : NaN));

  const fr = series.map((f, i) => {
    const P = pts[i]; if (!ok[i]) return { t: f.t, ok: false };
    // front leg = the leg whose ankle is further forward (handles left/right label swaps)
    const fs = (P[SIDES.R.ank].x - P[SIDES.L.ank].x) * dir >= 0 ? 'R' : 'L';
    const F = SIDES[fs], Bk = SIDES[fs === 'R' ? 'L' : 'R'], A = SIDES[wsd];
    const hip = { x: (P[23].x + P[24].x) / 2, y: (P[23].y + P[24].y) / 2 };
    const sh = { x: (P[11].x + P[12].x) / 2, y: (P[11].y + P[12].y) / 2 };
    const armVis = [A.sh, A.el, A.wr].every(j => P[j].v >= 0.5);
    const toeVis = P[F.toe].v >= 0.5;
    return {
      t: f.t, ok: true, front: fs,
      w: (P[F.ank].x - P[Bk.ank].x) * dir / L,
      fk: angle(P[F.hip], P[F.knee], P[F.ank]),
      bk: angle(P[Bk.hip], P[Bk.knee], P[Bk.ank]),
      el: armVis ? angle(P[A.sh], P[A.el], P[A.wr]) : NaN,
      hipY: hip.y / L,
      hx: hip.x * dir / L,
      fa: P[F.ank].x * dir / L,
      shin: Math.atan2((P[F.knee].x - P[F.ank].x) * dir, P[F.ank].y - P[F.knee].y) * 180 / Math.PI,
      kot: toeVis ? (P[F.knee].x - P[F.toe].x) * dir / L : NaN,
      lean: Math.atan2((sh.x - hip.x) * dir, hip.y - sh.y) * 180 / Math.PI,
      sw: swordAngle(P, A, dir)
    };
  });
  const col = k => fr.map(f => f.ok ? f[k] : NaN);
  const ws = smooth(col('w')), fas = smooth(col('fa'), 1), els = smooth(col('el'), 1);

  // lunges = clear peaks of stance width
  const g0 = median(ws);
  const thr = Math.max(g0 * 1.5, g0 + 0.35);
  let peaks = [];
  for (let i = 1; i < fr.length - 1; i++) {
    if (!(ws[i] > thr)) continue;
    if (ws[i] >= (ws[i - 1] ?? -1) && ws[i] >= (ws[i + 1] ?? -1)) peaks.push(i);
  }
  const merged = [];
  for (const i of peaks) {
    const last = merged.at(-1);
    if (last !== undefined && fr[i].t - fr[last].t < 0.7) { if (ws[i] > ws[last]) merged[merged.length - 1] = i; }
    else merged.push(i);
  }
  const lunges = merged.map(i => {
    const tp = fr[i].t, win = fr.map((f, j) => j).filter(j => j <= i && fr[j].t >= tp - 1.2);
    // front foot start: last moment before the peak when the front foot was still near its start point
    let footStart = NaN, armTime = NaN;
    const faMin = Math.min(...win.map(j => fas[j]).filter(Number.isFinite));
    for (const j of win) if (fas[j] <= faMin + 0.05) footStart = fr[j].t;
    // arm extended: first moment from the window start to just after the peak when the elbow is extended
    const aw = fr.map((f, j) => j).filter(j => fr[j].t >= tp - 1.2 && fr[j].t <= tp + 0.3);
    const elSeen = aw.some(j => Number.isFinite(els[j]));
    for (const j of aw) if (els[j] >= th.elbowExt) { armTime = fr[j].t; break; }
    const f = fr[i];
    let armFirst = null;
    if (Number.isFinite(footStart) && elSeen) armFirst = Number.isFinite(armTime) ? armTime <= footStart + 0.04 : false;
    return {
      t: tp, w: ws[i], bk: f.bk, fk: f.fk, shin: f.shin, kot: f.kot, lean: f.lean,
      armFirst, armLead: Number.isFinite(armTime) && Number.isFinite(footStart) ? footStart - armTime : NaN,
      okBk: f.bk >= th.lBkMin,
      okShin: f.shin <= th.lShinMax,
      okKot: Number.isFinite(f.kot) ? f.kot <= th.lKotMax : null
    };
  });

  // en garde frames: away from lunges and close to the usual stance width
  const near = t => lunges.some(l => Math.abs(l.t - t) < 0.7);
  const gIdx = fr.map((f, i) => i).filter(i => fr[i].ok && !near(fr[i].t) && Math.abs(ws[i] - g0) < 0.25 * g0);
  const pick = (k, idx) => idx.map(i => fr[i][k]);
  const garde = {
    n: gIdx.length,
    fk: median(pick('fk', gIdx)), bk: median(pick('bk', gIdx)), w: median(gIdx.map(i => ws[i])), lean: median(pick('lean', gIdx))
  };
  garde.okFk = garde.fk >= th.gFkMin && garde.fk <= th.gFkMax;
  garde.okBk = garde.bk >= th.gBkMin && garde.bk <= th.gBkMax;
  garde.okW = garde.w >= th.gWMin && garde.w <= th.gWMax;
  garde.okLean = Math.abs(garde.lean) <= th.leanMax;
  // share of en-garde time with the hips low enough, and with the blade estimate pointing up
  const lowN = gIdx.filter(i => Number.isFinite(fr[i].fk));
  garde.lowPct = lowN.length ? lowN.filter(i => fr[i].fk <= th.hipFkMax).length / lowN.length * 100 : NaN;
  const swN = fr.map((f, i) => i).filter(i => fr[i].ok && !near(fr[i].t) && Number.isFinite(fr[i].sw));
  const swordUpPct = swN.length ? swN.filter(i => fr[i].sw > th.swordUpMax).length / swN.length * 100 : NaN;

  // hip height wobble while moving (outside lunges)
  const mIdx = fr.map((f, i) => i).filter(i => fr[i].ok && !near(fr[i].t));
  const bob = std(smooth(pick('hipY', mIdx), 1)) * 100;

  return {
    ok: true, quality, dir, L, frames: fr, ws, lunges, garde,
    bob, okBob: Number.isFinite(bob) ? bob <= th.bobMax : null, swordUpPct,
    duration: series.length ? series.at(-1).t - series[0].t : 0
  };
}

// ---- Reaction game "back straight, step back" (react.html) ----
// After a signal, the fencer should step back without bending the upper body forward (ducking).
export const REACT_TH = {
  back: 0.15,      // hips must travel back at least this far (x leg length) to count as a step back
  win: 1.5,        // judged during this many seconds after the signal
  leanUp: 15,      // ducking: upper body leans forward this much more than before the signal (deg)
  leanAbs: 35,     // ducking: or leans forward more than this at any moment (deg)
  trunkDrop: 0.25, // ducking: or the shoulders drop toward the hips by this share of the trunk height
  gardeFk: 150     // counts as "en garde" when the front knee is bent more than this (deg)
};

// One frame, for the reaction game. dir: +1 facing right in the picture, -1 left.
// hx: hip position along the facing direction (leg lengths), lean: upper body forward lean (deg, + = toward the opponent),
// trunk: shoulder height above the hips (leg lengths), fk: front knee angle, w: stance width.
export function reactMetrics(lm, { dir = 1, W = 1, H = 1 } = {}) {
  if (!lm) return null;
  const P = lm.map(p => ({ x: p.x * W, y: p.y * H, v: p.visibility ?? 1 }));
  if (![11, 12, 23, 24, 25, 26, 27, 28].every(i => P[i].v >= 0.5)) return null;
  const L = (dist(P[23], P[25]) + dist(P[25], P[27]) + dist(P[24], P[26]) + dist(P[26], P[28])) / 2;
  if (!L) return null;
  const hip = { x: (P[23].x + P[24].x) / 2, y: (P[23].y + P[24].y) / 2 }, sh = { x: (P[11].x + P[12].x) / 2, y: (P[11].y + P[12].y) / 2 };
  const fs = (P[SIDES.R.ank].x - P[SIDES.L.ank].x) * dir >= 0 ? 'R' : 'L', F = SIDES[fs], Bk = SIDES[fs === 'R' ? 'L' : 'R'];
  return {
    hx: hip.x * dir / L,
    lean: Math.atan2((sh.x - hip.x) * dir, hip.y - sh.y) * 180 / Math.PI,
    trunk: (hip.y - sh.y) / L,
    fk: angle(P[F.hip], P[F.knee], P[F.ank]),
    w: (P[F.ank].x - P[Bk.ank].x) * dir / L
  };
}

// En garde: knees bent, feet apart, upper body not bent over.
export const inGarde = (m, th = REACT_TH) => !!m && m.fk <= th.gardeFk && m.w >= 0.35 && m.w <= 1.4 && m.lean < th.leanAbs;

// Judge one signal. frames: [{t, m}] with m from reactMetrics (or null). sigT: time of the signal.
// kind: 'good' = stepped back, back straight / 'duck' = bent forward / 'stay' = did not step back / null = not seen
export function judgeReaction(frames, sigT, th = REACT_TH) {
  const pre = frames.filter(f => f.m && f.t >= sigT - 0.5 && f.t <= sigT);
  const win = frames.filter(f => f.t > sigT && f.t <= sigT + th.win);
  const seenWin = win.filter(f => f.m);
  const out = { t: sigT, kind: null, seen: false, back: NaN, react: NaN, leanBase: NaN, leanMax: NaN, trunkRatio: NaN };
  if (pre.length < 3 || seenWin.length < 5) return out;
  out.seen = true;
  const base = { hx: median(pre.map(f => f.m.hx)), lean: median(pre.map(f => f.m.lean)), trunk: median(pre.map(f => f.m.trunk)) };
  // 3-frame moving average to keep single bad detections from deciding the result
  const sm = k => seenWin.map((f, i) => mean(seenWin.slice(Math.max(0, i - 1), i + 2).map(g => g.m[k])));
  const hx = sm('hx'), lean = sm('lean'), trunk = sm('trunk');
  const rel = hx.map(v => v - base.hx);
  out.back = -Math.min(...rel);
  const ri = rel.findIndex(v => v <= -0.08);
  out.react = ri >= 0 ? seenWin[ri].t - sigT : NaN;
  out.leanBase = base.lean; out.leanMax = Math.max(...lean);
  out.trunkRatio = base.trunk > 0 ? Math.min(...trunk) / base.trunk : NaN;
  const duck = out.leanMax - base.lean >= th.leanUp || out.leanMax >= th.leanAbs || out.trunkRatio <= 1 - th.trunkDrop;
  out.duck = duck; out.stepped = out.back >= th.back;
  out.kind = duck ? 'duck' : out.stepped ? 'good' : 'stay';
  return out;
}

// Drill analysis: commands called at known times, checked against the pose series.
// events: [{t, id, fr, dx}] where dx is the expected net hip travel (m, + forward) of that command.
// Movement thresholds are in leg lengths. Reaction time includes the speech delay of the device.
export function analyzeDrill(series, events, opts = {}) {
  const r = analyze(series, opts);
  if (!r.ok) return { ...r, cmds: [] };
  const fr = r.frames, hx = fr.map(f => f.ok ? f.hx : NaN), hxs = hx.map((_, i) => mean(hx.slice(Math.max(0, i - 2), i + 3)));
  const at = (t0, t1) => fr.map((f, i) => i).filter(i => fr[i].t >= t0 && fr[i].t < t1 && Number.isFinite(hxs[i]));
  const cmds = events.map((e, k) => {
    const tEnd = Math.min(events[k + 1]?.t ?? Infinity, e.t + 3);
    const pre = at(e.t - 0.25, e.t + 0.05), win = at(e.t, tEnd);
    const base = median(pre.map(i => hxs[i])), wBase = median(pre.map(i => r.ws[i]));
    const out = { t: e.t, id: e.id, fr: e.fr, dx: e.dx, react: NaN, dirOk: null, still: null, lunge: null, seen: win.length >= 5 && Number.isFinite(base) };
    if (!out.seen) return out;
    // reaction: first clear change of hip position or stance width
    for (const i of win) { if (Math.abs(hxs[i] - base) > 0.08 || (Number.isFinite(wBase) && r.ws[i] - wBase > 0.2)) { out.react = fr[i].t - e.t; break; } }
    const tail = win.slice(-Math.max(3, Math.round(win.length / 5)));
    const moved = median(tail.map(i => hxs[i])) - base;
    out.moved = moved;
    if (e.id === 'halte') { out.still = Math.max(...win.map(i => Math.abs(hxs[i] - base))) < 0.1; out.react = NaN; }
    else if (Math.abs(e.dx) >= 0.25) out.dirOk = Math.sign(moved) === Math.sign(e.dx) && Math.abs(moved) > 0.08;
    out.lunge = r.lunges.find(l => l.t >= e.t && l.t < tEnd) || null;
    return out;
  });
  return { ...r, cmds };
}
