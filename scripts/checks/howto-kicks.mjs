// Visual check: How to play shows all 10 controls on one screen, and the fight's hint bar shows the ↑ kicks on one line.
// node scripts/check.mjs "http://localhost:5173/?ai=off" scripts/checks/howto-kicks.mjs
export default async (page, shot) => {
  await page.waitForTimeout(1200);
  await page.evaluate(() => window.__game.scene.getScene('Title').scene.start('HowTo', { returnTo: 'Title' }));
  await page.waitForTimeout(600);
  await shot('howto');
  console.log('PASS: How to play shot taken');
  await page.evaluate(() => window.__game.scene.getScene('HowTo').scene.start('Fight'));
  await page.waitForFunction(() => window.__tkd?.match.phase === 'fight', null, { timeout: 8000 });
  await shot('hint-bar');
  console.log('PASS: hint bar shot taken');
};
