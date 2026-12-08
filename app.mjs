import { FistGate, WinkGate, clamp, project, GIFT_ANCHOR, readFace, handPose, snowDrift } from './gestures.mjs?v=show-2';
import { StageEffects } from './effects.mjs?v=show-2';
import { GIFTS, GIFT_PROGRESS_KEY, GiftRotation } from './gifts.mjs?v=show-3';
import { HolidaySound } from './sound.mjs?v=show-2';

const byId = (name) => document.getElementById(name);
const video = byId('camera');
const portrait = byId('portrait');
const cameraButton = byId('camera-action');
const giftButton = byId('gift-action');
const clickBox = byId('stage-hit');
const mode = byId('mode');
const guide = byId('guide');
const guideTitle = guide.querySelector('strong');
const guideText = guide.querySelector('small');
const status = byId('status');
const telemetry = byId('telemetry');
const diagnostics = byId('diagnostics');
const canvas = byId('overlay');
const audioButton = byId('audio-action');
const reactionBar = byId('reaction-tools');
const snowButton = byId('snow-action');
const windButton = byId('wind-action');
const feedback = byId('reaction-feedback');
const giftProgress = byId('gift-progress');
const resetGifts = byId('gift-reset');
function browserStorage() {
  try { return window.localStorage; } catch { return undefined; }
}
const rotation = new GiftRotation(browserStorage());
const sound = new HolidaySound((audioState, fanfarePlaying) => {
  audioButton.dataset.audioState = audioState ?? '';
  audioButton.dataset.fanfarePlaying = String(fanfarePlaying);
});
const fx = new StageEffects(canvas);
const fistGate = new FistGate();
const wink = new WinkGate();
const fixtures = {
  brow:{x:.50,y:.254}, chin:{x:.50,y:.488}, center:{x:.50,y:.34}, nose:{x:.502,y:.358},
  mouth:{x:.502,y:.396}, lowerLip:{x:.501,y:.419},
  mouthSides:[{x:.445,y:.407},{x:.555,y:.406}], faceWidth:.34,
};
const MODEL_ORIGIN = 'https://storage.googleapis.com/mediapipe-models';
const VISION = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21';
const DEFAULT_INFERENCE_INTERVAL = 43;
const motionLimited = matchMedia('(prefers-reduced-motion: reduce)').matches;

let state = { phase: 'idle' };
let source = 'preview';
let session = 0;
let stream;
let trackers;
let face;
let palm;
let pose;
let roll = 0;
let neutralRoll;
let previewWind = 0;
let windActive = 0;
let windDirection = 0;
const giftLayout = GIFT_ANCHOR;
let hover = false;
let progress = 0;
let frameHandle;
let prevRender = 0;
let lastFace = -Infinity;
let lastHand = -Infinity;
let lastInference = -Infinity;
let lastVideoTime = -1;
let faceTurn = true;
let lastDebug = 0;
let debugStatus = {};
let modelInterval = DEFAULT_INFERENCE_INTERVAL;
const timings = { frame: [], face: [], hand: [] };

const hints = {
  idle: ['一份圣诞礼物', '开启相机体验手势，或先用预览试拆。'],
  ready: ['礼盒到了', '把一只手举进画面，先张开手掌。'],
  preview: ['礼盒到了', '点击礼盒下方的「打开礼盒」预览动效。'],
  hover: ['收到，握拳拆礼物', '慢慢握成拳头，停一瞬间。'],
};

function setGuide(title, text) {
  if (guideTitle.textContent !== title) guideTitle.textContent = title;
  if (guideText.textContent !== text) guideText.textContent = text;
}

function refreshRound() {
  giftProgress.textContent = state.phase === 'open'
    ? `第 ${state.gift.round} / ${GIFTS.length} 份`
    : `下一份 ${rotation.nextRound} / ${GIFTS.length}`;
}

