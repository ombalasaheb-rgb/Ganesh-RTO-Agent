import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SHOWCASE_PRESETS,
  computeCinematicOrbit,
  computeGridDotTopPercent,
  computeMagneticOffset,
  computeScrollCameraOffset,
  computeSlideDashProgress,
  computeTiltAngles,
  expDamp,
  getActiveCinematicChapter,
  getShowcasePreset,
  splitEditorialTokens,
} from './rtoSceneLogic.ts';

test('SHOWCASE_PRESETS maps every 3D vehicle preset to a real RTO service slug', () => {
  assert.equal(SHOWCASE_PRESETS.length, 3);
  assert.equal(getShowcasePreset('car').serviceSlug, 'driving-licence');
  assert.equal(getShowcasePreset('truck').serviceSlug, 'heavy-vehicle-licence');
  assert.equal(getShowcasePreset('bike').serviceSlug, 'learning-licence');
});

test('expDamp approaches target smoothly and clamps extreme delta spikes', () => {
  const step1 = expDamp(0, 10, 6, 0.016);
  assert.ok(step1 > 0 && step1 < 2);
  const clamped = expDamp(0, 10, 6, 5.0);
  const atMaxDt = expDamp(0, 10, 6, 0.1);
  assert.equal(clamped, atMaxDt);
});

test('computeTiltAngles clamps coordinates and computes opposite X tilt for natural 3D depth', () => {
  const topRight = computeTiltAngles(2, -2, 8);
  assert.equal(topRight.rotateX, 8);
  assert.equal(topRight.rotateY, 8);
  assert.equal(topRight.glareX, 100);
  assert.equal(topRight.glareY, 0);

  const center = computeTiltAngles(0, 0, 8);
  assert.equal(center.rotateX, 0);
  assert.equal(center.rotateY, 0);
  assert.equal(center.glareX, 50);
  assert.equal(center.glareY, 50);
});

test('computeMagneticOffset clamps pointer coordinates and yields restrained pixel pull', () => {
  const edge = computeMagneticOffset(2, -3, 6);
  assert.equal(edge.tx, 6);
  assert.equal(edge.ty, -6);

  const mid = computeMagneticOffset(0.5, 0.25, 6);
  assert.equal(mid.tx, 3);
  assert.equal(mid.ty, 1.5);
});

test('computeScrollCameraOffset clamps progress into smooth subtle camera deltas', () => {
  assert.deepEqual(computeScrollCameraOffset(-0.4), { yawDelta: 0, heightDelta: 0 });
  assert.deepEqual(computeScrollCameraOffset(2), { yawDelta: 0.42, heightDelta: 0.36 });
  const half = computeScrollCameraOffset(0.5);
  assert.equal(half.yawDelta, 0.21);
  assert.equal(half.heightDelta, 0.18);
});

test('computeCinematicOrbit offsets lookAt left on Chapter 1 desktop and completes 360-degree orbit', () => {
  const start = computeCinematicOrbit(0, 1.6);
  assert.ok(start.lookAtX < -0.9);
  const mid = computeCinematicOrbit(0.5, 1.6);
  assert.equal(mid.lookAtX, 0);
  assert.ok(mid.y > start.y);
  const end = computeCinematicOrbit(1, 1.6);
  assert.ok(Math.abs(end.phi - start.phi - Math.PI * 2) < 1e-6);

  const portrait = computeCinematicOrbit(0, 0.5);
  assert.equal(portrait.lookAtX, 0);
});

test('computeSlideDashProgress and getActiveCinematicChapter track 4 milestones cleanly', () => {
  assert.equal(computeSlideDashProgress(0, 0), 0);
  assert.equal(computeSlideDashProgress(0.125, 0), 50);
  assert.equal(computeSlideDashProgress(0.3, 0), 100);
  assert.equal(computeSlideDashProgress(0.3, 1), 20);
  assert.equal(computeSlideDashProgress(0.3, 2), 0);

  assert.equal(getActiveCinematicChapter(0.05), 0);
  assert.equal(getActiveCinematicChapter(0.34), 1);
  assert.equal(getActiveCinematicChapter(0.62), 2);
  assert.equal(getActiveCinematicChapter(0.92), 3);
});

test('computeGridDotTopPercent stays bounded within [0, 100)', () => {
  for (let i = 0; i < 10; i++) {
    for (const s of [0, 0.25, 0.5, 0.75, 1]) {
      const pct = computeGridDotTopPercent(i, s);
      assert.ok(pct >= 0 && pct < 100);
    }
  }
});

test('splitEditorialTokens splits Latin per-character and Devanagari per-word safely', () => {
  assert.deepEqual(splitEditorialTokens('RTO'), ['R', 'T', 'O']);
  const marathiTokens = splitEditorialTokens('विराज ऑनलाईन');
  assert.deepEqual(marathiTokens, ['विराज', ' ', 'ऑनलाईन']);
});

