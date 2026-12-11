import type { Input } from '../logic/types';
import { keysToInput } from './keyboard';
import { keys, type Keys, type SceneLike } from './keys';

/** The keys a single press triggers (the arrows are held, not pressed). */
const PRESS_KEYS = { punch: 'KeyZ', body: 'KeyX', head: 'KeyC', push: 'KeyV', leg: 'Space' } as const;
type Press = keyof typeof PRESS_KEYS;
const NO_PRESSES: Record<Press, boolean> = { punch: false, body: false, head: false, push: false, leg: false };

/** The player's keyboard as an Input each step. A press is remembered until the next read, so a tap shorter than a frame still counts. */
export class PlayerKeys {
  private pressed = { ...NO_PRESSES };

  constructor(scene: SceneLike, private readonly k: Keys = keys()) {
    for (const [p, code] of Object.entries(PRESS_KEYS)) k.on(scene, code, () => (this.pressed[p as Press] = true));
  }

  /** The input for this step: held arrows plus presses since the last read, which it then forgets. */
  read(facing: 1 | -1): Input {
    const k = this.k;
    const input = keysToInput({ left: k.isHeld('ArrowLeft'), right: k.isHeld('ArrowRight'), up: k.isHeld('ArrowUp'), down: k.isHeld('ArrowDown'), ...this.pressed }, facing);
    this.clear();
    return input;
  }

  /** Forgets presses not yet read (made while paused, for example). */
  clear(): void {
    this.pressed = { ...NO_PRESSES };
  }
}
