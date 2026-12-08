import Phaser from 'phaser';
import { drawArena } from '../art/arena';
import { GAME_W, WORLD_SCALE } from '../logic/constants';
import type { RoundResult } from '../logic/match';
import type { Side } from '../logic/types';
import { keyboardMenu, makeButton } from '../ui/button';
import { BLUE, RED, text, fitView } from '../ui/style';

/** Data: { winner, results }. The player is always red. */
export class ResultScene extends Phaser.Scene {
  constructor() {
    super('Result');
  }

  create(data: { winner: Side; results: RoundResult[] }) {
    fitView(this);
    this.add.container(0, 0).setScale(WORLD_SCALE).add(drawArena(this));
    const won = data.winner === 'red';
    text(this, GAME_W / 2, 120, won ? 'You win!' : 'The computer wins', 80, {
      fontStyle: 'bold', color: won ? RED : BLUE, stroke: '#151515', strokeThickness: 8,
    });
    data.results.forEach((r, i) => {
      const line = `Round ${i + 1}:  ${r.red} – ${r.blue}${r.winner === null ? '  (replayed)' : ''}`;
      text(this, GAME_W / 2, 220 + i * 40, line, 30, { fontStyle: r.winner ? 'bold' : 'normal' });
    });
    keyboardMenu(this, [
      makeButton(this, GAME_W / 2, 470, 'Play again', () => this.scene.start('Fight')),
      makeButton(this, GAME_W / 2, 545, 'Change level', () => this.scene.start('Title')),
    ], 0, 600);
  }
}
