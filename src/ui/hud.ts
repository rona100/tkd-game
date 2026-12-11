// Pure HUD helpers (no Phaser), so they can be unit tested. The drawing is in hudView.ts.
import { FIGHT_BANNER_AT, STEP_HZ } from '../logic/constants';
import type { MatchEvent, MatchState } from '../logic/match';
import type { FighterState, Side } from '../logic/types';

/** The key-hint bar shows in every round until the player switches it off in the pause menu. */
export const KEY_HINTS_DEFAULT = true;

/** Two lines: the stage 1–2 keys, then the stage 3 kicks (↑ with a kick key). */
export const KEY_HINT_TEXT =
  '← → move · ↓ arm block · Space leg block · Z punch · X body kick · C head kick · V push kick\n↑+X front kick · ↑+C axe kick · ↑+V side kick';

/** Whole seconds left, rounded up, as m:ss. */
export function formatClock(framesLeft: number): string {
  const secs = Math.ceil(framesLeft / STEP_HZ);
  return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
}

export function bannerFor(m: MatchState): string | null {
  if (m.phase === 'intro') return m.phaseFrame < FIGHT_BANNER_AT ? `Round ${m.round}` : 'Fight!';
  if (m.phase === 'break') return 'Break!';
  if (m.phase === 'roundEnd') {
    const winner = m.results[m.results.length - 1]?.winner;
    if (winner === 'red') return 'Red wins the round';
    if (winner === 'blue') return 'Blue wins the round';
    return 'No points: round replayed';
  }
  return null;
}


export const BLOCK_TEXT = 'BLOCK';
export const FAST_KICK_TEXT = 'FAST KICK!';
/** In its last 3 × this many steps, FAST KICK! blinks: this many steps on, this many off. */
export const FAST_KICK_BLINK = 5;

/** The fighter whose block stopped the attack (the event names the attacker). */
export function blockerOf(e: Extract<MatchEvent, { type: 'blocked' }>): Side {
  return e.side === 'red' ? 'blue' : 'red';
}

/** FAST KICK! shows while the fast kick is ready: steady, then blinking as it runs out. Only while fighting. */
export function fastKickVisible(f: FighterState, phase: MatchState['phase']): boolean {
  if (phase !== 'fight' || f.counter <= 0) return false;
  return f.counter > 3 * FAST_KICK_BLINK || Math.floor(f.counter / FAST_KICK_BLINK) % 2 === 0;
}

/** Esc or leaving the window pauses the fight, until the match is over. */
export function canAutoPause(m: MatchState): boolean {
  return m.phase !== 'over';
}
