// Stage 3 design, "Goals": each kick has a situation where it is the best choice.
import { describe, expect, it } from 'vitest';
import { MOVES } from './moves';
import type { MoveId } from './types';

const ids = Object.keys(MOVES) as MoveId[];

describe('moves table', () => {
  it('the front kick has the shortest wind-up of all kicks', () => {
    for (const id of ids) if (id !== 'front' && MOVES[id].kick) expect(MOVES.front.windup, id).toBeLessThan(MOVES[id].windup);
  });

  it('the punch is still the fastest move', () => {
    for (const id of ids) if (id !== 'punch') expect(MOVES.punch.windup, id).toBeLessThan(MOVES[id].windup);
  });
});
