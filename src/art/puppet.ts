import Phaser from 'phaser';
import type { Side } from '../logic/types';
import { PART_BOXES, TEX_SCALE, shapeOf, type PartKey } from './parts';
import type { Pose } from './poses';
import { RIG, mirror, shadowScale } from './rig';
import { viewOf } from './view';

type Joint = 'fT' | 'fS' | 'fF' | 'nT' | 'nS' | 'nF' | 't' | 'h' | 'faU' | 'faF' | 'naU' | 'naF';

/** A code-drawn fighter: part images in nested containers, one per joint, posed by angles. */
export class Puppet {
  readonly root: Phaser.GameObjects.Container;
  /** Ground shadow; add it to a layer under both fighters. */
  readonly shadow: Phaser.GameObjects.Ellipse;
  private readonly j = {} as Record<Joint, Phaser.GameObjects.Container>;
  /** Each joint's own drawing. */
  private readonly images = {} as Record<Joint, Phaser.GameObjects.Image>;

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
    this.images[name] = img;
    return c;
  }

  /** Shows a drawing at a joint, at a fraction of its size across or along the limb. */
  private show(joint: Joint, key: PartKey, width = 1, length = 1): void {
    const img = this.images[joint];
    if (img.texture.key !== key) img.setTexture(key);
    img.setScale(width / TEX_SCALE, length / TEX_SCALE);
  }

  /** Everything that depends on which side of the body we see. Set on every call, so nothing carries over from the last pose. */
  private setView(p: Pose): void {
    const v = viewOf(p);
    const team = this.team;
    this.show('t', v.torso === 'front' ? `torso-${team}` : `torso-${v.torso}-${team}`, v.torsoWidth);
    this.show('h', v.head === 'side' ? `head-${team}` : `head-${v.head}-${team}`, v.headWidth);
    for (const [side, cloth, sign] of [['f', 'far', -1], ['n', 'near', 1]] as const) {
      // Swapped, the far leg and arm are on our side: the legs trade tones, and both arms are in the light.
      const legTone = v.swapped ? (cloth === 'far' ? 'near' : 'far') : cloth;
      const armTone = v.swapped ? 'near' : cloth;
      this.show(`${side}T`, `thigh-${legTone}`, 1, v.thigh[cloth]);
      this.j[`${side}S`].y = RIG.thigh * v.thigh[cloth];
      this.show(`${side}S`, `shin-${legTone}`);
      this.show(`${side}F`, v.foot === 'heel' ? `foot-heel-${legTone}` : `foot-${legTone}`, v.footWidth);
      this.j[`${side}T`].x = sign * v.hip;
      this.j[`${side}aU`].setPosition(v.shoulder[cloth], RIG.shoulder.y + v.shoulderDrop);
      this.show(`${side}aU`, `upper-${armTone}`, 1, v.upper);
      this.j[`${side}aF`].y = RIG.upperArm * v.upper;
      this.show(`${side}aF`, `fore-${armTone}-${team}`, 1, v.fore);
    }
    for (const part of v.swapped ? [this.j.nT, this.j.fT, this.j.t] : [this.j.fT, this.j.nT, this.j.t]) this.root.bringToTop(part);
    const head = p.head ?? RIG.head;
    this.j.h.setPosition(head.x, head.y);
    const { faU, naU, h } = this.j;
    const torso = this.images.t;
    const order = { around: [faU, torso, h, naU], behind: [faU, naU, torso, h], back: [faU, torso, naU, h], front: [torso, h, faU, naU] }[v.arms];
    for (const part of order) this.j.t.bringToTop(part);
  }

  setPose(p: Pose, x: number, hipY: number, facing: 1 | -1): void {
    this.setView(p);
    this.root.setPosition(x + p.dx * facing, hipY + p.dy).setScale(facing * mirror(p) * RIG.scale, RIG.scale);
    this.shadow.setPosition(x - 4 * facing, hipY + 116).setScale(shadowScale(p));
    for (const k of Object.keys(this.j) as Joint[]) this.j[k].setAngle(p[k]);
  }
}
