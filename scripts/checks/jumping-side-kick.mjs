// Visual check: the jumping side kick step by step, for red and for blue: the normal kick, the fast one from the
// raised knee, a fighter hit in the air, and a round that ends in the air.
// The fight is paused and each step is set directly, so it doesn't depend on timing.
// node scripts/check.mjs "http://localhost:5173/?ai=off" scripts/checks/jumping-side-kick.mjs .playwright-mcp/jump
const SHOTS = [
  ...[0, 5, 9, 12, 15, 19, 22, 27, 33, 38, 46, 60].map((frame) => ['kick', frame]),
  ...[0, 2, 4, 7, 11, 16].map((frame) => ['fast', frame]),
  ...[0, 4, 7, 10].map((frame) => ['hit', frame]),
  ...[0, 4, 10, 16].map((steps) => ['roundend', steps]),
];
const two = (n) => String(n).padStart(2, '0');

export default async (page, shot) => {
  await page.waitForFunction(() => window.__game?.scene.isActive('Title'), null, { timeout: 15000 });
  await page.evaluate(() => window.__game.scene.getScene('Title').scene.start('Fight'));
  await page.waitForFunction(() => window.__tkd?.match.phase === 'fight', null, { timeout: 15000 });
  await page.evaluate(() => window.__game.scene.pause('Fight'));
  for (const side of ['red', 'blue']) {
    for (const [name, n] of SHOTS) {
      await page.evaluate(([name, side, n]) => {
        const m = window.__tkd.match;
        const { stage } = window.__game.scene.getScene('Fight');
        const idle = { action: 'idle', move: null, block: null, frame: 0, stun: 0, stunTotal: 0 };
        const windup = name === 'fast' ? 11 : 22;
        const kick = (frame) => {
          // The leap, as the rules move it: even from take-off to the strike, which lands.
          const up = Math.round(0.4 * windup);
          const went = (50 * Math.max(0, Math.min(frame, windup) - up)) / (windup + 5 - up);
          Object.assign(m[side], idle, { action: 'attack', move: 'jumpSide', windup, recovery: 46, frame, hasHit: frame >= windup });
          m.red.x = 300 + (side === 'red' ? went : 0);
          m.blue.x = 490 - (side === 'blue' ? went : 0);
        };
        Object.assign(m.red, idle);
        Object.assign(m.blue, idle);
        if (name === 'fast') Object.assign(m[side], { action: 'block', block: 'leg', frame: 12 });
        stage.draw(m, 0);
        if (name === 'hit') {
          kick(20);
          stage.draw(m, 0);
          Object.assign(m[side], { action: 'hit', move: null, frame: n, stun: 20 - n, stunTotal: 20 });
          stage.draw(m, 0);
        } else if (name === 'roundend') {
          kick(24);
          stage.draw(m, 0, n);
        } else {
          kick(n);
          stage.draw(m, 0);
        }
        Object.assign(m[side], idle);
      }, [name, side, n]);
      // Two frames later the canvas shows it.
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
      await shot(`${name}-${side}-${two(n)}`);
    }
    console.log(`PASS: ${side}, ${SHOTS.length} steps`);
  }
};
