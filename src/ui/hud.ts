// Pure HUD helpers (no Phaser), so they can be unit tested. The drawing is in hudView.ts.
import { FIGHT_BANNER_AT, STEP_HZ } from '../logic/constants';
import type { MatchState } from '../logic/match';

export type KeyHintsSetting = 'auto' | 'on' | 'off';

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

/** 'auto' shows the key hints only in round 1 of the player's first match. */
export function keyHintsVisible(setting: KeyHintsSetting, firstMatchDone: boolean, round: number): boolean {
  if (setting === 'auto') return !firstMatchDone && round === 1;
  return setting === 'on';
}
