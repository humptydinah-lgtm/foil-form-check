import { analyze, DEFAULT_TH } from './analysis.js';

const MP_VER = '0.10.21';
const LOCAL = new URLSearchParams(location.search).has('local'); // dev: serve MediaPipe from ./vendor
const MP_BASE = LOCAL ? new URL('./vendor/', location.href).href : `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VER}/`;
const MODEL = LOCAL ? new URL('./vendor/pose_landmarker_lite.task', location.href).href
  : 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

const $ = id => document.getElementById(id);
const vid = $('vid'), ov = $('ov'), ctx = ov.getContext('2d');
const msg = t => { $('msg').textContent = t; };

/* ---------- settings ---------- */
const TH_LABELS = {
  gFkMin: '構え：前膝の角度 下限（°）', gFkMax: '構え：前膝の角度 上限（°）',
  gBkMin: '構え：後ろ膝の角度 下限（°）', gBkMax: '構え：後ろ膝の角度 上限（°）',
  gWMin: '構え：足幅 下限（脚の長さ比）', gWMax: '構え：足幅 上限（脚の長さ比）',
  leanMax: '構え：上体の傾き 上限（°）',
  lBkMin: 'ファント：後ろ膝の角度 下限（°）', lShinMax: 'ファント：前すねの前傾 上限（°）',
  lKotMax: 'ファント：膝がつま先より前に出る量 上限（脚の長さ比）',
  elbowExt: '腕が伸びたとみなす肘の角度（°）', bobMax: '足さばき中の腰の上下ぶれ 上限（%）'
};
let th = { ...DEFAULT_TH };
try { Object.assign(th, JSON.parse(localStorage.getItem('ffc-th') || '{}')); } catch (e) {}
try { const h = localStorage.getItem('ffc-hand'); if (h) $('hand').value = h; } catch (e) {}
$('hand').addEventListener('change', () => { try { localStorage.setItem('ffc-hand', $('hand').value); } catch (e) {} if (lastSeries) runAnalysis(lastSeries); });
function drawTh() {
  $('th').innerHTML = Object.keys(DEFAULT_TH).map(k => `<label for="th-${k}">${TH_LABELS[k]}</label><input id="th-${k}" data-k="${k}" type="number" step="any" value="${th[k]}">`).join('') +
    '<button type="button" id="thReset">初期値に戻す</button>';
}
drawTh();
$('th').addEventListener('change', e => {
  const k = e.target.dataset.k; if (!k) return; const v = parseFloat(e.target.value); if (!Number.isFinite(v)) return;
  th[k] = v; try { localStorage.setItem('ffc-th', JSON.stringify(th)); } catch (e) {} if (lastSeries) runAnalysis(lastSeries, false);
});
$('th').addEventListener('click', e => {
  if (e.target.id !== 'thReset') return; th = { ...DEFAULT_TH }; try { localStorage.removeItem('ffc-th'); } catch (e) {} drawTh(); if (lastSeries) runAnalysis(lastSeries, false);
});

/* ---------- model ---------- */
let landmarker = null, lastTs = 0;
async function getLandmarker() {
  if (landmarker) return landmarker;
  msg('骨格推定モデルを読み込み中…（初回のみ、通信環境で数十秒）');
  const { FilesetResolver, PoseLandmarker } = await import(MP_BASE + 'vision_bundle.mjs');
  const fs = await FilesetResolver.forVisionTasks(MP_BASE + 'wasm');
  const opts = d => ({ baseOptions: { modelAssetPath: MODEL, delegate: d }, runningMode: 'VIDEO', numPoses: 1, minPoseDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });
  try { landmarker = await PoseLandmarker.createFromOptions(fs, opts('GPU')); }
  catch (e) { landmarker = await PoseLandmarker.createFromOptions(fs, opts('CPU')); }
  return landmarker;
}
function detect(ts) {
  lastTs = Math.max(lastTs + 1, Math.round(ts));
  const r = landmarker.detectForVideo(vid, lastTs);
  return r.landmarks?.[0] ? r.landmarks[0].map(p => ({ x: p.x, y: p.y, visibility: p.visibility ?? 1 })) : null;
}

