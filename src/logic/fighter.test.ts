import { describe, expect, it } from 'vitest';
import { COUNTER_WINDUP_SCALE, MISS_RECOVERY, WALK_BACK, WALK_FWD } from './constants';
import { BLOCKS } from './blocks';
import { newFighter, stepFighter } from './fighter';
import { MOVES, phaseOf, totalFrames } from './moves';
import { NO_INPUT, type Input } from './types';

const inp = (p: Partial<Input>): Input => ({ ...NO_INPUT, ...p });

describe('stepFighter', () => {
  describe('leg block', () => {
    it('a leg block tap lasts BLOCKS.leg.frames steps and ignores other input', () => {
      const f = newFighter('red');
      stepFighter(f, inp({ block: 'leg' }));
      expect(f.block).toBe('leg');
      const x0 = f.x;
      for (let i = 1; i < BLOCKS.leg.frames; i++) {
        stepFighter(f, inp({ move: 'forward', attack: 'body', block: 'arm' }));
        expect(f.action).toBe('block');
        expect(f.block).toBe('leg');
      }
      expect(f.x).toBe(x0);
      stepFighter(f, NO_INPUT);
      expect(f.action).toBe('idle');
      expect(f.block).toBeNull();
    });

    it('holding the arm block when the leg comes down goes straight to the arm block', () => {
      const f = newFighter('red');
      stepFighter(f, inp({ block: 'leg' }));
      for (let i = 1; i < BLOCKS.leg.frames; i++) stepFighter(f, NO_INPUT);
      stepFighter(f, inp({ block: 'arm' }));
      expect(f.action).toBe('block');
      expect(f.block).toBe('arm');
      expect(f.frame).toBe(0);
    });

    it('an attack on the step the leg comes down starts the attack', () => {
      const f = newFighter('red');
      stepFighter(f, inp({ block: 'leg' }));
      for (let i = 1; i < BLOCKS.leg.frames; i++) stepFighter(f, NO_INPUT);
      stepFighter(f, inp({ attack: 'body' }));
      expect(f.action).toBe('attack');
      expect(f.block).toBeNull();
    });

    it('a leg block can start from the arm block', () => {
      const f = newFighter('red');
      for (let i = 0; i < 5; i++) stepFighter(f, inp({ block: 'arm' }));
      stepFighter(f, inp({ block: 'leg' }));
      expect(f.block).toBe('leg');
      expect(f.frame).toBe(0);
    });

    it('a leg block can start while stepping', () => {
      const f = newFighter('red');
      stepFighter(f, inp({ move: 'forward' }));
      stepFighter(f, inp({ block: 'leg' }));
      expect(f.block).toBe('leg');
      expect(f.stepDir).toBe(0);
    });

    it('a leg block cannot start during an attack', () => {
      const f = newFighter('red');
      stepFighter(f, inp({ attack: 'body' }));
      stepFighter(f, inp({ block: 'leg' }));
      expect(f.action).toBe('attack');
      expect(f.block).toBeNull();
    });

    it('a second tap right after the first starts a fresh one', () => {
      const f = newFighter('red');
      stepFighter(f, inp({ block: 'leg' }));
      for (let i = 1; i < BLOCKS.leg.frames; i++) stepFighter(f, NO_INPUT);
      stepFighter(f, inp({ block: 'leg' }));
      expect(f.block).toBe('leg');
      expect(f.frame).toBe(0);
    });
  });

  describe('the fast counter', () => {
    /** Steps with no input until the fighter's attack is over. */
    const finishAttack = (f: ReturnType<typeof newFighter>) => {
      for (let n = 0; f.action === 'attack' && n < 200; n++) stepFighter(f, NO_INPUT);
    };

    it('counts down once per step', () => {
      const f = newFighter('red');
      f.counter = 5;
      stepFighter(f, NO_INPUT);
      expect(f.counter).toBe(4);
      for (let i = 0; i < 10; i++) stepFighter(f, NO_INPUT);
      expect(f.counter).toBe(0);
    });

    it('only one fast kick per counter', () => {
      const f = newFighter('red');
      f.counter = 200;
      stepFighter(f, inp({ attack: 'body' }));
      expect(f.windup).toBe(Math.ceil(MOVES.body.windup * COUNTER_WINDUP_SCALE));
      expect(f.counter).toBe(0);
      finishAttack(f);
      stepFighter(f, inp({ attack: 'body' }));
      expect(f.windup).toBe(MOVES.body.windup);
    });

    it('a punch is never fast and does not use up the counter', () => {
      const f = newFighter('red');
      f.counter = 200;
      stepFighter(f, inp({ attack: 'punch' }));
      expect(f.windup).toBe(MOVES.punch.windup);
      expect(f.counter).toBeGreaterThan(0);
      finishAttack(f);
      stepFighter(f, inp({ attack: 'head' }));
      expect(f.windup).toBe(Math.ceil(MOVES.head.windup * COUNTER_WINDUP_SCALE));
    });

    it('a kick with the arm block held does not cut the leg block short', () => {
      const f = newFighter('red');
      stepFighter(f, inp({ block: 'leg' }));
      f.counter = 200;
      stepFighter(f, inp({ attack: 'body', block: 'arm' }));
      expect(f.action).toBe('block');
      expect(f.block).toBe('leg');
    });
  });

  /** Starts an attack, then counts the steps until the fighter is idle again. */
  const attackLength = (move: 'punch' | 'body', connect: boolean) => {
    const f = newFighter('red');
    stepFighter(f, { ...NO_INPUT, attack: move });
    let n = 0;
    while (f.action === 'attack' && n < 200) {
      if (connect && phaseOf(f) === 'active') f.hasHit = true;
      stepFighter(f, NO_INPUT);
      n++;
    }
    return n;
  };

  it('a missed punch recovers MISS_RECOVERY steps longer', () => {
    expect(MISS_RECOVERY).toBe(20); // tuned by measurement (design: 8–24)
    expect(attackLength('punch', false)).toBe(totalFrames(MOVES.punch) + MISS_RECOVERY);
  });

  it('a punch that connected recovers normally', () => {
    expect(attackLength('punch', true)).toBe(totalFrames(MOVES.punch));
  });

  it('walking forward and back are equally fast', () => {
    expect(WALK_FWD).toBe(2.2);
    expect(WALK_BACK).toBe(2.2);
    const f = newFighter('red');
    const x0 = f.x;
    stepFighter(f, { ...NO_INPUT, move: 'forward' });
    expect(f.x - x0).toBeCloseTo(2.2);
    stepFighter(f, { ...NO_INPUT, move: 'back' });
    expect(f.x).toBeCloseTo(x0);
  });

  it('walks 2.2 per step forward and back, relative to facing', () => {
    const red = newFighter('red');
    stepFighter(red, inp({ move: 'forward' }));
    expect(red.x).toBeCloseTo(302.2);
    const blue = newFighter('blue');
    stepFighter(blue, inp({ move: 'forward' }));
    expect(blue.x).toBeCloseTo(497.8);
    const red2 = newFighter('red');
    stepFighter(red2, inp({ move: 'back' }));
    expect(red2.x).toBeCloseTo(297.8);
  });

  it('punch phases follow the table', () => {
    const f = newFighter('red');
    stepFighter(f, inp({ attack: 'punch' })); // step 0 starts the punch at frame 0
    const phases: (string | null)[] = [];
    for (let frame = 0; frame <= 21; frame++) {
      expect(f.frame).toBe(frame);
      phases.push(phaseOf(f));
      if (phaseOf(f) === 'active') f.hasHit = true; // it connects: no extra recovery for a miss
      stepFighter(f, NO_INPUT);
    }
    expect(phases.slice(0, 6).every((p) => p === 'windup')).toBe(true);
    expect(phases.slice(6, 10).every((p) => p === 'active')).toBe(true);
    expect(phases.slice(10, 22).every((p) => p === 'recovery')).toBe(true);
    expect(f.action).toBe('idle');
  });

  it('attack pressed while attacking is dropped, not queued', () => {
    const f = newFighter('red');
    stepFighter(f, inp({ attack: 'punch' }));
    // A punch at nobody misses: 22 steps plus the miss recovery.
    for (let i = 0; i < 22 + MISS_RECOVERY; i++) stepFighter(f, inp({ attack: 'body' }));
    expect(f.action).toBe('idle');
    stepFighter(f, NO_INPUT);
    expect(f.action).toBe('idle');
  });

  it('cannot move or attack while blocking', () => {
    const f = newFighter('red');
    for (let i = 0; i < 10; i++) stepFighter(f, inp({ block: 'arm', move: 'forward', attack: 'body' }));
    expect(f.action).toBe('block');
    expect(f.x).toBe(300);
    stepFighter(f, NO_INPUT);
    expect(f.action).toBe('idle');
  });

  it('hit stun ignores input and ends idle', () => {
    const f = newFighter('red');
    f.action = 'hit';
    f.stun = 3;
    f.stunTotal = 3;
    for (let i = 0; i < 3; i++) {
      stepFighter(f, inp({ attack: 'punch' }));
      expect(f.action).not.toBe('attack');
    }
    expect(f.action).toBe('idle');
  });

  it('knockback slides backward 4 units per step', () => {
    const f = newFighter('red');
    f.knockback = 10;
    const xs: number[] = [];
    for (let i = 0; i < 3; i++) {
      stepFighter(f, NO_INPUT);
      xs.push(f.x);
    }
    expect(xs).toEqual([296, 292, 290]);
    expect(f.knockback).toBe(0);
  });
});

