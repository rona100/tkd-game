// Prints the numbers used to compare balance before and after a change. Run: REPORT=1 npx vitest run src/logic/report.test.ts
import { describe, it } from 'vitest';
import { ComputerOpponent, type Level } from './ai';
import { newMatch, stepMatch } from './match';
import { MOVES } from './moves';
import type { MoveId } from './types';
import { makeRng } from './rng';
import { beginner, counterRate, kickStats, oneKick, sensible, situational, wins, type Habits, type KickStats } from './sim';

const MATCHES = 40;
const FIRST_SEED = 101;

/** The sensible player (red) against `level` over MATCHES matches: results and how the computer used the leg block. */
function play(level: Level) {
  const s = { wins: 0, red: 0, blue: 0, rounds: 0, attacksSeen: 0, legs: 0, anticipated: 0, stops: 0, anticipatedStops: 0, fastKicks: 0, fastScores: 0, byMove: {} as Partial<Record<MoveId, number>> };
  for (let seed = FIRST_SEED; seed < FIRST_SEED + MATCHES; seed++) {
    const m = newMatch();
    const ai = new ComputerOpponent('blue', level, makeRng(seed));
    const p = sensible(seed);
    let fast = false;
    let legAnticipated = false;
    for (let i = 0; i < 40000 && m.phase !== 'over'; i++) {
      const events = stepMatch(m, { red: p(m, i), blue: ai.next(m) });
      const { red, blue } = m;
      if (red.action === 'attack' && red.frame === 0) s.attacksSeen++;
      if (blue.action === 'block' && blue.block === 'leg' && blue.frame === 0) {
        s.legs++;
        // Lifted before any attack was under way: anticipated, not an answer to one.
        legAnticipated = red.action !== 'attack';
        if (legAnticipated) s.anticipated++;
      }
      if (blue.action === 'attack' && blue.frame === 0) {
        fast = blue.windup < MOVES[blue.move!].windup;
        if (fast) s.fastKicks++;
      }
      for (const e of events) {
        if (e.type === 'blocked' && e.side === 'red' && blue.block === 'leg') {
          s.stops++;
          if (legAnticipated) s.anticipatedStops++;
        }
        if (e.type === 'score' && e.side === 'blue' && fast) s.fastScores++;
        if (e.type === 'score' && e.side === 'blue') s.byMove[blue.move!] = (s.byMove[blue.move!] ?? 0) + e.points;
      }
    }
    if (m.winner === 'red') s.wins++;
    for (const r of m.results) {
      s.red += r.red;
      s.blue += r.blue;
      s.rounds++;
    }
  }
  return s;
}

const pct = (n: number, of: number) => (of ? `${((100 * n) / of).toFixed(0)}%` : '-');

describe.runIf(process.env.REPORT === '1')('balance report', () => {
  it('prints the sensible player and the beginner against each level, and the counter rates', () => {
    const lines: string[] = [];
    for (const level of ['easy', 'medium', 'hard'] as Level[]) {
      const s = play(level);
      lines.push(
        `${level}: sensible player wins ${s.wins}/${MATCHES}; avg points per round red ${(s.red / s.rounds).toFixed(1)}, blue ${(s.blue / s.rounds).toFixed(1)}`,
        `  beginner wins ${wins(beginner, level, MATCHES, FIRST_SEED)}/${MATCHES}`,
        `  computer leg blocks: ${s.legs} (${(100 * s.legs / s.attacksSeen).toFixed(1)} per 100 attacks it saw; ${s.anticipated} anticipated)`,
        `  leg blocks that stopped an attack (earned a counter): ${s.stops} (${pct(s.stops, s.legs)} of leg blocks; ${s.anticipatedStops} by anticipated ones)`,
        `  fast counter kicks thrown: ${s.fastKicks}; scored: ${s.fastScores} (${pct(s.fastScores, s.stops)} of earned counters)`,
        `  computer's points by move: ${(Object.keys(MOVES) as MoveId[]).map((id) => `${id} ${s.byMove[id] ?? 0}`).join(', ')}`,
      );
    }
    lines.push(`counter check: arm block counter lands ${counterRate('arm').toFixed(2)}, leg block counter ${counterRate('leg').toFixed(2)}`);
    console.log(lines.join('\n'));
  }, 300_000);

  // Stage 3 kick tuning design: each new kick as the only kick, and in its own situation.
  it('prints the kick measurement', () => {
    const row = (name: string, k: KickStats, watch: MoveId | null) =>
      `  ${name.padEnd(26)} wins ${String(k.wins).padStart(2)}/${MATCHES}  points per match you ${k.you.toFixed(1)}, computer ${k.cpu.toFixed(1)}` +
      (watch ? `  | ${watch}: ${k.used.toFixed(1)} thrown, lands ${pct(k.landed, k.used)}${k.kneeStops ? `, knee stops ${k.kneeStops.toFixed(1)}, fast counters ${k.fastCounters.toFixed(1)}` : ''}` : '');
    const habits: [string, Habits, MoveId | null][] = [
      ['usual player', {}, null],
      ['+ axe vs held arm block', { axeAnswer: true }, 'axe'],
      ['+ knee, counter body', { legCounter: 'body' }, 'body'],
      ['+ knee, counter front', { legCounter: 'front' }, 'front'],
      ['+ side kick punish', { sidePunish: true }, 'sideKick'],
      ['+ all three (front)', { axeAnswer: true, legCounter: 'front', sidePunish: true }, null],
    ];
    const lines: string[] = [];
    for (const level of ['easy', 'medium', 'hard'] as Level[]) {
      lines.push(`${level}, one kick only:`);
      for (const kick of ['body', 'head', 'front', 'sideKick', 'axe'] as MoveId[]) lines.push(row(`only ${kick}`, kickStats(oneKick(kick), level, kick, MATCHES, FIRST_SEED), kick));
      lines.push(`${level}, situations:`);
      for (const [name, h, watch] of habits) lines.push(row(name, kickStats(situational(h), level, watch, MATCHES, FIRST_SEED), watch));
    }
    console.log(lines.join('\n'));
  }, 600_000);
});
