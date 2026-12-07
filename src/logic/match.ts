import { ARENA, INTRO_FRAMES, MIN_GAP, ROUND_END_FRAMES, ROUND_FRAMES, ROUNDS_TO_WIN } from './constants';
import { newFighter, stepFighter } from './fighter';
import { strikeLands, strikeTip } from './hits';
import { MOVES } from './moves';
import type { Area, FighterState, Input, MoveDef, Side } from './types';

export interface RoundResult { red: number; blue: number; winner: Side | null } // null = replayed

export interface MatchState {
  phase: 'intro' | 'fight' | 'roundEnd' | 'over';
  phaseFrame: number;
  round: number;
  clock: number;
  score: Record<Side, number>;
  roundsWon: Record<Side, number>;
  lastScorer: Side | 'both' | null;
  results: RoundResult[];
  red: FighterState;
  blue: FighterState;
  winner: Side | null;
}

/** x/y is the world point of the strike tip (y relative to the hip). `side` is the attacker. */
export type MatchEvent =
  | { type: 'score'; side: Side; points: number; area: Area; x: number; y: number }
  | { type: 'blocked'; side: Side; x: number; y: number }
  | { type: 'roundEnd'; winner: Side | null }
  | { type: 'matchEnd'; winner: Side };

export function newMatch(): MatchState {
  return {
    phase: 'intro',
    phaseFrame: 0,
    round: 1,
    clock: ROUND_FRAMES,
    score: { red: 0, blue: 0 },
    roundsWon: { red: 0, blue: 0 },
    lastScorer: null,
    results: [],
    red: newFighter('red'),
    blue: newFighter('blue'),
    winner: null,
  };
}

/** Keeps both fighters on the mat and at least MIN_GAP apart. Red is always left of blue. */
export function resolveSpacing(m: MatchState): void {
  const { red, blue } = m;
  const clamp = (x: number) => Math.min(ARENA.right, Math.max(ARENA.left, x));
  red.x = clamp(red.x);
  blue.x = clamp(blue.x);
  const gap = blue.x - red.x;
  if (gap < MIN_GAP) {
    const push = (MIN_GAP - gap) / 2;
    red.x -= push;
    blue.x += push;
    if (red.x < ARENA.left) {
      red.x = ARENA.left;
      blue.x = red.x + MIN_GAP;
    }
    if (blue.x > ARENA.right) {
      blue.x = ARENA.right;
      red.x = blue.x - MIN_GAP;
    }
  }
  for (const f of [red, blue]) if (f.x <= ARENA.left || f.x >= ARENA.right) f.knockback = 0;
}

/** One step of the fight phase. Changes `m` in place. */
export function fightStep(m: MatchState, inputs: Record<Side, Input>): MatchEvent[] {
  stepFighter(m.red, inputs.red);
  stepFighter(m.blue, inputs.blue);
  resolveSpacing(m);

  // Decide both directions before applying either, so simultaneous hits both count.
  const landings: { att: FighterState; def: FighterState; move: MoveDef; blocked: boolean }[] = [];
  for (const [att, def] of [[m.red, m.blue], [m.blue, m.red]] as const) {
    if (strikeLands(att, def)) landings.push({ att, def, move: MOVES[att.move!], blocked: def.action === 'block' });
  }

  const events: MatchEvent[] = [];
  const scorers: Side[] = [];
  for (const { att, def, move, blocked } of landings) {
    const tip = strikeTip(att);
    att.hasHit = true;
    if (blocked) {
      def.knockback += move.blockKnockback;
      events.push({ type: 'blocked', side: att.side, ...tip });
    } else {
      m.score[att.side] += move.points;
      scorers.push(att.side);
      events.push({ type: 'score', side: att.side, points: move.points, area: move.target, ...tip });
    }
  }
  // Apply hit reactions after both landings are resolved, so an attacker hit on the
  // same step still lands its own strike.
  for (const { def, move, blocked } of landings) {
    if (blocked) continue;
    def.action = 'hit';
    def.move = null;
    def.frame = 0;
    def.stepDir = 0;
    def.stun = def.stunTotal = move.hitstun;
    def.knockback += move.knockback;
  }
  if (scorers.length === 2) m.lastScorer = 'both';
  else if (scorers.length === 1) m.lastScorer = scorers[0];
  return events;
}

function roundWinner(m: MatchState): Side | null {
  if (m.score.red !== m.score.blue) return m.score.red > m.score.blue ? 'red' : 'blue';
  // Tied: whoever scored last. Nobody scored, or both scored on the same last step: replay.
  return m.lastScorer === 'red' || m.lastScorer === 'blue' ? m.lastScorer : null;
}

function enter(m: MatchState, phase: MatchState['phase']): void {
  m.phase = phase;
  m.phaseFrame = 0;
}

/** Advances the whole match by one step. Changes `m` in place. Inputs only count in the fight phase. */
export function stepMatch(m: MatchState, inputs: Record<Side, Input>): MatchEvent[] {
  switch (m.phase) {
    case 'intro':
      if (++m.phaseFrame >= INTRO_FRAMES) enter(m, 'fight');
      return [];

    case 'fight': {
      const events = fightStep(m, inputs);
      if (--m.clock > 0) return events;
      const winner = roundWinner(m);
      m.results.push({ red: m.score.red, blue: m.score.blue, winner });
      if (winner) m.roundsWon[winner]++;
      enter(m, 'roundEnd');
      events.push({ type: 'roundEnd', winner });
      return events;
    }

    case 'roundEnd': {
      if (++m.phaseFrame < ROUND_END_FRAMES) return [];
      const champion = (['red', 'blue'] as const).find((s) => m.roundsWon[s] >= ROUNDS_TO_WIN);
      if (champion) {
        m.winner = champion;
        enter(m, 'over');
        return [{ type: 'matchEnd', winner: champion }];
      }
      if (m.results[m.results.length - 1].winner !== null) m.round++;
      m.red = newFighter('red');
      m.blue = newFighter('blue');
      m.score = { red: 0, blue: 0 };
      m.lastScorer = null;
      m.clock = ROUND_FRAMES;
      enter(m, 'intro');
      return [];
    }

    case 'over':
      return [];
  }
}
