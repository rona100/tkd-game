// Regression check: Pause → Controls must show How to play on top of the paused fight.
// node scripts/check.mjs "http://localhost:5173/?ai=off" scripts/checks/pause-controls.mjs
const press = async (page, k, wait = 300) => { await page.keyboard.press(k); await page.waitForTimeout(wait); };
export default async (page, shot) => {
  await page.waitForTimeout(1200);
  await press(page, 'Enter', 800); // Start
  await press(page, 'Escape', 400);
  await press(page, 'ArrowDown');
  await press(page, 'Enter', 500); // Controls
  const order = await page.evaluate(() => window.__game.scene.getScenes(false).map((s) => s.sys.settings.key));
  const visibleTop = await page.evaluate(() => window.__game.scene.getScenes(true).map((s) => s.sys.settings.key).pop());
  await shot('pause-controls');
  console.log('scene order:', order.join(','), '| top running:', visibleTop);
  if (order.indexOf('HowTo') < order.indexOf('Fight')) throw new Error('How to play is drawn under the fight');
  console.log('PASS: How to play is on top');
};
