import Phaser from 'phaser';
import { GAME_H, GAME_W } from './logic/constants';
import { BootScene } from './scenes/BootScene';
import { FightScene } from './scenes/FightScene';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  backgroundColor: '#f2f4f7',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: GAME_W,
    height: GAME_H,
    parent: 'game',
  },
  // Multi-texture batching drew parts with the wrong texture (seen in Chromium WebGL with
  // Phaser 4.2.1); one texture per batch renders correctly and costs a few draw calls.
  render: { maxTextures: 1 },
  scene: [BootScene, FightScene],
});

if (import.meta.env.DEV) (window as unknown as { __game: Phaser.Game }).__game = game;
