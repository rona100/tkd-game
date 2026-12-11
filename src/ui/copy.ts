import type { PoseName } from '../art/poses';
import type { DummyMode } from '../logic/practice';
import type { BlockId, MoveId } from '../logic/types';

export const HOWTO_CONTROLS: { keys: string; move: string; pose: PoseName | null }[] = [
  { keys: '← →', move: 'Step', pose: 'step' },
  { keys: '↓ hold', move: 'Arm block', pose: 'block' },
  { keys: 'Space', move: 'Leg block', pose: 'legBlock' },
  { keys: 'Z', move: 'Punch', pose: 'punch' },
  { keys: 'X', move: 'Body kick', pose: 'body' },
  { keys: 'C', move: 'Head kick', pose: 'head' },
  { keys: 'V', move: 'Push kick', pose: 'push' },
  { keys: '↑+X', move: 'Front kick', pose: 'front' },
  { keys: '↑+C', move: 'Axe kick', pose: 'axe' },
  { keys: '↑+V', move: 'Side kick', pose: 'sideKick' },
  { keys: 'Esc', move: 'Pause', pose: null },
];

export const HOWTO_SCORING =
  'Punch to the body 1, kick to the body 2, kick to the head 3. Three rounds of 60 seconds, first to win 2 rounds. A round also ends when a fighter reaches 60 points.';

export const HOWTO_TIPS = [
  'Kicks score more, but leave you open while you recover.',
  'Block when the opponent comes in.',
  'Step out of range, then counter.',
  'The leg block stops body attacks, not head kicks. Stop one, and your next kick comes out faster.',
  'The axe kick comes down over the arm block. The side kick reaches farthest; the front kick is fastest.',
];

/** Names shown on the practice screen as each move or block starts: the same words as How to play. */
export const MOVE_NAMES: Record<MoveId, string> = {
  punch: 'Punch',
  body: 'Body kick',
  head: 'Head kick',
  push: 'Push kick',
  front: 'Front kick',
  sideKick: 'Side kick',
  axe: 'Axe kick',
};

export const BLOCK_NAMES: Record<BlockId, string> = { arm: 'Arm block', leg: 'Leg block' };

export const DUMMY_LABELS: Record<DummyMode, string> = { standing: 'standing', arm: 'arm block', knee: 'knee up' };
