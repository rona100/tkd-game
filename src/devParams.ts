import type { Level } from './logic/ai';

export interface DevParams {
  /** Computer stands still: ?ai=off */
  aiOff: boolean;
  /** Fixed random seed: ?seed=42 */
  seed: number | null;
  /** Skip the level choice: ?level=easy|medium|hard */
  level: Level | null;
}

const LEVELS: Level[] = ['easy', 'medium', 'hard'];

/** URL options for testing and tuning, e.g. ?ai=off&seed=42&level=hard. */
export function parseDevParams(search: string): DevParams {
  const q = new URLSearchParams(search);
  const seed = Number(q.get('seed'));
  const level = q.get('level') as Level | null;
  return {
    aiOff: q.get('ai') === 'off',
    seed: q.has('seed') && Number.isInteger(seed) ? seed : null,
    level: level && LEVELS.includes(level) ? level : null,
  };
}
