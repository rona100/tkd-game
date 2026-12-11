// Visual check: each stage 3 kick (↑+X front, ↑+C axe, ↑+V side) at its strike, against a still opponent.
// node scripts/check.mjs "http://localhost:5173/?ai=off" scripts/checks/new-kicks.mjs
const KICKS = [['KeyX', 'front'], ['KeyC', 'axe'], ['KeyV', 'sideKick']];
export default async (page, shot) => {
  await page.waitForTimeout(1200);
  await page.keyboard.press('Enter'); // Start
  await page.waitForFunction(() => window.__tkd?.match.phase === 'fight', null, { timeout: 8000 });
  // Walk in to a gap where all three reach.
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => window.__tkd.match.blue.x - window.__tkd.match.red.x <= 140, null, { timeout: 5000 });
  await page.keyboard.up('ArrowRight');
  for (const [key, id] of KICKS) {
    await page.waitForFunction(() => window.__tkd.match.red.action === 'idle' || window.__tkd.match.red.action === 'step', null, { timeout: 5000 });
    // Back to a gap of 140 (the last kick pushed blue away), so each kick lands.
    await page.evaluate(() => { const m = window.__tkd.match; m.red.x = m.blue.x - 140; });
    await page.waitForTimeout(300);
    await page.keyboard.down('ArrowUp');
    await page.keyboard.press(key);
    await page.waitForFunction((id) => window.__tkd.match.red.move === id, id, { timeout: 2000, polling: 'raf' });
    await page.keyboard.up('ArrowUp');
    await page.waitForFunction(() => { const r = window.__tkd.match.red; return r.action === 'attack' && r.frame >= r.windup; }, null, { timeout: 2000, polling: 'raf' });
    await shot(`kick-${id}`);
    console.log(`PASS: ${id} thrown with up + ${key}`);
    await page.waitForFunction(() => window.__tkd.match.red.action !== 'attack', null, { timeout: 4000 });
    await page.waitForTimeout(600);
  }
};
