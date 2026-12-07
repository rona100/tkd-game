import { describe, expect, it } from 'vitest';
import { WALK_BACK, WALK_FWD } from './constants';
import { newFighter, stepFighter } from './fighter';
import { phaseOf } from './moves';
import { NO_INPUT, type Input } from './types';

const inp = (p: Partial<Input>): Input => ({ ...NO_INPUT, ...p });

describe('stepFighter', () => {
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
    for (let i = 0; i < 22; i++) stepFighter(f, inp({ attack: 'body' }));
    expect(f.action).toBe('idle');
    stepFighter(f, NO_INPUT);
    expect(f.action).toBe('idle');
  });

  it('cannot move or attack while blocking', () => {
    const f = newFighter('red');
    for (let i = 0; i < 10; i++) stepFighter(f, inp({ block: true, move: 'forward', attack: 'body' }));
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
