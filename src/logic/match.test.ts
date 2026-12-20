import { describe, expect, it } from 'vitest';
import {
  ARENA, BREAK_FRAMES, COUNTER_WINDOW, COUNTER_WINDUP_SCALE, INTRO_FRAMES, MIN_GAP, ROUND_END_FRAMES, ROUND_FRAMES, START_X, STUCK_FRAMES,
} from './constants';
import { BLOCKS } from './blocks';
import { OUT_OF_RANGE } from './hits';
import { fightStep, newMatch, stepMatch, type MatchEvent, type MatchState } from './match';
import { MOVES, totalFrames } from './moves';
import { NO_INPUT, type Input, type MoveId, type Side } from './types';

const atk = (attack: MoveId): Input => ({ ...NO_INPUT, attack });
const block: Input = { ...NO_INPUT, block: 'arm' };
const leg: Input = { ...NO_INPUT, block: 'leg' };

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

  describe('leg block', () => {
    it.each([
      ['punch', 400],
      ['body', 340],
      ['push', 350],
    ] as const)('the leg block stops a %s', (move, redX) => {
      const m = fightAt(redX, 500);
      const events = run(m, 60, (i) => ({ red: i === 0 ? atk(move) : NO_INPUT, blue: i === 0 ? leg : NO_INPUT }));
      expect(events.filter((e) => e.type === 'blocked')).toHaveLength(1);
      expect(events.filter((e) => e.type === 'score')).toHaveLength(0);
      expect(m.score.red).toBe(0);
    });

    it('a head kick goes over the leg block and scores', () => {
      const m = fightAt(340, 500);
      const events: MatchEvent[] = [];
      for (let i = 0; i < 60 && events.length === 0; i++) {
        events.push(...fightStep(m, { red: i === 0 ? atk('head') : NO_INPUT, blue: i === 0 ? leg : NO_INPUT }));
      }
      expect(events).toHaveLength(1);
      expect(events[0]).toMatchObject({ type: 'score', side: 'red', points: 3 });
      expect(m.blue.action).toBe('hit');
      expect(m.blue.block).toBeNull();
    });

    it('a push kick blocked by the leg still pushes', () => {
      const m = fightAt(350, 500);
      let blockedAt = -1;
      let xAtBlock = 0;
      for (let i = 0; i < 60; i++) {
        const ev = fightStep(m, { red: i === 0 ? atk('push') : NO_INPUT, blue: i === 0 ? leg : NO_INPUT });
        if (ev.some((e) => e.type === 'blocked')) {
          blockedAt = i;
          xAtBlock = m.blue.x;
        }
        if (blockedAt >= 0 && i === blockedAt + 15) break;
      }
      expect(blockedAt).toBeGreaterThanOrEqual(0);
      expect(m.blue.x - xAtBlock).toBeGreaterThanOrEqual(56);
      expect(m.score.red).toBe(0);
    });
  });

  describe('the fast counter', () => {
    /** The first step the fighter is free again after tapping 'leg' at step 0. */
    const E = BLOCKS.leg.frames;
    const FAST_BODY = Math.ceil(MOVES.body.windup * COUNTER_WINDUP_SCALE);

    /** Red throws a body kick from gap 140 and blue taps 'leg', both at step 0. Returns the step of the `blocked` event. */
    function legBlocksBody(m: MatchState): number {
      for (let i = 0; i < 60; i++) {
        const ev = fightStep(m, { red: i === 0 ? atk('body') : NO_INPUT, blue: i === 0 ? leg : NO_INPUT });
        if (ev.some((e) => e.type === 'blocked')) return i;
      }
      throw new Error('the leg block stopped nothing');
    }

    /** Runs the steps after `from` up to, not including, `to`, with no input. */
    const waitUntil = (m: MatchState, from: number, to: number) => run(m, to - from - 1, () => ({}));

    /** After the leg block stops red's body kick, blue starts a body kick at step `at`. */
    function blueKicksAt(at: number): MatchState {
      const m = fightAt(360, 500);
      const blockedAt = legBlocksBody(m);
      waitUntil(m, blockedAt, at);
      fightStep(m, { red: NO_INPUT, blue: atk('body') });
      return m;
    }

    // A deliberate tripwire for tuning: update it when tuning COUNTER_WINDOW / COUNTER_WINDUP_SCALE within the spec's ranges.
    it('starts with a 15-step window and half the wind-up', () => {
      expect(COUNTER_WINDOW).toBe(15);
      expect(COUNTER_WINDUP_SCALE).toBe(0.5);
    });

    it('after the leg block stops a kick, a kick from the raised knee starts fast', () => {
      const m = fightAt(360, 500);
      const blockedAt = legBlocksBody(m);
      expect(blockedAt).toBeLessThan(E - 1); // the knee is still up on the next step
      fightStep(m, { red: NO_INPUT, blue: atk('body') });
      expect(m.blue.action).toBe('attack');
      expect(m.blue.move).toBe('body');
      expect(m.blue.windup).toBe(FAST_BODY);
      expect(m.blue.block).toBeNull();
    });

    it('the fast kick is still there COUNTER_WINDOW steps after the leg comes down, and gone one step later', () => {
      expect(blueKicksAt(E + COUNTER_WINDOW - 1).blue.windup).toBe(FAST_BODY);
      expect(blueKicksAt(E + COUNTER_WINDOW).blue.windup).toBe(MOVES.body.windup);
    });

    it('only one fast kick per leg block', () => {
      const m = fightAt(360, 500);
      legBlocksBody(m);
      fightStep(m, { red: NO_INPUT, blue: atk('body') });
      expect(m.blue.windup).toBe(FAST_BODY);
      expect(m.blue.counter).toBe(0);
    });

    it('a punch during the raised knee is ignored and does not use up the counter', () => {
      const m = fightAt(360, 500);
      legBlocksBody(m);
      fightStep(m, { red: NO_INPUT, blue: atk('punch') });
      expect(m.blue.action).toBe('block');
      expect(m.blue.block).toBe('leg');
      fightStep(m, { red: NO_INPUT, blue: atk('body') });
      expect(m.blue.windup).toBe(FAST_BODY);
    });

    it('the arm block earns no fast kick', () => {
      const m = fightAt(360, 500);
      let blockedAt = -1;
      for (let i = 0; i < 60 && blockedAt < 0; i++) {
        const ev = fightStep(m, { red: i === 0 ? atk('body') : NO_INPUT, blue: block });
        if (ev.some((e) => e.type === 'blocked')) blockedAt = i;
      }
      expect(blockedAt).toBeGreaterThanOrEqual(0);
      fightStep(m, { red: NO_INPUT, blue: atk('body') });
      expect(m.blue.action).toBe('attack');
      expect(m.blue.windup).toBe(MOVES.body.windup);
    });

    it('a leg block that stops nothing earns no fast kick', () => {
      const m = fightAt(300, 500);
      run(m, E, (i) => ({ blue: i === 0 ? leg : NO_INPUT }));
      fightStep(m, { red: NO_INPUT, blue: atk('body') });
      expect(m.blue.action).toBe('attack');
      expect(m.blue.windup).toBe(MOVES.body.windup);
    });

    it('being hit loses the counter', () => {
      const m = fightAt(340, 500);
      let scored = false;
      for (let i = 0; i < 60 && !scored; i++) {
        if (m.blue.block === 'leg') m.blue.counter = 10;
        const ev = fightStep(m, { red: i === 0 ? atk('head') : NO_INPUT, blue: i === 0 ? leg : NO_INPUT });
        scored = ev.some((e) => e.type === 'score');
      }
      expect(scored).toBe(true);
      expect(m.blue.action).toBe('hit');
      expect(m.blue.counter).toBe(0);
      expect(m.blue.block).toBeNull();
    });

    it('a fast kick is otherwise normal: same reach, points and recovery', () => {
      const m = fightAt(360, 500);
      legBlocksBody(m);
      fightStep(m, { red: NO_INPUT, blue: atk('body') });
      expect(m.blue.windup).toBe(FAST_BODY);
      expect(m.blue.recovery).toBe(MOVES.body.recovery);
      const events: MatchEvent[] = [];
      let steps = 0;
      while (m.blue.action === 'attack' && steps < 200) {
        events.push(...fightStep(m, { red: NO_INPUT, blue: NO_INPUT }));
        steps++;
      }
      expect(events.filter((e) => e.type === 'score')).toEqual([expect.objectContaining({ side: 'blue', points: 2 })]);
      expect(m.score.blue).toBe(2);
      expect(steps).toBe(FAST_BODY + MOVES.body.active + MOVES.body.recovery);
    });
  });

  it('a blocked kick is not a miss', () => {
    const m = fightAt(340, 500);
    run(m, 1, () => ({ red: atk('body'), blue: block }));
    let n = 0;
    while (m.red.action === 'attack' && n < 200) {
      run(m, 1, () => ({ blue: block }));
      n++;
    }
    expect(n).toBe(totalFrames(MOVES.body));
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

describe('round cap and breaks', () => {
  const idle = { red: NO_INPUT, blue: NO_INPUT };
  /** stepMatch `n` times with the same inputs. */
  const steps = (m: MatchState, n: number, inputs: Record<Side, Input> = idle) => {
    for (let i = 0; i < n; i++) stepMatch(m, inputs);
  };
  /** Red (and optionally blue) start a move this step, then idle until it lands. */
  const land = (m: MatchState, red: MoveId | null, blue: MoveId | null = null) => {
    stepMatch(m, { red: red ? atk(red) : NO_INPUT, blue: blue ? atk(blue) : NO_INPUT });
    for (let i = 0; i < 40 && m.phase === 'fight'; i++) stepMatch(m, idle);
  };

  it('a round ends when a fighter reaches 60', () => {
    const m = fightAt(300, 450);
    m.score = { red: 58, blue: 10 };
    land(m, 'body');
    expect(m.phase).toBe('roundEnd');
    expect(m.results[0]).toEqual({ red: 60, blue: 10, winner: 'red' });
    expect(m.clock).toBeGreaterThan(0);
  });

  it('the cap counts 60 or more', () => {
    const m = fightAt(300, 445);
    m.score = { red: 59, blue: 0 };
    land(m, 'head');
    expect(m.phase).toBe('roundEnd');
    expect(m.results[0].red).toBe(62);
  });

  it('both reaching the cap on one step uses the tie rules', () => {
    const m = fightAt(300, 450);
    m.score = { red: 58, blue: 58 };
    land(m, 'body', 'body');
    expect(m.phase).toBe('roundEnd');
    expect(m.lastScorer).toBe('both');
    expect(m.results[0]).toEqual({ red: 60, blue: 60, winner: null });
  });

  it('pinned at the edge for STUCK_FRAMES starts a break', () => {
    const m = fightAt(ARENA.left, ARENA.left + 120);
    m.score = { red: 4, blue: 7 };
    steps(m, STUCK_FRAMES - 1);
    expect(m.phase).toBe('fight');
    steps(m, 1);
    expect(m.phase).toBe('break');
    expect([m.red.x, m.blue.x]).toEqual([START_X.red, START_X.blue]);
    expect([m.red.action, m.blue.action]).toEqual(['idle', 'idle']);
    expect(m.score).toEqual({ red: 4, blue: 7 });
  });

  it('a clinch for STUCK_FRAMES starts a break', () => {
    const m = fightAt(400, 400 + MIN_GAP);
    steps(m, STUCK_FRAMES, { red: { ...NO_INPUT, move: 'forward' }, blue: NO_INPUT });
    expect(m.phase).toBe('break');
  });

  it('at the edge but out of range: no break', () => {
    const m = fightAt(ARENA.left, ARENA.left + OUT_OF_RANGE + 20);
    steps(m, STUCK_FRAMES * 2);
    expect(m.phase).toBe('fight');
  });

  it('no break starts mid-attack', () => {
    // In kicking range but beyond a punch's reach, so blue's punch misses and stuns nobody.
    const m = fightAt(ARENA.left, ARENA.left + 120);
    steps(m, STUCK_FRAMES - 1);
    stepMatch(m, { red: NO_INPUT, blue: atk('punch') });
    expect(m.phase).toBe('fight');
    let n = 0;
    while (m.phase === 'fight' && n++ < 100) {
      expect(m.blue.action).toBe('attack');
      stepMatch(m, idle);
    }
    expect(m.phase).toBe('break');
    // The break starts on the step the punch ends (the first step both fighters are free).
    expect(n).toBe(MOVES.punch.windup + MOVES.punch.active + MOVES.punch.recovery);
  });

  it('the break lasts BREAK_FRAMES, ignores input, keeps the clock running', () => {
    const m = fightAt(ARENA.left, ARENA.left + 120);
    steps(m, STUCK_FRAMES);
    expect(m.phase).toBe('break');
    const clock = m.clock;
    const pushing = { red: { ...NO_INPUT, move: 'forward' as const, attack: 'head' as const }, blue: NO_INPUT };
    for (let i = 0; i < BREAK_FRAMES; i++) {
      expect(m.phase).toBe('break');
      stepMatch(m, pushing);
      expect(m.red.x).toBe(START_X.red);
    }
    expect(m.phase).toBe('fight');
    expect(m.clock).toBe(clock - BREAK_FRAMES);
    expect(m.red.action).toBe('idle');
    expect(m.stuckFrames).toBe(0);
  });

  it('the clock running out during a break ends the round', () => {
    const m = fightAt(ARENA.left, ARENA.left + 120);
    steps(m, STUCK_FRAMES);
    expect(m.phase).toBe('break');
    m.clock = 10;
    steps(m, 10);
    expect(m.phase).toBe('roundEnd');
  });

  it('a new round starts with stuckFrames 0', () => {
    const m = fightAt(300, 500);
    m.score = { red: 1, blue: 0 };
    m.stuckFrames = 50;
    m.clock = 1;
    steps(m, 1 + ROUND_END_FRAMES);
    expect(m.phase).toBe('intro');
    expect(m.stuckFrames).toBe(0);
  });
});

// Stage 3 design: the axe kick gets past the arm block, and can be the leg block's fast counter.
describe('the axe kick', () => {
  it('an axe kick scores 3 through a held arm block', () => {
    const m = fightAt(360, 500);
    const events = run(m, 60, (i) => ({ red: i === 0 ? atk('axe') : NO_INPUT, blue: block }));
    expect(events.filter((e) => e.type === 'blocked')).toHaveLength(0);
    expect(events.filter((e) => e.type === 'score')).toEqual([expect.objectContaining({ side: 'red', points: 3, area: 'head' })]);
    expect(m.blue.stunTotal).toBe(MOVES.axe.hitstun);
  });

  it('the leg block does not stop the axe kick', () => {
    const m = fightAt(360, 500);
    run(m, 60, (i) => ({ red: i === 0 ? atk('axe') : NO_INPUT, blue: i === 0 ? leg : NO_INPUT }));
    expect(m.score.red).toBe(3);
  });

  it('an axe kick comes out fast in the counter window', () => {
    const m = fightAt(300, 500);
    m.blue.counter = 10;
    fightStep(m, { red: NO_INPUT, blue: atk('axe') });
    expect(m.blue.move).toBe('axe');
    expect(m.blue.windup).toBe(Math.ceil(MOVES.axe.windup * COUNTER_WINDUP_SCALE));
  });
});

// Stage 4 design: the highest score in the game, but slow, and both blocks stop it.
describe('the back kick', () => {
  it('scores 4 to the body', () => {
    const m = fightAt(360, 500);
    const events = run(m, 60, (i) => ({ red: i === 0 ? atk('backKick') : NO_INPUT, blue: NO_INPUT }));
    expect(events.filter((e) => e.type === 'score')).toEqual([expect.objectContaining({ side: 'red', points: 4, area: 'body' })]);
  });

  it('is stopped by the arm block', () => {
    const m = fightAt(360, 500);
    const events = run(m, 60, (i) => ({ red: i === 0 ? atk('backKick') : NO_INPUT, blue: block }));
    expect(m.score.red).toBe(0);
    expect(events.filter((e) => e.type === 'blocked')).toHaveLength(1);
  });

  it('is stopped by a knee lifted once the turn is seen', () => {
    const m = fightAt(360, 500);
    const events = run(m, 60, (i) => ({ red: i === 0 ? atk('backKick') : NO_INPUT, blue: i === 12 ? leg : NO_INPUT }));
    expect(m.score.red).toBe(0);
    expect(events.filter((e) => e.type === 'blocked')).toHaveLength(1);
  });

  it('comes out in 9 steps in the counter window', () => {
    const m = fightAt(300, 500);
    m.blue.counter = 10;
    fightStep(m, { red: NO_INPUT, blue: atk('backKick') });
    expect(m.blue.move).toBe('backKick');
    expect(m.blue.windup).toBe(9);
  });
});

// Stage 5 design: it closes the distance for 3 points; both blocks stop it, and the leap with it.
describe('the jumping side kick', () => {
  it('scores 3 to the body from beyond every other kick', () => {
    const m = fightAt(290, 500);
    const events = run(m, 60, (i) => ({ red: i === 0 ? atk('jumpSide') : NO_INPUT }));
    expect(events.filter((e) => e.type === 'score')).toEqual([expect.objectContaining({ side: 'red', points: 3, area: 'body' })]);
    expect(m.blue.stunTotal).toBe(26);
  });

  it.each([['arm', block, 0], ['leg', leg, 10]] as const)('is stopped by the %s block, and goes no farther', (_name, input, at) => {
    const m = fightAt(310, 500);
    const blue = (i: number) => (input.block === 'arm' || i === at ? input : NO_INPUT);
    let x = 0;
    const events: MatchEvent[] = [];
    for (let i = 0; i < 90; i++) {
      const ev = run(m, 1, () => ({ red: i === 0 ? atk('jumpSide') : NO_INPUT, blue: blue(i) }));
      if (ev.length) x = m.red.x;
      events.push(...ev);
    }
    expect(events.map((e) => e.type)).toEqual(['blocked']);
    expect(m.score.red).toBe(0);
    expect(m.red.x).toBe(x);
    expect(x).toBeLessThan(360);
  });

  it.each([['right next to the opponent', 400, 470], ['the opponent pinned at the edge', 560, ARENA.right]])('%s: lands, without passing through', (_name, red, blue) => {
    const m = fightAt(red, blue);
    for (let i = 0; i < 90; i++) {
      run(m, 1, () => ({ red: i === 0 ? atk('jumpSide') : NO_INPUT }));
      expect(m.blue.x - m.red.x, `step ${i}`).toBeGreaterThanOrEqual(MIN_GAP - 1e-6);
      expect(m.blue.x).toBeLessThanOrEqual(ARENA.right);
    }
    expect(m.score.red).toBe(3);
  });

  it('comes out in 11 steps in the counter window', () => {
    const m = fightAt(300, 500);
    m.blue.counter = 10;
    fightStep(m, { red: NO_INPUT, blue: atk('jumpSide') });
    expect(m.blue.windup).toBe(11);
  });

  it('a miss leaves the attacker open for 66 steps', () => {
    const m = fightAt(150, 600);
    run(m, 22 + 6 + 66, (i) => ({ red: i === 0 ? atk('jumpSide') : NO_INPUT }));
    expect(m.red.action).toBe('attack');
    run(m, 1, () => ({}));
    expect(m.red.action).toBe('idle');
  });
});
