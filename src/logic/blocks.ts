import { MOVES } from './moves';
import type { BlockDef, BlockId, MoveId } from './types';

export const BLOCKS: Record<BlockId, BlockDef> = {
  arm: { id: 'arm', covers: ['body', 'head'], held: true, frames: 0, earnsCounter: false },
  leg: { id: 'leg', covers: ['body'], held: false, frames: 24, earnsCounter: true },
};

/** Whether `block` stops `move`: it covers the move's target area and the move doesn't get past it. */
export function stops(block: BlockId, move: MoveId): boolean {
  return BLOCKS[block].covers.includes(MOVES[move].target) && !MOVES[move].getsPast.includes(block);
}
