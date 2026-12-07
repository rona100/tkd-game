import Phaser from 'phaser';
import { GAME_H, GAME_W } from './logic/constants';

class PlaceholderScene extends Phaser.Scene {
  create() {
    this.add
      .text(GAME_W / 2, GAME_H / 2, 'TAEKWONDO', {
        fontFamily: 'Arial, Helvetica, sans-serif',
        fontSize: '64px',
        fontStyle: 'bold',
        color: '#151515',
      })
      .setOrigin(0.5);
  }
}

new Phaser.Game({
  type: Phaser.AUTO,
  backgroundColor: '#f2f4f7',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: GAME_W,
    height: GAME_H,
    parent: 'game',
  },
  scene: [PlaceholderScene],
});
