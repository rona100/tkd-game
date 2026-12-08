import type { BlockDef, BlockId } from './types';

export const BLOCKS: Record<BlockId, BlockDef> = {
  arm: { id: 'arm', covers: ['body', 'head'], held: true, frames: 0, earnsCounter: false },
  leg: { id: 'leg', covers: ['body'], held: false, frames: 24, earnsCounter: true },
};
