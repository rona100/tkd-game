import { KNOCKBACK_SPEED, START_X, WALK_BACK, WALK_FWD } from './constants';
import { MOVES, totalFrames } from './moves';
import type { FighterState, Input, Side } from './types';

export function newFighter(side: Side): FighterState {
  return {
    side,
    x: START_X[side],
    facing: side === 'red' ? 1 : -1,
    action: 'idle',
    stepDir: 0,
    move: null,
    frame: 0,
    hasHit: false,
    knockback: 0,
    stun: 0,
    stunTotal: 0,
  };
}

function setAction(f: FighterState, action: FighterState['action']): void {
  if (f.action === action) f.frame++;
  else {
    f.action = action;
    f.frame = 0;
  }
}

/**
 * Advances one fighter by one step, in place. Edges and the gap between
 * fighters are handled by the match, not here.
 */
export function stepFighter(f: FighterState, input: Input): void {
  if (f.stun > 0) {
    f.stun--;
    f.frame++;
    if (f.stun === 0) setAction(f, 'idle');
  } else if (f.action === 'attack' && f.move !== null) {
    f.frame++;
    if (f.frame >= totalFrames(MOVES[f.move])) {
      f.move = null;
      setAction(f, 'idle');
    }
  } else if (input.block) {
    f.stepDir = 0;
    setAction(f, 'block');
  } else if (input.attack !== null) {
    f.stepDir = 0;
    f.action = 'attack';
    f.move = input.attack;
    f.frame = 0;
    f.hasHit = false;
  } else if (input.move !== 'none') {
    const dir = input.move === 'forward' ? 1 : -1;
    if (f.action === 'step' && f.stepDir !== dir) f.frame = -1; // direction change restarts the step
    f.stepDir = dir;
    setAction(f, 'step');
    f.x += f.facing * (dir === 1 ? WALK_FWD : -WALK_BACK);
  } else {
    f.stepDir = 0;
    setAction(f, 'idle');
  }

  if (f.knockback > 0) {
    const d = Math.min(KNOCKBACK_SPEED, f.knockback);
    f.x -= f.facing * d;
    f.knockback -= d;
  }
}
