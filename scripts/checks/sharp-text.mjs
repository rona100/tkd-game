// Check: text is drawn on whole screen pixels at its bitmap's own size, so it isn't blurred, on every screen with text.
// node scripts/check.mjs "http://localhost:5173/?ai=off" scripts/checks/sharp-text.mjs .playwright-mcp 1920x945
// Try several window sizes, and DPR=1.5 in front.
const offGrid = (page, key) => page.evaluate((key) => {
  const s = window.__game.scene.getScene(key);
  const cam = s.cameras.main;
  const off = (v) => Math.abs(v - Math.round(v)) > 0.02;
  const bad = [];
  let count = 0;
  const walk = (o) => {
    if (o.list) o.list.forEach(walk);
    if (o.type !== 'Text' || !o.visible || !o.text) return;
    count++;
    const m = o.getWorldTransformMatrix();
    const left = (m.tx - o.displayOriginX - 640) * cam.zoom + cam.width / 2;
    const top = (m.ty - o.displayOriginY - 360) * cam.zoom + cam.height / 2;
    const w = o.frame.realWidth;
    const h = o.frame.realHeight;
    if (off(left) || off(top) || w !== o.canvas.width || h !== o.canvas.height) {
      bad.push(`"${o.text.slice(0, 24)}" at ${left.toFixed(2)},${top.toFixed(2)}, drawn ${w.toFixed(2)}x${h.toFixed(2)} from ${o.canvas.width}x${o.canvas.height}`);
    }
  };
  s.children.list.forEach(walk);
  return { bad, count };
}, key);

export default async (page, shot) => {
  const failed = [];
  const check = async (key) => {
    await page.waitForFunction((k) => window.__game?.scene.isActive(k), key, { timeout: 15000 });
    await page.waitForTimeout(300);
    const { bad, count } = await offGrid(page, key);
    if (count === 0) failed.push(`${key}: no text found`);
    failed.push(...bad.map((b) => `${key}: ${b}`));
    console.log(`${bad.length || !count ? 'FAIL' : 'PASS'}: ${key}, ${count - bad.length} of ${count} texts on whole pixels`);
  };
  const go = (from, to, data) => page.evaluate(([f, t, d]) => window.__game.scene.getScene(f).scene.start(t, d), [from, to, data]);
  await check('Title');
  await go('Title', 'HowTo', { returnTo: 'Title' });
  await check('HowTo');
  await go('HowTo', 'Practice');
  await check('Practice');
  await shot('sharp-practice');
  await page.keyboard.press('KeyD'); // a new dummy line: the text changes size
  await page.waitForTimeout(100);
  await check('Practice');
  await go('Practice', 'Fight');
  await check('Fight');
  await page.keyboard.press('Escape');
  await check('Pause');
  if (failed.length) throw new Error(`blurred text:\n${failed.join('\n')}`);
};
