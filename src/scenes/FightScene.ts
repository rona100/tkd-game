import Phaser from 'phaser';
import { fitView } from '../ui/style';
import { Stage } from '../art/stage';
import { parseDevParams } from '../devParams';
import { PlayerKeys } from '../input/playerKeys';
import { ComputerOpponent, type Level } from '../logic/ai';
import { FixedStep } from '../logic/loop';
import { newMatch, stepMatch, type MatchEvent, type MatchState } from '../logic/match';
import { makeRng } from '../logic/rng';
import { NO_INPUT } from '../logic/types';
import { blockerOf, canAutoPause } from '../ui/hud';
import { Hud } from '../ui/hudView';
import { wirePause } from './pauseOnLeave';

export class FightScene extends Phaser.Scene {
  private match!: MatchState;
  private stage!: Stage;
  private playerKeys!: PlayerKeys;
  private ai: ComputerOpponent | null = null;
  private fixed = new FixedStep();
  private hud!: Hud;

  constructor() {
    super('Fight');
  }

  create() {
    fitView(this);
    const dev = parseDevParams(window.location.search);
    const level: Level = dev.level ?? (this.registry.get('level') as Level | undefined) ?? 'medium';
    this.match = newMatch();
    this.ai = dev.aiOff ? null : new ComputerOpponent('blue', level, makeRng(dev.seed ?? Date.now()));
    this.fixed = new FixedStep();

    this.stage = new Stage(this);
    this.playerKeys = new PlayerKeys(this);

    this.hud = new Hud(this);
    // Presses made while paused must not fire when the fight resumes.
    wirePause(this, 'Fight', () => canAutoPause(this.match), () => this.playerKeys.clear());

    if (import.meta.env.DEV) (window as unknown as { __tkd: unknown }).__tkd = { match: this.match, level };
  }

  update(time: number, delta: number) {
    this.fixed.advance(delta, () => this.step());
    this.stage.draw(this.match, time, this.match.phase === 'roundEnd' ? this.match.phaseFrame : 0);
    this.hud.update(this.match, this.registry.get('keyHints') as boolean);
  }

  private step(): void {
    const red = this.playerKeys.read(1);
    const blue = this.ai ? this.ai.next(this.match) : NO_INPUT;
    for (const e of stepMatch(this.match, { red, blue })) this.onEvent(e);
  }

  protected onEvent(e: MatchEvent): void {
    if (e.type === 'score') {
      this.stage.impact(e);
      this.hud.popup(e);
    }
    if (e.type === 'blocked') {
      this.stage.impact(e);
      this.hud.blockPopup(blockerOf(e));
    }
    if (e.type === 'matchEnd') {
      this.scene.start('Result', { winner: e.winner, results: this.match.results });
    }
  }
}
