import { describe, expect, it } from 'vitest';
import { FixedStep } from './loop';

describe('FixedStep', () => {
  it('runs one step per 1000/60 ms and carries the remainder', () => {
    const fs = new FixedStep();
    let n = 0;
    expect(fs.advance(10, () => n++)).toBe(0);
    expect(fs.advance(10, () => n++)).toBe(1); // 20 ms total
    expect(fs.advance((1000 / 60) * 2, () => n++)).toBe(2);
    expect(n).toBe(3);
  });

  it('caps catch-up at maxSteps and drops the backlog (alt-tab)', () => {
    const fs = new FixedStep();
    let n = 0;
    expect(fs.advance(5000, () => n++)).toBe(5);
    expect(fs.advance(1000 / 60, () => n++)).toBe(1); // backlog was dropped, not carried
  });
});
