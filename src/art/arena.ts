import Phaser from 'phaser';
import { INK } from './parts';

const hex = (c: string) => Phaser.Display.Color.HexStringToColor(c).color;

/** The backdrop and blue mat, in world units (800×450), styled like arena() in the mockup pictures. */
export function drawArena(scene: Phaser.Scene): Phaser.GameObjects.Graphics {
  const g = new Phaser.GameObjects.Graphics(scene);
  g.fillStyle(hex('#f2f4f7')).fillRect(0, 0, 800, 450);
  g.fillStyle(hex('#cfd6df')).fillRect(0, 354, 800, 18);
  const pt = (x: number, y: number) => new Phaser.Math.Vector2(x, y);
  const mat = [pt(0, 372), pt(800, 372), pt(800, 450), pt(0, 450)];
  g.fillStyle(hex('#2f6fb5')).fillPoints(mat, true);
  g.lineStyle(2, hex(INK)).strokePoints(mat, true);
  const inner = [pt(70, 380), pt(730, 380), pt(772, 446), pt(28, 446)];
  g.fillStyle(hex('#3d84d0')).fillPoints(inner, true);
  g.lineStyle(3, hex('#ffd23f')).strokePoints(inner, true);
  return g;
}
