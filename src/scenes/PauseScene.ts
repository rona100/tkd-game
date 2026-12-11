import Phaser from 'phaser';
import { keys } from '../input/keys';
import { GAME_H, GAME_W } from '../logic/constants';
import { keyboardMenu, makeButton } from '../ui/button';
import { text, fitView } from '../ui/style';

/** The screens that can be paused: the menu resumes or quits the one it was opened over. */
export type PausedScene = 'Fight' | 'Practice';

/** Overlay over the paused fight or practice. Data: { from: the paused screen }, 'Fight' if not given. */
export class PauseScene extends Phaser.Scene {
  constructor() {
    super('Pause');
  }

  create(data: { from?: PausedScene }) {
    const from = data.from ?? 'Fight';
    fitView(this);
    this.add.rectangle(0, 0, GAME_W, GAME_H, 0x0b0b0b, 0.55).setOrigin(0, 0);
    text(this, GAME_W / 2, 150, 'Paused', 64, { fontStyle: 'bold', color: '#ffffff' });

    const hintsOn = () => this.registry.get('keyHints') as boolean;
    const hintsLabel = () => `Key hints: ${hintsOn() ? 'on' : 'off'}`;

    const resume = () => {
      this.scene.resume(from);
      this.scene.stop();
    };
    const hints = makeButton(this, GAME_W / 2, 400, hintsLabel(), () => {
      this.registry.set('keyHints', !hintsOn());
      hints.setLabel(hintsLabel());
    });
    const buttons = [
      makeButton(this, GAME_W / 2, 260, 'Resume', resume),
      makeButton(this, GAME_W / 2, 330, 'Controls', () => this.openControls()),
      hints,
      makeButton(this, GAME_W / 2, 470, 'Quit to title', () => this.quit(from)),
    ];
    keyboardMenu(this, buttons);
    keys().on(this, 'Escape', resume);
  }

  private openControls(): void {
    this.scene.launch('HowTo', { returnTo: 'Pause' });
    // Scenes draw in list order and launch() doesn't reorder: put How to play above the paused fight.
    this.scene.bringToTop('HowTo');
    this.scene.sleep();
  }

  private quit(from: PausedScene): void {
    this.scene.stop(from);
    this.scene.start('Title');
  }
}