// Stage 5 design: a move can leap. The fighter travels evenly from take-off to the last striking step.
describe('a leaping move', () => {
  /** x after each step of the kick, from its first (frame 0) on. `windup` as set by the rules. */
  const leap = (side: 'red' | 'blue', counter = 0, hitAt = -1): number[] => {
    const f = newFighter(side);
    f.counter = counter;
    stepFighter(f, inp({ attack: 'jumpSide' }));
    const x0 = f.x;
    const moved = [0];
    while (f.action === 'attack') {
      if (f.frame === hitAt) f.hasHit = true;
      stepFighter(f, NO_INPUT);
      moved.push((f.x - x0) * f.facing);
    }
    return moved;
  };

  it.each(['red', 'blue'] as const)('%s stands still until take-off, then goes 50 forward by the last striking step', (side) => {
    const moved = leap(side);
    for (let i = 0; i <= 9; i++) expect(moved[i], `step ${i}`).toBeCloseTo(0, 9);
    for (let i = 10; i <= 27; i++) expect(moved[i] - moved[i - 1], `step ${i}`).toBeCloseTo(50 / 18, 6);
    for (const x of moved.slice(27)) expect(x).toBeCloseTo(50, 6);
  });

  it('goes as far in its fast version, in half the time', () => {
    const moved = leap('red', 10);
    expect(moved[4]).toBe(0);
    expect(moved[5]).toBeGreaterThan(0);
    expect(moved[15]).toBeLessThan(49);
    expect(moved[16]).toBeCloseTo(50, 6);
  });

  it('goes no farther once the strike has touched something', () => {
    const moved = leap('red', 0, 22);
    expect(moved[moved.length - 1]).toBeCloseTo((50 * 13) / 18, 6);
  });

  it('ignores steering in the air', () => {
    const f = newFighter('red');
    stepFighter(f, inp({ attack: 'jumpSide' }));
    for (let i = 0; i < 27; i++) stepFighter(f, inp({ move: 'back', block: 'arm' }));
    expect(f.x).toBeCloseTo(350, 6);
    expect(f.action).toBe('attack');
  });
});
