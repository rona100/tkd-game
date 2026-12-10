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

  // A ready fast kick, set by hand: the label must show above red.
  await page.waitForFunction(() => window.__tkd.match.phase === 'fight', null, { timeout: 10000 });
  await page.evaluate(() => (window.__tkd.match.red.counter = 39));
  await page.waitForTimeout(30);
  await shot('fast-kick');
  console.log('PASS: fast kick label shot taken');
};
