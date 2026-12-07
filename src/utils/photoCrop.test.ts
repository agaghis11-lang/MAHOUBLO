import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PASSPORT_HEIGHT_CM,
  PASSPORT_TARGET_PX_HEIGHT,
  PASSPORT_TARGET_PX_WIDTH,
  PASSPORT_WIDTH_CM,
  computePassportCropRect,
} from './photoCrop';

test('computePassportCropRect enforces 4,50 x 3,50 portrait ratio on landscape images', () => {
  assert.equal(PASSPORT_WIDTH_CM, 3.5);
  assert.equal(PASSPORT_HEIGHT_CM, 4.5);
  assert.equal(PASSPORT_TARGET_PX_WIDTH, 350);
  assert.equal(PASSPORT_TARGET_PX_HEIGHT, 450);

  const crop = computePassportCropRect(1200, 900);
  assert.equal(crop.sHeight, 900);
  assert.equal(crop.sWidth, 700); // 900 * (3.5 / 4.5) = 700
  assert.equal(crop.sx, 250);
  assert.equal(crop.sy, 0);
});

test('computePassportCropRect preserves upper headroom on tall images', () => {
  const crop = computePassportCropRect(700, 1200);
  assert.equal(crop.sWidth, 700);
  assert.equal(crop.sHeight, 900); // 700 / (3.5 / 4.5) = 900
  assert.equal(crop.sx, 0);
  assert.equal(crop.sy, 60); // 20% of 300px vertical slack
});
