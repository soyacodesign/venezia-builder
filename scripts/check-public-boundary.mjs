#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { dirname, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const defaultRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const root = resolve(process.argv[2] ?? defaultRoot);

const FORBIDDEN_BASENAMES = new Set(['agents.md', 'playbook.md', 'status.md']);
const FORBIDDEN_EXACT_PATHS = new Set(['docs/elementor-v3-parity.md', 'docs/kirki-review.md']);
const FORBIDDEN_PREFIXES = ['specs/', 'docs/audit/', 'docs/integration/', 'docs/adr/'];

// Content guard: these files hold the pattern definitions/test fixtures.
const CONTENT_SCAN_EXEMPT = new Set([
  'scripts/check-public-boundary.mjs',
  'scripts/public-boundary.test.ts',
]);
const FORBIDDEN_CONTENT_PATTERNS = [
  { label: 'ACO', pattern: /\bACO\b/i },
  { label: 'acokontrol', pattern: /acokontrol/i },
  { label: 'ADR-###', pattern: /\bADR-\d{3,4}\b/i },
  { label: 'venezia-private', pattern: /venezia-private/i },
];

function normalizePath(file) {
  return file.replaceAll('\\', '/').replace(/^\.\//, '').toLowerCase();
}

export function findForbiddenTrackedPaths(paths) {
  return paths.filter((file) => {
    const normalized = normalizePath(file);
    const basename = normalized.split('/').at(-1) ?? normalized;
    return (
      FORBIDDEN_BASENAMES.has(basename) ||
      FORBIDDEN_EXACT_PATHS.has(normalized) ||
      FORBIDDEN_PREFIXES.some((prefix) => normalized.startsWith(prefix))
    );
  });
}

export function findForbiddenContent(file, content) {
  if (CONTENT_SCAN_EXEMPT.has(normalizePath(file))) return [];
  const findings = [];
  const lines = content.split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    for (const rule of FORBIDDEN_CONTENT_PATTERNS) {
      if (rule.pattern.test(line)) {
        findings.push({ file, line: index + 1, label: rule.label });
      }
    }
  }
  return findings;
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

  const contentFindings = [];
  for (const file of trackedFiles) {
    if (CONTENT_SCAN_EXEMPT.has(normalizePath(file))) continue;
    const fullPath = resolve(root, file);
    let buffer;
    try {
      buffer = fs.readFileSync(fullPath);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      process.stderr.write(
        `Public boundary FAIL: unable to read tracked file ${file} (${reason})\n`,
      );
      process.exit(1);
    }
    if (buffer.includes(0)) continue;
    contentFindings.push(...findForbiddenContent(file, buffer.toString('utf-8')));
  }

  if (contentFindings.length > 0) {
    process.stderr.write(
      'Public boundary FAIL: possible internal references found in tracked content:\n',
    );
    for (const finding of contentFindings) {
      process.stderr.write(`  - ${finding.file}:${finding.line} (${finding.label})\n`);
    }
    process.stderr.write('Remove internal names/ADR references from the public repository.\n');
    process.exit(1);
  }

  process.stdout.write(`Public boundary PASS (${trackedFiles.length} tracked files checked)\n`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
