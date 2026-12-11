import { describe, expect, it } from 'vitest';
import { BLOCK_POSES, MOVE_POSES, POSES } from '../art/poses';
import { MOVES } from '../logic/moves';
import { BLOCKS } from '../logic/blocks';
import type { BlockId, MoveId } from '../logic/types';
import { BLOCK_NAMES, HOWTO_CONTROLS, HOWTO_SCORING, HOWTO_TIPS, MOVE_NAMES } from './copy';

describe('How to play copy', () => {
  it('scoring and tips are the spec text', () => {
    expect(HOWTO_SCORING).toBe('Punch to the body 1, kick to the body 2, kick to the head 3. Three rounds of 60 seconds, first to win 2 rounds. A round also ends when a fighter reaches 60 points.');
    expect(HOWTO_TIPS).toEqual([
      'Kicks score more, but leave you open while you recover.',
      'Block when the opponent comes in.',
      'Step out of range, then counter.',
      'The leg block stops body attacks, not head kicks. Stop one, and your next kick comes out faster.',
      'The axe kick comes down over the arm block. The side kick reaches farthest; the front kick is fastest.',
    ]);
  });

  it('lists the 11 controls, each move with a real pose', () => {
    expect(HOWTO_CONTROLS.map((c) => c.keys)).toEqual(['← →', '↓ hold', 'Space', 'Z', 'X', 'C', 'V', '↑+X', '↑+C', '↑+V', 'Esc']);
    expect(HOWTO_CONTROLS.slice(7, 10).map((c) => [c.move, c.pose])).toEqual([['Front kick', 'front'], ['Axe kick', 'axe'], ['Side kick', 'sideKick']]);
    for (const c of HOWTO_CONTROLS) if (c.pose) expect(POSES[c.pose], c.move).toBeDefined();
    expect(HOWTO_CONTROLS.filter((c) => c.pose === null).map((c) => c.keys)).toEqual(['Esc']);
  });

  it('every move has a How to play card showing its strike pose', () => {
    for (const id of Object.keys(MOVES) as MoveId[]) {
      expect(HOWTO_CONTROLS.some((c) => c.pose === MOVE_POSES[id].strike), id).toBe(true);
    }
  });
});

describe('move and block names', () => {
  it('are the practice screen\'s words', () => {
    expect(MOVE_NAMES).toEqual({ punch: 'Punch', body: 'Body kick', head: 'Head kick', push: 'Push kick', front: 'Front kick', sideKick: 'Side kick', axe: 'Axe kick' });
    expect(BLOCK_NAMES).toEqual({ arm: 'Arm block', leg: 'Leg block' });
  });

  it('every move and block is named as on its How to play card', () => {
    for (const id of Object.keys(MOVES) as MoveId[]) {
      expect(MOVE_NAMES[id], id).toBe(HOWTO_CONTROLS.find((c) => c.pose === MOVE_POSES[id].strike)?.move);
    }
    for (const id of Object.keys(BLOCKS) as BlockId[]) {
      expect(BLOCK_NAMES[id], id).toBe(HOWTO_CONTROLS.find((c) => c.pose === BLOCK_POSES[id])?.move);
    }
  });
});
