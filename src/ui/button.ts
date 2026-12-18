import Phaser from 'phaser';
import { keys } from '../input/keys';
import { INK_HEX, color, text } from './style';

export interface Button {
  container: Phaser.GameObjects.Container;
  setFocused(focused: boolean): void;
  setLabel(label: string): void;
  activate(): void;
}

/** A rounded ink-outlined button. Click it, or focus it with ↑/↓ (see keyboardMenu) and press Enter. */
export function makeButton(scene: Phaser.Scene, x: number, y: number, label: string, onClick: () => void, width = 300): Button {
  const h = 56;
  const bg = scene.add.graphics();
  const txt = text(scene, 0, 0, label, 26, { fontStyle: 'bold' });
  const container = scene.add.container(x, y, [bg, txt]).setSize(width, h);
  txt.updateDisplayOrigin(); // line up with the screen's pixels again, now that it is in the container
  const draw = (focused: boolean) => {
    bg.clear();
    bg.fillStyle(color(focused ? '#ffd23f' : '#ffffff')).fillRoundedRect(-width / 2, -h / 2, width, h, 10);
    bg.lineStyle(3, color(INK_HEX)).strokeRoundedRect(-width / 2, -h / 2, width, h, 10);
  };
  draw(false);
  container.setInteractive({ useHandCursor: true });
  container.on('pointerdown', onClick);
  return { container, setFocused: draw, setLabel: (s) => txt.setText(s), activate: onClick };
}

/** ↑/↓ move the focus between buttons, Enter or Space presses the focused one (not before readyAfterMs). Mouse hover moves the focus too. */
export function keyboardMenu(scene: Phaser.Scene, buttons: Button[], start = 0, readyAfterMs = 0): void {
  let focus = start;
  const madeAt = performance.now();
  const press = () => {
    if (performance.now() - madeAt >= readyAfterMs) buttons[focus].activate();
  };
  const show = () => buttons.forEach((b, i) => b.setFocused(i === focus));
  buttons.forEach((b, i) => b.container.on('pointerover', () => { focus = i; show(); }));
  const k = keys();
  k.on(scene, 'ArrowUp', () => { focus = (focus + buttons.length - 1) % buttons.length; show(); });
  k.on(scene, 'ArrowDown', () => { focus = (focus + 1) % buttons.length; show(); });
  k.on(scene, 'Enter', press);
  k.on(scene, 'Space', press);
  show();
}
