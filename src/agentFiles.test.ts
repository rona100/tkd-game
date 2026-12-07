// AGENTS.md is the one instructions file for every AI coding tool; CLAUDE.md and GEMINI.md
// must stay symlinks to it. Some editors save by replacing the file, which turns a
// symlink into a plain copy that then drifts apart. This test catches that.
import { lstatSync, readlinkSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = (name: string) => fileURLToPath(new URL(`../${name}`, import.meta.url));

describe('AI tool instruction files', () => {
  it('AGENTS.md is the real file', () => {
    expect(lstatSync(root('AGENTS.md')).isFile()).toBe(true);
  });

  for (const name of ['CLAUDE.md', 'GEMINI.md']) {
    it(`${name} is a symlink to AGENTS.md`, () => {
      expect(lstatSync(root(name)).isSymbolicLink()).toBe(true);
      expect(readlinkSync(root(name))).toBe('AGENTS.md');
    });
  }
});
