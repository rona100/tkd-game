import { describe, expect, it } from 'vitest';
import { BLOCKS } from './blocks';
import { newFighter } from './fighter';

describe('blocks', () => {
  it('the arm block covers everything; the leg block only the body', () => {
    expect(BLOCKS.arm.covers).toEqual(['body', 'head']);
    expect(BLOCKS.leg.covers).toEqual(['body']);
    expect(BLOCKS.leg.frames).toBe(24); // design: 18–30
    expect(BLOCKS.leg.earnsCounter).toBe(true);
    expect(BLOCKS.arm.earnsCounter).toBe(false);
  });
  it('a new fighter has no block up', () => {
    expect(newFighter('red').block).toBeNull();
  });
});
