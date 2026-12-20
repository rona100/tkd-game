// Stage 3 design, "Goals": each kick has a situation where it is the best choice.
import { describe, expect, it } from 'vitest';
import { RANGE } from './hits';
import { GROUNDED, LEAPS, MOVES } from './moves';
import type { MoveId } from './types';

const ids = Object.keys(MOVES) as MoveId[];

describe('moves table', () => {
  it('the body kick reaches farther than any other move thrown from where the fighter stands', () => {
    for (const id of GROUNDED) if (id !== 'body') expect(RANGE.body, id).toBeGreaterThan(RANGE[id]);
  });

  // Stage 5 design: it closes the distance, and a miss is the riskiest of all.
  it('the jumping side kick, the only leap, reaches farthest and recovers slowest', () => {
    expect(LEAPS).toEqual(['jumpSide']);
    expect([...GROUNDED, ...LEAPS]).toEqual(ids);
    for (const id of GROUNDED) {
      expect(RANGE.jumpSide, id).toBeGreaterThan(RANGE[id]);
      expect(MOVES.jumpSide.recovery, id).toBeGreaterThan(MOVES[id].recovery);
    }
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
