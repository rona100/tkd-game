// Guards the spec's anti-goals and success criteria with simulated players:
// button mashing must not win, a sensible player beats Easy, a beginner can compete with Easy,
// and Hard is beatable but hard.
import { describe, expect, it } from 'vitest';
import type { Level } from './ai';
import { beginner, sensible, wins, type Player } from './sim';
import { NO_INPUT, type MoveId } from './types';

/** Presses one attack key every `every` steps, walking forward or standing still. */
const masher = (attack: MoveId, every: number, walk: boolean): Player => (_m, i) => ({
  ...NO_INPUT,
  move: walk ? 'forward' : 'none',
  attack: i % every === 0 ? attack : null,
});

/** Taps Space every `every` steps; with a kick, also hammers that kick key on every other step. */
const legMasher = (kick: MoveId | null, every: number, walk: boolean): Player => (_m, i) => ({
  move: walk ? 'forward' : 'none',
  block: i % every === 0 ? 'leg' : null,
  attack: kick && i % 2 === 1 ? kick : null,
});

// Simulations: slower than unit tests, especially with every test file running in parallel.
describe('balance', { timeout: 60_000 }, () => {
  // Spec anti-goal: "Button mashing wins. Distance and timing must matter more than pressing fast."
  // Every attack key, pressed at several rates, standing still or walking in, on every level.
  // Known gaps after rules A and B (see the spacing design): each still wins a few of 6.
  // Easy's other two were accepted with the easier Easy (2026-12-08-easier-easy-design.md).
  // Its back kick ones were accepted with the faster back kick (stage 4 design, 2026-12-19): it hits before Easy can react.
  // Listed so that any other pattern that starts winning fails the test.
  const KNOWN_GAPS: Record<Level, string[]> = {
    easy: ['head every 10 walking', 'head every 15 walking', 'body every 15 walking', 'backKick every 10 walking', 'backKick every 15 walking'],
    medium: ['punch every 10 walking'],
    hard: [],
  };
  const ATTACKS: MoveId[] = ['punch', 'body', 'head', 'push', 'axe', 'backKick', 'jumpSide'];
  const KICKS: MoveId[] = ['body', 'head', 'push', 'axe', 'backKick', 'jumpSide'];
  const RHYTHMS = [2, 6, 10, 15];
  const both = (name: string, make: (walk: boolean) => Player) =>
    [false, true].map((walk) => ({ name: `${name}${walk ? ' walking' : ''}`, player: make(walk) }));
  // Stage 2 (leg block design, "Check"): Space alone, and Space then hammering a kick.
  const patterns = () => [
    ...ATTACKS.flatMap((attack) => RHYTHMS.flatMap((every) => both(`${attack} every ${every}`, (walk) => masher(attack, every, walk)))),
    ...RHYTHMS.flatMap((every) => both(`leg every ${every}`, (walk) => legMasher(null, every, walk))),
    ...KICKS.flatMap((kick) => RHYTHMS.flatMap((every) => both(`leg+${kick} every ${every}`, (walk) => legMasher(kick, every, walk)))),
  ];
  for (const level of ['easy', 'medium', 'hard'] as Level[]) {
    it(`mashing does not beat ${level}`, () => {
      const beaten = patterns()
        .map(({ name, player }) => ({ name, w: wins(() => player, level, 6) }))
        .filter(({ name, w }) => w > 1 && !KNOWN_GAPS[level].includes(name))
        .map(({ name, w }) => `${name}: ${w}/6`);
      expect(beaten).toEqual([]);
    });
  }

  it('a sensible player beats Easy', () => {
    expect(wins(sensible, 'easy', 10)).toBeGreaterThanOrEqual(8);
  });

  // Easier Easy design: a new player gets close matches on Easy and wins some, without Easy becoming a walkover.
  it('a beginner wins some matches against Easy, but not most', () => {
    const w = wins(beginner, 'easy', 40, 101);
    expect(w).toBeGreaterThanOrEqual(6);
    expect(w).toBeLessThanOrEqual(15);
  });

  // Easier Medium (2026-12-08-easier-easy-design.md, addendum): a step between Easy and Hard.
  it('a sensible player wins most matches against Medium, but not all', () => {
    const w = wins(sensible, 'medium', 40, 101);
    expect(w).toBeGreaterThanOrEqual(30);
    expect(w).toBeLessThanOrEqual(38);
  });

  it('Hard is beatable but wins most matches against a sensible player', () => {
    const w = wins(sensible, 'hard', 30);
    expect(w).toBeGreaterThanOrEqual(3);
    expect(w).toBeLessThanOrEqual(15);
    // Not just on seeds 1–30: Hard wins at least half of 60 other matches too.
    expect(wins(sensible, 'hard', 60, 101)).toBeLessThanOrEqual(30);
  });

  it('the levels get harder in order: Easy, then Medium, then Hard', () => {
    const [easy, medium, hard] = (['easy', 'medium', 'hard'] as Level[]).map((l) => wins(sensible, l, 40, 101));
    expect(medium).toBeLessThan(easy);
    expect(hard).toBeLessThan(medium);
  });
});
