// Check: the practice screen. Every move is named as it starts, kicks land on the dummy, the axe kick
// gets past the arm block, the edge sends both back, and pausing works from Practice and after it.
// node scripts/check.mjs "http://localhost:5173/" scripts/checks/practice.mjs
const expect = (ok, msg) => { if (!ok) throw new Error(msg); console.log('PASS:', msg); };
const press = async (page, k, wait = 300) => { await page.keyboard.press(k); await page.waitForTimeout(wait); };
const scenes = (page) => page.evaluate(() => {
  const s = window.__game.scene;
  return {
    practice: s.isActive('Practice'), practicePaused: s.isPaused('Practice'), pause: s.isActive('Pause'),
    title: s.isActive('Title'), fight: s.isActive('Fight'), fightPaused: s.isPaused('Fight'),
    order: s.getScenes(false).map((x) => x.sys.settings.key),
  };
});
const shownName = (page) => page.evaluate(() => window.__game.scene.getScene('Practice').view.name.text);
const redScore = (page) => page.evaluate(() => window.__tkd.match.score.red);

/** Waits until red is free, puts red 120 units from the dummy, then throws `key` (with ↑ held if `up`). */
async function thrown(page, key, up = false) {
  await page.waitForFunction(() => ['idle', 'step'].includes(window.__tkd.match.red.action), null, { timeout: 5000 });
  await page.evaluate(() => { const m = window.__tkd.match; m.red.x = m.blue.x - 120; });
  await page.waitForTimeout(100);
  if (up) await page.keyboard.down('ArrowUp');
  await page.keyboard.press(key);
  // Hold ↑ until a game step has read it, as a player does.
  if (up) { await page.waitForTimeout(100); await page.keyboard.up('ArrowUp'); }
}

const MOVES = [
  ['KeyZ', false, 'Punch'], ['KeyX', false, 'Body kick'], ['KeyC', false, 'Head kick'], ['KeyV', false, 'Push kick'],
  ['KeyX', true, 'Back kick'], ['KeyC', true, 'Axe kick'], ['KeyV', true, 'Jumping side kick'],
];

export default async (page, shot) => {
  await page.waitForTimeout(1200);
  await press(page, 'ArrowDown');
  await press(page, 'ArrowDown');
  await press(page, 'Enter', 800); // Practice
  let s = await scenes(page);
  expect(s.practice && !s.title, 'the third title button opens Practice');
  expect(await page.evaluate(() => window.__tkd.practice.dummy) === 'standing', 'the dummy starts standing');
  await shot('practice-open');

  for (const [key, up, name] of MOVES) {
    await thrown(page, key, up);
    await page.waitForFunction((n) => window.__game.scene.getScene('Practice').view.name.text === n, name, { timeout: 2000, polling: 'raf' });
    expect(true, `${up ? '↑+' : ''}${key.slice(3)} shows "${name}"`);
    if (name === 'Body kick') {
      // Read just after the kick starts: the punch before it has landed by then, the kick not yet.
      const before = await redScore(page);
      await page.waitForFunction((b) => window.__tkd.match.score.red > b, before, { timeout: 2000, polling: 'raf' });
      await shot('practice-body-kick');
    }
  }

  await page.waitForFunction(() => window.__tkd.match.red.action === 'idle', null, { timeout: 5000 });
  await page.keyboard.down('ArrowDown');
  await page.waitForTimeout(150);
  expect(await shownName(page) === 'Arm block', '↓ shows "Arm block"');
  await page.keyboard.up('ArrowDown');
  await page.waitForTimeout(150);
  await press(page, 'Space', 150);
  expect(await shownName(page) === 'Leg block', 'Space shows "Leg block"');
  await page.waitForTimeout(500);

  await press(page, 'KeyD');
  expect(await page.evaluate(() => window.__tkd.practice.dummy) === 'arm', 'D: the dummy holds the arm block');
  let before = await redScore(page);
  await thrown(page, 'KeyC');
  await page.waitForFunction(() => window.__tkd.match.red.action === 'attack', null, { timeout: 2000, polling: 'raf' });
  await page.waitForFunction(() => window.__tkd.match.red.action !== 'attack', null, { timeout: 4000 });
  expect(await redScore(page) === before, 'the arm block stops the head kick');
  before = await redScore(page);
  await thrown(page, 'KeyC', true);
  await page.waitForFunction((b) => window.__tkd.match.score.red === b + 3, before, { timeout: 3000, polling: 'raf' });
  await shot('practice-axe-through-arm');
  expect(true, 'the axe kick scores 3 through the arm block');
  await press(page, 'KeyD');
  await press(page, 'KeyD');
  expect(await page.evaluate(() => window.__tkd.practice.dummy) === 'standing', 'D twice more: standing again');

  await page.waitForFunction(() => window.__tkd.match.red.action !== 'attack', null, { timeout: 4000 });
  await page.evaluate(() => { const m = window.__tkd.match; m.blue.x = 720; m.red.x = 400; });
  await page.waitForFunction(() => window.__tkd.match.blue.x === 500 && window.__tkd.match.red.x === 300, null, { timeout: 1500, polling: 'raf' });
  expect(true, 'the dummy at the edge sends both back to their start spots');

  await press(page, 'Escape');
  s = await scenes(page);
  expect(s.pause && s.practicePaused, 'Esc opens the pause menu over Practice');
  await press(page, 'KeyX', 100);
  await press(page, 'Enter', 200); // Resume
  s = await scenes(page);
  expect(s.practice && !s.pause, 'Resume returns to Practice');
  expect(await page.evaluate(() => window.__tkd.match.red.action) !== 'attack', 'a key pressed while paused does nothing after Resume');

  await press(page, 'Escape');
  await press(page, 'ArrowDown');
  await press(page, 'Enter', 500); // Controls
  s = await scenes(page);
  expect(s.order.indexOf('HowTo') > s.order.indexOf('Practice'), 'Controls shows How to play above Practice');
  await press(page, 'Escape', 400); // Back
  await press(page, 'ArrowUp');
  await press(page, 'Enter', 300); // Resume
  s = await scenes(page);
  expect(s.practice && !s.pause, 'Back, then Resume returns to Practice');

  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await page.waitForTimeout(300);
  s = await scenes(page);
  expect(s.pause && s.practicePaused, 'leaving the window pauses Practice');
  await press(page, 'Enter'); // Resume

  await press(page, 'Escape');
  for (let i = 0; i < 3; i++) await press(page, 'ArrowDown', 150);
  await press(page, 'Enter', 600); // Quit to title
  s = await scenes(page);
  expect(s.title && !s.practice && !s.pause, 'Quit to title leaves Practice');
  await press(page, 'Enter'); // Start
  await page.waitForFunction(() => window.__tkd?.match.phase === 'fight', null, { timeout: 8000 });
  await press(page, 'Escape');
  await press(page, 'Enter'); // Resume
  s = await scenes(page);
  expect(s.fight && !s.fightPaused && !s.pause && !s.practice, 'after Practice, a fight pauses and resumes itself');
};
