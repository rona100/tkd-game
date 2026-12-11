// Practice: the player against a still training dummy. No clock, rounds or referee.
import { ARENA } from './constants';
import { newFighter } from './fighter';
import { fightStep, newMatch, type MatchEvent, type MatchState } from './match';
import type { BlockId, Input } from './types';

/** What the dummy does: stand, hold the arm block, or keep its knee up. */
export type DummyMode = 'standing' | 'arm' | 'knee';

export const DUMMY_MODES: readonly DummyMode[] = ['standing', 'arm', 'knee'];

/** The block each mode keeps up. Giving 'leg' every step re-lifts the knee each time its timed block ends. */
const DUMMY_BLOCK: Record<DummyMode, BlockId | null> = { standing: null, arm: 'arm', knee: 'leg' };

/** Steps the dummy stands at the mat's edge before both fighters go back to their start spots (0.5 s). */
export const EDGE_RESET_FRAMES = 30;

export interface PracticeState {
  /** Only the fighters are used; the score, clock and rounds are ignored. */
  match: MatchState;
  dummy: DummyMode;
  /** Steps in a row the dummy has stood at the edge. */
  edgeFrames: number;
}

export function nextDummyMode(mode: DummyMode): DummyMode {
  return DUMMY_MODES[(DUMMY_MODES.indexOf(mode) + 1) % DUMMY_MODES.length];
}

/** The dummy never moves or attacks; it only holds its mode's block. */
export function dummyInput(mode: DummyMode): Input {
  return { move: 'none', block: DUMMY_BLOCK[mode], attack: null };
}

export function newPractice(): PracticeState {
  const match = newMatch();
  match.phase = 'fight';
  return { match, dummy: 'standing', edgeFrames: 0 };
}

/** One practice step. Changes `p` in place. */
export function practiceStep(p: PracticeState, red: Input): MatchEvent[] {
  const m = p.match;
  const events = fightStep(m, { red, blue: dummyInput(p.dummy) });
  const standingAtEdge = m.blue.x >= ARENA.right && m.blue.action !== 'hit' && m.red.action !== 'attack';
  p.edgeFrames = standingAtEdge ? p.edgeFrames + 1 : 0;
  if (p.edgeFrames >= EDGE_RESET_FRAMES) {
    m.red = newFighter('red');
    m.blue = newFighter('blue');
    p.edgeFrames = 0;
  }
  return events;
}
