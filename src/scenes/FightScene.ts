import Phaser from 'phaser';
import { fitView } from '../ui/style';
import { drawArena } from '../art/arena';
import { impactStar, SpeedLines } from '../art/effects';
import { poseFor } from '../art/poses';
import { Puppet } from '../art/puppet';
import { parseDevParams } from '../devParams';
import { keysToInput } from '../input/keyboard';
import { keys } from '../input/keys';
import { ComputerOpponent, type Level } from '../logic/ai';
import { HIP_Y, WORLD_SCALE } from '../logic/constants';
import { FixedStep } from '../logic/loop';
import { newMatch, stepMatch, type MatchEvent, type MatchState } from '../logic/match';
import { makeRng } from '../logic/rng';
import { NO_INPUT, type Side } from '../logic/types';
import { blockerOf, canAutoPause } from '../ui/hud';
import { Hud } from '../ui/hudView';

const PRESS_KEYS = { punch: 'KeyZ', body: 'KeyX', head: 'KeyC', push: 'KeyV', leg: 'Space' } as const;
/** The grey spark where an attack meets a block (a score's star is yellow). */
const BLOCK_SPARK = '#c9ced6';
const NO_PRESSES = { punch: false, body: false, head: false, push: false, leg: false };

export class FightScene extends Phaser.Scene {
  private match!: MatchState;
  private puppets!: Record<Side, Puppet>;
  private speed!: Record<Side, SpeedLines>;
  private arena!: Phaser.GameObjects.Container;
  private ai: ComputerOpponent | null = null;
  private fixed = new FixedStep();
  private hud!: Hud;
  /** Attack and leg-block keys pressed since the last step; cleared by the step that uses them. */
  private pressed = { ...NO_PRESSES };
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

    this.arena = this.add.container(0, 0).setScale(WORLD_SCALE);
    const shadows = new Phaser.GameObjects.Container(this);
    this.puppets = { red: new Puppet(this, 'red'), blue: new Puppet(this, 'blue') };
    this.speed = { red: new SpeedLines(this), blue: new SpeedLines(this) };
    shadows.add([this.puppets.red.shadow, this.puppets.blue.shadow]);
    this.arena.add([drawArena(this), shadows, this.speed.red.gfx, this.speed.blue.gfx, this.puppets.red.root, this.puppets.blue.root]);

    // A press is remembered until the next step uses it, so a tap shorter than a frame still counts.
    for (const [a, code] of Object.entries(PRESS_KEYS)) keys().on(this, code, () => (this.pressed[a as keyof typeof PRESS_KEYS] = true));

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
      this.pressed = { ...NO_PRESSES };
      this.pauseAsked = false;
    });

    if (import.meta.env.DEV) (window as unknown as { __tkd: unknown }).__tkd = { match: this.match, level };
  }

  update(time: number, delta: number) {
    this.fixed.advance(delta, () => this.step());

    for (const side of ['red', 'blue'] as const) {
      const f = this.match[side];
      this.puppets[side].setPose(poseFor(f, time / 1000), f.x, HIP_Y, f.facing);
      this.speed[side].update(f);
    }
    this.hud.update(this.match, this.registry.get('keyHints') as boolean);
  }

  private step(): void {
    const k = keys();
    const red = keysToInput({ left: k.isHeld('ArrowLeft'), right: k.isHeld('ArrowRight'), up: k.isHeld('ArrowUp'), down: k.isHeld('ArrowDown'), ...this.pressed }, 1);
    this.pressed = { ...NO_PRESSES };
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
      impactStar(this, this.arena, e.x, e.y);
      this.hud.popup(e);
    }
    if (e.type === 'blocked') {
      impactStar(this, this.arena, e.x, e.y, BLOCK_SPARK);
      this.hud.blockPopup(blockerOf(e));
    }
    if (e.type === 'matchEnd') {
      this.scene.start('Result', { winner: e.winner, results: this.match.results });
    }
  }
}
