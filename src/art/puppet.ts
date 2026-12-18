import Phaser from 'phaser';
import type { Side } from '../logic/types';
import { PART_BOXES, TEX_SCALE, shapeOf, type PartKey } from './parts';
import type { Pose } from './poses';
import { RIG, figureWidth, headJoint } from './rig';

type Joint = 'fT' | 'fS' | 'fF' | 'nT' | 'nS' | 'nF' | 't' | 'h' | 'faU' | 'faF' | 'naU' | 'naF';

/** A code-drawn fighter: part images in nested containers, one per joint, posed by angles. */
export class Puppet {
  readonly root: Phaser.GameObjects.Container;
  /** Ground shadow; add it to a layer under both fighters. */
  readonly shadow: Phaser.GameObjects.Ellipse;
  private readonly j = {} as Record<Joint, Phaser.GameObjects.Container>;
  private readonly torsoImage: Phaser.GameObjects.Image;
  private seenFromBehind = false;

  constructor(private readonly scene: Phaser.Scene, private readonly team: Side) {
    this.root = new Phaser.GameObjects.Container(scene);
    this.shadow = new Phaser.GameObjects.Ellipse(scene, 0, 0, 92, 12, 0x000000, 0.35);

    // Same nesting and draw order as fighter() in the mockup's parts.js.
    const leg = (side: 'f' | 'n', cloth: 'far' | 'near') => {
      const thigh = this.joint(`${side}T` as Joint, 0, 0, `thigh-${cloth}`);
      const shin = this.joint(`${side}S` as Joint, 0, RIG.thigh, `shin-${cloth}`);
      const foot = this.joint(`${side}F` as Joint, 0, RIG.shin, `foot-${cloth}`);
      shin.add(foot);
      thigh.add(shin);
      return thigh;
    };
    const arm = (side: 'fa' | 'na', cloth: 'far' | 'near') => {
      const upper = this.joint(`${side}U` as Joint, RIG.shoulder.x, RIG.shoulder.y, `upper-${cloth}`);
      upper.add(this.joint(`${side}F` as Joint, 0, RIG.upperArm, `fore-${cloth}-${team}`));
      return upper;
    };
    const torso = this.joint('t', 0, 0, `torso-${team}`);
    this.torsoImage = torso.getAt<Phaser.GameObjects.Image>(0);
    torso.addAt(arm('fa', 'far'), 0); // far arm behind the torso
    torso.add(this.joint('h', RIG.head.x, RIG.head.y, `head-${team}`));
    torso.add(arm('na', 'near'));
    this.root.add([leg('f', 'far'), leg('n', 'near'), torso]);
  }

  /** A container at the joint offset holding the part image with its joint at (0,0). */
  private joint(name: Joint, x: number, y: number, key: PartKey): Phaser.GameObjects.Container {
    const [bx, by, bw, bh] = PART_BOXES[shapeOf(key)];
    const img = new Phaser.GameObjects.Image(this.scene, 0, 0, key)
      .setOrigin(-bx / bw, -by / bh)
      .setScale(1 / TEX_SCALE);
    const c = new Phaser.GameObjects.Container(this.scene, x, y, [img]);
    this.j[name] = c;
    return c;
  }

  /** The back view swaps the torso's drawing and puts the head in front of the near arm. */
  private setView(fromBehind: boolean): void {
    if (fromBehind === this.seenFromBehind) return;
    this.seenFromBehind = fromBehind;
    const key: PartKey = fromBehind ? `torso-back-${this.team}` : `torso-${this.team}`;
    this.torsoImage.setTexture(key);
    this.j.t.bringToTop(fromBehind ? this.j.h : this.j.naU);
  }

  setPose(p: Pose, x: number, hipY: number, facing: 1 | -1): void {
    this.setView(p.back !== undefined);
    const head = headJoint(p);
    this.j.h.setPosition(head.x, head.y);
    this.root.setPosition(x + p.dx * facing, hipY + p.dy).setScale(facing * RIG.scale * figureWidth(p), RIG.scale);
    this.shadow.setPosition(x - 4 * facing, hipY + 116);
    for (const k of Object.keys(this.j) as Joint[]) this.j[k].setAngle(p[k]);
  }
}
