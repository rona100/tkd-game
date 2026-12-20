import { COUNTER_WINDUP_SCALE } from './constants';
import type { FighterState, MoveDef, MoveId, Phase } from './types';

/**
 * Every move is one row here (plus its poses in art/poses.ts). Timings are starting values, tuned by playing.
 * The computer picks moves by their place here, so reordering rows changes the balance simulations.
 */
export const MOVES: Record<MoveId, MoveDef> = {
  punch: { id: 'punch', windup: 6, active: 4, recovery: 12, reach: 100, strikeY: -45, target: 'body', kick: false, points: 1, knockback: 16, blockKnockback: 4, hitstun: 14, getsPast: [] },
  body: { id: 'body', windup: 12, active: 6, recovery: 18, reach: 150, strikeY: -35, target: 'body', kick: true, points: 2, knockback: 28, blockKnockback: 8, hitstun: 20, getsPast: [] },
  head: { id: 'head', windup: 18, active: 6, recovery: 26, reach: 145, strikeY: -105, target: 'head', kick: true, points: 3, knockback: 28, blockKnockback: 8, hitstun: 26, getsPast: [] },
  push: { id: 'push', windup: 12, active: 6, recovery: 20, reach: 135, strikeY: -30, target: 'body', kick: true, points: 2, knockback: 60, blockKnockback: 60, hitstun: 18, getsPast: [] },
  axe: { id: 'axe', windup: 28, active: 6, recovery: 28, reach: 130, strikeY: -100, target: 'head', kick: true, points: 3, knockback: 20, blockKnockback: 6, hitstun: 26, getsPast: ['arm'] },
  backKick: { id: 'backKick', windup: 18, active: 6, recovery: 38, reach: 142, strikeY: -20, target: 'body', kick: true, points: 4, knockback: 40, blockKnockback: 12, hitstun: 26, getsPast: [] },
};

/** A leap's feet leave the mat after this many steps of its wind-up. */
export const takeoff = (windup: number): number => Math.round(0.4 * windup);

export const totalFrames = (m: MoveDef): number => m.windup + m.active + m.recovery;

/** How long a fighter's current attack lasts, including any extra recovery after a miss. */
export const attackFrames = (f: FighterState): number => (f.move ? f.windup + MOVES[f.move].active + f.recovery : 0);

/** Whether `move`, started by `f` as stepFighter sees it (counter already counted down), is an earned fast kick. */
export const isFastKick = (f: FighterState, move: MoveId): boolean => f.counter > 0 && MOVES[move].kick;

/** The wind-up `move` would have if `f` started it now: cut while a fast counter kick is earned. */
export const attackWindup = (f: FighterState, move: MoveId): number =>
  isFastKick(f, move) ? Math.ceil(MOVES[move].windup * COUNTER_WINDUP_SCALE) : MOVES[move].windup;

export function phaseOf(f: FighterState): Phase | null {
  if (f.action !== 'attack' || f.move === null) return null;
  if (f.frame < f.windup) return 'windup';
  if (f.frame < f.windup + MOVES[f.move].active) return 'active';
  return 'recovery';
}
