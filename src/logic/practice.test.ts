import { describe, expect, it } from 'vitest';
import { ARENA, START_X } from './constants';
import type { MatchEvent } from './match';
import { EDGE_RESET_FRAMES, dummyInput, newPractice, nextDummyMode, practiceStep, type DummyMode, type PracticeState } from './practice';
import { NO_INPUT, type Input, type MoveId } from './types';

/** Steps `n` times, giving red `inputs[i]` on step i (NO_INPUT after the list), and collects the events. */
function run(p: PracticeState, n: number, inputs: Input[] = []): MatchEvent[] {
  const events: MatchEvent[] = [];
  for (let i = 0; i < n; i++) events.push(...practiceStep(p, inputs[i] ?? NO_INPUT));
  return events;
}

const attack = (id: MoveId): Input => ({ move: 'none', block: null, attack: id });

function practice(dummy: DummyMode, gap = 120): PracticeState {
  const p = newPractice();
  p.dummy = dummy;
  p.match.red.x = p.match.blue.x - gap;
  return p;
}

describe('dummy modes', () => {
  it('D cycles standing, arm block, knee up, then standing again', () => {
    expect(nextDummyMode('standing')).toBe('arm');
    expect(nextDummyMode('arm')).toBe('knee');
    expect(nextDummyMode('knee')).toBe('standing');
  });

  it('the dummy never moves or attacks; it only holds its block', () => {
    expect(dummyInput('standing')).toEqual(NO_INPUT);
    expect(dummyInput('arm')).toEqual({ move: 'none', block: 'arm', attack: null });
    expect(dummyInput('knee')).toEqual({ move: 'none', block: 'leg', attack: null });
  });

  it('practice starts mid-fight with a standing dummy at the start spots', () => {
    const p = newPractice();
    expect(p.match.phase).toBe('fight');
    expect(p.dummy).toBe('standing');
    expect(p.match.red.x).toBe(START_X.red);
    expect(p.match.blue.x).toBe(START_X.blue);
  });

  it('arm: the dummy keeps the arm block up', () => {
    const p = practice('arm');
    run(p, 1);
    expect([p.match.blue.action, p.match.blue.block]).toEqual(['block', 'arm']);
    run(p, 100);
    expect([p.match.blue.action, p.match.blue.block]).toEqual(['block', 'arm']);
  });

  it('knee: the dummy lifts the knee again each time the leg block ends', () => {
    const p = practice('knee');
    for (let i = 0; i < 120; i++) {
      run(p, 1);
      expect([p.match.blue.action, p.match.blue.block], `step ${i}`).toEqual(['block', 'leg']);
    }
  });
});

describe('what gets past the dummy', () => {
  const thrown = (dummy: DummyMode, move: MoveId) => {
    const events = run(practice(dummy), 61, [attack(move)]);
    return {
      scores: events.filter((e) => e.type === 'score').map((e) => (e.type === 'score' ? e.points : 0)),
      blocked: events.filter((e) => e.type === 'blocked').length,
    };
  };

  it('the axe kick comes down over the arm block', () => expect(thrown('arm', 'axe')).toEqual({ scores: [3], blocked: 0 }));
  it('the arm block stops the head kick', () => expect(thrown('arm', 'head')).toEqual({ scores: [], blocked: 1 }));
  it('the head kick goes over the raised knee', () => expect(thrown('knee', 'head')).toEqual({ scores: [3], blocked: 0 }));
  it('the raised knee stops the body kick', () => expect(thrown('knee', 'body')).toEqual({ scores: [], blocked: 1 }));
  it('a body kick lands on the standing dummy', () => expect(thrown('standing', 'body')).toEqual({ scores: [2], blocked: 0 }));
});

describe('changing the dummy mid-block', () => {
  it('knee up to standing: the knee comes down within one leg block', () => {
    const p = practice('knee');
    run(p, 10);
    p.dummy = 'standing';
    let down = false;
    for (let i = 0; i < 24 && !down; i++) {
      run(p, 1);
      down = p.match.blue.action !== 'block';
    }
    expect(down).toBe(true);
  });

  it('arm block to standing: the arm drops on the next step', () => {
    const p = practice('arm');
    run(p, 10);
    p.dummy = 'standing';
    run(p, 1);
    expect(p.match.blue.action).toBe('idle');
  });
});

describe('back to the start spots', () => {
  const atEdge = (gap: number, dummy: DummyMode = 'standing') => {
    const p = practice(dummy);
    p.match.blue.x = ARENA.right;
    p.match.red.x = ARENA.right - gap;
    return p;
  };

  it('a dummy standing at the edge sends both fighters back after EDGE_RESET_FRAMES steps, keeping its mode', () => {
    const p = atEdge(150, 'arm');
    run(p, EDGE_RESET_FRAMES - 1);
    expect(p.match.blue.x).toBe(ARENA.right);
    run(p, 1);
    expect(p.match.red.x).toBe(START_X.red);
    expect(p.match.blue.x).toBe(START_X.blue);
    expect(p.edgeFrames).toBe(0);
    expect(p.dummy).toBe('arm');
  });

  it('waits while the dummy is still stunned', () => {
    const p = atEdge(150);
    p.match.blue.action = 'hit';
    p.match.blue.stun = p.match.blue.stunTotal = 40;
    run(p, EDGE_RESET_FRAMES);
    expect(p.match.blue.x).toBe(ARENA.right);
  });

  it('waits while red is attacking', () => {
    const p = atEdge(300);
    run(p, EDGE_RESET_FRAMES, [attack('punch')]);
    expect(p.match.red.action).toBe('attack');
    expect(p.match.blue.x).toBe(ARENA.right);
  });

  it('does nothing while the dummy is away from the edge', () => {
    const p = practice('standing', 150);
    p.match.blue.x = ARENA.right - 1;
    run(p, 100);
    expect(p.match.blue.x).toBe(ARENA.right - 1);
  });

  it('walking the dummy into the edge resets too, again and again', () => {
    const p = atEdge(120);
    const forward: Input = { move: 'forward', block: null, attack: null };
    let resets = 0;
    for (let i = 0; i < 400; i++) {
      const before = p.match.red.x;
      practiceStep(p, forward);
      if (before - p.match.red.x > 100) resets++;
    }
    expect(resets).toBeGreaterThanOrEqual(2);
  });
});
