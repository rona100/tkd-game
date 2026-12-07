import Phaser from 'phaser';

export const FONT = 'Arial, Helvetica, sans-serif';
export const INK_HEX = '#151515';
export const RED = '#e8322f';
export const BLUE = '#2f62d9';
export const color = (c: string) => Phaser.Display.Color.HexStringToColor(c).color;

export const text = (
  scene: Phaser.Scene,
  x: number,
  y: number,
  s: string,
  size: number,
  style: Phaser.Types.GameObjects.Text.TextStyle = {},
) => scene.add.text(x, y, s, { fontFamily: FONT, fontSize: `${size}px`, color: INK_HEX, ...style }).setOrigin(0.5);
