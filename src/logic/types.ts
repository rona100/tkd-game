export type Side = 'red' | 'blue';
export type MoveId = 'punch' | 'body' | 'head' | 'push' | 'axe' | 'backKick' | 'jumpSide';
export type BlockId = 'arm' | 'leg';
export type Area = 'body' | 'head';
export type Phase = 'windup' | 'active' | 'recovery';

/** What one fighter wants to do this step. Keyboard, computer and (later) network all produce this. */
export interface Input {
  move: 'none' | 'forward' | 'back';
  block: BlockId | null;
  attack: MoveId | null;
}

export const NO_INPUT: Input = Object.freeze({ move: 'none', block: null, attack: null }) as Input;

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
  /** A kick (not a hand strike): only kicks can be the fast counter. */
  kick: boolean;
  points: number;
  knockback: number;
  blockKnockback: number;
  hitstun: number;
  /** Blocks this move gets past even when they cover its target (the axe kick comes down over the arm block). */
  getsPast: BlockId[];
  /** Units the fighter leaps forward during the kick, from take-off to the last striking step. Absent: thrown on the spot. */
  leap?: number;
}

export interface BlockDef {
  id: BlockId;
  /** Areas this block stops. */
  covers: Area[];
  /** True: lasts while its input is given. Otherwise one input starts it and it lasts `frames` steps. */
  held: boolean;
  /** Length in steps (0 for held blocks). */
  frames: number;
  /** A strike stopped by this block earns the defender a fast counter. */
  earnsCounter: boolean;
}

export interface FighterState {
  side: Side;
  /** Hip x in world units. */
  x: number;
  /** Red is +1, blue is -1; they never cross. */
  facing: 1 | -1;
  action: 'idle' | 'step' | 'block' | 'attack' | 'hit';
  /** Which block is up; set while action === 'block', otherwise null. */
  block: BlockId | null;
  /** +1 forward, -1 back, relative to facing. */
  stepDir: -1 | 0 | 1;
  /** Set while action === 'attack'. */
  move: MoveId | null;
  /** Wind-up length of the current attack, set when it starts: the move's, or shorter for a fast counter. */
  windup: number;
  /** Steps left in which a kick starts fast (earned by a block that stops an attack). */
  counter: number;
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
