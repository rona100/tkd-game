// Claude Code PreToolUse hook: before a pull request is opened (`gh pr create`, or the GitHub
// tool that creates pull requests), check that the branch updates AGENTS.md, the project's
// handoff (Current state, Decisions, Known small issues, Next step). If it doesn't, block with
// exit code 2; the message goes back to Claude. A title containing [skip-handoff] lets a pull
// request through without it. If git can't answer (unknown branch, not a repo), it lets the
// request through: the rule in AGENTS.md still applies.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const SKIP = '[skip-handoff]';
const input = JSON.parse(readFileSync(0, 'utf8'));
const dir = process.env.CLAUDE_PROJECT_DIR || process.cwd();

const git = (...args) => {
  const r = spawnSync('git', args, { cwd: dir, encoding: 'utf8' });
  return r.status === 0 ? r.stdout.trim() : null;
};
const exists = (ref) => git('rev-parse', '--verify', '--quiet', `${ref}^{commit}`) !== null;

/** The value after a flag such as --base, --base=main or -B main, without quotes. */
const flag = (command, names) => {
  for (const name of names) {
    const m = command.match(new RegExp(`(?:^|\\s)${name}(?:=|\\s+)("[^"]*"|'[^']*'|\\S+)`));
    if (m) return m[1].replace(/^["']|["']$/g, '');
  }
  return null;
};

let base, head, title;
if (input.tool_name === 'Bash') {
  const command = String(input.tool_input?.command ?? '');
  if (!/\bgh\s+pr\s+create\b/.test(command)) process.exit(0);
  title = command;
  base = flag(command, ['--base', '-B']) ?? 'main';
  head = flag(command, ['--head', '-H']) ?? 'HEAD';
} else if (/create_pull_request$/.test(String(input.tool_name))) {
  title = String(input.tool_input?.title ?? '');
  base = String(input.tool_input?.base ?? 'main');
  head = String(input.tool_input?.head ?? 'HEAD');
} else {
  process.exit(0);
}

if (title.includes(SKIP)) process.exit(0);

// Prefer the remote's view of the base (the local copy may be behind); the head may be local only.
const baseRef = [`origin/${base}`, base].find(exists);
const headRef = [head, `origin/${head}`].find(exists);
if (!baseRef || !headRef) process.exit(0);

const changed = git('diff', '--name-only', `${baseRef}...${headRef}`);
if (changed === null) process.exit(0);
if (changed.split('\n').includes('AGENTS.md')) process.exit(0);

process.stderr.write(
  `This branch doesn't update AGENTS.md (compared with ${baseRef}). Before opening the pull request, ` +
    'update the handoff in the same branch: Current state, Decisions, Known small issues and Next step, ' +
    'written as things will stand once this pull request is merged ("merged to `main` (PR #N)"), plus ' +
    'any design addenda. For a pull request that truly needs no handoff, put [skip-handoff] in its title.\n',
);
process.exit(2);
