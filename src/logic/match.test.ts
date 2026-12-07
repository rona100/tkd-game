import { describe, expect, it } from 'vitest';
import { ARENA, INTRO_FRAMES, MIN_GAP, ROUND_END_FRAMES, ROUND_FRAMES, START_X } from './constants';
import { fightStep, newMatch, stepMatch, type MatchEvent, type MatchState } from './match';
import { MOVES } from './moves';
import { NO_INPUT, type Input, type MoveId, type Side } from './types';

const atk = (attack: MoveId): Input => ({ ...NO_INPUT, attack });
const block: Input = { ...NO_INPUT, block: true };

function fightAt(redX: number, blueX: number): MatchState {
  const m = newMatch();
  m.phase = 'fight';
  m.red.x = redX;
  m.blue.x = blueX;
  return m;
}

/** Steps `n` times; inputs(i) gives the inputs for step i. Returns all events. */
function run(m: MatchState, n: number, inputs: (i: number) => Partial<Record<Side, Input>>): MatchEvent[] {
  const events: MatchEvent[] = [];
  for (let i = 0; i < n; i++) {
    const p = inputs(i);
    events.push(...fightStep(m, { red: p.red ?? NO_INPUT, blue: p.blue ?? NO_INPUT }));
  }
  return events;
}

describe('fight step', () => {
  it('body kick scores 2 and stuns the defender', () => {
    const m = fightAt(330, 500);
    let events: MatchEvent[] = [];
    for (let i = 0; i < 40 && events.length === 0; i++) {
      events = fightStep(m, { red: i === 0 ? atk('body') : NO_INPUT, blue: NO_INPUT });
    }
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ type: 'score', side: 'red', points: 2, area: 'body' });
    expect(m.score.red).toBe(2);
    expect(m.blue.action).toBe('hit');
    expect(m.blue.stunTotal).toBe(MOVES.body.hitstun);
    expect(m.lastScorer).toBe('red');
  });

  it('each attack scores only once', () => {
    const m = fightAt(330, 500);
    run(m, 60, (i) => ({ red: i === 0 ? atk('body') : NO_INPUT }));
    expect(m.score.red).toBe(2);
  });

  it('arm block stops a head kick, scores nothing', () => {
    const m = fightAt(340, 500);
    const events = run(m, 60, (i) => ({ red: i === 0 ? atk('head') : NO_INPUT, blue: block }));
    expect(events.filter((e) => e.type === 'blocked')).toHaveLength(1);
    expect(events.filter((e) => e.type === 'score')).toHaveLength(0);
    expect(m.score.red).toBe(0);
  });

  it('blocked push kick still pushes', () => {
    let blockedAt = -1;
    const m2 = fightAt(350, 500);
    let xAtBlock = 0;
    for (let i = 0; i < 60; i++) {
      const ev = fightStep(m2, { red: i === 0 ? atk('push') : NO_INPUT, blue: block });
      if (ev.some((e) => e.type === 'blocked')) {
        blockedAt = i;
        xAtBlock = m2.blue.x;
      }
      if (blockedAt >= 0 && i === blockedAt + 15) break;
    }
    expect(blockedAt).toBeGreaterThanOrEqual(0);
    expect(m2.blue.x - xAtBlock).toBeGreaterThanOrEqual(56);
    expect(m2.score.red).toBe(0);
  });

  it('simultaneous hits both score', () => {
    const m = fightAt(320, 480);
    run(m, 60, (i) => (i === 0 ? { red: atk('body'), blue: atk('body') } : {}));
    expect(m.score).toEqual({ red: 2, blue: 2 });
    expect(m.lastScorer).toBe('both');
  });

  it('getting hit cancels your windup', () => {
    const m = fightAt(320, 430);
    let blueReachedActive = false;
    for (let i = 0; i < 60; i++) {
      fightStep(m, i === 0 ? { red: atk('punch'), blue: atk('head') } : { red: NO_INPUT, blue: NO_INPUT });
      if (m.blue.action === 'attack' && m.blue.frame >= MOVES.head.windup) blueReachedActive = true;
    }
    expect(m.score.red).toBe(1);
    expect(m.score.blue).toBe(0);
    expect(blueReachedActive).toBe(false);
  });

  it('knockback at the edge never passes the edge', () => {
    const m = fightAt(600, ARENA.right - 5);
    let hitStep = -1;
    for (let i = 0; i < 60; i++) {
      const ev = fightStep(m, { red: i === 0 ? atk('push') : NO_INPUT, blue: NO_INPUT });
      if (ev.some((e) => e.type === 'score')) hitStep = i;
      expect(m.blue.x).toBeLessThanOrEqual(ARENA.right);
      // 5 units from the edge: two 4-unit slides reach it, then the rest of the knockback is dropped.
      if (hitStep >= 0 && i >= hitStep + 2) {
        expect(m.blue.x).toBe(ARENA.right);
        expect(m.blue.knockback).toBe(0);
      }
    }
    expect(hitStep).toBeGreaterThanOrEqual(0);
  });

  it('pressing into each other keeps MIN_GAP', () => {
    const m = newMatch();
    m.phase = 'fight';
    const fwd: Input = { ...NO_INPUT, move: 'forward' };
    for (let i = 0; i < 200; i++) {
      fightStep(m, { red: fwd, blue: fwd });
      expect(m.blue.x - m.red.x).toBeGreaterThanOrEqual(MIN_GAP - 1e-9);
    }
  });

  it('pinned against the edge, the opponent stops instead of overlapping', () => {
    const m = fightAt(ARENA.left, ARENA.left + 100);
    const fwd: Input = { ...NO_INPUT, move: 'forward' };
    for (let i = 0; i < 100; i++) fightStep(m, { red: NO_INPUT, blue: fwd });
    expect(m.red.x).toBe(ARENA.left);
    expect(m.blue.x - m.red.x).toBeCloseTo(MIN_GAP);
  });
});

