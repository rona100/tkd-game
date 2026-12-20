import type { Input, MoveId } from '../logic/types';

/** Arrows are held; the attack fields mean "just pressed since the last step". */
export interface KeyState {
  left: boolean;
  right: boolean;
  /** Held: turns a kick key into its ↑ kick, if it has one (UP_KICKS). */
  up: boolean;
  down: boolean;
  leg: boolean;
  punch: boolean;
  body: boolean;
  head: boolean;
  push: boolean;
}

const ATTACK_ORDER: MoveId[] = ['punch', 'body', 'head', 'push'];

/** With ↑ held, these kick keys throw another kick: ↑ + X is the back kick, ↑ + C the axe kick, ↑ + V the jumping side kick. Keys not listed are unchanged by ↑. */
export const UP_KICKS: Partial<Record<MoveId, MoveId>> = { body: 'backKick', head: 'axe', push: 'jumpSide' };

export function keysToInput(k: KeyState, facing: 1 | -1): Input {
  const dir = (k.right ? 1 : 0) - (k.left ? 1 : 0);
  const move = dir === 0 ? 'none' : dir === facing ? 'forward' : 'back';
  const pressed = ATTACK_ORDER.find((id) => k[id as keyof KeyState]) ?? null;
  const attack = pressed && k.up ? (UP_KICKS[pressed] ?? pressed) : pressed;
  return { move, block: k.down ? 'arm' : k.leg ? 'leg' : null, attack };
}
