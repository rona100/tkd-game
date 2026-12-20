import Phaser from 'phaser';
import { HIP_Y } from '../logic/constants';
import { MOVES, phaseOf, takeoff } from '../logic/moves';
import type { FighterState } from '../logic/types';
import { INK } from './parts';
import { MOVE_POSES, type Pose } from './poses';

const hex = (c: string) => Phaser.Display.Color.HexStringToColor(c).color;
const STAR = [0, -22, 5, -8, 20, -10, 10, 1, 18, 15, 2, 9, -8, 20, -6, 5, -21, -2, -6, -7];

/** The mockup's impact star at a world point (y relative to the hip); grows and fades over 0.25 s. Yellow for a score, grey for a block. */
export function impactStar(scene: Phaser.Scene, parent: Phaser.GameObjects.Container, x: number, y: number, fill = '#ffe066'): void {
  const g = new Phaser.GameObjects.Graphics(scene);
  const pts = [];
  for (let i = 0; i < STAR.length; i += 2) pts.push(new Phaser.Math.Vector2(STAR[i], STAR[i + 1]));
  g.fillStyle(hex(fill)).fillPoints(pts, true);
  g.lineStyle(2.4, hex(INK)).strokePoints(pts, true);
  g.setPosition(x, HIP_Y + y);
  parent.add(g);
  scene.tweens.add({ targets: g, scale: 1.6, alpha: 0, duration: 250, ease: 'Quad.easeOut', onComplete: () => g.destroy() });
}

const FADE_FRAMES = 6;

/** Lines trailing a leaping body, from the hip: start x and y, length, width and color. */
const BEHIND: [number, number, number, number, string][] = [[-58, -62, 56, 4, '#8b95a3'], [-42, -28, 74, 3, INK], [-34, 22, 62, 5, '#8b95a3']];

/** How strongly a leap's lines show: they come up just after take-off and fade just after the strike. */
const behindAlpha = (f: FighterState, active: number): number =>
  Math.max(0, Math.min(1, (f.frame - takeoff(f.windup) - 3) / 5, (f.windup + active + 4 - f.frame) / 4));

/**
 * Speed lines for the kicking foot. Sweeping: ink strokes up to the foot, the mockup's body-kick
 * curves with their ends moved to the move's strike point. Straight: one line above and one below the leg.
 * Behind: three lines trailing a body that leaps.
 */
export class SpeedLines {
  readonly gfx: Phaser.GameObjects.Graphics;
  private drawnFor: string | null = null;

  constructor(scene: Phaser.Scene) {
    this.gfx = new Phaser.GameObjects.Graphics(scene).setAlpha(0);
  }

  update(f: FighterState, pose: Pose): void {
    const phase = phaseOf(f);
    const style = f.move && MOVE_POSES[f.move].speedLines;
    if (f.move && style === 'behind' && phase !== null) {
      if (this.drawnFor !== f.move) this.drawBehind();
      this.drawnFor = f.move;
      this.gfx.setAlpha(behindAlpha(f, MOVES[f.move].active));
      this.gfx.setPosition(f.x + pose.dx * f.facing, HIP_Y + pose.dy).setScale(f.facing, 1);
      return;
    }
    if (!f.move || !style || phase === 'windup' || phase === null) {
      this.gfx.setAlpha(0);
      return;
    }
    const m = MOVES[f.move];
    const sinceActiveEnd = f.frame - (f.windup + m.active);
    this.gfx.setAlpha(phase === 'active' ? 1 : Math.max(0, 1 - sinceActiveEnd / FADE_FRAMES));
    this.gfx.setPosition(f.x, HIP_Y).setScale(f.facing, 1);
    if (this.drawnFor !== f.move) {
      if (style === 'straight') this.drawStraight(m.reach, m.strikeY);
      else this.drawSweep(m.reach, m.strikeY);
    }
    this.drawnFor = f.move;
  }

  private drawStraight(reach: number, strikeY: number): void {
    this.gfx.clear().lineStyle(3, hex('#8b95a3'))
      .lineBetween(reach - 100, strikeY - 20, reach - 34, strikeY - 17)
      .lineBetween(reach - 100, strikeY + 46, reach - 36, strikeY + 43);
  }

  private drawBehind(): void {
    this.gfx.clear();
    for (const [x, y, length, width, c] of BEHIND) this.gfx.lineStyle(width, hex(c)).lineBetween(x, y, x - length, y);
  }

  private drawSweep(reach: number, strikeY: number): void {
    const v = (x: number, y: number) => new Phaser.Math.Vector2(x, y);
    const g = this.gfx.clear();
    const lines: [number, string, [number, number], [number, number], [number, number]][] = [
      [5, '#8b95a3', [50, 78], [128, 76], [12, 33]],
      [3, INK, [26, 64], [116, 62], [-4, 1]],
      [2, INK, [40, 72], [122, 68], [6, 17]],
      [1.6, INK, [18, 52], [106, 46], [-16, -5]],
    ];
    for (const [w, color, start, ctrl, endOff] of lines) {
      g.lineStyle(w, hex(color));
      const end = v(reach + endOff[0], strikeY + endOff[1]);
      new Phaser.Curves.QuadraticBezier(v(...start), v(ctrl[0] - 150 + reach, ctrl[1]), end).draw(g, 24);
    }
  }
}
