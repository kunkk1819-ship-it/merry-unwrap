import assert from 'node:assert/strict';
import test from 'node:test';
import { FistGate, WinkGate, project, GIFT_ANCHOR, handPose, beardFit } from '../gestures.mjs';

test('a deliberate open palm arms one fist opening', () => {
  const gate = new FistGate();
  assert.equal(gate.sample('open',0).armed,false);
  assert.equal(gate.sample('open',105).armed,true);
  assert.equal(gate.sample('transition',195).opened,false);
  assert.equal(gate.sample('fist',279).opened,false);
  assert.equal(gate.sample('fist',390).opened,true);
  assert.equal(gate.sample('fist',505).opened,false);
});

test('a fist alone, a dropped hand and a brief close do not open the gift', () => {
  const gate = new FistGate();
  for (const time of [0,130,260]) assert.equal(gate.sample('fist',time).opened,false);
  gate.sample('open',360); gate.sample('open',480);
  assert.equal(gate.sample(null,810).armed,false);
  gate.sample('fist',875);
  assert.equal(gate.sample('fist',1010).opened,false);
  gate.sample('open',1100); gate.sample('open',1220); gate.sample('fist',1300);
  gate.sample('transition',1350);
  assert.equal(gate.sample('fist',1460).opened,false);
});

test('a palm that remains open never opens until it closes', () => {
  const gate = new FistGate();
  for (let time = 0; time < 8900; time += 110) assert.equal(gate.sample('open',time).opened,false);
});
test('a wink requires open eyes first and does not match a two-eye blink', () => {
  const g = new WinkGate();
  assert.equal(g.sample(.92,.13,0),false);
  assert.equal(g.sample(.94,.18,180),false);
  assert.equal(g.sample(.11,.11,202),false);
  assert.equal(g.sample(.91,.90,230),false);
  assert.equal(g.sample(.91,.14,275),false);
  assert.equal(g.sample(.87,.14,430),true);
  assert.equal(g.sample(.90,.15,530),false);
});
test('portrait cover cropping uses identical mirrored coordinates for hand and overlay', () => {
  assert.deepEqual(project({x:.5,y:.5},640,480,360,640,true),{x:.5,y:.5});
  const x = project({x:.65,y:.70},640,480,360,640,true).x;
  assert.ok(Math.abs(x-.1444444)<.00001);
});

test('gift artwork uses a fixed mid-lower anchor independent of the camera framing', () => {
  assert.deepEqual(GIFT_ANCHOR, {x:.5,y:.824,scale:.97});
  assert.equal(Object.isFrozen(GIFT_ANCHOR),true);
});

function handFixture(fist, offset = 0) {
  const points = Array.from({length:21},()=>({x:.5+offset,y:.6,z:0}));
  const finger = (id,x) => {
    const rows = fist ? [[.52,0],[.46,.03],[.475,.075],[.515,.09]] : [[.52,0],[.46,0],[.41,0],[.36,0]];
    for (const [i,[y,z]] of rows.entries()) points[id+i] = {x:x+offset,y,z};
  };
  points[0] = {x:.51+offset,y:.73,z:0};
  [5,9,13,17].forEach((id,i)=>finger(id,.38+i*.07));
  return points;
}

test('an open hand and closed fist are classified away from the gift anchor', () => {
  const sample = (points) => handPose(points,null,360,640,(point)=>point);
  assert.equal(sample(handFixture(false,-.12)).pose,'open');
  assert.equal(sample(handFixture(true,-.12)).pose,'fist');
  assert.equal(sample(handFixture(true,.56)),null);
});

test('beard fits the face width and extends beyond the chin', () => {
  const face = {
    mouth:{x:.50,y:.59}, lowerLip:{x:.50,y:.616}, nose:{x:.50,y:.55},
    chin:{x:.50,y:.694}, faceWidth:.54, mouthSides:[{x:.43,y:.603},{x:.57,y:.605}],
  };
  const fit = beardFit(face,390,693);
  assert.equal(fit.x,195);
  assert.ok(Math.abs(fit.y-417.879)<.001);
  assert.ok(fit.width >= face.faceWidth*390*.94);
  assert.ok(fit.width <= face.faceWidth*390);
  assert.ok(fit.y+fit.height > face.chin.y*693);
  assert.ok(fit.stacheY<0);
});
