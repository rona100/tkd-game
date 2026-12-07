import { describe, expect, it } from 'vitest';
import { Keys, type SceneLike } from './keys';

const key = (type: 'keydown' | 'keyup', code: string, repeat = false) =>
  Object.assign(new Event(type, { cancelable: true }), { code, repeat });

function scene(active = true) {
  let shutdown: (() => void) | null = null;
  const s: SceneLike & { active: boolean; shutdown(): void } = {
    active,
    sys: { isActive: () => s.active },
    events: { once: (_ev: string, fn: () => void) => (shutdown = fn) },
    shutdown: () => shutdown?.(),
  };
  return s;
}

describe('Keys', () => {
  it('each press calls the handler once, ignoring key repeat', () => {
    const t = new EventTarget();
    const k = new Keys(t);
    let n = 0;
    k.on(scene(), 'ArrowDown', () => n++);
    t.dispatchEvent(key('keydown', 'ArrowDown'));
    t.dispatchEvent(key('keydown', 'ArrowDown', true));
    t.dispatchEvent(key('keyup', 'ArrowDown'));
    t.dispatchEvent(key('keydown', 'ArrowDown'));
    expect(n).toBe(2);
  });

  it('tracks held keys and forgets them on blur', () => {
    const t = new EventTarget();
    const k = new Keys(t);
    t.dispatchEvent(key('keydown', 'ArrowRight'));
    expect(k.isHeld('ArrowRight')).toBe(true);
    t.dispatchEvent(key('keyup', 'ArrowRight'));
    expect(k.isHeld('ArrowRight')).toBe(false);
    t.dispatchEvent(key('keydown', 'ArrowLeft'));
    t.dispatchEvent(new Event('blur'));
    expect(k.isHeld('ArrowLeft')).toBe(false);
  });

  it('skips scenes that are not active and drops handlers on shutdown', () => {
    const t = new EventTarget();
    const k = new Keys(t);
    const s = scene(false);
    let n = 0;
    k.on(s, 'Escape', () => n++);
    t.dispatchEvent(key('keydown', 'Escape'));
    expect(n).toBe(0);
    s.active = true;
    t.dispatchEvent(key('keydown', 'Escape'));
    expect(n).toBe(1);
    s.shutdown();
    t.dispatchEvent(key('keydown', 'Escape'));
    expect(n).toBe(1);
  });

  it('a handler that opens another scene does not pass the same press to it', () => {
    const t = new EventTarget();
    const k = new Keys(t);
    const pause = scene(false);
    let resumed = 0;
    k.on(scene(), 'Escape', () => {
      pause.active = true;
      k.on(pause, 'Escape', () => resumed++);
    });
    t.dispatchEvent(key('keydown', 'Escape'));
    expect(resumed).toBe(0);
  });

  it('stops arrow keys and space from scrolling the page', () => {
    const t = new EventTarget();
    new Keys(t);
    const e = key('keydown', 'ArrowDown');
    t.dispatchEvent(e);
    expect(e.defaultPrevented).toBe(true);
  });
});
