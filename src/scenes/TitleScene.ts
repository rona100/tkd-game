import Phaser from 'phaser';
import { drawArena } from '../art/arena';
import { POSES } from '../art/poses';
import { Puppet } from '../art/puppet';
import { keys } from '../input/keys';
import type { Level } from '../logic/ai';
import { GAME_W, HIP_Y, WORLD_SCALE } from '../logic/constants';
import { keyboardMenu, makeButton } from '../ui/button';
import { text, fitView } from '../ui/style';

const LEVELS: Level[] = ['easy', 'medium', 'hard'];
const LABEL: Record<Level, string> = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create() {
    fitView(this);
    const arena = this.add.container(0, 0).setScale(WORLD_SCALE);
    arena.add(drawArena(this));
    for (const [side, x, facing] of [['red', 150, 1], ['blue', 650, -1]] as const) {
      const p = new Puppet(this, side);
      p.setPose(POSES.guard, x, HIP_Y, facing);
      arena.add([p.shadow, p.root]);
    }

    text(this, GAME_W / 2, 110, 'TAEKWONDO', 110, { fontStyle: '900' });
    text(this, GAME_W / 2, 185, 'Sparring', 40, { color: '#4a5361' });

    text(this, GAME_W / 2, 262, 'Level  (← →)', 24, { color: '#4a5361' });
    let level = (this.registry.get('level') as Level) ?? 'medium';
    const levelButtons = LEVELS.map((l, i) =>
      makeButton(this, GAME_W / 2 + (i - 1) * 200, 315, LABEL[l], () => select(l), 180),
    );
    const select = (l: Level) => {
      level = l;
      this.registry.set('level', l);
      levelButtons.forEach((b, i) => b.setFocused(LEVELS[i] === l));
    };
    select(level);
    const shift = (d: number) => select(LEVELS[Math.min(2, Math.max(0, LEVELS.indexOf(level) + d))]);
    keys().on(this, 'ArrowLeft', () => shift(-1));
    keys().on(this, 'ArrowRight', () => shift(1));

    keyboardMenu(this, [
      makeButton(this, GAME_W / 2, 420, 'Start', () => this.scene.start('Fight')),
      makeButton(this, GAME_W / 2, 495, 'How to play', () => this.scene.start('HowTo', { returnTo: 'Title' })),
      makeButton(this, GAME_W / 2, 570, 'Practice', () => this.scene.start('Practice')),
    ]);
  }
}
