import { beardFit, clamp } from './gestures.mjs?v=show-2';

const TAU = Math.PI * 2;
const warm = '#ffd697';
const colors = ['#fffaf2', '#fbdead', '#f8bbbe'];
const stepEase = (v) => 1 - (1 - clamp(v, 0, 1)) ** 3;

function shape(ctx, svgPath, fill, stroke, line = 1) {
  const path = new Path2D(svgPath);
  ctx.fillStyle = fill;
  ctx.fill(path);
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = line;
    ctx.stroke(path);
  }
}

function gradient(ctx, x, y, xEnd, yEnd, first, last) {
  const g = ctx.createLinearGradient(x, y, xEnd, yEnd);
  g.addColorStop(0, first);
  g.addColorStop(1, last);
  return g;
}

function star(ctx, x, y, radius, fill, arms = 4) {
  ctx.beginPath();
  for (let n = 0; n < arms * 2; n++) {
    const a = n * Math.PI / arms - Math.PI / 2;
    const r = radius * (n % 2 ? 0.31 : 1);
    if (n) ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    else ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function orb(ctx, x, y, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fill();
}

function glow(ctx, x, y, radius, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, '#fff2d000');
  ctx.fillStyle = g;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function drawTree(ctx) {
  glow(ctx, 0, -83, 100, '#ffbf7052');
  shape(ctx, 'M-76 -14 Q-56 -33 -13 -27 Q65 -33 83 -10 Q68 3 -45 0 Q-75 -3 -76 -14Z',
    gradient(ctx, 0, -30, 0, 8, '#fbe1c9', '#ba878e'), '#ffe6d4aa');
  shape(ctx, 'M-12 -51 L13 -51 L12 -16 Q0 -10 -12 -16Z', '#5d302b');
  const branches = (y, size, a, b) => {
    ctx.save();
    ctx.translate(0, y);
    ctx.scale(size, size);
    shape(ctx, 'M0 -64 C18 -45 26 -28 59 -9 C35 7 13 9 -2 4 C-25 14 -47 4 -60 -9 C-37 -25 -23 -45 0 -64Z',
      gradient(ctx, 0, -54, 36, 9, a, b), '#b2bb8655');
    shape(ctx, 'M-60 -8 Q-43 8 -25 4 Q-11 5 -2 4 Q13 10 33 3 Q52 0 59 -9 Q31 -2 12 -4 Q-6 1 -24 -3 Q-44 0 -60 -8Z',
      '#dce7be88');
    ctx.restore();
  };
  branches(-35, 1, '#4f9370', '#18473d');
  branches(-66, 0.79, '#72a67b', '#235847');
  branches(-96, 0.58, '#9cba83', '#33745b');
  shape(ctx, 'M-31 -95 Q-31 -79 34 -74 Q27 -55 -52 -47 Q-15 -25 56 -30 L57 -28 Q-20 -22 -54 -47 Q25 -57 32 -73 Q-33 -79 -32 -94Z',
    '#fed596cd');
  [[-22,-77,4,'#f5d59b'],[17,-87,4,'#bd5366'],[-38,-46,5,'#e68783'],
    [34,-49,5,'#f9da9e'],[13,-65,3,'#ffdc99'],[-5,-61,4,'#b94764'],[23,-30,4,'#cc5b6b'],
    [-12,-32,4,'#ffe1a6'],[3,-101,4,'#ffe5ac'],[-33,-94,2,'#ffeac4'],[28,-72,2,'#fbe5b5'],
  ].forEach(([x, y, r, c]) => {
    orb(ctx, x, y, r, c);
    orb(ctx, x - r * 0.3, y - r * 0.38, r * 0.28, '#fff0cebb');
  });
  glow(ctx, 0, -136, 25, '#ffbf6c9c');
  star(ctx, 0, -135, 15, '#ffe3a4', 5);
}

function drawBow(ctx) {
  const ribbon = gradient(ctx, -10, -59, 9, -43, '#ffe6a9', '#d98b49');
  shape(ctx, 'M-2 -47 C-30 -45 -32 -67 -19 -67 C-11 -67 -8 -55 0 -51 C9 -62 16 -67 22 -63 C34 -54 15 -46 3 -49 L12 -37 L6 -33 L0 -44 L-8 -34 L-15 -37Z', ribbon, '#9c513a', 0.6);
  orb(ctx, 0, -49, 4, '#ffe0a4');
}

function drawBox(ctx, age, hovered, time) {
  if (hovered && age < 0) glow(ctx, 0, -27, 62, '#f9ca6a8a');
  shape(ctx, 'M-40 2 Q-34 -9 8 -10 Q42 -9 45 3 Q23 12 -25 10Z', '#350f2590');
  shape(ctx, 'M-36 -43 L-36 -1 L13 10 L36 -7 L36 -48 L12 -31Z', '#b72d52', '#f69287');
  shape(ctx, 'M13 -31 L36 -48 L36 -7 L13 10Z',
    gradient(ctx, 35,-30,13,7,'#a93053','#752742'), '#87324f');
  shape(ctx, 'M-36 -43 L13 -31 L13 10 L-36 -1Z',
    gradient(ctx, -36,-43,10,8,'#ec726f','#a93257'), '#f8948b');
  shape(ctx, 'M-17 -40 L-8 -38 L-8 5 L-17 3Z', gradient(ctx,-17,-39,-8,4,'#ffe2a6','#d99858'));
  shape(ctx, 'M-36 -43 L-15 -54 L36 -48 L13 -31Z', age < 0 ? '#ed8a79' : '#531d36', '#f5a388');
  ctx.save();
  if (age >= 0) {
    const lift = stepEase(age / 0.38);
    const flight = Math.max(0, age - .38);
    ctx.translate(-flight * 67, -38 * lift + 62 * flight * flight);
    ctx.rotate(-0.78 * lift - flight);
    ctx.globalAlpha *= clamp((1.06 - age) / .3, 0, 1);
  }
  shape(ctx, 'M-42 -49 L-17 -62 L41 -54 L14 -38 L-42 -49Z',
    gradient(ctx, -26,-63,14,-34,'#f9a697','#d95666'), '#ffbba0');
  shape(ctx, 'M-42 -49 L14 -38 L14 -30 L-42 -41Z', '#cf5572', '#ef8182');
  shape(ctx, 'M14 -38 L41 -54 L41 -46 L14 -30Z', '#9f3553', '#d66b79');
  shape(ctx, 'M-24 -58 L-14 -61 L32 -52 L21 -45Z M-25 -46 L-25 -38 L-14 -35 L-14 -43Z', '#fbd294');
  drawBow(ctx);
  ctx.restore();
  if (hovered && age < 0) {
    ctx.strokeStyle = '#ffe5a0';
    ctx.lineWidth = 1.2;
    ctx.stroke(new Path2D('M-48 -45 L-48 -11 M44 -12 L44 -43'));
    star(ctx, -48, -47, 7 + 2 * Math.sin(time * .008), '#fff1b3');
    star(ctx, 45, -17, 5, '#ffe0a8');
  }
}

function drawHat(ctx, x, y, width, angle, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(width / 116, width / 116);
  ctx.globalAlpha *= alpha;
  shape(ctx, 'M-57 -1 Q-45 -31 -35 -61 Q-25 -92 12 -84 Q40 -81 61 -52 Q36 -64 28 -43 L54 -1Z',
    gradient(ctx, -36,-81,40,8,'#fd716b','#a01c49'), '#ff9775', 1);
  shape(ctx, 'M-40 -23 Q-29 -72 14 -81 Q-20 -69 -28 -29Z', '#ff9d8a76');
  shape(ctx, 'M28 -42 Q38 -61 58 -54 Q43 -67 19 -78 Q32 -58 28 -42Z', '#89204480');
  orb(ctx, 63, -50, 11, '#e8c3b2');
  orb(ctx, 61, -52, 10, '#fff1df');
  shape(ctx, 'M-59 -7 Q-45 -14 -32 -11 Q-23 -16 -12 -12 Q0 -17 12 -11 Q24 -15 32 -10 Q47 -13 55 -5 Q66 1 57 11 Q51 16 40 14 Q30 18 19 15 Q4 20 -10 15 Q-26 19 -38 13 Q-57 17 -61 7 Q-65 -2 -59 -7Z',
    gradient(ctx, 0,-16,0,20,'#fff8e9','#e8c6b3'), '#f8dbbe');
  ctx.restore();
}

function drawBeard(ctx, fit, alpha) {
  ctx.save();
  ctx.translate(fit.x,fit.y);
  ctx.rotate(fit.angle);
  ctx.globalAlpha *= alpha;
  ctx.save();
  ctx.scale(fit.width / 112,fit.height / 66);
  const ivory = gradient(ctx,-29,12,28,67,'#fff8eb','#d2ada0');
  shape(ctx,'M-56 -16 C-53 -4 -40 0 -28 0 C-15 -4 15 -4 28 0 C40 0 53 -4 56 -16 C61 -6 63 7 57 17 C64 28 55 37 49 40 C50 48 40 52 32 52 C32 59 21 64 15 61 C10 70 4 69 0 73 C-4 69 -10 70 -15 61 C-21 64 -32 59 -32 52 C-40 52 -50 48 -49 40 C-55 37 -64 28 -57 17 C-63 7 -61 -6 -56 -16Z',
    ivory,'#f3dbc8',1.3);
  ctx.lineCap = 'round';
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = '#b390854e';
  ctx.stroke(new Path2D('M-44 14 Q-51 30 -37 36 M-28 20 Q-37 38 -23 44 M-11 22 Q-20 44 -6 46 M7 23 Q20 41 6 49 M26 18 Q38 32 26 43 M44 12 Q52 27 41 33 M-20 50 Q-20 57 -11 58 M13 52 Q18 57 12 61'));
  ctx.restore();
  ctx.translate(0,fit.stacheY);
  ctx.scale(fit.stacheWidth/100,fit.stacheWidth/100);
  shape(ctx,'M0 4 C-12 -10 -32 -5 -49 4 C-44 15 -25 17 -10 9 Q-2 11 0 6 Q7 12 13 10 Q31 20 50 4 C31 3 16 -8 0 4Z',
    gradient(ctx,-18,-6,14,16,'#fffbeb','#dcc2af'),'#fff0d9',1.1);
  ctx.restore();
}

function drawFestiveGlow(ctx) {
  const wash = ctx.createRadialGradient(305,340,0,305,340,315);
  wash.addColorStop(0,'#ffd276a8');
  wash.addColorStop(.27,'#b45a398f');
  wash.addColorStop(.58,'#7b253a98');
  wash.addColorStop(1,'#350f2000');
  ctx.fillStyle = wash;
  ctx.fillRect(0,0,610,680);
  for (let i=0;i<22;i++) {
    const a=i*.51;
    const r=131 + ((i*61)%149);
    const x=305+Math.cos(a)*r;
    const y=342+Math.sin(a)*r;
    glow(ctx,x,y,9+(i%4)*3,i%3===0?'#ff909690':'#ffcf718b');
  }
}

function protectFace(ctx, face, w, h) {
  if (!face) return;
  const top = (face.brow.y + .025) * h;
  ctx.beginPath();
  ctx.rect(0,0,w,h);
  ctx.rect((face.center.x-face.faceWidth*.58)*w,top,face.faceWidth*1.16*w,
    Math.max(0,face.chin.y*h-top+9));
  ctx.clip('evenodd');
}

function makeSprite(callback, height, width, offsetX, offsetY) {
  const sprite = document.createElement('canvas');
  sprite.width = 2 * width;
  sprite.height = 2 * height;
  const ctx = sprite.getContext('2d');
  ctx.scale(2, 2);
  ctx.translate(offsetX, offsetY);
  callback(ctx);
  return { sprite, width, height, offsetX, offsetY };
}

export class StageEffects {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: true });
    this.tree = makeSprite(drawTree, 245, 220, 110, 225);
    this.box = makeSprite((ctx) => drawBox(ctx, -1, false, 0), 110, 125, 60, 87);
    this.sceneGlow = makeSprite(drawFestiveGlow,680,610,0,0);
    this.grandTree = new Image();
    this.grandTree.src = './assets/grand-tree.webp';
    this.sleigh = new Image();
    this.sleigh.src = './assets/sleigh.webp';
    this.particles = Array.from({ length: 122 }, () => ({ active: false }));
    this.flurryUntil = 0;
    this.flurryCount = 0;
    this.lastBeardFit = null;
    this.was = 0;
    this.motionLimit = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 33 : 106;
  }

  fit() {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.6);
    if (this.canvas.width !== Math.round(w * ratio) || this.canvas.height !== Math.round(h * ratio)) {
      this.canvas.width = Math.round(w * ratio);
      this.canvas.height = Math.round(h * ratio);
    }
    this.w = w;
    this.h = h;
  }

  addFlake(p, x, y, stream) {
    const speed = 45 + Math.random() * 145;
    const angle = -Math.PI * (.13 + Math.random() * .74);
    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = stream ? (Math.random() - .5) * 70 : Math.cos(angle) * speed;
    p.vy = stream ? 18 + Math.random() * 80 : Math.sin(angle) * speed;
    p.size = 1.1 + Math.random() * (stream ? 3.5 : 2.7);
    p.kind = Math.random() < (stream ? .12 : .24) ? 'star' : 'snow';
    p.color = stream ? '#fff9ee' : colors[Math.floor(Math.random() * colors.length)];
    p.life = stream ? 7 + Math.random() * 3 : 1.7 + Math.random() * 2.6;
  }

  burst(box, grand = false) {
    let created = 0;
    for (const p of this.particles) {
      if (p.active || created >= (grand ? 65 : 35)) continue;
      this.addFlake(p,box.x*this.w,(box.y-.061)*this.h,false);
      if (grand) {
        p.vx *= 2.4;
        p.vy *= 1.75;
        p.life *= 1.15;
        if (created % 4 === 0) {
          p.kind = 'ribbon';
          p.size *= 1.4;
          p.color = created % 8 === 0 ? '#ffd38b' : '#f97e91';
          p.spin = Math.random()*8-4;
        }
      }
      created++;
    }
  }

  snowfall(now, dense = false) {
    this.flurryUntil = Math.max(this.flurryUntil,now + (dense ? 9900 : 3800));
    this.flurryCount = Math.max(this.flurryCount, Math.round(this.motionLimit * (dense ? 1 : .46)));
    let present = this.particles.reduce((sum,p) => sum + Number(p.active),0);
    for (const p of this.particles) {
      if (p.active || present >= this.flurryCount) continue;
      this.addFlake(p,Math.random()*this.w,Math.random()*this.h*.80 - 12,true);
      present++;
    }
  }

  clear() {
    for (const p of this.particles) p.active = false;
    this.flurryUntil = 0;
    this.flurryCount = 0;
    this.lastBeardFit = null;
  }

  grandStage(age, duration) {
    const {ctx,w,h} = this;
    const rise = stepEase((age-.13)/.62);
    const end = stepEase((age-5.2)/2.3);
    const opacity = rise*clamp((duration-age)/1.2,0,1)*(1-.75*end);
    const centerY = (.58+.11*end)*h;
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.drawImage(this.sceneGlow.sprite,-w*.18,centerY-h*.29,w*1.36,h*.58);
    const zoom = .66+.34*rise;
    ctx.translate(w*.5,centerY);
    ctx.scale(zoom,zoom);
    ctx.lineWidth=1.25;
    for(let i=0;i<3;i++) {
      const arc = i*.44+age*.38;
      ctx.strokeStyle = i===1 ? '#ffba989c' : '#ffe5a4ba';
      ctx.beginPath();
      ctx.ellipse(0,0,w*(.41-i*.045),h*(.215-i*.022),-.24,arc,arc+1.4);
      ctx.stroke();
    }
    for(let i=0;i<17;i++) {
      const arc = i*2.399 + age*.14;
      const x=Math.cos(arc)*w*(.29+.15*((i%6)/5));
      const y=Math.sin(arc)*h*(.14+.10*((i%5)/4));
      const flicker = Math.max(.17,Math.sin(age*(2+i%3)+i)*.56+.47);
      ctx.globalAlpha = opacity*flicker;
      star(ctx,x,y,3+(i%5)*1.8,i%4===0?'#ffaeaf':'#ffe5a0');
    }
    ctx.restore();
    return { y:centerY, end, fade:clamp((duration-age)/1.2,0,1) };
  }

  renderSleigh(box, age, duration) {
    if (!this.sleigh.complete || !this.sleigh.naturalWidth) return;
    const {ctx,w,h} = this;
    const scene=this.grandStage(age,duration);
    const approach=stepEase((age-.23)/1.52);
    const leave=clamp((age-5.5)/2.7,0,1)**1.8;
    const width=w*(.57+.40*approach-.16*leave);
    const height=width*this.sleigh.naturalHeight/this.sleigh.naturalWidth;
    const x=(-.50+approach+leave*1.16)*w;
    const y=scene.y+h*(.09*(1-approach)) + Math.sin(age*2.8)*5;
    ctx.save();
    ctx.globalAlpha=clamp((age-.15)/.3,0,1)*scene.fade;
    ctx.drawImage(this.sleigh,x-width*.5,y-height*.52,width,height);
    if (age>2.05 && age<5.6) {
      const t = clamp((age-2.05)/1.20,0,1);
      const tx=(x-width*.13)*(1-t)+box.x*w*t;
      const ty=(y+height*.22)*(1-t)+box.y*h*t-Math.sin(t*Math.PI)*h*.11;
      const scale=.58+Math.sin(t*Math.PI)*.16;
      ctx.translate(tx,ty);
      ctx.scale(scale,scale);
      ctx.rotate(Math.sin(t*Math.PI)*.6);
      ctx.globalAlpha *= clamp((5.6-age)/.8,0,1);
      glow(ctx,0,-21,69,'#ffe29f78');
      ctx.drawImage(this.box.sprite,-this.box.offsetX,-this.box.offsetY,this.box.width,this.box.height);
    }
    ctx.restore();
  }

  renderTreeReveal(box, age, duration) {
    if (!this.grandTree.complete || !this.grandTree.naturalWidth) return;
    const {ctx,w,h} = this;
    const scene = this.grandStage(age,duration);
    const arrival = stepEase((age-.27)/.82);
    const pulse = Math.sin(Math.PI*arrival)*.08;
    const height = h*(.47-.18*scene.end)*(.11+.89*arrival+pulse);
    const width = height*this.grandTree.naturalWidth/this.grandTree.naturalHeight;
    const x=box.x*w;
    const y=box.y*h*(1-arrival)+scene.y*arrival;
    ctx.save();
    ctx.globalAlpha = arrival*scene.fade;
    ctx.drawImage(this.grandTree,x-width*.5,y-height*.5,width,height);
    const ornaments = [[0,-.447],[-.34,.25],[.25,.18],[-.19,-.11],[.30,.32],[.12,-.24],[-.07,.40]];
    for (const [i,[ox,oy]] of ornaments.entries()) {
      const lit = clamp((age-.77-i*.074)*4,0,1);
      const twinkle = .57+Math.sin(age*4.4+i*2)*.39;
      ctx.globalAlpha = lit*twinkle*scene.fade;
      star(ctx,x+ox*width,y+oy*height,4 + (i%3)*3,i===0?'#fff8ce':'#ffdb91');
    }
    ctx.restore();
  }


  render({ now, state, box, face, roll = 0, hover, palm, progress, wind }) {
    const { ctx, w, h } = this;
    if (!w || !h) return;
    const dt = Math.min((now - (this.was || now)) / 1000, 0.035);
    this.was = now;
    ctx.setTransform(this.canvas.width / w, 0, 0, this.canvas.height / h, 0, 0);
    ctx.clearRect(0, 0, w, h);

    if (state.phase !== 'idle') {
      const reveal = state.phase === 'open' ? (now - state.openAt) / 1000 : -1;
      const entrance = stepEase((now - state.sentAt) / 430);
      const fade = reveal < 0 ? 1 : clamp((state.gift.duration / 1000 - reveal) / 1.05,0,1);
      const grand = state.gift?.id === 'tree' || state.gift?.id === 'sleigh';
      const treeReplacement = grand && reveal >= 0 ? 1-stepEase((reveal-.19)/.55) : 1;
      const scale = w / 365 * box.scale * (0.90 + 0.1 * entrance);
      ctx.save();
      ctx.globalAlpha = entrance * fade * treeReplacement;
      ctx.translate(box.x * w, box.y * h + (1 - entrance) * 21);
      ctx.scale(scale, scale);
      ctx.drawImage(this.tree.sprite,-this.tree.offsetX,-this.tree.offsetY,this.tree.width,this.tree.height);
      if (reveal < 0 && !hover) {
        ctx.drawImage(this.box.sprite,-this.box.offsetX,-this.box.offsetY,this.box.width,this.box.height);
      } else drawBox(ctx, reveal, hover, now);
      ctx.restore();

      if (reveal >= 0 && face && state.gift.id === 'hat') {
        const startX = box.x;
        const startY = box.y - .07;
        const dir = face.center.x > .62 ? -1 : 1;
        const sideX = clamp(face.center.x + dir * (face.faceWidth * .62 + .14), .10, .90);
        const topY = Math.max(.055, face.brow.y - .095);
        const towardSide = stepEase(reveal / .20);
        const rise = stepEase((reveal - .14) / .30);
        const land = stepEase((reveal - .36) / .31);
        const x = ((startX + (sideX - startX) * towardSide) * (1 - land) + face.brow.x * land) * w;
        const y = ((startY + (topY - startY) * rise) * (1 - land) + face.brow.y * land) * h;
        const bounce = reveal > .67 ? Math.sin((reveal - .67) * 18) * 8 * Math.exp(-(reveal - .67) * 6) : 0;
        const hatWidth = w * (.13 * (1 - land) + clamp(face.faceWidth * 1.18, .22, .72) * land);

        ctx.save();
        protectFace(ctx,face,w,h);
        drawHat(ctx,x,y+bounce,hatWidth,roll*land,clamp(reveal/.13,0,1)*fade);
        ctx.restore();
      }

      if (reveal >= 0 && state.gift.id === 'sleigh') this.renderSleigh(box,reveal,state.gift.duration/1000);
      if (reveal >= 0 && state.gift.id === 'tree') this.renderTreeReveal(box,reveal,state.gift.duration/1000);
      if (reveal >= 0 && state.gift.id === 'beard' && face) {
        const fit = beardFit(face,w,h);
        const previous = this.lastBeardFit;
        if (previous) for (const key of Object.keys(fit)) fit[key] = previous[key]+(fit[key]-previous[key])*.38;
        this.lastBeardFit = fit;
        const settle = stepEase((reveal-.19)/.56);
        drawBeard(ctx,{
          ...fit,
          x: box.x*w*(1-settle)+fit.x*settle,
          y: (box.y-.062)*h*(1-settle)+fit.y*settle,
          width: fit.width*(.28+.72*settle),
          height: fit.height*(.28+.72*settle),
          stacheWidth: fit.stacheWidth*settle,
          angle: fit.angle*settle,
        },fade*clamp(reveal/.28,0,1));
      }
    }

    if (now < this.flurryUntil) {
      let present = this.particles.reduce((sum,p) => sum + Number(p.active),0);
      for (const p of this.particles) {
        if (p.active || present >= this.flurryCount) continue;
        this.addFlake(p,Math.random()*w,-8-Math.random()*h*.22,true);
        present++;
      }
    }

    for (const p of this.particles) {
      if (!p.active) continue;
      p.life -= dt;
      p.vx += (wind - p.vx * 1.65) * dt;
      p.vy += (115 - p.vy * .72) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y > h + 12 || p.x < -25 || p.x > w + 25 || p.life <= 0) { p.active = false; continue; }
      const onFace = face && p.y > face.brow.y*h && p.y < face.chin.y*h &&
        Math.abs(p.x-face.center.x*w) < face.faceWidth*w*.57;
      ctx.globalAlpha = Math.min(p.life * .6, onFace ? .43 : .88);
      if (p.kind === 'star') star(ctx,p.x,p.y,p.size * 1.8,p.color);
      else if (p.kind === 'ribbon') {
        ctx.save();
        ctx.translate(p.x,p.y);
        ctx.rotate(p.life*p.spin);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size,-p.size*.36,p.size*2,p.size*.72);
        ctx.restore();
      } else orb(ctx,p.x,p.y,p.size,p.color);
    }
    ctx.globalAlpha = 1;

    if (palm && state.phase === 'ready') {
      const x = palm.x * w;
      const y = palm.y * h;
      ctx.lineWidth = 2;
      ctx.strokeStyle = hover ? warm : '#fff2dbba';
      ctx.beginPath();
      ctx.arc(x,y,hover ? 14 : 9,0,TAU);
      ctx.stroke();
      orb(ctx,x,y,2,'#fff3de');
      if (progress > 0) {
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(x,y,16,-Math.PI/2,-Math.PI/2+TAU*progress);
        ctx.stroke();
      }
    }
  }
}
