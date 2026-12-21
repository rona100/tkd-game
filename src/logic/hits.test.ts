import { describe, expect, it } from 'vitest';
import { newFighter } from './fighter';
import { OUT_OF_RANGE, RANGE, reachesAt, strikeLands } from './hits';
import { MIN_GAP } from './constants';
import { fightStep, newMatch } from './match';
import { GROUNDED, MOVES } from './moves';
import { NO_INPUT, type FighterState, type MoveId } from './types';

function activeAt(move: MoveId, D: number): [FighterState, FighterState] {
  const red = newFighter('red');
  red.x = 0;
  red.action = 'attack';
  red.move = move;
  red.windup = MOVES[move].windup;
  red.frame = red.windup; // first active frame
  const blue = newFighter('blue');
  blue.x = D;
  return [red, blue];
}

describe('strikeLands', () => {
  it.each([
    ['punch', 120, 130],
    ['body', 170, 180],
    ['head', 165, 170],
    ['push', 155, 165],
  ] as [MoveId, number, number][])('%s lands at D %i and misses at D %i', (move, hit, miss) => {
    expect(strikeLands(...activeAt(move, hit))).toBe(true);
    expect(strikeLands(...activeAt(move, miss))).toBe(false);
  });

  it('a punch never targets the head box', () => {
    // A punch raised to head height would overlap the head box, but its target is the body.
    const [red, blue] = activeAt('punch', 120);
    const saved = MOVES.punch.strikeY;
    MOVES.punch.strikeY = -100;
    try {
      expect(strikeLands(red, blue)).toBe(false);
    } finally {
      MOVES.punch.strikeY = saved;
    }
  });

  it('only lands in the active phase', () => {
    const [red, blue] = activeAt('body', 160);
    red.frame = 0;
    expect(strikeLands(red, blue)).toBe(false);
    red.frame = MOVES.body.windup + MOVES.body.active; // first recovery frame
    expect(strikeLands(red, blue)).toBe(false);
  });

  it('does not land twice', () => {
    const [red, blue] = activeAt('body', 160);
    red.hasHit = true;
    expect(strikeLands(red, blue)).toBe(false);
  });

  it('works mirrored: blue attacking red', () => {
    const red = newFighter('red');
    red.x = 300;
    const blue = newFighter('blue');
    blue.x = 460;
    blue.action = 'attack';
    blue.move = 'body';
    blue.windup = MOVES.body.windup;
    blue.frame = blue.windup;
    expect(strikeLands(blue, red)).toBe(true);
  });
});

describe('reachesAt', () => {
  it('agrees with strikeLands', () => {
    for (const move of GROUNDED) {
      for (const D of [100, 130, 160, 175]) {
        expect(reachesAt(move, D), `${move} at ${D}`).toBe(strikeLands(...activeAt(move, D)));
      }
    }
  });
});

describe('a leaping move', () => {
  it('reaches exactly the gaps from which it scores when played', () => {
    for (let gap = MIN_GAP; gap <= 260; gap++) {
      const m = newMatch();
      m.phase = 'fight';
      m.red.x = 420 - gap;
      m.blue.x = 420;
      for (let i = 0; i < 60; i++) fightStep(m, { red: i === 0 ? { ...NO_INPUT, attack: 'jumpSide' } : NO_INPUT, blue: NO_INPUT });
      expect(m.score.red > 0, `gap ${gap}`).toBe(reachesAt('jumpSide', gap));
    }
  });

  it('counts its leap in its range, but not in the edge of kicking range', () => {
    expect(RANGE.jumpSide).toBe(214);
    expect(OUT_OF_RANGE).toBe(175);
  });
});

describe('OUT_OF_RANGE', () => {
  it("is just past the reach of every move thrown from where the fighter stands", () => {
    const ids = Object.keys(MOVES) as MoveId[];
    for (const id of ids) {
      expect(reachesAt(id, RANGE[id]), id).toBe(true);
      expect(reachesAt(id, RANGE[id] + 1), id).toBe(false);
    }
    expect(GROUNDED.some((id) => reachesAt(id, OUT_OF_RANGE - 1))).toBe(true);
    for (let d = OUT_OF_RANGE; d < OUT_OF_RANGE + 100; d++) expect(GROUNDED.some((id) => reachesAt(id, d))).toBe(false);
  });
});
