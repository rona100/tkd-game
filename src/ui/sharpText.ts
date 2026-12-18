import Phaser from 'phaser';
import { GAME_H, GAME_W } from '../logic/constants';
import { RENDER_SCALE, snapToPixel } from './renderScale';

/**
 * Text drawn pixel for pixel. Phaser cuts a text's bitmap to whole pixels but draws it at the uncut
 * size, and places it between screen pixels (always likely for centered text): both smear the letter
 * edges, which makes small text look blurred. This draws the bitmap at its own size and moves the
 * text less than a pixel, to where its bitmap lines up with the screen.
 *
 * It lines up where the text is when its words or origin are set. After adding it to a container,
 * call updateDisplayOrigin(). Text that moves is as smooth as before, not lined up.
 */
export class SharpText extends Phaser.GameObjects.Text {
  updateText(): this {
    super.updateText();
    const { width, height } = this.canvas;
    this.frame.source.updateSize(width, height);
    this.frame.setSize(width, height);
    this.width = width / this.style.resolution;
    this.height = height / this.style.resolution;
    return this.updateDisplayOrigin();
  }

  updateDisplayOrigin(): this {
    super.updateDisplayOrigin();
    const { tx, ty } = this.getWorldTransformMatrix();
    // Set directly: the displayOriginX setter would also change originX, and the shift would add up.
    const o = this as unknown as { _displayOriginX: number; _displayOriginY: number };
    o._displayOriginX = tx - snapToPixel(tx - o._displayOriginX, GAME_W, RENDER_SCALE);
    o._displayOriginY = ty - snapToPixel(ty - o._displayOriginY, GAME_H, RENDER_SCALE);
    return this;
  }
}
