import { describe, expect, it } from 'vitest';
import { BLOCKS, stops } from './blocks';
import { newFighter } from './fighter';
import { MOVES } from './moves';
import type { BlockId, MoveId } from './types';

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

describe('stops', () => {
  const blockIds = Object.keys(BLOCKS) as BlockId[];
  const moveIds = Object.keys(MOVES) as MoveId[];
  it('a block stops a move when it covers its target and the move does not get past it', () => {
    for (const b of blockIds) {
      for (const m of moveIds) {
        const expected = BLOCKS[b].covers.includes(MOVES[m].target) && !MOVES[m].getsPast.includes(b);
        expect(stops(b, m), `${b} vs ${m}`).toBe(expected);
      }
    }
  });
  it('a move that gets past the arm block is not stopped by it, and still not by a block that misses its target', () => {
    const before = [...MOVES.head.getsPast];
    MOVES.head.getsPast.push('arm');
    try {
      expect(stops('arm', 'head')).toBe(false);
      expect(stops('leg', 'head')).toBe(false);
    } finally {
      MOVES.head.getsPast = before;
    }
    expect(stops('arm', 'head')).toBe(true);
  });
});
