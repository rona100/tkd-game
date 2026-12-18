import { describe, expect, it } from 'vitest';
import { newFighter, stepFighter } from '../logic/fighter';
import { NO_INPUT, type Input } from '../logic/types';
import { PRACTICE_TITLE, dummyLine, startedName } from './practice';

const input = (i: Partial<Input>): Input => ({ ...NO_INPUT, ...i });

describe('startedName', () => {
  it('is null for a fighter doing nothing new', () => {
    expect(startedName(newFighter('red'))).toBeNull();
  });

  it('names an attack on the step it starts, and only then', () => {
    const f = newFighter('red');
    stepFighter(f, input({ attack: 'head' }));
    expect(startedName(f)).toBe('Head kick');
    stepFighter(f, NO_INPUT);
    expect(startedName(f)).toBeNull();
  });

  it('names the axe kick', () => {
    const f = newFighter('red');
    stepFighter(f, input({ attack: 'axe' }));
    expect(startedName(f)).toBe('Axe kick');
  });

  it('names the back kick', () => {
    const f = newFighter('red');
    stepFighter(f, input({ attack: 'backKick' }));
    expect(startedName(f)).toBe('Back kick');
  });

  it('names a held arm block once', () => {
    const f = newFighter('red');
    stepFighter(f, input({ block: 'arm' }));
    expect(startedName(f)).toBe('Arm block');
    stepFighter(f, input({ block: 'arm' }));
    expect(startedName(f)).toBeNull();
  });

  it('names a leg block tap', () => {
    const f = newFighter('red');
    stepFighter(f, input({ block: 'leg' }));
    expect(startedName(f)).toBe('Leg block');
  });

  it('does not name a step', () => {
    const f = newFighter('red');
    stepFighter(f, input({ move: 'forward' }));
    expect(startedName(f)).toBeNull();
  });
});

describe('practice text', () => {
  it('title and dummy line', () => {
    expect(PRACTICE_TITLE).toBe('PRACTICE');
    expect(dummyLine('standing')).toBe('Dummy: standing  (D to change)');
    expect(dummyLine('arm')).toBe('Dummy: arm block  (D to change)');
    expect(dummyLine('knee')).toBe('Dummy: knee up  (D to change)');
  });
});