/* ---------- overlay ---------- */
const BONES = [[11, 12], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [27, 29], [29, 31], [27, 31], [24, 26], [26, 28], [28, 30], [30, 32], [28, 32], [11, 13], [13, 15], [12, 14], [14, 16]];
function fitCanvas() {
  const r = ov.getBoundingClientRect(), d = devicePixelRatio || 1;
  if (ov.width !== Math.round(r.width * d) || ov.height !== Math.round(r.height * d)) { ov.width = Math.round(r.width * d); ov.height = Math.round(r.height * d); }
  // the video is letterboxed by object-fit: contain
  const vw = vid.videoWidth || 16, vh = vid.videoHeight || 9, s = Math.min(ov.width / vw, ov.height / vh);
  return { s, ox: (ov.width - vw * s) / 2, oy: (ov.height - vh * s) / 2, vw, vh, d };
}
function drawPose(lm, frame) {
  const g = fitCanvas(); ctx.clearRect(0, 0, ov.width, ov.height); if (!lm) return;
  const P = i => [g.ox + lm[i].x * g.vw * g.s, g.oy + lm[i].y * g.vh * g.s];
  const hand = $('hand').value, front = frame?.front;
  const sideOf = i => (i % 2 ? 'L' : 'R');
  ctx.lineCap = 'round'; ctx.lineWidth = 4 * g.d;
  for (const [a, b] of BONES) {
    if ((lm[a].visibility ?? 1) < 0.4 || (lm[b].visibility ?? 1) < 0.4) continue;
    const legBone = b >= 25, armBone = b >= 13 && b <= 16;
    let c = '#ffffff';
    if (legBone && front) c = sideOf(b) === front ? '#ff4d5e' : '#8fb4ff';
    if (armBone && sideOf(b) === hand) c = '#3ddc7a';
    ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(...P(a)); ctx.lineTo(...P(b)); ctx.stroke();
  }
  ctx.fillStyle = '#fff';
  for (const i of [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28, 31, 32]) if ((lm[i].visibility ?? 1) >= 0.4) { const [x, y] = P(i); ctx.beginPath(); ctx.arc(x, y, 4 * g.d, 0, 7); ctx.fill(); }
}
function fullBody(lm) { return !!lm && [11, 12, 23, 24, 25, 26, 27, 28].every(i => (lm[i].visibility ?? 0) >= 0.5) && lm.every(p => p.x > -0.02 && p.x < 1.02); }

/* ---------- camera + recording ---------- */
let stream = null, liveOn = false, rec = null, chunks = [], recSeries = null, recStart = 0;
$('cam').addEventListener('click', async () => {
  if (stream) { stopCam(); return; }
  try {
    await getLandmarker();
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: $('facing').value, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
  } catch (e) { msg('カメラを起動できない：' + (e.message || e.name) + '。ブラウザのカメラ許可を確認。'); stream = null; return; }
  clearResults(); vid.srcObject = stream; vid.controls = false; await vid.play();
  $('empty').style.display = 'none'; $('live').style.display = 'block'; $('cam').textContent = 'カメラを止める'; $('recBtn').disabled = false;
  msg('全身が枠に入ると「全身OK」になる。真横から撮る。'); liveOn = true; requestAnimationFrame(liveLoop);
});
function stopCam() {
  liveOn = false; stream?.getTracks().forEach(t => t.stop()); stream = null; vid.srcObject = null;
  $('live').style.display = 'none'; $('cam').textContent = 'カメラを起動'; $('recBtn').disabled = true; ctx.clearRect(0, 0, ov.width, ov.height);
}
function liveLoop(now) {
  if (!liveOn) return;
  if (vid.readyState >= 2) {
    const lm = detect(now); drawPose(lm);
    const okb = fullBody(lm); $('live').textContent = okb ? '全身OK' : '全身が映っていない'; $('live').style.color = okb ? '#3ddc7a' : '#ffb3bb';
    if (recSeries) recSeries.push({ t: (now - recStart) / 1000, lm });
  }
  requestAnimationFrame(liveLoop);
}
$('recBtn').addEventListener('click', () => {
  if (rec) { rec.stop(); return; }
  const types = ['video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
  const type = types.find(t => window.MediaRecorder?.isTypeSupported?.(t));
  try { rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined); } catch (e) { msg('この端末では録画できない。「動画を選ぶ」から撮影済みの動画を使う。'); return; }
  chunks = []; recSeries = []; recStart = performance.now();
  rec.ondataavailable = e => e.data.size && chunks.push(e.data);
  rec.onstop = () => {
    const series = recSeries; recSeries = null; rec = null;
    const blob = new Blob(chunks, { type: chunks[0]?.type || type || 'video/webm' });
    stopCam(); $('rec').style.display = 'none'; $('recBtn').textContent = '録画開始'; $('recBtn').classList.remove('stop');
    showPlayback(URL.createObjectURL(blob)); runAnalysis(series);
  };
  rec.start(500); $('rec').style.display = 'block'; $('recBtn').textContent = '録画停止'; $('recBtn').classList.add('stop');
  setTimeout(() => { if (rec) rec.stop(); }, 60000);
});