function refreshUI() {
  refreshRound();
  const live = source === 'camera';
  mode.lastChild.textContent = live ? ' 摄像头' : source === 'loading' ? ' 正在连接' : ' 预览';
  mode.dataset.live = String(live);
  video.hidden = !live;
  portrait.hidden = live;
  cameraButton.textContent = live ? '关闭相机' : source === 'loading' ? '取消连接' : '开启相机';
  clickBox.hidden = state.phase !== 'ready';
  clickBox.textContent = live ? '点按开盒' : '打开礼盒';
  giftButton.textContent = state.phase === 'idle' ? '模拟送礼' : state.phase === 'open' ? '再送一份' : '重新送礼';
  if (!clickBox.hidden) {
    clickBox.style.left = `${giftLayout.x * 100}%`;
    clickBox.style.top = `min(${giftLayout.y * 100 + 1}%, calc(100% - 88px))`;
  }
  if (state.phase === 'idle') setGuide(...hints.idle);
  if (state.phase === 'ready') {
    const hint = !live ? 'preview' : hover ? 'hover' : 'ready';
    setGuide(...hints[hint]);
  }
  reactionBar.hidden = state.phase !== 'open';
  windButton.hidden = live;
  if (state.phase === 'open') {
    const windHint = live ? '向左或右歪头，雪花会跟着飘。' : '点「试吹一下」改变雪花方向。';
    const snowHint = live ? '闭一只眼约 0.2 秒可加雪。' : '点「再下一场雪」加雪。';
    setGuide(state.gift.name, state.extra ? windHint : windHint + snowHint);
    snowButton.disabled = Boolean(state.extra);
    snowButton.textContent = state.extra ? '雪花已追加' : '再下一场雪';
  }
}

function deliver() {
  sound.stop();
  fx.clear();
  fistGate.clear();
  hover = false;
  progress = 0;
  previewWind = 0;
  windActive = windDirection = 0;
  state = { phase: 'ready', sentAt: performance.now() };
  audioButton.dataset.lastCue = '';
  audioButton.dataset.cueScheduled = 'false';
  void sound.arm();
  refreshUI();
  schedule();
}

function openGift(now) {
  if (state.phase !== 'ready') return;
  state = { ...state, phase: 'open', openAt: now, gift: rotation.take() };
  hover = false;
  progress = 0;
  wink.clear();
  if (state.gift.id === 'snow') fx.snowfall(now,true);
  else {
    fx.burst(giftLayout,state.gift.id === 'sleigh' || state.gift.id === 'tree');
    fx.snowfall(now);
  }
  sound.stop();
  const opened = state;
  void sound.arm().then(() => {
    if (state !== opened || document.hidden) return;
    audioButton.dataset.lastCue = opened.gift.id;
    audioButton.dataset.cueScheduled = String(sound.play(opened.gift.id));
  });
  refreshUI();
}

function addSnow(now) {
  if (state.phase !== 'open' || state.extra) return;
  state.extra = true;
  fx.snowfall(now,true);
  sound.play('wink');
  refreshUI();
}

function updateReactions() {
  if (state.phase !== 'open') return;
  let direction = '雪花垂落';
  if (windActive > 105) direction = '雪正吹向右侧  ›';
  if (windActive < -105) direction = '‹  雪正吹向左侧';
  if (source === 'camera' && !face) direction = '请让眼睛和脸留在画面内';
  if (feedback.textContent !== direction) feedback.textContent = direction;
}

function record(key, value) {
  timings[key].push(value);
  if (timings[key].length > 150) timings[key].shift();
}

function percentile(values, ratio) {
  if (!values.length) return null;
  const sorted = values.slice().sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * ratio) - 1)];
}

function updateDebug(now) {
  if (now - lastDebug < 500) return;
  lastDebug = now;
  const mean = timings.frame.length && timings.frame.reduce((a, b) => a + b, 0) / timings.frame.length;
  debugStatus = {
    mode: source,
    backend: trackers?.delegate ?? 'preview',
    state: state.phase,
    renderFps: mean ? Math.round(1000 / mean) : null,
    handP95: percentile(timings.hand, .95),
    faceP95: percentile(timings.face, .95),
    faceTracked: Boolean(face),
    handTracked: Boolean(palm),
    frames: timings.frame.length,
  };
  canvas.dataset.phase = debugStatus.state;
  canvas.dataset.giftX = String(giftLayout.x);
  canvas.dataset.giftY = String(giftLayout.y);
  canvas.dataset.giftScale = String(giftLayout.scale);
  canvas.dataset.handPose = pose ?? '';
  canvas.dataset.gift = state.gift?.id ?? '';
  canvas.dataset.snowBonus = String(Boolean(state.extra));
  canvas.dataset.wind = windActive < -105 ? 'left' : windActive > 105 ? 'right' : 'calm';
  canvas.dataset.revealReady = String(state.phase === 'open' && now - state.openAt >= 820);
  canvas.dataset.faceTracked = String(debugStatus.faceTracked);
  canvas.dataset.handTracked = String(debugStatus.handTracked);
  if (telemetry.hidden) return;
  const ms = (value) => value == null ? '—' : `${value.toFixed(1)} ms`;
  telemetry.textContent = `${debugStatus.backend} · ${debugStatus.renderFps ?? '—'} FPS\n手部 P95  ${ms(debugStatus.handP95)}\n面部 P95  ${ms(debugStatus.faceP95)}`;
}

