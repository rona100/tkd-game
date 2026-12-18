// Visual check: the back kick's turn, step by step, for red and for blue, and the fast kick, thrown from
// the raised knee (its foot lands first) and from guard.
// The fight is paused and each step is set directly, so it doesn't depend on timing.
// node scripts/check.mjs "http://localhost:5173/?ai=off" scripts/checks/back-kick-turn.mjs .playwright-mcp/turn-game
const SHOTS = [
  ...[0, 3, 5, 7, 9, 12, 17, 24, 38, 46, 54, 60].map((frame) => ['turn', 24, frame]),
  ...[0, 1, 2, 3, 4, 6, 9, 12].map((frame) => ['fast', 12, frame]),
  ...[0, 1, 2, 3, 6, 12].map((frame) => ['fastguard', 12, frame]),
];
const two = (n) => String(n).padStart(2, '0');

export default async (page, shot) => {
  await page.waitForFunction(() => window.__game?.scene.isActive('Title'), null, { timeout: 15000 });
  await page.evaluate(() => window.__game.scene.getScene('Title').scene.start('Fight'));
  await page.waitForFunction(() => window.__tkd?.match.phase === 'fight', null, { timeout: 15000 });
  await page.evaluate(() => window.__game.scene.pause('Fight'));
  for (const side of ['red', 'blue']) {
    for (const [name, windup, frame] of SHOTS) {
      await page.evaluate(([name, side, windup, frame]) => {
        const m = window.__tkd.match;
        m.red.x = 330; m.blue.x = 470;
        // The pose before the kick: the knee up, or guard.
        const { stage } = window.__game.scene.getScene('Fight');
        if (name === 'fast') Object.assign(m[side], { action: 'block', block: 'leg', frame: 12 });
        stage.draw(m, 0);
        Object.assign(m[side], { block: null, action: 'attack', move: 'backKick', windup, recovery: 38, frame, hasHit: true });
        stage.draw(m, 0);
        Object.assign(m[side], { action: 'idle', move: null, frame: 0 });
      }, [name, side, windup, frame]);
      // Two frames later the canvas shows it.
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
      await shot(`${name}-${side}-${two(frame)}`);
    }
    console.log(`PASS: ${side}, ${SHOTS.length} steps`);
  }
};
