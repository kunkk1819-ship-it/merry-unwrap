import assert from 'node:assert/strict';
import test from 'node:test';
import { GIFT_PROGRESS_KEY, GiftRotation } from '../gifts.mjs';
import { WinkGate, snowDrift } from '../gestures.mjs';

test('five different gifts are played in order before the sequence repeats', () => {
  const deck = new GiftRotation();
  const draws = Array.from({length:6}, () => deck.take());
  assert.deepEqual(draws.map(x=>x.id),['hat','snow','sleigh','tree','beard','hat']);
  assert.deepEqual(draws.map(x=>x.round),[1,2,3,4,5,1]);
});

test('reopening the page continues the shared sequence, including wraparound and reset', () => {
  const stored = new Map();
  const storage = {getItem:key=>stored.get(key),setItem:(key,value)=>stored.set(key,value)};
  const previousTab = new GiftRotation(storage);
  assert.equal(previousTab.take().id,'hat');
  for (const [round,id] of [[2,'snow'],[3,'sleigh'],[4,'tree'],[5,'beard'],[1,'hat']]) {
    const reopened = new GiftRotation(storage);
    assert.equal(reopened.nextRound,round);
    assert.equal(reopened.take().id,id);
  }
  previousTab.remember(0);
  assert.equal(new GiftRotation(storage).nextRound,1);
});

test('bad or blocked storage still allows the five gifts to rotate within one page', () => {
  const storage = {
    getItem(key) { return key === GIFT_PROGRESS_KEY ? '99' : null; },
    setItem() { throw new Error('Storage unavailable'); },
  };
  const rotation = new GiftRotation(storage);
  assert.equal(rotation.take().id,'hat');
  assert.equal(rotation.take().id,'snow');
});

test('calibrated eyelid geometry recovers a wink with weak blendshapes', () => {
  const gate = new WinkGate();
  assert.equal(gate.sample(.14,.12,0,[.24,.23]),false);
  assert.equal(gate.sample(.32,.14,53,[.087,.22]),false);
  assert.equal(gate.sample(.34,.15,156,[.09,.23]),true);
  assert.equal(gate.sample(.34,.15,261,[.09,.23]),false);
});

test('a bilateral blink and asymmetric closed geometry fail the mouth-free wink gate', () => {
  const gate = new WinkGate();
  gate.sample(.12,.14,0,[.23,.23]);
  assert.equal(gate.sample(.61,.62,85,[.064,.072]),false);
  assert.equal(gate.sample(.56,.31,190,[.078,.084]),false);
  assert.equal(gate.sample(.57,.31,298,[.078,.084]),false);
  assert.equal(gate.sample(.14,.15,351,[.23,.23]),false);
});

test('wind tracks the screen direction relative to a neutral roll and caps force', () => {
  assert.equal(snowDrift(.09,.08),0);
  assert.ok(snowDrift(.22,.08)>300);
  assert.ok(snowDrift(-.13,.08)<-500);
  assert.equal(snowDrift(2,.08),680);
  assert.equal(snowDrift(Number.NaN,.08),0);
});
