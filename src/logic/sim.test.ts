// The simulated players used by the balance tests.
import { describe, expect, it } from 'vitest';
import { ComputerOpponent } from './ai';
import { fightStep, newMatch, stepMatch } from './match';
import { makeRng } from './rng';
import { oneKick, sensible, situational, type Player } from './sim';
import { NO_INPUT, type Input } from './types';

describe('sensible player', () => {
  // Stage 3 design: it learns what a real player learns fast, that the arm block doesn't stop an axe kick.
  it('steps back from an axe kick it sees instead of holding the arm block', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const m = newMatch();
      m.phase = 'fight';
      m.red.x = 360;
      m.blue.x = 500;
      const p = sensible(seed);
      const out: Input[] = [];
      for (let i = 0; i < 40; i++) {
        const red = p(m, i);
        out.push(red);
        fightStep(m, { red: NO_INPUT, blue: i === 0 ? { ...NO_INPUT, attack: 'axe' } : NO_INPUT });
      }
      expect(out.some((o) => o.block === 'arm'), `seed ${seed}`).toBe(false);
      expect(out.some((o) => o.move === 'back'), `seed ${seed}`).toBe(true);
    }
  });
});

/** Plays one Medium match driven by `drive`, calling `also` on the same state each step; returns both players' inputs. */
function shadow(drive: Player, also: Player, seed: number): [Input[], Input[]] {
  const m = newMatch();
  const ai = new ComputerOpponent('blue', 'medium', makeRng(seed));
  const a: Input[] = [];
  const b: Input[] = [];
  for (let i = 0; i < 40000 && m.phase !== 'over'; i++) {
    const red = drive(m, i);
    a.push(red);
    b.push(also(m, i));
    stepMatch(m, { red, blue: ai.next(m) });
  }
  return [a, b];
}

describe('kick measurement players', () => {
  it('situational with no habits plays exactly as the sensible player', () => {
    const [a, b] = shadow(sensible(7), situational({})(7), 7);
    expect(b).toEqual(a);
  });

  it('a one-kick player attacks only with its kick', () => {
    const [a] = shadow(oneKick('axe')(7), () => NO_INPUT, 7);
    const attacks = new Set(a.map((i) => i.attack).filter((x) => x !== null));
    expect([...attacks]).toEqual(['axe']);
  });

  // Checked on its inputs: every body attack now lands before this player's 0.2 s reaction, so in
  // real matches its knee stops almost nothing.
  it('a knee-counter player answers a body attack with the knee, never the arm', () => {
    let knees = 0;
    for (let seed = 1; seed <= 50; seed++) {
      const m = newMatch();
      m.phase = 'fight';
      m.red.x = 300; // out of reach, so the kick doesn't stun red
      m.blue.x = 500;
      const p = situational({ legCounter: 'body' })(seed);
      for (let i = 0; i < 40; i++) {
        const red = p(m, i);
        expect(red.block, `seed ${seed}`).not.toBe('arm');
        if (red.block === 'leg') knees++;
        fightStep(m, { red: NO_INPUT, blue: i === 0 ? { ...NO_INPUT, attack: 'body' } : NO_INPUT });
      }
    }
    expect(knees).toBeGreaterThan(0);
  });
});
