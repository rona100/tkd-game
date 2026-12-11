import Phaser from 'phaser';
import { keys } from '../input/keys';
import type { PausedScene } from './PauseScene';

/**
 * Esc, leaving the window or hiding the tab open the pause menu over `scene`, while canPause() allows it.
 * onResume runs when the scene resumes (to drop presses made while paused).
 */
export function wirePause(scene: Phaser.Scene, from: PausedScene, canPause: () => boolean, onResume: () => void): void {
  // Set as soon as a pause is asked for. Phaser only queues launch() and pause() until the next
  // game step (and a hidden tab runs no steps), so isPaused() can't stop a second request.
  let asked = false;
  const pause = () => {
    if (!canPause() || asked) return;
    asked = true;
    scene.scene.launch('Pause', { from });
    scene.scene.pause();
  };

  keys().on(scene, 'Escape', pause);
  // Leaving the window or tab pauses, so nothing happens while the player is away.
  const onBlur = () => pause();
  const onHidden = () => { if (document.visibilityState === 'hidden') pause(); };
  window.addEventListener('blur', onBlur);
  document.addEventListener('visibilitychange', onHidden);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    window.removeEventListener('blur', onBlur);
    document.removeEventListener('visibilitychange', onHidden);
  });
  scene.events.on(Phaser.Scenes.Events.RESUME, () => {
    asked = false;
    onResume();
  });
}
