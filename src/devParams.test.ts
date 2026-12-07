import { describe, expect, it } from 'vitest';
import { parseDevParams } from './devParams';

describe('parseDevParams', () => {
  it('reads ai, seed and level', () => {
    expect(parseDevParams('?ai=off&seed=42&level=hard')).toEqual({ aiOff: true, seed: 42, level: 'hard' });
  });
  it('defaults when empty', () => {
    expect(parseDevParams('')).toEqual({ aiOff: false, seed: null, level: null });
  });
  it('ignores invalid values', () => {
    expect(parseDevParams('?level=extreme&seed=abc&ai=maybe')).toEqual({ aiOff: false, seed: null, level: null });
  });
});
