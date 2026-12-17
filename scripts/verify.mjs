#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const isWindows = process.platform === 'win32';
const bin = (name) => join(root, 'node_modules', '.bin', isWindows ? `${name}.cmd` : name);

const IGNORED_DIRS = new Set(['node_modules', 'dist', 'coverage', '.svelte-kit', 'build', '.git']);

function collect(dir, extension) {
  if (!existsSync(dir)) return [];
  const found = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') && entry.name !== '.') continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (IGNORED_DIRS.has(entry.name)) continue;
      found.push(...collect(full, extension));
    } else if (extname(entry.name) === extension) {
      found.push(full);
    }
  }
  return found;
}

const results = [];

function record(label, ok, detail) {
  results.push({ label, ok, detail });
}

function run(label, command, args, cwd = root) {
  const started = Date.now();
  const result = spawnSync(command, args, { cwd, stdio: 'inherit', shell: isWindows });
  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  const ok = result.status === 0;
  record(label, ok, `${seconds}s`);
  return ok;
}

function skip(label, reason) {
  record(label, true, `SKIP (${reason})`);
}

if (!run('public boundary', 'node', [join(root, 'scripts', 'check-public-boundary.mjs')])) {
  process.exitCode = 1;
}

const sourceDirs = ['core', 'adapters', 'svelte', 'examples'];
const configFiles = readdirSync(root).filter((name) => name.endsWith('.config.ts'));
const hasTsInputs =
  configFiles.length > 0 || sourceDirs.some((dir) => collect(join(root, dir), '.ts').length > 0);

if (hasTsInputs) {
  if (!run('tsc --noEmit', bin('tsc'), ['--noEmit', '--pretty', 'false'])) process.exitCode = 1;
  if (!run('build:root', 'node', ['scripts/build-root.mjs'])) process.exitCode = 1;
} else {
  skip('tsc --noEmit', 'no TypeScript inputs');
}

if (!run('eslint .', bin('eslint'), ['.'])) process.exitCode = 1;

if (!run('prettier --check .', bin('prettier'), ['--check', '.'])) process.exitCode = 1;

const pnpmCommand = isWindows ? 'pnpm.cmd' : 'pnpm';
if (!run('pnpm audit --prod', pnpmCommand, ['audit', '--prod'])) process.exitCode = 1;

const testFiles = sourceDirs
  .flatMap((dir) => collect(join(root, dir), '.ts'))
  .filter((file) => file.endsWith('.test.ts'));

if (testFiles.length > 0) {
  if (!run('vitest run --coverage', bin('vitest'), ['run', '--coverage'])) process.exitCode = 1;
} else {
  skip('vitest run --coverage', 'no test files');
}

const demoDir = join(root, 'examples', 'sveltekit-demo');
const demoTsconfig = join(demoDir, 'tsconfig.json');
if (existsSync(demoTsconfig)) {
  if (!run('svelte-kit sync (demo)', bin('svelte-kit'), ['sync'], demoDir)) process.exitCode = 1;
  const checkLib = run('svelte-check lib', bin('svelte-check'), [
    '--tsconfig',
    './tsconfig.json',
    '--threshold',
    'error',
  ]);
  const checkDemo = run('svelte-check demo', bin('svelte-check'), [
    '--tsconfig',
    'examples/sveltekit-demo/tsconfig.json',
    '--threshold',
    'error',
  ]);
  if (!checkLib || !checkDemo) process.exitCode = 1;
} else {
  skip('svelte-check', 'demo tsconfig not found');
}

const packStarted = Date.now();
const packCmd = isWindows ? 'cmd.exe' : 'npm';
const packArgs = isWindows
  ? ['/c', 'npm', 'pack', '--dry-run', '--json']
  : ['pack', '--dry-run', '--json'];
const packResult = spawnSync(packCmd, packArgs, { cwd: root, encoding: 'utf-8' });
const packSec = ((Date.now() - packStarted) / 1000).toFixed(1);

if (packResult.status !== 0) {
  record('pack check', false, `${packSec}s (npm pack failed)`);
  process.exitCode = 1;
} else {
  try {
    const rawJson = packResult.stdout.slice(packResult.stdout.indexOf('['));
    const packData = JSON.parse(rawJson);
    const files = packData[0]?.files?.map((f) => f.path) ?? [];
    const forbidden = files.filter(
      (f) =>
        f.endsWith('.test.ts') ||
        f.startsWith('examples/') ||
        f.startsWith('scripts/') ||
        f.startsWith('specs/'),
    );
    if (forbidden.length > 0) {
      record('pack check', false, `forbidden files in pack: ${forbidden.slice(0, 3).join(', ')}`);
      process.exitCode = 1;
    } else {
      record('pack check', true, `${packSec}s (${files.length} files)`);
    }
  } catch (err) {
    record('pack check', false, `failed to parse pack output: ${err.message}`);
    process.exitCode = 1;
  }
}

const demoViteConfig = join(demoDir, 'vite.config.ts');

if (!run('publint', bin('publint'), [])) process.exitCode = 1;
if (
  !run('attw (esm + bundler)', bin('attw'), [
    '--pack',
    '.',
    '--profile',
    'esm-only',
    '--ignore-rules',
    'internal-resolution-error',
    '--exclude-entrypoints',
    'styles.css',
  ])
) {
  process.exitCode = 1;
}
if (
  !run('attw (dist subpaths)', bin('attw'), [
    '--pack',
    '.',
    '--entrypoints',
    './core',
    './adapters/localStorage',
    './adapters/supabase',
    './adapters/localPages',
    '--profile',
    'esm-only',
  ])
) {
  process.exitCode = 1;
}

if (existsSync(demoViteConfig)) {
  if (!run('vite build demo', bin('vite'), ['build'], demoDir)) process.exitCode = 1;
} else {
  skip('vite build demo', 'examples/sveltekit-demo is not scaffolded yet');
}

const publishScript = join(root, 'scripts', 'publish.mjs');
if (existsSync(publishScript)) {
  if (!run('publish static', 'node', [publishScript])) process.exitCode = 1;
} else {
  skip('publish static', 'scripts/publish.mjs not found');
}

const checkOutputScript = join(root, 'scripts', 'check-output.mjs');
if (existsSync(checkOutputScript)) {
  if (!run('gate 0 KB JS', 'node', [checkOutputScript])) process.exitCode = 1;
} else {
  skip('gate 0 KB JS', 'scripts/check-output.mjs not found');
}

const width = Math.max(...results.map((item) => item.label.length));
process.stdout.write('\nverify.mjs summary\n');
for (const item of results) {
  process.stdout.write(
    `  ${item.ok ? 'PASS' : 'FAIL'}  ${item.label.padEnd(width)}  ${item.detail}\n`,
  );
}
process.stdout.write(`\nexit ${process.exitCode ?? 0}\n`);