async function makeTrackers() {
  const { FilesetResolver, FaceLandmarker, HandLandmarker } = await import(`${VISION}/vision_bundle.mjs`);
  const files = await FilesetResolver.forVisionTasks(`${VISION}/wasm`);
  async function initialize(delegate) {
    const makeOptions = (name) => ({
      baseOptions: { modelAssetPath: `${MODEL_ORIGIN}/${name}/${name}/float16/1/${name}.task`, delegate },
      runningMode: 'VIDEO',
    });
    const faceModel = await FaceLandmarker.createFromOptions(files, {
      ...makeOptions('face_landmarker'), numFaces: 1, outputFaceBlendshapes: true,
      minFaceDetectionConfidence: .55, minTrackingConfidence: .55,
    });
    try {
      const handModel = await HandLandmarker.createFromOptions(files, {
        ...makeOptions('hand_landmarker'), numHands: 1,
        minHandDetectionConfidence: .54, minHandPresenceConfidence: .54, minTrackingConfidence: .54,
      });
      return { faceModel, handModel, delegate };
    } catch (error) {
      faceModel.close();
      throw error;
    }
  }
  try { return await initialize('GPU'); }
  catch { return initialize('CPU'); }
}

function closeTrackers(value) {
  value?.faceModel.close();
  value?.handModel.close();
}

function stopCamera(message = '') {
  session++;
  stream?.getTracks().forEach((track) => track.stop());
  stream = undefined;
  video.srcObject = null;
  closeTrackers(trackers);
  trackers = undefined;
  source = 'preview';
  face = undefined;
  palm = pose = undefined;
  roll = 0;
  neutralRoll = undefined;
  previewWind = windActive = 0;
  sound.stop();
  lastFace = lastHand = lastInference = -Infinity;
  lastVideoTime = -1;
  modelInterval = DEFAULT_INFERENCE_INTERVAL;
  state = { phase: 'idle' };
  status.textContent = message;
  fx.clear();
  fistGate.clear();
  wink.clear();
  refreshUI();
  schedule();
}

async function startCamera() {
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
    status.textContent = '相机需要在 HTTPS 链接或本机 localhost 中打开。';
    return;
  }
  const run = ++session;
  source = 'loading';
  status.textContent = '请允许访问摄像头。首次开启需要下载识别模型。';
  refreshUI();
  try {
    const nextStream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: 'user', width: { ideal: 640, max: 960 }, height: { ideal: 480, max: 720 }, frameRate: { ideal: 30, max: 30 } },
    });
    if (run !== session) {
      nextStream.getTracks().forEach((track) => track.stop());
      return;
    }
    stream = nextStream;
    video.srcObject = stream;
    video.hidden = false;
    await video.play();
    const nextTrackers = await makeTrackers();
    if (run !== session) { closeTrackers(nextTrackers); return; }
    trackers = nextTrackers;
    stream.getVideoTracks()[0].addEventListener('ended', () => {
      if (run === session) stopCamera('摄像头已断开，可重新开启。');
    });
    source = 'camera';
    state = { phase: 'idle' };
    fistGate.clear();
    wink.clear();
    fx.clear();
    timings.face.length = 0;
    timings.hand.length = 0;
    timings.frame.length = 0;
    prevRender = 0;
    status.textContent = '先「模拟送礼」，再张开一只手，看到提示后握拳。';
    refreshUI();
    schedule();
  } catch (error) {
    if (run !== session) return;
    const messages = {
      NotAllowedError: '摄像头权限未开启。允许访问并重试，或用预览试拆。',
      NotFoundError: '未找到摄像头。可以先用预览试拆。',
      NotReadableError: '摄像头暂不可用。关闭可能占用相机的应用后重试。',
    };
    stopCamera(messages[error.name] || '相机或识别模型加载失败。请检查网络后重试。');
  }
}

