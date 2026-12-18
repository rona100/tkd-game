import Phaser from 'phaser';
import { GAME_H, GAME_W, HIP_Y, WORLD_SCALE } from '../logic/constants';
import type { MatchEvent, MatchState } from '../logic/match';
import type { FighterState, Side } from '../logic/types';
import { BLOCK_TEXT, FAST_KICK_TEXT, KEY_HINT_TEXT, bannerFor, fastKickVisible, formatClock } from './hud';
import { BLUE, INK_HEX, RED, color, text } from './style';

const S = 2.4; // the mockup scoreboard is 140×34; drawn at this scale

const sideColor = (side: Side) => (side === 'red' ? RED : BLUE);

/** Scoreboard, banners, key-hint bar, "+N" and BLOCK pop-ups and FAST KICK! labels, drawn over the fight. */
export class Hud {
  private readonly scoreText: Record<Side, Phaser.GameObjects.Text>;
  private readonly roundText: Phaser.GameObjects.Text;
  private readonly clockText: Phaser.GameObjects.Text;
  private readonly dots: Phaser.GameObjects.Graphics;
  private readonly banner: Phaser.GameObjects.Text;
  private readonly hints: Phaser.GameObjects.Container;
  private readonly fastKick: Record<Side, Phaser.GameObjects.Text>;
  private m: MatchState | null = null;

  constructor(private readonly scene: Phaser.Scene) {
    const x0 = GAME_W / 2 - (140 * S) / 2;
    const y0 = 14;
    const g = scene.add.graphics();
    g.fillStyle(0x0b0b0b).fillRoundedRect(x0, y0, 140 * S, 34 * S, 5 * S);
    g.lineStyle(2 * S, color(INK_HEX)).strokeRoundedRect(x0, y0, 140 * S, 34 * S, 5 * S);
    g.fillStyle(color(RED)).fillRoundedRect(x0 + 3 * S, y0 + 3 * S, 42 * S, 28 * S, 3 * S);
    g.fillStyle(color(BLUE)).fillRoundedRect(x0 + 95 * S, y0 + 3 * S, 42 * S, 28 * S, 3 * S);
    const big = { fontStyle: 'bold', color: '#ffffff' };
    this.scoreText = {
      red: text(scene, x0 + 24 * S, y0 + 17 * S, '0', 19 * S, big),
      blue: text(scene, x0 + 116 * S, y0 + 17 * S, '0', 19 * S, big),
    };
    this.roundText = text(scene, x0 + 70 * S, y0 + 11 * S, '', 8 * S, { color: '#aaaaaa' });
    this.clockText = text(scene, x0 + 70 * S, y0 + 23 * S, '', 12 * S, { fontStyle: 'bold', color: '#ffd23f' });
    this.dots = scene.add.graphics();

    this.banner = text(scene, GAME_W / 2, 230, '', 76, {
      fontStyle: 'bold', color: INK_HEX, stroke: '#ffffff', strokeThickness: 10,
    });

    this.hints = keyHintBar(scene);

    const fastKick = () => text(scene, 0, 0, FAST_KICK_TEXT, 30, {
      fontStyle: 'bold', color: '#ffd23f', stroke: INK_HEX, strokeThickness: 6,
    }).setVisible(false);
    this.fastKick = { red: fastKick(), blue: fastKick() };
  }

  update(m: MatchState, hintsOn: boolean): void {
    this.m = m;
    this.scoreText.red.setText(String(m.score.red));
    this.scoreText.blue.setText(String(m.score.blue));
    this.roundText.setText(`ROUND ${m.round}`);
    this.clockText.setText(formatClock(m.clock));
    const b = bannerFor(m);
    this.banner.setText(b ?? '').setVisible(b !== null);
    this.hints.setVisible(hintsOn);
    for (const side of ['red', 'blue'] as const) {
      this.fastKick[side].setPosition(m[side].x * WORLD_SCALE, (HIP_Y - 138) * WORLD_SCALE).setVisible(fastKickVisible(m[side], m.phase));
    }

    const x0 = GAME_W / 2 - (140 * S) / 2;
    const cy = 14 + 46 * S;
    this.dots.clear();
    for (const [side, cx, c] of [['red', x0 + 12 * S, RED], ['blue', x0 + 116 * S, BLUE]] as const) {
      for (let i = 0; i < 2; i++) {
        this.dots.lineStyle(2 * S, color(c));
        if (i < m.roundsWon[side]) this.dots.fillStyle(color(c)).fillCircle(cx + i * 12 * S, cy, 4.5 * S);
        this.dots.strokeCircle(cx + i * 12 * S, cy, 4.5 * S);
      }
    }
  }

  /** "+N" in the scorer's color above the scorer's head; rises and fades. */
  popup(e: Extract<MatchEvent, { type: 'score' }>): void {
    if (this.m) scorePopup(this.scene, this.m, e);
  }

  /** BLOCK in the blocker's color, above their head and above where FAST KICK! shows; rises and fades. */
  blockPopup(side: Side): void {
    if (this.m) blockPopup(this.scene, this.m, side);
  }
}

/** Height of the key-hint bar along the bottom of the screen. */
const KEY_HINT_BAR_H = 8 + 22 * KEY_HINT_TEXT.split('\n').length;

/** The key-hint bar along the bottom of the screen. */
export function keyHintBar(scene: Phaser.Scene): Phaser.GameObjects.Container {
  const bar = scene.add.rectangle(0, 0, GAME_W, KEY_HINT_BAR_H, 0x1d2430, 0.85).setOrigin(0, 0);
  const hint = text(scene, GAME_W / 2, KEY_HINT_BAR_H / 2, KEY_HINT_TEXT, 18, { color: '#ffffff', align: 'center', lineSpacing: 2 });
  const container = scene.add.container(0, GAME_H - KEY_HINT_BAR_H, [bar, hint]);
  hint.updateDisplayOrigin(); // line up with the screen's pixels again, now that it is in the container
  return container;
}

/** "+N" in the scorer's color above the scorer's head; rises and fades. */
export function scorePopup(scene: Phaser.Scene, fighters: Record<Side, FighterState>, e: Extract<MatchEvent, { type: 'score' }>): void {
  rise(scene, e.side, fighters[e.side].x, HIP_Y - 150, `+${e.points}`, 48);
}

/** BLOCK in the blocker's color, above their head and above where FAST KICK! shows; rises and fades. */
export function blockPopup(scene: Phaser.Scene, fighters: Record<Side, FighterState>, side: Side): void {
  rise(scene, side, fighters[side].x, HIP_Y - 172, BLOCK_TEXT, 40);
}

/** Text in the side's color at world x and height y; rises 40 px and fades over 0.8 s. */
function rise(scene: Phaser.Scene, side: Side, worldX: number, worldY: number, label: string, size: number): void {
  const x = worldX * WORLD_SCALE;
  const y = worldY * WORLD_SCALE;
  const t = text(scene, x, y, label, size, {
    fontStyle: 'bold', color: sideColor(side), stroke: INK_HEX, strokeThickness: 6,
  });
  scene.tweens.add({ targets: t, y: y - 40, alpha: 0, duration: 800, ease: 'Quad.easeOut', onComplete: () => t.destroy() });
}
