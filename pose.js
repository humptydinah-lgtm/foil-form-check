// Shared: MediaPipe pose model loading, detection and skeleton drawing.
const MP_VER = '0.10.21';
const LOCAL = new URLSearchParams(location.search).has('local'); // dev: serve MediaPipe from ./vendor
const MP_BASE = LOCAL ? new URL('./vendor/', location.href).href : `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VER}/`;
const MODEL = LOCAL ? new URL('./vendor/pose_landmarker_lite.task', location.href).href
  : 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

let landmarker = null, loading = null, lastTs = 0;
export function getLandmarker() {
  if (landmarker) return Promise.resolve(landmarker);
  if (loading) return loading;
  loading = (async () => {
    const { FilesetResolver, PoseLandmarker } = await import(MP_BASE + 'vision_bundle.mjs');
    const fs = await FilesetResolver.forVisionTasks(MP_BASE + 'wasm');
    const opts = d => ({ baseOptions: { modelAssetPath: MODEL, delegate: d }, runningMode: 'VIDEO', numPoses: 1, minPoseDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });
    try { landmarker = await PoseLandmarker.createFromOptions(fs, opts('GPU')); }
    catch (e) { landmarker = await PoseLandmarker.createFromOptions(fs, opts('CPU')); }
    return landmarker;
  })();
  loading.catch(() => { loading = null; });
  return loading;
}
export function detect(video, ts) {
  lastTs = Math.max(lastTs + 1, Math.round(ts));
  const r = landmarker.detectForVideo(video, lastTs);
  return r.landmarks?.[0] ? r.landmarks[0].map(p => ({ x: p.x, y: p.y, visibility: p.visibility ?? 1 })) : null;
}

const BONES = [[11, 12], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [27, 29], [29, 31], [27, 31], [24, 26], [26, 28], [28, 30], [30, 32], [28, 32], [11, 13], [13, 15], [12, 14], [14, 16]];
// Draws on a canvas laid over a video shown with object-fit: contain.
export function drawPose(cv, video, lm, { hand = 'R', front } = {}) {
  const ctx = cv.getContext('2d'), r = cv.getBoundingClientRect(), d = devicePixelRatio || 1;
  if (cv.width !== Math.round(r.width * d) || cv.height !== Math.round(r.height * d)) { cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); }
  ctx.clearRect(0, 0, cv.width, cv.height); if (!lm) return;
  const vw = video.videoWidth || 16, vh = video.videoHeight || 9, s = Math.min(cv.width / vw, cv.height / vh), ox = (cv.width - vw * s) / 2, oy = (cv.height - vh * s) / 2;
  const P = i => [ox + lm[i].x * vw * s, oy + lm[i].y * vh * s];
  const sideOf = i => (i % 2 ? 'L' : 'R');
  ctx.lineCap = 'round'; ctx.lineWidth = 4 * d;
  for (const [a, b] of BONES) {
    if ((lm[a].visibility ?? 1) < 0.4 || (lm[b].visibility ?? 1) < 0.4) continue;
    let c = '#ffffff';
    if (b >= 25 && front) c = sideOf(b) === front ? '#ff4d5e' : '#8fb4ff';
    if (b >= 13 && b <= 16 && sideOf(b) === hand) c = '#3ddc7a';
    ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(...P(a)); ctx.lineTo(...P(b)); ctx.stroke();
  }
  ctx.fillStyle = '#fff';
  for (const i of [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28, 31, 32]) if ((lm[i].visibility ?? 1) >= 0.4) { const [x, y] = P(i); ctx.beginPath(); ctx.arc(x, y, 4 * d, 0, 7); ctx.fill(); }
}
export const fullBody = lm => !!lm && [11, 12, 23, 24, 25, 26, 27, 28].every(i => (lm[i].visibility ?? 0) >= 0.5) && lm.every(p => p.x > -0.02 && p.x < 1.02);
// Recording size: 960x540 at most 30fps and about 1 Mbps video (about 8 MB a minute).
export const VIDEO_SIZE = { width: { ideal: 960, max: 1280 }, height: { ideal: 540, max: 720 }, frameRate: { ideal: 30, max: 30 } };
export const REC_OPTS = { videoBitsPerSecond: 1000000, audioBitsPerSecond: 64000 };
export function pickRecorderType() {
  return ['video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(t => window.MediaRecorder?.isTypeSupported?.(t));
}
