export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/** Match a CSS object-fit: cover video and its optional display mirror. */
export function project(point, videoWidth, videoHeight, width, height, mirrored = false) {
  const scale = Math.max(width / videoWidth, height / videoHeight);
  const scaledWidth = videoWidth * scale;
  const scaledHeight = videoHeight * scale;
  return {
    x: ((mirrored ? 1 - point.x : point.x) * scaledWidth - (scaledWidth - width) / 2) / width,
    y: (point.y * scaledHeight - (scaledHeight - height) / 2) / height,
  };
}

export const GIFT_ANCHOR = Object.freeze({ x: .50, y: .824, scale: .97 });

export class FistGate {
  constructor() { this.clear(); }

  clear() {
    this.openAt = null;
    this.closedAt = null;
    this.armedUntil = 0;
    this.lastSeen = null;
  }

  sample(pose, now) {
    if (this.lastSeen !== null && now - this.lastSeen > 320) this.clear();
    if (pose) this.lastSeen = now;

    if (pose === 'open') {
      this.openAt ??= now;
      if (now - this.openAt >= 90) this.armedUntil = now + 2200;
    } else {
      this.openAt = null;
    }

    const armed = this.armedUntil > now;
    if (!armed || pose !== 'fist') this.closedAt = null;
    else this.closedAt ??= now;
    const progress = this.closedAt === null ? 0 : clamp((now - this.closedAt) / 110, 0, 1);
    if (progress === 1) {
      this.clear();
      return { armed: false, progress: 1, opened: true };
    }
    return { armed, progress, opened: false };
  }
}

export function handPose(points, world, width, height, map) {
  if (!points?.[20]) return null;
  const palm = map(points[9]);
  if (palm.x < .025 || palm.x > .975 || palm.y < .025 || palm.y > .975) return null;
  if (Math.hypot(points[9].x - points[0].x, (points[9].y - points[0].y) * height / width) < .027) return null;

  const p = world?.length >= 21 ? world : points.map((part) => ({
    x: part.x, y: part.y * height / width, z: part.z ?? 0,
  }));
  const vector = (a, b) => [p[b].x - p[a].x,p[b].y - p[a].y,(p[b].z ?? 0) - (p[a].z ?? 0)];
  const length = (a, b) => Math.hypot(...vector(a,b));
  const palmLength = length(0,9);
  if (palmLength < .0001) return null;
  let extended = 0;
  let folded = 0;
  for (const mcp of [5,9,13,17]) {
    const pip = mcp + 1;
    const tip = mcp + 3;
    const a = vector(mcp,pip);
    const b = vector(pip,tip);
    const dot = a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
    const straight = dot / Math.max(Math.hypot(...a)*Math.hypot(...b),.000001);
    const radial = (length(0,tip)-length(0,pip))/palmLength;
    const reach = length(mcp,tip)/palmLength;
    if (straight > .65 && radial > .15 && reach > .37) extended++;
    if (straight < .19 || (radial < .075 && reach < .46)) folded++;
  }
  const pose = extended === 4 ? 'open' : folded >= 3 && extended === 0 ? 'fist' : 'transition';
  return { palm,pose,extended,folded };
}

export class WinkGate {
  constructor() { this.clear(); }

  clear() {
    this.ready = false;
    this.startedAt = null;
    this.lastAt = null;
    this.side = 0;
    this.used = false;
    this.baseline = [0, 0];
  }

  sample(left, right, now, openness = []) {
    if (this.used) return false;
    if (this.lastAt !== null && now - this.lastAt > 360) {
      this.ready = false;
      this.startedAt = null;
    }
    this.lastAt = now;
    const scores = [left, right];
    if (left < .39 && right < .39) {
      this.ready = true;
      this.baseline = this.baseline.map((peak, i) => Math.max(peak * .997, openness[i] || 0));
    }
    const [l, r] = openness.map((value, i) => this.baseline[i] > .07 ? value / this.baseline[i] : 1);
    const asymmetricScore = (i, j) => scores[i] > .49 && scores[j] < .39 && scores[i] - scores[j] > .23;
    const leftEye = (asymmetricScore(0,1) || (l < .56 && r > .72)) && !(r < .62) && right < .48;
    const rightEye = (asymmetricScore(1,0) || (r < .56 && l > .72)) && !(l < .62) && left < .48;
    const side = leftEye === rightEye ? 0 : leftEye ? -1 : 1;
    if (!side || !this.ready) {
      this.startedAt = null;
      return false;
    }
    if (this.side !== side) this.startedAt = null;
    this.side = side;
    this.startedAt ??= now;
    this.used = now - this.startedAt >= 95;
    return this.used;
  }
}

export function snowDrift(angle, neutral = 0) {
  const offset = angle - neutral;
  const deadZone = Math.PI / 95;
  if (!Number.isFinite(offset) || Math.abs(offset) <= deadZone) return 0;
  return Math.sign(offset) * clamp((Math.abs(offset) - deadZone) * 4300, 0, 680);
}

export function readFace(points, categories, map, aspect = 1) {
  if (!points?.[454]) return null;
  const eyes = [map(points[33]), map(points[263])].sort((a, b) => a.x - b.x);
  const cheeks = [map(points[234]), map(points[454])].sort((a, b) => a.x - b.x);
  const distance = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) / aspect);
  const opening = (outer, inner, upper, lower) =>
    distance(points[upper], points[lower]) / Math.max(distance(points[outer], points[inner]), .001);
  const eyeL = categories?.find((x) => x.categoryName === 'eyeBlinkLeft')?.score;
  const eyeR = categories?.find((x) => x.categoryName === 'eyeBlinkRight')?.score;
  return {
    brow: map(points[10]), chin: map(points[152]), center: map(points[168]), eyes,
    nose: map(points[2]), mouth: map(points[0]), lowerLip: map(points[14]),
    mouthSides: [map(points[61]),map(points[291])].sort((a,b)=>a.x-b.x),
    faceWidth: cheeks[1].x - cheeks[0].x,
    eyeL: eyeL ?? 0, eyeR: eyeR ?? 0,
    openness: [opening(362,263,386,374), opening(33,133,159,145)],
  };
}

export function beardFit(face, width, height) {
  const lip = face.lowerLip;
  const mouth = face.mouth;
  const [left,right] = face.mouthSides;
  const centerX = (lip.x+mouth.x)*.5;
  const centerY = (lip.y+mouth.y)*.5;
  const chinDepth = Math.max((face.chin.y-centerY)*height,.014*height);
  const lipWidth = Math.hypot((right.x-left.x)*width,(right.y-left.y)*height);
  const bodyWidth = clamp(Math.max(lipWidth*2.20,face.faceWidth*width*.95), .13*width,.73*width);
  return {
    x: centerX*width, y: centerY*height,
    width: bodyWidth, height: Math.min(Math.max(chinDepth*1.68,bodyWidth*.57),bodyWidth*.99),
    stacheWidth: Math.min(lipWidth*1.70,bodyWidth*.71),
    stacheY: (face.nose.y+(mouth.y-face.nose.y)*.75-centerY)*height,
    angle: Math.atan2((right.y-left.y)*height,(right.x-left.x)*width),
  };
}
