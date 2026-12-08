// Pure HUD helpers (no Phaser), so they can be unit tested. The drawing is in hudView.ts.
import { FIGHT_BANNER_AT, STEP_HZ } from '../logic/constants';
import type { MatchState } from '../logic/match';

/** The key-hint bar shows in every round until the player switches it off in the pause menu. */
export const KEY_HINTS_DEFAULT = true;

export const KEY_HINT_TEXT = '← → move · ↓ arm block · Space leg block · Z punch · X body kick · C head kick · V push kick';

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

