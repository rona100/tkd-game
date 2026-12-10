// Visual check: a block that stops an attack shows a grey spark and BLOCK; a ready fast kick shows FAST KICK!.
// node scripts/check.mjs "http://localhost:5173/?level=hard&seed=1" scripts/checks/block-feedback.mjs
export default async (page, shot) => {
  await page.waitForTimeout(1200);
  await page.keyboard.press('Enter'); // Start
  await page.waitForFunction(() => window.__tkd?.match.phase === 'fight', null, { timeout: 8000 });

  // Hold the arm block (it covers body and head) and wait for the computer's attack to meet it.
  await page.keyboard.down('ArrowDown');
  await page.waitForFunction(() => {
    const m = window.__tkd.match;
    return m.phase === 'fight' && m.blue.action === 'attack' && m.blue.hasHit && m.red.action === 'block';
  }, null, { timeout: 30000, polling: 'raf' });
  await page.waitForTimeout(60);
  await shot('arm-block');
  const armCounter = await page.evaluate(() => window.__tkd.match.red.counter);
  if (armCounter !== 0) throw new Error(`arm block earned a fast kick (counter ${armCounter})`);
  console.log('PASS: arm block stopped an attack, no fast kick earned');
  await page.keyboard.up('ArrowDown');

  // A ready fast kick, set by hand, with the computer standing still so nothing clears it.
  await page.goto(new URL('?ai=off', page.url()).href);
  await page.waitForTimeout(1200);
  await page.keyboard.press('Enter'); // Start
  await page.waitForFunction(() => window.__tkd?.match.phase === 'fight', null, { timeout: 8000 });
  const labelShown = () => page.evaluate(() => window.__game.scene.getScene('Fight').hud.fastKick.red.visible);
  if (await labelShown()) throw new Error('FAST KICK! shows before any block');
  await page.evaluate(() => (window.__tkd.match.red.counter = 39));
  await page.waitForFunction(() => window.__game.scene.getScene('Fight').hud.fastKick.red.visible, null, { timeout: 500, polling: 'raf' });
  await shot('fast-kick');
  console.log('PASS: FAST KICK! shows above red while the fast kick is ready');
  await page.waitForFunction(() => window.__tkd.match.red.counter === 0, null, { timeout: 2000 });
  await page.waitForTimeout(50);
  if (await labelShown()) throw new Error('FAST KICK! still shows after the window ended');
  console.log('PASS: FAST KICK! goes away when the window ends');
};
