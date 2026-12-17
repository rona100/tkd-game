// The Claude Code hook that stops a pull request whose branch doesn't update the AGENTS.md
// handoff (.claude/hooks/require-handoff.mjs, wired in .claude/settings.json). Each test runs
// the hook the way Claude Code does: hook input as JSON on stdin, exit code 2 to block.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const HOOK = fileURLToPath(new URL('../.claude/hooks/require-handoff.mjs', import.meta.url));
const SETTINGS = fileURLToPath(new URL('../.claude/settings.json', import.meta.url));

let repo: string;
const git = (...args: string[]) => {
  const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd: repo, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr}`);
};
const commit = (file: string, text: string) => {
  writeFileSync(join(repo, file), text);
  git('add', file);
  git('commit', '-q', '-m', `change ${file}`);
};
const runHook = (input: object) =>
  spawnSync('node', [HOOK], {
    input: JSON.stringify({ hook_event_name: 'PreToolUse', ...input }),
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_PROJECT_DIR: repo },
  });
const bash = (command: string) => runHook({ tool_name: 'Bash', tool_input: { command } });

beforeEach(() => {
  repo = mkdtempSync(join(tmpdir(), 'handoff-hook-'));
  git('init', '-q', '-b', 'main');
  commit('AGENTS.md', 'handoff\n');
  git('checkout', '-q', '-b', 'feature');
});
afterEach(() => rmSync(repo, { recursive: true, force: true }));

describe('require-handoff hook', () => {
  it('lets other commands through', () => {
    commit('game.ts', 'code\n');
    expect(bash('git status').status).toBe(0);
    expect(bash('gh pr view 3').status).toBe(0);
  });

  it('blocks gh pr create when the branch leaves AGENTS.md alone', () => {
    commit('game.ts', 'code\n');
    const r = bash('gh pr create --title "Stage 4" --body "x"');
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('AGENTS.md');
  });

  it('allows gh pr create when the branch updates AGENTS.md', () => {
    commit('game.ts', 'code\n');
    commit('AGENTS.md', 'handoff, updated\n');
    expect(bash('gh pr create --title "Stage 4" --body "x"').status).toBe(0);
  });

  it('allows a pull request whose title asks to skip the handoff', () => {
    commit('game.ts', 'code\n');
    expect(bash('gh pr create --title "Typo [skip-handoff]" --body "x"').status).toBe(0);
  });

  it('compares with the base branch given to gh', () => {
    commit('AGENTS.md', 'handoff, updated\n');
    git('checkout', '-q', '-b', 'later');
    commit('game.ts', 'code\n');
    expect(bash('gh pr create --base feature --title "x" --body "x"').status).toBe(2);
    expect(bash('gh pr create -B main --title "x" --body "x"').status).toBe(0);
  });

  it('checks the GitHub tool that opens pull requests, by its head branch', () => {
    commit('game.ts', 'code\n');
    git('checkout', '-q', 'main');
    const open = (title: string) =>
      runHook({ tool_name: 'mcp__plugin_github_github__create_pull_request', tool_input: { title, head: 'feature', base: 'main' } });
    expect(open('Stage 4').status).toBe(2);
    expect(open('Stage 4 [skip-handoff]').status).toBe(0);
  });

  it('is wired in the project settings for Bash and the GitHub pull request tool', () => {
    const hooks = JSON.parse(readFileSync(SETTINGS, 'utf8')).hooks.PreToolUse as { matcher: string; hooks: { command: string }[] }[];
    const entry = hooks.find((h) => h.hooks.some((c) => c.command.includes('require-handoff.mjs')));
    expect(entry).toBeDefined();
    const matcher = new RegExp(`^(?:${entry!.matcher})$`);
    expect(matcher.test('Bash')).toBe(true);
    expect(matcher.test('mcp__plugin_github_github__create_pull_request')).toBe(true);
    expect(matcher.test('Edit')).toBe(false);
  });
});
