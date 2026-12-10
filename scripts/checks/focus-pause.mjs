// Check: leaving the window or hiding the tab during a fight opens the pause menu, once.
// node scripts/check.mjs "http://localhost:5173/?ai=off" scripts/checks/focus-pause.mjs
const state = (page) => page.evaluate(() => {
  const s = window.__game.scene;
  return {
    fightPaused: s.isPaused('Fight'),
    pauseOpen: s.isActive('Pause'),
    pauseScenes: s.getScenes(true).filter((x) => x.sys.settings.key === 'Pause').length,
    phase: window.__tkd.match.phase,
  };
});
const expect = (ok, msg) => { if (!ok) throw new Error(msg); console.log('PASS:', msg); };

export default async (page, shot) => {
  const warnings = [];
  page.on('console', (m) => { if (m.type() === 'warning' || m.type() === 'error') warnings.push(m.text()); });
  await page.waitForTimeout(1200);
  await page.keyboard.press('Enter'); // Start
  await page.waitForFunction(() => window.__tkd?.match.phase === 'fight', null, { timeout: 8000 });

  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await page.waitForTimeout(200);
  let s = await state(page);
  expect(s.fightPaused && s.pauseOpen, 'leaving the window opens the pause menu');
  await shot('paused-on-blur');

  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await page.waitForTimeout(200);
  s = await state(page);
  expect(s.fightPaused && s.pauseScenes === 1, 'leaving again keeps one pause menu');

  await page.keyboard.press('Enter'); // Resume is focused
  await page.waitForTimeout(300);
  s = await state(page);
  expect(!s.fightPaused && !s.pauseOpen && s.phase === 'fight', 'Resume returns to the fight');

  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForTimeout(200);
  s = await state(page);
  expect(s.fightPaused && s.pauseOpen, 'hiding the tab opens the pause menu');

  // A real tab switch fires visibilitychange and blur together, before any game step.
  await page.keyboard.press('Enter'); // Resume
  await page.waitForTimeout(300);
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
  });
  s = await state(page);
  expect(!s.fightPaused && s.phase === 'fight', 'Resume returns to the fight again');
  const creates = await page.evaluate(() => {
    let n = 0;
    window.__game.scene.getScene('Pause').events.on('create', () => n++);
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event('blur'));
    return new Promise((r) => setTimeout(() => r(n), 300));
  });
  s = await state(page);
  expect(s.fightPaused && s.pauseScenes === 1, 'a tab switch opens one pause menu');
  expect(creates === 1, `the pause menu is built once on a tab switch (built ${creates} times)`);
  expect(warnings.length === 0, `no Phaser warnings (${warnings.join(' | ')})`);
};
