import Phaser from 'phaser';
import { HIP_Y, WORLD_SCALE } from '../logic/constants';
import type { MatchEvent } from '../logic/match';
import type { FighterState, Side } from '../logic/types';
import { drawArena } from './arena';
import { impactStar, SpeedLines } from './effects';
import { poseFor } from './poses';
import { Puppet } from './puppet';

/** The grey spark where an attack meets a block (a score's star is yellow). */
const BLOCK_SPARK = '#c9ced6';

/** The mat with both puppets and their speed lines, drawn at WORLD_SCALE. */
export class Stage {
  readonly arena: Phaser.GameObjects.Container;
  private readonly puppets: Record<Side, Puppet>;
  private readonly speed: Record<Side, SpeedLines>;

  constructor(private readonly scene: Phaser.Scene) {
    this.arena = scene.add.container(0, 0).setScale(WORLD_SCALE);
    const shadows = new Phaser.GameObjects.Container(scene);
    this.puppets = { red: new Puppet(scene, 'red'), blue: new Puppet(scene, 'blue') };
    this.speed = { red: new SpeedLines(scene), blue: new SpeedLines(scene) };
    shadows.add([this.puppets.red.shadow, this.puppets.blue.shadow]);
    this.arena.add([drawArena(scene), shadows, this.speed.red.gfx, this.speed.blue.gfx, this.puppets.red.root, this.puppets.blue.root]);
  }

  /** Poses both puppets for the fighters' states. `frozen`: the fight has stopped, so no pose will finish its turn. */
  draw(fighters: Record<Side, FighterState>, timeMs: number, frozen = false): void {
    for (const side of ['red', 'blue'] as const) {
      const f = fighters[side];
      this.puppets[side].setPose(poseFor(f, timeMs / 1000, frozen), f.x, HIP_Y, f.facing);
      this.speed[side].update(f);
    }
  }

  /** A yellow star where a strike scored, a grey spark where a block stopped it. */
  impact(e: Extract<MatchEvent, { type: 'score' | 'blocked' }>): void {
    if (e.type === 'score') impactStar(this.scene, this.arena, e.x, e.y);
    else impactStar(this.scene, this.arena, e.x, e.y, BLOCK_SPARK);
  }
}
