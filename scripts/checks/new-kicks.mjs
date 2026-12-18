// Visual check: each ↑ kick (↑+X back, ↑+C axe) at its strike, against a still opponent, and a round ending mid-turn.
// node scripts/check.mjs "http://localhost:5173/?ai=off" scripts/checks/new-kicks.mjs
const KICKS = [['KeyX', 'backKick'], ['KeyC', 'axe']];
export default async (page, shot) => {
  await page.waitForTimeout(1200);
  await page.keyboard.press('Enter'); // Start
  await page.waitForFunction(() => window.__tkd?.match.phase === 'fight', null, { timeout: 8000 });
  // Walk in to a gap where it reaches.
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

  // The clock runs out in the middle of the back kick's turn: the frozen fighter is drawn at full width.
  await page.keyboard.down('ArrowUp');
  await page.keyboard.press('KeyX');
  await page.waitForFunction(() => {
    const m = window.__tkd.match;
    if (m.phase === 'fight' && m.red.move === 'backKick' && m.red.frame >= 2) m.clock = 1;
    return m.phase === 'roundEnd';
  }, null, { timeout: 3000, polling: 'raf' });
  await page.keyboard.up('ArrowUp');
  await page.waitForTimeout(200);
  const { frame, width } = await page.evaluate(() => ({
    frame: window.__tkd.match.red.frame,
    width: Math.abs(window.__game.scene.getScene('Fight').stage.puppets.red.root.scaleX),
  }));
  await shot('kick-backKick-round-end');
  if (frame < 1 || frame > 8) throw new Error(`the round ended at step ${frame}, not in the turn`);
  if (Math.abs(width - 0.875) > 0.001) throw new Error(`the frozen fighter is ${width} wide, not 0.875`);
  console.log(`PASS: a round ending at step ${frame} of the turn leaves a full-width fighter`);
};
