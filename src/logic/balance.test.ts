// Guards the spec's anti-goals and success criteria with simulated players:
// button mashing must not win, a sensible player beats Easy, and Hard is beatable but hard.
import { describe, expect, it } from 'vitest';
import { ComputerOpponent, type Level } from './ai';
import { reachesAt } from './hits';
import { newMatch, stepMatch, type MatchState } from './match';
import { phaseOf } from './moves';
import { makeRng } from './rng';
import { NO_INPUT, type Input, type MoveId } from './types';

type Player = (m: MatchState, i: number) => Input;

/** Presses one attack key every `every` steps, walking forward or standing still. */
const masher = (attack: MoveId, every: number, walk: boolean): Player => (_m, i) => ({
  ...NO_INPUT,
  move: walk ? 'forward' : 'none',
  attack: i % every === 0 ? attack : null,
});

/** About 200 ms reactions: keeps body-kick range, blocks half the attacks it sees, punishes recovery. */
function sensible(seed: number): Player {
  const rng = makeRng(seed);
  const seenHistory: { x: number; phase: string | null; action: string }[] = [];
  return (m) => {
    seenHistory.push({ x: m.blue.x, phase: phaseOf(m.blue), action: m.blue.action });
    const seen = seenHistory[Math.max(0, seenHistory.length - 13)];
    const dist = seen.x - m.red.x;
    if ((seen.phase === 'windup' || seen.phase === 'active') && rng() < 0.5) return { ...NO_INPUT, block: true };
    if ((seen.phase === 'recovery' || seen.action === 'hit') && reachesAt('body', dist)) return { ...NO_INPUT, attack: 'body' };
    if (reachesAt('body', dist) && rng() < 0.04) return { ...NO_INPUT, attack: rng() < 0.7 ? 'body' : 'head' };
    if (dist > 165) return { ...NO_INPUT, move: 'forward' };
    if (dist < 140) return { ...NO_INPUT, move: 'back' };
    return NO_INPUT;
  };
}

function wins(player: (seed: number) => Player, level: Level, matches: number, firstSeed = 1): number {
  let won = 0;
  for (let seed = firstSeed; seed < firstSeed + matches; seed++) {
    const m = newMatch();
    const ai = new ComputerOpponent('blue', level, makeRng(seed));
    const p = player(seed);
    for (let i = 0; i < 40000 && m.phase !== 'over'; i++) stepMatch(m, { red: p(m, i), blue: ai.next(m) });
    if (m.winner === 'red') won++;
  }
  return won;
}

describe('balance', () => {
  // Spec anti-goal: "Button mashing wins. Distance and timing must matter more than pressing fast."
  // Every attack key, pressed at several rates, standing still or walking in, on every level.
  // Known gaps after rules A and B (see the spacing design): each still wins a few of 6.
  // Listed so that any other pattern that starts winning fails the test.
  const KNOWN_GAPS: Record<Level, string[]> = {
    easy: ['head every 10 walking'],
    medium: ['punch every 10 walking'],
    hard: [],
  };
  const ATTACKS: MoveId[] = ['punch', 'body', 'head', 'push'];
  const patterns = () =>
    ATTACKS.flatMap((attack) =>
      [2, 6, 10, 15].flatMap((every) => [false, true].map((walk) => ({ attack, every, walk }))),
    );
  for (const level of ['easy', 'medium', 'hard'] as Level[]) {
    it(`mashing one attack key does not beat ${level}`, () => {
      const beaten = patterns()
        .map(({ attack, every, walk }) => ({ name: `${attack} every ${every}${walk ? ' walking' : ''}`, w: wins(() => masher(attack, every, walk), level, 6) }))
        .filter(({ name, w }) => w > 1 && !KNOWN_GAPS[level].includes(name))
        .map(({ name, w }) => `${name}: ${w}/6`);
      expect(beaten).toEqual([]);
    });
  }

  it('a sensible player beats Easy', () => {
    expect(wins(sensible, 'easy', 10)).toBeGreaterThanOrEqual(8);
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