function infer(now) {
  if (source !== 'camera' || document.hidden || now - lastInference < modelInterval || video.readyState < 2 || lastVideoTime === video.currentTime) return;
  lastInference = now;
  lastVideoTime = video.currentTime;
  const map = (point) => project(point,video.videoWidth,video.videoHeight,fx.w,fx.h,true);
  const start = performance.now();
  if (state.phase !== 'ready' || faceTurn) {
    const result = trackers.faceModel.detectForVideo(video, now);
    const nextFace = readFace(result.faceLandmarks[0], result.faceBlendshapes?.[0]?.categories, map,video.videoWidth/video.videoHeight);
    if (nextFace) {
      face = nextFace;
      lastFace = now;
      const [a, b] = face.eyes;
      const measured = Math.atan2((b.y - a.y) * fx.h, (b.x - a.x) * fx.w);
      roll = roll * .57 + measured * .43;
      if (neutralRoll === undefined) neutralRoll = measured;
      else if (state.phase === 'idle' && Math.abs(measured-neutralRoll) < .12)
        neutralRoll += (measured-neutralRoll)*.045;
      if (state.phase === 'open' && !state.extra &&
          wink.sample(face.eyeL,face.eyeR,now,face.openness)) addSnow(now);
    }
    record('face',performance.now() - start);
  } else {
    const result = trackers.handModel.detectForVideo(video, now);
    const sample = handPose(result.landmarks[0],result.worldLandmarks?.[0],video.videoWidth,video.videoHeight,map);
    palm = sample?.palm;
    pose = sample?.pose;
    if (sample) lastHand = now;
    const before = hover;
    const decision = fistGate.sample(pose,now);
    hover = decision.armed;
    progress = decision.progress;
    if (decision.opened) openGift(now);
    else if (before !== hover) refreshUI();
    record('hand',performance.now() - start);
  }
  faceTurn = !faceTurn;
  const cost = performance.now() - start;
  modelInterval = modelInterval * .86 + clamp(cost * 1.72, DEFAULT_INFERENCE_INTERVAL, 114) * .14;
}

function render(now) {
  frameHandle = undefined;
  if (prevRender && now - prevRender < 110) record('frame',now - prevRender);
  prevRender = now;
  try { infer(now); }
  catch { stopCamera('识别器暂停。可以重新开启相机，或立即试拆预览。'); return; }
  if (source === 'camera') {
    if (now - lastFace > 360) {
      face = undefined;
      roll *= .91;
    }
    if (now - lastHand > 260 && hover) {
      palm = pose = undefined;
      hover = false;
      progress = 0;
      fistGate.clear();
      refreshUI();
    }

  }
  if (state.phase === 'open' && now - state.openAt >= state.gift.duration) {
    state = { phase: 'idle' };
    fx.clear();
    sound.stop();
    refreshUI();
  }
  const windTarget = source === 'camera' ? (face ? snowDrift(roll,neutralRoll) : 0) : previewWind;
  windActive += (windTarget-windActive)*.22;
  if (state.phase === 'open') {
    const direction = windActive < -105 ? -1 : windActive > 105 ? 1 : 0;
    if (direction && windDirection !== direction) fx.snowfall(now);
    windDirection = direction;
    updateReactions();
  }
  fx.render({
    now,state,box:giftLayout,face:source === 'camera' ? face : fixtures,roll,hover,
    palm:now-lastHand < 260 ? palm : undefined,progress,wind:motionLimited ? windActive*.48 : windActive,
  });
  updateDebug(now);
  if (source === 'camera' || state.phase !== 'idle') schedule();
}

function schedule() { frameHandle ??= requestAnimationFrame(render); }

cameraButton.addEventListener('click', () => source === 'preview' ? void startCamera() : stopCamera());
giftButton.addEventListener('click', deliver);
resetGifts.addEventListener('click', () => {
  rotation.remember(0);
  state = { phase: 'idle' };
  hover = false;
  progress = 0;
  windActive = windDirection = previewWind = 0;
  fistGate.clear();
  wink.clear();
  fx.clear();
  sound.stop();
  refreshUI();
  schedule();
});
window.addEventListener('storage', (event) => {
  if (event.key === GIFT_PROGRESS_KEY) refreshRound();
});
clickBox.addEventListener('click', () => openGift(performance.now()));
snowButton.addEventListener('click', () => addSnow(performance.now()));
windButton.addEventListener('click', () => {
  if (state.phase !== 'open') return;
  previewWind = previewWind === 0 ? -580 : previewWind < 0 ? 580 : 0;
  if (previewWind) fx.snowfall(performance.now());
});
audioButton.addEventListener('click', () => {
  const enabled = sound.toggle();
  audioButton.textContent = enabled ? '音效开' : '音效关';
  audioButton.setAttribute('aria-pressed', String(enabled));
});
diagnostics.addEventListener('click', () => {
  telemetry.hidden = !telemetry.hidden;
  diagnostics.setAttribute('aria-expanded', String(!telemetry.hidden));
  schedule();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    sound.stop();
    if (frameHandle !== undefined) cancelAnimationFrame(frameHandle);
    frameHandle = undefined;
    prevRender = 0;
    palm = pose = face = undefined;
    hover = false;
    progress = 0;
    lastFace = lastHand = -Infinity;
    fistGate.clear();
  } else schedule();
});
window.addEventListener('pagehide',()=> { if (stream || source === 'loading') stopCamera(); });
new ResizeObserver(() => { fx.fit(); schedule(); }).observe(canvas);
fx.fit();
refreshUI();
schedule();
