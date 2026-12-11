import Phaser from 'phaser';
import { fitView } from '../ui/style';
import { Stage } from '../art/stage';
import { parseDevParams } from '../devParams';
import { PlayerKeys } from '../input/playerKeys';
import { keys } from '../input/keys';
import { ComputerOpponent, type Level } from '../logic/ai';
import { FixedStep } from '../logic/loop';
import { newMatch, stepMatch, type MatchEvent, type MatchState } from '../logic/match';
import { makeRng } from '../logic/rng';
import { NO_INPUT } from '../logic/types';
import { blockerOf, canAutoPause } from '../ui/hud';
import { Hud } from '../ui/hudView';

export class FightScene extends Phaser.Scene {
  private match!: MatchState;
  private stage!: Stage;
  private playerKeys!: PlayerKeys;
  private ai: ComputerOpponent | null = null;
  private fixed = new FixedStep();
  private hud!: Hud;
  /**
   * Set as soon as pause() asks for the pause menu. Phaser only queues launch() and pause() until
   * the next game step (and a hidden tab runs no steps), so isPaused() can't stop a second request.
   */
  private pauseAsked = false;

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
    this.pauseAsked = false;

    this.stage = new Stage(this);
    this.playerKeys = new PlayerKeys(this);

    this.hud = new Hud(this);
    keys().on(this, 'Escape', () => this.pause());
    // Leaving the window or tab pauses the fight, so no points are lost while away.
    const onBlur = () => this.pause();
    const onHidden = () => { if (document.visibilityState === 'hidden') this.pause(); };
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onHidden);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onHidden);
    });
    // Presses made while paused must not fire when the fight resumes.
    this.events.on(Phaser.Scenes.Events.RESUME, () => {
      this.playerKeys.clear();
      this.pauseAsked = false;
    });

    if (import.meta.env.DEV) (window as unknown as { __tkd: unknown }).__tkd = { match: this.match, level };
  }

  update(time: number, delta: number) {
    this.fixed.advance(delta, () => this.step());
    this.stage.draw(this.match, time);
    this.hud.update(this.match, this.registry.get('keyHints') as boolean);
  }

  private step(): void {
    const red = this.playerKeys.read(1);
    const blue = this.ai ? this.ai.next(this.match) : NO_INPUT;
    for (const e of stepMatch(this.match, { red, blue })) this.onEvent(e);
  }

  /** Opens the pause menu, unless the fight is already paused or the match is over. */
  private pause(): void {
    if (!canAutoPause(this.match) || this.pauseAsked) return;
    this.pauseAsked = true;
    this.scene.launch('Pause');
    this.scene.pause();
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