/* ---------- file analysis ---------- */
$('file').addEventListener('change', async e => {
  const f = e.target.files?.[0]; if (!f) return; e.target.value = '';
  if (stream) stopCam(); clearResults();
  try { await getLandmarker(); } catch (err) { msg('モデルを読み込めない：' + (err.message || err)); return; }
  const url = URL.createObjectURL(f); showPlayback(url, false);
  await new Promise((res, rej) => { vid.onloadedmetadata = res; vid.onerror = () => rej(new Error('この動画形式は読めない')); }).catch(err => { msg(err.message); });
  if (!vid.duration || !Number.isFinite(vid.duration)) { msg('動画の長さを読めない。別の形式で保存し直す。'); return; }
  const dur = Math.min(vid.duration, 60), step = 1 / 30, series = [];
  const pg = $('prog'); pg.style.display = 'block'; pg.max = dur;
  vid.pause();
  for (let t = 0; t <= dur; t += step) {
    await seek(t);
    series.push({ t, lm: detect(t * 1000 + 1) });
    if (series.length % 6 === 0) { pg.value = t; msg(`解析中… ${Math.round(t / dur * 100)}%`); drawPose(series.at(-1).lm); }
  }
  pg.style.display = 'none';
  if (vid.duration > 60) msg('60秒を超えた分は解析していない。');
  await seek(0); runAnalysis(series);
});
function seek(t) { return new Promise(res => { const done = () => { vid.removeEventListener('seeked', done); res(); }; vid.addEventListener('seeked', done); vid.currentTime = t; setTimeout(done, 3000); }); }

/* ---------- playback with overlay ---------- */
let lastSeries = null, result = null;
function showPlayback(url, controls = true) {
  vid.srcObject = null; vid.src = url; vid.controls = controls; vid.muted = true; $('empty').style.display = 'none';
  vid.ontimeupdate = null;
}
function frameAt(t) {
  const s = lastSeries; if (!s?.length) return -1;
  let lo = 0, hi = s.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (s[m].t < t) lo = m + 1; else hi = m; }
  return lo;
}
function playbackLoop() {
  if (lastSeries && !liveOn) {
    const i = frameAt(vid.currentTime);
    if (i >= 0) drawPose(lastSeries[i].lm, result?.frames?.[i]);
    drawChart();
  }
  requestAnimationFrame(playbackLoop);
}
requestAnimationFrame(playbackLoop);

/* ---------- results ---------- */
function clearResults() { lastSeries = null; result = null; $('results').style.display = 'none'; }
const f0 = v => Number.isFinite(v) ? Math.round(v) : '—', f2 = v => Number.isFinite(v) ? v.toFixed(2) : '—', f1 = v => Number.isFinite(v) ? v.toFixed(1) : '—';
const tag = ok => ok === null || ok === undefined ? '<span class="tag na">判定不可</span>' : ok ? '<span class="tag ok">OK</span>' : '<span class="tag ng">要確認</span>';
const row = (label, val, unit, ok, ref) => `<div class="row"><span>${label}</span><span><b>${val}</b> ${unit}</span>${tag(ok)}<span class="ref">${ref}</span></div>`;

