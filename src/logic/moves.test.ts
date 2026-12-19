// Stage 3 design, "Goals": each kick has a situation where it is the best choice.
import { describe, expect, it } from 'vitest';
import { RANGE } from './hits';
import { MOVES } from './moves';
import type { MoveId } from './types';

const ids = Object.keys(MOVES) as MoveId[];

describe('moves table', () => {
  it('the body kick reaches farther than any other move', () => {
    for (const id of ids) if (id !== 'body') expect(RANGE.body, id).toBeGreaterThan(RANGE[id]);
  });

  it('the axe kick is the only move that gets past the arm block', () => {
    expect(ids.filter((id) => MOVES[id].getsPast.includes('arm'))).toEqual(['axe']);
  });

  it('the back kick scores more than any other move', () => {
    for (const id of ids) if (id !== 'backKick') expect(MOVES.backKick.points, id).toBeGreaterThan(MOVES[id].points);
  });

  // Stage 4 design, "a faster back kick": the user found 24 steps too slow.
  it('the back kick comes out as fast as the head kick, but takes longer to recover', () => {
    expect(MOVES.backKick.windup).toBe(MOVES.head.windup);
    expect(MOVES.backKick.recovery).toBeGreaterThan(MOVES.head.recovery);
  });

  it('the punch is still the fastest move', () => {
    for (const id of ids) if (id !== 'punch') expect(MOVES.punch.windup, id).toBeLessThan(MOVES[id].windup);
  });
});
