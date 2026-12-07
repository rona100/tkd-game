import Phaser from 'phaser';
import { ALL_PART_KEYS, partSvg } from '../art/parts';

/** Rasterizes the code-drawn body parts into textures, then starts the game. */
export class BootScene extends Phaser.Scene {
  private urls: string[] = [];

  constructor() {
    super('Boot');
  }

  preload() {
    // Phaser's loader does not accept data: URIs; blob URLs work.
    for (const key of ALL_PART_KEYS) {
      const url = URL.createObjectURL(new Blob([partSvg(key)], { type: 'image/svg+xml' }));
      this.urls.push(url);
      this.load.svg(key, url);
    }
  }

  create() {
    for (const url of this.urls) URL.revokeObjectURL(url);
    this.registry.set({ level: 'medium', firstMatchDone: false, keyHints: 'auto' });
    this.scene.start('Title');
  }
}
