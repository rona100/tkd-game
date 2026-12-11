import Phaser from 'phaser';
import { GAME_H, GAME_W } from './logic/constants';
import { BootScene } from './scenes/BootScene';
import { FightScene } from './scenes/FightScene';
import { HowToScene } from './scenes/HowToScene';
import { PauseScene } from './scenes/PauseScene';
import { PracticeScene } from './scenes/PracticeScene';
import { ResultScene } from './scenes/ResultScene';
import { TitleScene } from './scenes/TitleScene';
import { RENDER_SCALE } from './ui/renderScale';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  backgroundColor: '#f2f4f7',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    // A canvas at the screen's real pixel size; each scene's camera zooms the 1280x720 layout
    // to fill it (fitView in ui/style.ts). A 1280x720 canvas stretched by the browser looks blurry.
    width: Math.round(GAME_W * RENDER_SCALE),
    height: Math.round(GAME_H * RENDER_SCALE),
    parent: 'game',
  },
  // Multi-texture batching drew parts with the wrong texture (seen in Chromium WebGL with
  // Phaser 4.2.1); one texture per batch renders correctly and costs a few draw calls.
  render: { maxTextures: 1 },
  // Raw frame deltas: FixedStep does its own catch-up limiting. Phaser's smoothing caps
  // deltas at 16.7 ms when the page is unfocused or early on, which slows the fight down.
  fps: { smoothStep: false },
  // Keyboard comes from src/input/keys.ts (see there why), not Phaser's keyboard plugin.
  input: { keyboard: false },
  // Scenes draw in list order: the pause menu comes after the screens it covers (How to play is brought to the top when opened from it).
  scene: [BootScene, TitleScene, HowToScene, FightScene, PracticeScene, PauseScene, ResultScene],
});

if (import.meta.env.DEV) (window as unknown as { __game: Phaser.Game }).__game = game;
