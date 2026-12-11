// Pure practice-screen text (no Phaser), so it can be unit tested. The drawing is in practiceView.ts.
import type { DummyMode } from '../logic/practice';
import type { FighterState } from '../logic/types';
import { BLOCK_NAMES, DUMMY_LABELS, MOVE_NAMES } from './copy';

export const PRACTICE_TITLE = 'PRACTICE';

export function dummyLine(mode: DummyMode): string {
  return `Dummy: ${DUMMY_LABELS[mode]}  (D to change)`;
}

/**
 * The name of the attack or block `f` started on the step just taken, else null.
 * Both start at frame 0; a held arm block counts up from there, so it is named once.
 */
export function startedName(f: FighterState): string | null {
  if (f.frame !== 0) return null;
  if (f.action === 'attack' && f.move) return MOVE_NAMES[f.move];
  if (f.action === 'block' && f.block) return BLOCK_NAMES[f.block];
  return null;
}
