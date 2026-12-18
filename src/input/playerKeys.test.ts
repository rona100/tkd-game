import { describe, expect, it } from 'vitest';
import { Keys, type SceneLike } from './keys';
import { PlayerKeys } from './playerKeys';

const key = (type: 'keydown' | 'keyup', code: string) => Object.assign(new Event(type, { cancelable: true }), { code, repeat: false });
const scene: SceneLike = { sys: { isActive: () => true }, events: { once: () => {} } };

function setup() {
  const t = new EventTarget();
  const p = new PlayerKeys(scene, new Keys(t));
  const press = (code: string) => {
    t.dispatchEvent(key('keydown', code));
    t.dispatchEvent(key('keyup', code));
  };
  const hold = (code: string) => t.dispatchEvent(key('keydown', code));
  return { p, press, hold };
}

describe('PlayerKeys', () => {
  it('a press counts once, on the next read', () => {
    const { p, press } = setup();
    press('KeyX');
    expect(p.read(1).attack).toBe('body');
    expect(p.read(1).attack).toBeNull();
  });

  it('up with C throws the axe kick', () => {
    const { p, press, hold } = setup();
    hold('ArrowUp');
    press('KeyC');
    expect(p.read(1).attack).toBe('axe');
  });

  it('up with X throws the back kick', () => {
    const { p, press, hold } = setup();
    hold('ArrowUp');
    press('KeyX');
    expect(p.read(1).attack).toBe('backKick');
  });

  it('a held arrow walks forward or back by facing', () => {
    const { p, hold } = setup();
    hold('ArrowRight');
    expect(p.read(1).move).toBe('forward');
    expect(p.read(-1).move).toBe('back');
  });

  it('Space taps the leg block', () => {
    const { p, press } = setup();
    press('Space');
    expect(p.read(1).block).toBe('leg');
  });

  it('clear() drops presses made before it', () => {
    const { p, press } = setup();
    press('KeyC');
    p.clear();
    expect(p.read(1).attack).toBeNull();
  });
});
