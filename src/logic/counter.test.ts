// Leg block design, "Check": the leg block's trade-off (less cover) must buy a clearly better counter.
import { describe, expect, it } from 'vitest';
import { counterRate } from './sim';

describe('counter check', () => {
  // The bar was 1.5 until stage 3. Its faster and longer kicks make hitting back easier after any
  // block, so the user lowered it to 1.3 (2026-12-11).
  // The back kick is so slow to recover that it is easy to answer after any block (0.84 against 0.65), so the user
  // lowered it to 1.25 (2026-12-18): the leg block still counters clearly better.
  it('the leg block counter lands at least 1.25 times as often as the arm block counter', () => {
    expect(counterRate('leg')).toBeGreaterThanOrEqual(1.25 * counterRate('arm'));
  });
});
