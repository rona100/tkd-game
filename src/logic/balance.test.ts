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

function wins(player: (seed: number) => Player, level: Level, matches: number): number {
  let won = 0;
  for (let seed = 1; seed <= matches; seed++) {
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
  // Every attack key. Standing still at any rate, or walking in while pressing fast, never wins.
  // Hard also beats a walk-in rhythm at any rate. (Easy and Medium still lose to some walk-in
  // rhythms: a known spacing issue, see the stage-1 rulings.)
  const ATTACKS: MoveId[] = ['punch', 'body', 'head', 'push'];
  const patterns = (level: Level) =>
    ATTACKS.flatMap((attack) => [
      ...[2, 6, 10, 15].map((every) => ({ attack, every, walk: false })),
      ...(level === 'hard' ? [2, 6, 10, 15] : [2]).map((every) => ({ attack, every, walk: true })),
    ]);
  for (const level of ['easy', 'medium', 'hard'] as Level[]) {
    it(`mashing one attack key does not beat ${level}`, () => {
      const beaten = patterns(level)
        .map(({ attack, every, walk }) => ({ name: `${attack} every ${every}${walk ? ' walking' : ''}`, w: wins(() => masher(attack, every, walk), level, 6) }))
        .filter(({ w }) => w > 1)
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
  });
});
