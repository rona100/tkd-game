import { GROUNDED, MOVES, phaseOf } from './moves';
import type { Area, FighterState, MoveId } from './types';

export interface Box { x0: number; x1: number; y0: number; y1: number }

/** Hurt areas relative to the hip, x measured in the fighter's forward direction. */
export const HURT_BOXES: Record<Area, Box> = {
  body: { x0: -22, x1: 24, y0: -65, y1: -5 }, // the protector
  head: { x0: -16, x1: 22, y0: -122, y1: -80 }, // the head guard
};

/** World x range of a fighter's hurt box. */
function boxRange(x: number, facing: 1 | -1, b: Box): [number, number] {
  return facing === 1 ? [x + b.x0, x + b.x1] : [x - b.x1, x - b.x0];
}

/** The striking part sweeps from half reach to full reach at strikeY; `further` reaches that much more. */
function strikeOverlaps(attX: number, attFacing: 1 | -1, move: MoveId, defX: number, defFacing: 1 | -1, further = 0): boolean {
  const m = MOVES[move];
  const box = HURT_BOXES[m.target];
  if (m.strikeY < box.y0 || m.strikeY > box.y1) return false;
  const a = attX + attFacing * m.reach * 0.5;
  const b = attX + attFacing * (m.reach + further);
  const [lo, hi] = a < b ? [a, b] : [b, a];
  const [blo, bhi] = boxRange(defX, defFacing, box);
  return lo <= bhi && hi >= blo;
}

/** A leap is added up step by step, so it can end a hair short of its full length. */
const LEAP_SLACK = 1e-6;

/** True when the attacker's active strike touches the defender's target area. */
export function strikeLands(att: FighterState, def: FighterState): boolean {
  if (att.move === null || att.hasHit || phaseOf(att) !== 'active') return false;
  return strikeOverlaps(att.x, att.facing, att.move, def.x, def.facing, MOVES[att.move].leap ? LEAP_SLACK : 0);
}

/** Would `move` land on an opponent `distance` units away, leap included? Used by the computer opponent. */
export function reachesAt(move: MoveId, distance: number): boolean {
  return strikeOverlaps(0, 1, move, distance, -1, MOVES[move].leap);
}

/** World point of the strike tip, for effects. */
export function strikeTip(att: FighterState): { x: number; y: number } {
  const m = MOVES[att.move!];
  return { x: att.x + att.facing * m.reach, y: m.strikeY };
}

/** The farthest distance each move reaches, leap included. */
export const RANGE = Object.fromEntries(
  (Object.keys(MOVES) as MoveId[]).map((id) => {
    let farthest = 0;
    for (let d = 0; d <= 400; d++) if (reachesAt(id, d)) farthest = d;
    return [id, farthest];
  }),
) as Record<MoveId, number>;

/** Just past the farthest distance any move reaches from where the fighter stands: the edge of kicking range. Leaps don't count, so ordinary fighting distance is theirs to close. */
export const OUT_OF_RANGE = Math.max(...GROUNDED.map((id) => RANGE[id])) + 1;
