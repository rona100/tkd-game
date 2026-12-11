import Phaser from 'phaser';
import { Stage } from '../art/stage';
import { PlayerKeys } from '../input/playerKeys';
import { keys } from '../input/keys';
import { FixedStep } from '../logic/loop';
import { newPractice, nextDummyMode, practiceStep, type PracticeState } from '../logic/practice';
import { blockerOf } from '../ui/hud';
import { blockPopup, scorePopup } from '../ui/hudView';
import { startedName } from '../ui/practice';
import { PracticeView } from '../ui/practiceView';
import { fitView } from '../ui/style';
import { wirePause } from './pauseOnLeave';

/** The player against a still training dummy: no clock, rounds or score. D changes what the dummy does. */
export class PracticeScene extends Phaser.Scene {
  private p!: PracticeState;
  private fixed = new FixedStep();
  private stage!: Stage;
  private playerKeys!: PlayerKeys;
  private view!: PracticeView;

  constructor() {
    super('Practice');
  }

  create() {
    fitView(this);
    this.p = newPractice();
    this.fixed = new FixedStep();
    this.stage = new Stage(this);
    this.playerKeys = new PlayerKeys(this);
    this.view = new PracticeView(this);
    keys().on(this, 'KeyD', () => (this.p.dummy = nextDummyMode(this.p.dummy)));
    // Presses made while paused must not fire on Resume.
    wirePause(this, 'Practice', () => true, () => this.playerKeys.clear());

    if (import.meta.env.DEV) (window as unknown as { __tkd: unknown }).__tkd = { match: this.p.match, practice: this.p };
  }

  update(time: number, delta: number) {
    this.fixed.advance(delta, () => this.step());
    this.stage.draw(this.p.match, time);
    this.view.update(this.p, this.registry.get('keyHints') as boolean);
  }

  private step(): void {
    const m = this.p.match;
    const events = practiceStep(this.p, this.playerKeys.read(1));
    const name = startedName(m.red);
    if (name) this.view.showName(name);
    for (const e of events) {
      if (e.type !== 'score' && e.type !== 'blocked') continue;
      this.stage.impact(e);
      if (e.type === 'score') scorePopup(this, m, e);
      else blockPopup(this, m, blockerOf(e));
    }
  }
}
