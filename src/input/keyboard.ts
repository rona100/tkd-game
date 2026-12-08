import type { Input, MoveId } from '../logic/types';

/** Arrows are held; the attack fields mean "just pressed since the last step". */
export interface KeyState {
  left: boolean;
  right: boolean;
  down: boolean;
  leg: boolean;
  punch: boolean;
  body: boolean;
  head: boolean;
  push: boolean;
}

const ATTACK_ORDER: MoveId[] = ['punch', 'body', 'head', 'push'];

export function keysToInput(k: KeyState, facing: 1 | -1): Input {
  const dir = (k.right ? 1 : 0) - (k.left ? 1 : 0);
  const move = dir === 0 ? 'none' : dir === facing ? 'forward' : 'back';
  return { move, block: k.down ? 'arm' : k.leg ? 'leg' : null, attack: ATTACK_ORDER.find((id) => k[id]) ?? null };
}
