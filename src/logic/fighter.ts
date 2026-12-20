import { KNOCKBACK_SPEED, MISS_RECOVERY, START_X, WALK_BACK, WALK_FWD } from './constants';
import { BLOCKS } from './blocks';
import { MOVES, attackFrames, attackWindup, isFastKick, leapStep } from './moves';
import type { FighterState, Input, Side } from './types';

export function newFighter(side: Side): FighterState {
  return {
    side,
    x: START_X[side],
    facing: side === 'red' ? 1 : -1,
    action: 'idle',
    block: null,
    stepDir: 0,
    move: null,
    windup: 0,
    counter: 0,
    frame: 0,
    hasHit: false,
    recovery: 0,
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
  if (f.counter > 0) f.counter--;
  const prevBlock = f.block;
  // An earned fast kick goes through a running timed block and ends it. With a block also
  // given, the block wins, as it always does over an attack, so the timed block keeps running.
  const counterKick = input.block === null && input.attack !== null && isFastKick(f, input.attack);
  // A timed block (not held) keeps running, whatever the input, until it has lasted its frames.
  const timedBlockRunning =
    !counterKick && f.stun === 0 && f.action === 'block' && prevBlock !== null && !BLOCKS[prevBlock].held && f.frame + 1 < BLOCKS[prevBlock].frames;
  f.block = null; // only the block branches below keep it up
  if (timedBlockRunning) {
    f.block = prevBlock;
    f.frame++;
  } else if (f.stun > 0) {
    f.stun--;
    f.frame++;
    if (f.stun === 0) setAction(f, 'idle');
  } else if (f.action === 'attack' && f.move !== null) {
    f.frame++;
    const m = MOVES[f.move];
    f.x += f.facing * leapStep(f);
    // The strike is over and touched nothing: a miss leaves the attacker open for longer.
    if (f.frame === f.windup + m.active && !f.hasHit) f.recovery += MISS_RECOVERY;
    if (f.frame >= attackFrames(f)) {
      f.move = null;
      setAction(f, 'idle');
    }
  } else if (input.block !== null) {
    f.stepDir = 0;
    f.block = input.block;
    setAction(f, 'block');
    // A different block, or a new tap of a timed one, starts afresh.
    if (prevBlock !== input.block || !BLOCKS[input.block].held) f.frame = 0;
  } else if (input.attack !== null) {
    f.stepDir = 0;
    f.action = 'attack';
    f.move = input.attack;
    f.windup = attackWindup(f, input.attack);
    if (MOVES[input.attack].kick) f.counter = 0; // one fast kick per earned counter
    f.frame = 0;
    f.hasHit = false;
    f.recovery = MOVES[input.attack].recovery;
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