function runAnalysis(series, save = true) {
  lastSeries = series;
  const W = vid.videoWidth || 1280, H = vid.videoHeight || 720;
  const r = result = analyze(series, { hand: $('hand').value, W, H, th });
  $('results').style.display = 'block'; vid.controls = true;
  if (!r.ok) { $('warn').innerHTML = '<p class="warn">人の骨格をほとんど検出できなかった。全身が入る距離・明るさ・真横からの角度で撮り直す。</p>'; $('cards').innerHTML = ''; $('lt').innerHTML = ''; msg('解析できなかった。'); return; }
  const warns = [];
  if (r.quality < 0.7) warns.push(`骨格を検出できたのは全体の${Math.round(r.quality * 100)}%。数値の信頼性は低い。撮り直しを推奨。`);
  if (r.garde.n < 15) warns.push('構えの時間が短く、構えの数値は参考程度。');
  if (!r.lunges.length) warns.push('ファントを検出できなかった（足幅がはっきり広がる動きがない）。');
  $('warn').innerHTML = warns.map(w => `<p class="warn">${w}</p>`).join('');
  const g = r.garde, L = r.lunges;
  const cnt = k => L.filter(l => l[k] === true).length, cntN = k => L.filter(l => l[k] !== null && l[k] !== undefined).length;
  const share = k => cntN(k) ? `${cnt(k)}/${cntN(k)}` : '—';
  const allOk = k => cntN(k) ? cnt(k) === cntN(k) : null;
  $('cards').innerHTML = `
  <div class="card"><h3>構え（En garde）</h3>
    ${row('前膝の角度', f0(g.fk), '°', g.okFk, `基準 ${th.gFkMin}〜${th.gFkMax}°（180°＝伸びきり）`)}
    ${row('後ろ膝の角度', f0(g.bk), '°', g.okBk, `基準 ${th.gBkMin}〜${th.gBkMax}°`)}
    ${row('足幅', f2(g.w), '×脚長', g.okW, `基準 ${th.gWMin}〜${th.gWMax}（足首の間隔 ÷ 脚の長さ）`)}
    ${row('上体の傾き', f0(g.lean), '°', g.okLean, `基準 ±${th.leanMax}°以内（＋＝前傾）`)}
  </div>
  <div class="card"><h3>ファント（Fente）${L.length}回</h3>
    ${row('腕が先に伸びた', share('armFirst'), '回', allOk('armFirst'), '肘が伸びきってから前足が動き出したか')}
    ${row('後ろ脚が伸びた', share('okBk'), '回', allOk('okBk'), `後ろ膝 ${th.lBkMin}°以上`)}
    ${row('前すねが立っている', share('okShin'), '回', allOk('okShin'), `前すねの前傾 ${th.lShinMax}°以内`)}
    ${row('膝がつま先を越えない', share('okKot'), '回', allOk('okKot'), 'つま先が映っていない回は判定不可')}
  </div>
  <div class="card"><h3>足さばき（Marche / Rompez）</h3>
    ${row('腰の上下ぶれ', f1(r.bob), '%', r.okBob, `基準 ${th.bobMax}%以内（脚の長さに対する標準偏差）`)}
    ${row('骨格を検出できた割合', Math.round(r.quality * 100), '%', r.quality >= 0.7, '70%未満は撮り直し推奨')}
    ${row('解析した長さ', f1(r.duration), '秒', null, '')}
  </div>`;
  $('lt').innerHTML = L.length ? `<thead><tr><th>時刻</th><th>腕が先</th><th>後ろ膝</th><th>前すね</th><th>膝とつま先</th><th>足幅</th><th></th></tr></thead><tbody>${L.map((l, i) => `<tr>
    <td>${f1(l.t)}秒</td><td>${l.armFirst === null ? '—' : l.armFirst ? 'OK' : '足が先'}${Number.isFinite(l.armLead) ? `（${l.armLead >= 0 ? '+' : ''}${l.armLead.toFixed(2)}秒）` : ''}</td>
    <td>${f0(l.bk)}° ${l.okBk ? 'OK' : '要確認'}</td><td>${f0(l.shin)}° ${l.okShin ? 'OK' : '要確認'}</td>
    <td>${l.okKot === null ? '—' : l.okKot ? 'OK' : '越えている'}</td><td>${f2(l.w)}</td><td><button type="button" data-t="${l.t}">見る</button></td></tr>`).join('')}</tbody>` : '<tbody><tr><td>なし</td></tr></tbody>';
  msg('解析完了。動画を再生すると骨格が重なる（赤＝前脚、青＝後ろ脚、緑＝剣の腕）。');
  if (save) saveHist(r);
  drawChart(true);
}
$('lt').addEventListener('click', e => { const t = parseFloat(e.target.dataset?.t); if (Number.isFinite(t)) { vid.pause(); vid.currentTime = Math.max(0, t - 0.8); vid.play().catch(() => {}); } });

