// Simulated players shared by the balance test and the report. Test-only code; no test cases here.
import { ComputerOpponent, type Level } from './ai';
import { reachesAt } from './hits';
import { newMatch, stepMatch, type MatchState } from './match';
import { phaseOf } from './moves';
import { makeRng } from './rng';
import { NO_INPUT, type Input } from './types';

export type Player = (m: MatchState, i: number) => Input;

/** About 200 ms reactions: keeps body-kick range, blocks half the attacks it sees, punishes recovery. */
export function sensible(seed: number): Player {
  const rng = makeRng(seed);
  const seenHistory: { x: number; phase: string | null; action: string }[] = [];
  return (m) => {
    seenHistory.push({ x: m.blue.x, phase: phaseOf(m.blue), action: m.blue.action });
    const seen = seenHistory[Math.max(0, seenHistory.length - 13)];
    const dist = seen.x - m.red.x;
    if ((seen.phase === 'windup' || seen.phase === 'active') && rng() < 0.5) return { ...NO_INPUT, block: 'arm' };
    if ((seen.phase === 'recovery' || seen.action === 'hit') && reachesAt('body', dist)) return { ...NO_INPUT, attack: 'body' };
    if (reachesAt('body', dist) && rng() < 0.04) return { ...NO_INPUT, attack: rng() < 0.7 ? 'body' : 'head' };
    if (dist > 165) return { ...NO_INPUT, move: 'forward' };
    if (dist < 140) return { ...NO_INPUT, move: 'back' };
    return NO_INPUT;
  };
}

export function wins(player: (seed: number) => Player, level: Level, matches: number, firstSeed = 1): number {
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
