// Leg block design, "Check": the leg block's trade-off (less cover) must buy a clearly better counter.
import { describe, expect, it } from 'vitest';
import { counterRate } from './sim';

describe('counter check', () => {
  it('the leg block counter lands at least 1.5 times as often as the arm block counter', () => {
    expect(counterRate('leg')).toBeGreaterThanOrEqual(1.5 * counterRate('arm'));
  });
});
