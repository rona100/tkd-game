import { describe, expect, it } from 'vitest';
import { keysToInput, type KeyState } from './keyboard';

const keys = (p: Partial<KeyState>): KeyState => ({
  left: false, right: false, up: false, down: false, leg: false, punch: false, body: false, head: false, push: false, ...p,
});

describe('keysToInput', () => {
  it('maps arrows to forward/back relative to facing', () => {
    expect(keysToInput(keys({ right: true }), 1).move).toBe('forward');
    expect(keysToInput(keys({ right: true }), -1).move).toBe('back');
    expect(keysToInput(keys({ left: true }), 1).move).toBe('back');
  });

  it('Space taps the leg block', () => expect(keysToInput(keys({ leg: true }), 1).block).toBe('leg'));
  it('down held and Space on the same step: the arm block wins', () => expect(keysToInput(keys({ down: true, leg: true }), 1).block).toBe('arm'));

  it('both arrows held means no move', () => {
    expect(keysToInput(keys({ left: true, right: true }), 1).move).toBe('none');
  });

  it('passes block and attack through together (the fighter prefers block)', () => {
    expect(keysToInput(keys({ down: true, body: true }), 1)).toEqual({ move: 'none', block: 'arm', attack: 'body' });
  });

  it('no attack unless one was just pressed', () => {
    expect(keysToInput(keys({ right: true }), 1).attack).toBeNull();
  });

  it('two attacks pressed together: the first in punch, body, head, push order', () => {
    expect(keysToInput(keys({ punch: true, head: true }), 1).attack).toBe('punch');
    expect(keysToInput(keys({ push: true, head: true }), 1).attack).toBe('head');
  });

  it('up + C is the axe kick; C alone is still the head kick', () => {
    expect(keysToInput(keys({ up: true, head: true }), 1).attack).toBe('axe');
    expect(keysToInput(keys({ head: true }), 1).attack).toBe('head');
  });

  it('up + X is the back kick; X alone is still the body kick', () => {
    expect(keysToInput(keys({ up: true, body: true }), 1).attack).toBe('backKick');
    expect(keysToInput(keys({ body: true }), 1).attack).toBe('body');
  });

  it('up + X with down held still holds the arm block', () => {
    expect(keysToInput(keys({ up: true, down: true, body: true }), 1).block).toBe('arm');
  });

  it('up + V is the jumping side kick; V alone is still the push kick', () => {
    expect(keysToInput(keys({ up: true, push: true }), 1).attack).toBe('jumpSide');
    expect(keysToInput(keys({ push: true }), 1).attack).toBe('push');
    expect(keysToInput(keys({ up: true, down: true, push: true }), 1).block).toBe('arm');
  });

  it('up + Z is still a punch, and up alone does nothing', () => {
    expect(keysToInput(keys({ up: true, punch: true }), 1).attack).toBe('punch');
    expect(keysToInput(keys({ up: true }), 1)).toEqual({ move: 'none', block: null, attack: null });
  });
});
