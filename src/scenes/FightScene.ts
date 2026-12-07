import Phaser from 'phaser';
import { drawArena } from '../art/arena';
import { poseFor } from '../art/poses';
import { Puppet } from '../art/puppet';
import { HIP_Y, WORLD_SCALE } from '../logic/constants';
import { newMatch, type MatchState } from '../logic/match';
import type { Side } from '../logic/types';

export class FightScene extends Phaser.Scene {
  private match!: MatchState;
  private puppets!: Record<Side, Puppet>;

  constructor() {
    super('Fight');
  }

  create() {
    this.match = newMatch();
    const arena = this.add.container(0, 0).setScale(WORLD_SCALE);
    const shadows = new Phaser.GameObjects.Container(this);
    this.puppets = { red: new Puppet(this, 'red'), blue: new Puppet(this, 'blue') };
    arena.add([drawArena(this), shadows, this.puppets.red.root, this.puppets.blue.root]);
    shadows.add([this.puppets.red.shadow, this.puppets.blue.shadow]);
  }

  update(time: number) {
    for (const side of ['red', 'blue'] as const) {
      const f = this.match[side];
      this.puppets[side].setPose(poseFor(f, time / 1000), f.x, HIP_Y, f.facing);
    }
  }
}
