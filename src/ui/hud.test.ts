import { describe, expect, it } from 'vitest';
import { FIGHT_BANNER_AT } from '../logic/constants';
import { newFighter } from '../logic/fighter';
import { newMatch, type MatchState } from '../logic/match';
import { BLOCK_TEXT, FAST_KICK_TEXT, KEY_HINTS_DEFAULT, KEY_HINT_TEXT, bannerFor, blockerOf, canAutoPause, fastKickVisible, formatClock } from './hud';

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

it('key hints are on by default, in every round, until switched off in the pause menu', () => {
  expect(KEY_HINTS_DEFAULT).toBe(true);
});

it('key hint text is the spec copy, with the stage 3 kicks', () => {
  expect(KEY_HINT_TEXT).toContain('← → move · ↓ arm block · Space leg block · Z punch · X body kick · C head kick · V push kick');
  for (const k of ['↑+X front kick', '↑+C axe kick', '↑+V side kick']) expect(KEY_HINT_TEXT).toContain(k);
});

describe('break banner', () => {
  it('break phase shows Break!', () => {
    expect(bannerFor({ ...newMatch(), phase: 'break' })).toBe('Break!');
  });
});

it('block feedback copy is the spec copy', () => {
  expect(BLOCK_TEXT).toBe('BLOCK');
  expect(FAST_KICK_TEXT).toBe('FAST KICK!');
});

describe('blockerOf', () => {
  it('is the side the attack was made against', () => {
    expect(blockerOf({ type: 'blocked', side: 'red', x: 0, y: 0 })).toBe('blue');
    expect(blockerOf({ type: 'blocked', side: 'blue', x: 0, y: 0 })).toBe('red');
  });
});

describe('fastKickVisible', () => {
  const f = (counter: number) => ({ ...newFighter('red'), counter });
  it('shows steadily, then blinks as the fast kick runs out', () => {
    for (const c of [39, 16, 14, 1]) expect(fastKickVisible(f(c), 'fight'), `counter ${c}`).toBe(true);
    for (const c of [15, 9, 5]) expect(fastKickVisible(f(c), 'fight'), `counter ${c}`).toBe(false);
  });
  it('hides once the kick is used or the window is over', () => {
    expect(fastKickVisible(f(0), 'fight')).toBe(false);
  });
  it('shows only while fighting, not over a banner', () => {
    for (const phase of ['roundEnd', 'break', 'intro', 'over'] as const) expect(fastKickVisible(f(10), phase), phase).toBe(false);
  });
});

describe('canAutoPause', () => {
  it('pauses in any phase until the match is over', () => {
    for (const phase of ['fight', 'intro', 'break', 'roundEnd'] as const) expect(canAutoPause(match({ phase })), phase).toBe(true);
    expect(canAutoPause(match({ phase: 'over' }))).toBe(false);
  });
});
