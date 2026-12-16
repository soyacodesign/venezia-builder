#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const defaultRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const root = resolve(process.argv[2] ?? defaultRoot);

const FORBIDDEN_BASENAMES = new Set(['agents.md', 'playbook.md', 'status.md']);
const FORBIDDEN_EXACT_PATHS = new Set(['docs/elementor-v3-parity.md', 'docs/kirki-review.md']);
const FORBIDDEN_PREFIXES = ['specs/', 'docs/audit/', 'docs/integration/', 'docs/adr/'];

export function findForbiddenTrackedPaths(paths) {
  return paths.filter((file) => {
    const normalized = file.replaceAll('\\', '/').replace(/^\.\//, '').toLowerCase();
    const basename = normalized.split('/').at(-1) ?? normalized;
    return (
      FORBIDDEN_BASENAMES.has(basename) ||
      FORBIDDEN_EXACT_PATHS.has(normalized) ||
      FORBIDDEN_PREFIXES.some((prefix) => normalized.startsWith(prefix))
    );
  });
}

function main() {
  const result = spawnSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf-8' });

  if (result.error || result.status !== 0) {
    const reason = result.error?.message ?? (result.stderr.trim() || `exit ${result.status}`);
    process.stderr.write(`Public boundary FAIL: unable to list tracked files (${reason})\n`);
    process.exit(1);
  }

  const trackedFiles = result.stdout.split('\0').filter(Boolean);
  const forbidden = findForbiddenTrackedPaths(trackedFiles);

  if (forbidden.length > 0) {
    process.stderr.write('Public boundary FAIL: internal documentation paths are tracked:\n');
    for (const file of forbidden) process.stderr.write(`  - ${file}\n`);
    process.stderr.write(
      'Move internal documentation to the private workspace and remove it from Git history if it was published.\n',
    );
    process.exit(1);
  }

  process.stdout.write(`Public boundary PASS (${trackedFiles.length} tracked files checked)\n`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
