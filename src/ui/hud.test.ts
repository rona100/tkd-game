import { describe, expect, it } from 'vitest';
import { FIGHT_BANNER_AT } from '../logic/constants';
import { newMatch, type MatchState } from '../logic/match';
import { KEY_HINT_TEXT, bannerFor, formatClock, keyHintsVisible } from './hud';

const match = (p: Partial<MatchState>): MatchState => Object.assign(newMatch(), p);

describe('formatClock', () => {
  it.each([
    [3600, '1:00'],
    [3599, '1:00'],
    [3540, '0:59'],
    [1, '0:01'],
    [0, '0:00'],
  ])('%i frames → %s', (frames, text) => expect(formatClock(frames)).toBe(text));
});

describe('bannerFor', () => {
  it('shows the round number, then Fight!', () => {
    expect(bannerFor(match({ phase: 'intro', phaseFrame: 0, round: 2 }))).toBe('Round 2');
    expect(bannerFor(match({ phase: 'intro', phaseFrame: FIGHT_BANNER_AT }))).toBe('Fight!');
  });
  it('names the round winner, or says the round is replayed', () => {
    expect(bannerFor(match({ phase: 'roundEnd', results: [{ red: 2, blue: 0, winner: 'red' }] }))).toBe('Red wins the round');
    expect(bannerFor(match({ phase: 'roundEnd', results: [{ red: 0, blue: 3, winner: 'blue' }] }))).toBe('Blue wins the round');
    expect(bannerFor(match({ phase: 'roundEnd', results: [{ red: 0, blue: 0, winner: null }] }))).toBe('No points: round replayed');
  });
  it('shows nothing while fighting or when over', () => {
    expect(bannerFor(match({ phase: 'fight' }))).toBeNull();
    expect(bannerFor(match({ phase: 'over' }))).toBeNull();
  });
});

describe('keyHintsVisible', () => {
  it('auto shows them only in round 1 of the first match', () => {
    expect(keyHintsVisible('auto', false, 1)).toBe(true);
    expect(keyHintsVisible('auto', false, 2)).toBe(false);
    expect(keyHintsVisible('auto', true, 1)).toBe(false);
  });
  it('on and off override auto', () => {
    expect(keyHintsVisible('on', true, 3)).toBe(true);
    expect(keyHintsVisible('off', false, 1)).toBe(false);
  });
});

it('key hint text is the spec copy', () => {
  expect(KEY_HINT_TEXT).toBe('← → move · ↓ arm block · Space leg block · Z punch · X body kick · C head kick · V push kick');
});

describe('break banner', () => {
  it('break phase shows Break!', () => {
    expect(bannerFor({ ...newMatch(), phase: 'break' })).toBe('Break!');
  });
});
