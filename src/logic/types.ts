export type Side = 'red' | 'blue';
export type MoveId = 'punch' | 'body' | 'head' | 'push';
export type Area = 'body' | 'head';
export type Phase = 'windup' | 'active' | 'recovery';

/** What one fighter wants to do this step. Keyboard, computer and (later) network all produce this. */
export interface Input {
  move: 'none' | 'forward' | 'back';
  block: boolean;
  attack: MoveId | null;
}

export const NO_INPUT: Input = Object.freeze({ move: 'none', block: false, attack: null }) as Input;

export interface MoveDef {
  id: MoveId;
  /** Frames (steps) of each phase. */
  windup: number;
  active: number;
  recovery: number;
  /** Units forward from the hip to the striking point. */
  reach: number;
  /** Height of the striking point relative to the hip (negative = up). */
  strikeY: number;
  target: Area;
  points: number;
  knockback: number;
  blockKnockback: number;
  hitstun: number;
}

export interface FighterState {
  side: Side;
  /** Hip x in world units. */
  x: number;
  /** Red is +1, blue is -1; they never cross. */
  facing: 1 | -1;
  action: 'idle' | 'step' | 'block' | 'attack' | 'hit';
  /** +1 forward, -1 back, relative to facing. */
  stepDir: -1 | 0 | 1;
  /** Set while action === 'attack'. */
  move: MoveId | null;
  /** Steps since the current action began. */
  frame: number;
  /** This attack already connected (hit or blocked). */
  hasHit: boolean;
  /** Recovery length of the current attack: the move's, plus MISS_RECOVERY if it missed. */
  recovery: number;
  /** Units still to slide backward. */
  knockback: number;
  /** Hit-stun steps left. */
  stun: number;
  /** Hit-stun length when it started (for the art). */
  stunTotal: number;
}
