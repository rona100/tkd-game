// Visual check runner: node scripts/check.mjs <url> <steps.mjs> [outDir] [WxH]
// steps.mjs default-exports `async (page, shot) => {}`; shot(name) saves <outDir>/<name>.png.
// Prints browser console errors and exits non-zero if there were any. DPR=n sets the device pixel ratio.
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [url, stepsFile, outDir = '.playwright-mcp', size = '1280x720'] = process.argv.slice(2);
const [width, height] = size.split('x').map(Number);
mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader'] });
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: Number(process.env.DPR ?? 1) });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); else console.log('[console]', m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(url);
const steps = (await import(pathToFileURL(resolve(stepsFile)).href)).default;
const shot = (name) => page.screenshot({ path: `${outDir}/${name}.png` });
const limitMs = Number(process.env.CHECK_TIMEOUT ?? 40000);
const limit = setTimeout(() => { console.error(`CHECK TIMED OUT after ${limitMs} ms`); process.exit(2); }, limitMs);
try {
  await steps(page, shot);
  clearTimeout(limit);
} finally {
  await browser.close();
}
if (errors.length) { console.error('CONSOLE ERRORS:\n' + errors.join('\n')); process.exit(1); }
console.log('no console errors');
