// Visual check: holding → into the opponent clinches them; the referee's break shows "Break!".
// node scripts/check.mjs "http://localhost:5173/?ai=off" scripts/checks/break.mjs
export default async (page, shot) => {
  await page.waitForTimeout(1200);
  await page.keyboard.press('Enter'); // Start
  await page.waitForFunction(() => window.__tkd?.match.phase === 'fight', null, { timeout: 8000 });
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => window.__tkd.match.phase === 'break', null, { timeout: 10000 });
  await page.keyboard.up('ArrowRight');
  const m = await page.evaluate(() => { const m = window.__tkd.match; return { phase: m.phase, red: m.red.x, blue: m.blue.x }; });
  console.log('during break:', JSON.stringify(m));
  await page.waitForTimeout(150);
  await shot('break');
  await page.waitForFunction(() => window.__tkd.match.phase === 'fight', null, { timeout: 3000 });
  console.log('PASS: break shown, fight resumed');
};
