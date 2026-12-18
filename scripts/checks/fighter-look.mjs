// Visual check of the fighter look: the title screen, every move at its strike, the hard-bent wind-up poses, both
// blocks, a step and the hit pose, plus the blue (mirrored) fighter throwing the back kick, hit and blocking.
// node scripts/check.mjs "http://localhost:5173/?ai=off" scripts/checks/fighter-look.mjs .playwright-mcp/look
// Add DPR=2 CHECK_TIMEOUT=200000 in front to check sharpness at a device pixel ratio of 2 (it runs slower).
const GAP = 140; // every move reaches at this gap

const MOVES = [
  ['punch', 'KeyZ', false],
  ['body', 'KeyX', false],
  ['head', 'KeyC', false],
  ['push', 'KeyV', false],
  ['axe', 'KeyC', true],
  ['backKick', 'KeyX', true],
];

const settle = async (page) => {
  await page.waitForFunction(() => {
    const { phase, red, blue } = window.__tkd.match;
    return phase === 'fight' && ['idle', 'step'].includes(red.action) && blue.action === 'idle' && blue.knockback === 0;
  }, null, { timeout: 8000 });
  // Back to the middle of the mat, so knockbacks never pin blue at the edge (a referee break).
  await page.evaluate((gap) => { const m = window.__tkd.match; m.blue.x = 500; m.red.x = 500 - gap; }, GAP);
  await page.waitForTimeout(250);
};

const resume = (page) => page.evaluate(() => window.__game.scene.resume('Fight'));

/** Throws a move, waits until red's frame reaches `at` (a fraction of its wind-up), and holds the fight there. */
const throwMove = async (page, key, up, frameAt) => {
  if (up) await page.keyboard.down('ArrowUp');
  await page.keyboard.press(key);
  await page.waitForFunction(() => window.__tkd.match.red.action === 'attack', null, { timeout: 2000, polling: 'raf' });
  if (up) await page.keyboard.up('ArrowUp');
  await page.waitForFunction(
    (at) => {
      const r = window.__tkd.match.red;
      const reached = r.action === 'attack' && r.frame >= Math.round(r.windup * at);
      if (reached) window.__game.scene.pause('Fight'); // hold the pose for the shot (short wind-ups pass in 0.2 s)
      return reached;
    },
    frameAt, { timeout: 2000, polling: 'raf' });
};

export default async (page, shot) => {
  await page.waitForTimeout(1200);
  await shot('title'); // both fighters on the title screen
  console.log('PASS: title');
  await page.keyboard.press('Enter'); // Start
  await page.waitForFunction(() => window.__tkd?.match.phase === 'fight', null, { timeout: 8000 });
  await page.waitForTimeout(600);
  await shot('idle');
  console.log('PASS: idle');

  for (const [id, key, up] of MOVES) {
    await settle(page);
    await throwMove(page, key, up, 1);
    const move = await page.evaluate(() => window.__tkd.match.red.move);
    if (move !== id) throw new Error(`expected ${id}, got ${move}`);
    await shot(`strike-${id}`);
    await resume(page);
    console.log(`PASS: strike-${id}`);
  }

  // Wind-ups: the chamber (0.6 of a kick's wind-up), the axe kick's raised leg (0.7), and the back
  // kick's narrowing front view (0.1), turned back (0.35) and raised knee (0.65).
  const WINDUPS = [
    ['windup-body-chamber', 'KeyX', false, 0.6], ['windup-axe-raise', 'KeyC', true, 0.7],
    ['windup-back-narrow', 'KeyX', true, 0.1], ['windup-back-turn', 'KeyX', true, 0.35], ['windup-back-tuck', 'KeyX', true, 0.65],
  ];
  for (const [name, key, up, at] of WINDUPS) {
    await settle(page);
    await throwMove(page, key, up, at);
    await shot(name);
    await resume(page);
    console.log(`PASS: ${name}`);
  }

  await settle(page);
  await page.keyboard.down('ArrowDown');
  await page.waitForFunction(() => window.__tkd.match.red.block === 'arm' && window.__tkd.match.red.frame >= 6, null, { timeout: 2000, polling: 'raf' });
  await shot('block-arm');
  await page.keyboard.up('ArrowDown');
  console.log('PASS: block-arm');

  await settle(page);
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.__tkd.match.red.block === 'leg' && window.__tkd.match.red.frame >= 6, null, { timeout: 2000, polling: 'raf' });
  await shot('block-leg');
  console.log('PASS: block-leg');

  await settle(page);
  await page.evaluate(() => { const m = window.__tkd.match; m.red.x = 500 - 260; });
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => { const r = window.__tkd.match.red; return r.action === 'step' && r.frame % 20 === 10; }, null, { timeout: 3000, polling: 'raf' });
  await shot('step');
  await page.keyboard.up('ArrowRight');
  console.log('PASS: step');

  // Blue (facing -1) throwing the back kick: a stand-in for the computer starts it.
  await settle(page);
  await page.evaluate(() => {
    window.__game.scene.getScene('Fight').ai = { next: () => ({ move: 'none', block: null, attack: 'backKick' }) };
  });
  await page.waitForFunction(() => {
    const b = window.__tkd.match.blue;
    const reached = b.move === 'backKick' && b.frame >= b.windup;
    if (reached) window.__game.scene.pause('Fight');
    return reached;
  }, null, { timeout: 3000, polling: 'raf' });
  await shot('strike-backKick-blue');
  await page.evaluate(() => { window.__game.scene.getScene('Fight').ai = null; });
  await resume(page);
  console.log('PASS: strike-backKick-blue');

  // Blue (facing -1) in the hit pose, set directly; a fresh hit holds the full hit pose for 12 steps.
  await settle(page);
  await page.evaluate(() => { const b = window.__tkd.match.blue; b.action = 'hit'; b.stun = 20; b.stunTotal = 20; b.frame = 0; });
  await shot('hit-blue');
  console.log('PASS: hit-blue');

  // Blue holding an arm block: a stand-in for the computer sends the block input each step.
  await settle(page);
  await page.evaluate(() => {
    window.__game.scene.getScene('Fight').ai = { next: () => ({ move: 'none', block: 'arm', attack: null }) };
  });
  await page.waitForFunction(() => window.__tkd.match.blue.block === 'arm' && window.__tkd.match.blue.frame >= 6, null, { timeout: 2000, polling: 'raf' });
  await shot('block-arm-blue');
  await page.evaluate(() => { window.__game.scene.getScene('Fight').ai = null; });
  console.log('PASS: block-arm-blue');
};
