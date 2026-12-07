// Keyboard input from the browser's own key events, by physical key (event.code), so the
// keys work with any keyboard layout. Used instead of Phaser's keyboard plugin: in Phaser
// 4.2.1 every key event replays the whole queue for the current frame, so two key events
// in one frame were delivered more than once (menus skipped items, taps fired twice).

/** The parts of a Phaser scene this module needs. */
export interface SceneLike {
  sys: { isActive(): boolean };
  events: { once(event: string, fn: () => void): void };
}

interface Handler { scene: SceneLike; code: string; fn: () => void }

const NO_SCROLL = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']);

export class Keys {
  private readonly held = new Set<string>();
  private handlers: Handler[] = [];

  constructor(target: EventTarget) {
    target.addEventListener('keydown', (ev) => {
      const e = ev as KeyboardEvent;
      if (NO_SCROLL.has(e.code)) e.preventDefault();
      if (e.repeat) return;
      this.held.add(e.code);
      // Snapshot: a handler may register new handlers (e.g. opening the pause menu),
      // which must not receive this same press.
      for (const h of [...this.handlers]) if (h.code === e.code && h.scene.sys.isActive()) h.fn();
    });
    target.addEventListener('keyup', (ev) => this.held.delete((ev as KeyboardEvent).code));
    target.addEventListener('blur', () => this.held.clear());
  }

  isHeld(code: string): boolean {
    return this.held.has(code);
  }

  /** Calls fn once per press of `code` while the scene is active; removed when the scene shuts down. */
  on(scene: SceneLike, code: string, fn: () => void): void {
    const h = { scene, code, fn };
    this.handlers.push(h);
    scene.events.once('shutdown', () => (this.handlers = this.handlers.filter((x) => x !== h)));
  }
}

let instance: Keys | null = null;

/** The game-wide keyboard, listening on window. */
export function keys(): Keys {
  return (instance ??= new Keys(window));
}
