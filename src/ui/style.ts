import Phaser from 'phaser';
import { GAME_H, GAME_W } from '../logic/constants';
import { RENDER_SCALE } from './renderScale';
import { SharpText } from './sharpText';

export const FONT = 'Arial, Helvetica, sans-serif';
/** Base text style: rasterized at the render scale so text stays sharp. */
const TEXT_BASE = { fontFamily: FONT, resolution: RENDER_SCALE };
export const INK_HEX = '#151515';
export const RED = '#e8322f';
export const BLUE = '#2f62d9';
export const color = (c: string) => Phaser.Display.Color.HexStringToColor(c).color;

/** Text centered on x, y, kept sharp (see SharpText). Make all text with this. */
export const text = (
  scene: Phaser.Scene,
  x: number,
  y: number,
  s: string,
  size: number,
  style: Phaser.Types.GameObjects.Text.TextStyle = {},
) => scene.add.existing(new SharpText(scene, x, y, s, { ...TEXT_BASE, fontSize: `${size}px`, color: INK_HEX, ...style })).setOrigin(0.5);

/**
 * Show the 1280x720 layout on a canvas RENDER_SCALE times larger, so it is drawn at the
 * screen's real pixels instead of being stretched by the browser. Call first in create().
 */
export const fitView = (scene: Phaser.Scene) =>
  scene.cameras.main.setZoom(RENDER_SCALE).centerOn(GAME_W / 2, GAME_H / 2);
