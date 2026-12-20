import Phaser from 'phaser';
import { POSES } from '../art/poses';
import { Puppet } from '../art/puppet';
import { shadowScale } from '../art/rig';
import { keys } from '../input/keys';
import { GAME_H, GAME_W } from '../logic/constants';
import { keyboardMenu, makeButton } from '../ui/button';
import { HOWTO_CONTROLS, HOWTO_SCORING, HOWTO_TIPS } from '../ui/copy';
import { INK_HEX, color, text, fitView } from '../ui/style';

/** Two rows of PER_ROW cards. */
const PER_ROW = 6;
const CELL_W = 196;
const CELL_H = 192;
/** Left edge of the tips, left of the move cards: the longest tip (about 910 px) must end before the Back button (x ≈ 1030). */
const TIPS_X = 60;
const PUPPET_SCALE = 0.5;

/** Everything a new player needs on one screen. Data: { returnTo: 'Title' | 'Pause' }. */
export class HowToScene extends Phaser.Scene {
  constructor() {
    super('HowTo');
  }

  create(data: { returnTo?: 'Title' | 'Pause' }) {
    fitView(this);
    this.add.rectangle(0, 0, GAME_W, GAME_H, color('#f2f4f7')).setOrigin(0, 0);
    text(this, GAME_W / 2, 48, 'How to play', 52, { fontStyle: 'bold' });

    // Controls: two rows of PER_ROW cells.
    HOWTO_CONTROLS.forEach((c, i) => {
      const row = Math.floor(i / PER_ROW);
      const col = i % PER_ROW;
      const cx = GAME_W / 2 + (col - (PER_ROW - 1) / 2) * (CELL_W + 12);
      const top = 82 + row * (CELL_H + 10);
      const g = this.add.graphics();
      g.fillStyle(0xffffff).fillRoundedRect(cx - CELL_W / 2, top, CELL_W, CELL_H, 10);
      g.lineStyle(2, color('#5b6573')).strokeRoundedRect(cx - CELL_W / 2, top, CELL_W, CELL_H, 10);
      if (c.pose) {
        const holder = this.add.container(cx - 30, top).setScale(PUPPET_SCALE);
        const p = new Puppet(this, 'red');
        const pose = POSES[c.pose];
        p.setPose(pose, 0, shadowScale(pose) < 1 ? 163 : 135, 1); // a jump starts lower, to fit in its card
        holder.add([p.shadow, p.root]);
      }
      // Key badge and move name along the bottom of the cell.
      const bw = Math.max(40, c.keys.length * 12 + 14);
      g.fillStyle(color(INK_HEX)).fillRoundedRect(cx - CELL_W / 2 + 8, top + CELL_H - 42, bw, 32, 6);
      text(this, cx - CELL_W / 2 + 8 + bw / 2, top + CELL_H - 26, c.keys, 18, { fontStyle: 'bold', color: '#ffffff' });
      text(this, cx - CELL_W / 2 + 14 + bw, top + CELL_H - 26, c.move, 18, { fontStyle: 'bold', lineSpacing: -3, wordWrap: { width: CELL_W - 18 - bw } }).setOrigin(0, 0.5);
      if (!c.pose) text(this, cx, top + 70, 'Pause the fight', 22, { color: '#4a5361' });
    });

    text(this, GAME_W / 2, 518, HOWTO_SCORING, 22, { fontStyle: 'bold', align: 'center', wordWrap: { width: 1160 } });
    // The tips sit left of centre so the longest one stays clear of the Back button.
    HOWTO_TIPS.forEach((tip, i) => text(this, TIPS_X, 582 + i * 28, `•  ${tip}`, 21, { color: '#4a5361' }).setOrigin(0, 0.5));

    const back = () => {
      if (data.returnTo === 'Pause') {
        this.scene.stop();
        this.scene.wake('Pause');
      } else {
        this.scene.start('Title');
      }
    };
    keyboardMenu(this, [makeButton(this, GAME_W - 150, GAME_H - 45, 'Back', back, 200)]);
    keys().on(this, 'Escape', back);
  }
}