/* ---------- chart ---------- */
const cv = $('chart');
function drawChart() {
  const r = result; if (!r?.ok || $('results').style.display === 'none') return;
  const d = devicePixelRatio || 1, w = cv.clientWidth * d, h = cv.clientHeight * d; if (!w) return;
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const c = cv.getContext('2d'), fr = r.frames, t0 = fr[0].t, t1 = fr.at(-1).t || 1, X = t => (t - t0) / (t1 - t0 || 1) * w;
  c.clearRect(0, 0, w, h); c.fillStyle = '#2b2f36'; c.fillRect(0, 0, w, h);
  c.strokeStyle = '#ffffff55'; c.lineWidth = 1 * d;
  for (const l of r.lunges) { c.beginPath(); c.moveTo(X(l.t), 0); c.lineTo(X(l.t), h); c.stroke(); }
  const line = (vals, lo, hi, col, lw) => { c.strokeStyle = col; c.lineWidth = lw * d; c.beginPath(); let pen = false; vals.forEach((v, i) => { if (!Number.isFinite(v)) { pen = false; return; } const x = X(fr[i].t), y = h - 8 * d - (v - lo) / (hi - lo) * (h - 16 * d); pen ? c.lineTo(x, y) : c.moveTo(x, y); pen = true; }); c.stroke(); };
  line(r.ws, 0, 2.2, '#ff4d5e', 2.5);
  line(fr.map(f => f.ok ? f.fk : NaN), 60, 185, '#ffffff', 1.5);
  c.fillStyle = '#ffd34d'; c.fillRect(X(vid.currentTime) - d, 0, 2 * d, h);
  c.fillStyle = '#c9ced8'; c.font = `${12 * d}px sans-serif`; c.fillText(`${(t1 - t0).toFixed(1)}秒`, w - 50 * d, h - 6 * d);
}
cv.addEventListener('click', e => { const r = result; if (!r?.ok) return; const b = cv.getBoundingClientRect(), fr = r.frames; vid.currentTime = fr[0].t + (e.clientX - b.left) / b.width * (fr.at(-1).t - fr[0].t); });

/* ---------- history ---------- */
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
function loadHist() { try { return JSON.parse(localStorage.getItem('ffc-hist') || '[]'); } catch (e) { return []; } }
function saveHist(r) {
  const L = r.lunges, h = loadHist();
  h.unshift({ at: Date.now(), date: today(), fk: r.garde.fk, bk: r.garde.bk, w: r.garde.w, n: L.length, arm: L.filter(l => l.armFirst).length, armN: L.filter(l => l.armFirst !== null).length, bob: r.bob, q: r.quality });
  try { localStorage.setItem('ffc-hist', JSON.stringify(h.slice(0, 100))); } catch (e) {}
  drawHist();
}
function drawHist() {
  const h = loadHist();
  $('hist').innerHTML = h.length ? `<thead><tr><th>日付</th><th>構え 前膝</th><th>後ろ膝</th><th>足幅</th><th>ファント</th><th>腕が先</th><th>腰ぶれ</th></tr></thead><tbody>${h.slice(0, 20).map(x => `<tr><td>${x.date}</td><td>${f0(x.fk)}°</td><td>${f0(x.bk)}°</td><td>${f2(x.w)}</td><td>${x.n}回</td><td>${x.armN ? x.arm + '/' + x.armN : '—'}</td><td>${f1(x.bob)}%</td></tr>`).join('')}</tbody>` : '<tbody><tr><td>まだ記録なし</td></tr></tbody>';
}
drawHist();