const none = { red: NO_INPUT, blue: NO_INPUT };

/** A match in the fight phase about to run out of time, with the given round state. */
function endingRound(p: Partial<MatchState>): MatchState {
  const m = newMatch();
  Object.assign(m, { phase: 'fight', clock: 1 }, p);
  return m;
}

describe('rounds and match flow', () => {
  it('intro lasts INTRO_FRAMES and ignores input', () => {
    const m = newMatch();
    const pushing = { red: { ...NO_INPUT, move: 'forward' as const, attack: 'body' as const }, blue: NO_INPUT };
    for (let i = 0; i < INTRO_FRAMES - 1; i++) stepMatch(m, pushing);
    expect(m.phase).toBe('intro');
    expect(m.red.x).toBe(START_X.red);
    expect(m.red.action).toBe('idle');
    stepMatch(m, pushing);
    expect(m.phase).toBe('fight');
    expect(m.red.action).toBe('idle'); // the last intro step's attack did nothing
    stepMatch(m, none);
    expect(m.red.action).toBe('idle'); // and is not remembered into the fight
  });

  it('round ends when the clock runs out; higher score wins', () => {
    const m = endingRound({ score: { red: 3, blue: 2 } });
    const events = stepMatch(m, none);
    expect(m.phase).toBe('roundEnd');
    expect(m.roundsWon.red).toBe(1);
    expect(m.results[0]).toEqual({ red: 3, blue: 2, winner: 'red' });
    expect(events.filter((e) => e.type === 'roundEnd')).toEqual([{ type: 'roundEnd', winner: 'red' }]);
  });

  it('tie goes to last scorer', () => {
    const m = endingRound({ score: { red: 2, blue: 2 }, lastScorer: 'blue' });
    stepMatch(m, none);
    expect(m.results[0].winner).toBe('blue');
    expect(m.roundsWon.blue).toBe(1);
  });

  it('no points: round replayed with the same number', () => {
    const m = endingRound({});
    stepMatch(m, none);
    expect(m.results[0]).toEqual({ red: 0, blue: 0, winner: null });
    for (let i = 0; i < ROUND_END_FRAMES; i++) stepMatch(m, none);
    expect(m.phase).toBe('intro');
    expect(m.round).toBe(1);
  });

  it('tied with a simultaneous last hit: round replayed', () => {
    const m = endingRound({ score: { red: 2, blue: 2 }, lastScorer: 'both' });
    stepMatch(m, none);
    expect(m.results[0].winner).toBeNull();
    expect(m.roundsWon).toEqual({ red: 0, blue: 0 });
  });

  it('next round resets the fighters, score and clock', () => {
    const m = endingRound({ score: { red: 1, blue: 0 }, lastScorer: 'red' });
    m.red.x = 400;
    m.blue.action = 'hit';
    m.blue.stun = 5;
    stepMatch(m, none);
    for (let i = 0; i < ROUND_END_FRAMES; i++) stepMatch(m, none);
    expect(m.phase).toBe('intro');
    expect(m.round).toBe(2);
    expect(m.score).toEqual({ red: 0, blue: 0 });
    expect(m.lastScorer).toBeNull();
    expect(m.clock).toBe(ROUND_FRAMES);
    expect([m.red.x, m.blue.x]).toEqual([START_X.red, START_X.blue]);
    expect([m.red.action, m.blue.action]).toEqual(['idle', 'idle']);
  });

  it('first to 2 rounds wins the match', () => {
    const m = endingRound({ score: { red: 1, blue: 0 }, roundsWon: { red: 1, blue: 0 }, round: 2 });
    stepMatch(m, none);
    const events: MatchEvent[] = [];
    for (let i = 0; i < ROUND_END_FRAMES; i++) events.push(...stepMatch(m, none));
    expect(m.phase).toBe('over');
    expect(m.winner).toBe('red');
    expect(events).toEqual([{ type: 'matchEnd', winner: 'red' }]);
    const snapshot = JSON.stringify(m);
    expect(stepMatch(m, none)).toEqual([]);
    expect(JSON.stringify(m)).toBe(snapshot);
  });

  it('the clock counts down only while fighting', () => {
    const m = newMatch();
    for (let i = 0; i < INTRO_FRAMES + 10; i++) stepMatch(m, none);
    expect(m.clock).toBe(ROUND_FRAMES - 10);
  });
});
