import Phaser from 'phaser';
import { GAME_W } from '../logic/constants';
import type { PracticeState } from '../logic/practice';
import { keyHintBar } from './hudView';
import { PRACTICE_TITLE, dummyLine } from './practice';
import { INK_HEX, text } from './style';

/** How long a move's name stays fully shown, then how long it takes to fade. */
const NAME_HOLD_MS = 400;
const NAME_FADE_MS = 600;

/** The practice screen's text: title, the name of the latest move, the dummy line and the key-hint bar. */
export class PracticeView {
  readonly name: Phaser.GameObjects.Text;
  private readonly dummy: Phaser.GameObjects.Text;
  private readonly hints: Phaser.GameObjects.Container;
  private fade: Phaser.Tweens.Tween | null = null;

  constructor(private readonly scene: Phaser.Scene) {
    text(scene, GAME_W / 2, 56, PRACTICE_TITLE, 56, { fontStyle: '900' });
    text(scene, GAME_W - 24, 36, 'Esc: menu', 22, { color: '#4a5361' }).setOrigin(1, 0.5);
    // Above the "+N" and BLOCK pop-ups, which rise from over the fighters' heads.
    this.name = text(scene, GAME_W / 2, 120, '', 52, {
      fontStyle: 'bold', color: INK_HEX, stroke: '#ffffff', strokeThickness: 10,
    }).setAlpha(0);
    // Top left, opposite "Esc: menu": lower down it would cover the fighters' feet.
    this.dummy = text(scene, 24, 36, '', 22, { fontStyle: 'bold', color: '#4a5361' }).setOrigin(0, 0.5);
    this.hints = keyHintBar(scene);
  }

  /** Shows a move's name, replacing the one before; it holds, then fades. */
  showName(label: string): void {
    this.fade?.stop();
    this.name.setText(label).setAlpha(1);
    this.fade = this.scene.tweens.add({ targets: this.name, alpha: 0, delay: NAME_HOLD_MS, duration: NAME_FADE_MS, ease: 'Quad.easeIn' });
  }

  update(p: PracticeState, hintsOn: boolean): void {
    this.dummy.setText(dummyLine(p.dummy));
    this.hints.setVisible(hintsOn);
  }
}
