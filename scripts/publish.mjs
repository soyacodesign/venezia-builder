#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const isWindows = process.platform === 'win32';
const bin = (name) => join(root, 'node_modules', '.bin', isWindows ? `${name}.cmd` : name);

// 1. Build publish runner
const buildResult = spawnSync(bin('vite'), ['build', '--config', 'vite.publish.config.ts'], {
  cwd: root,
  stdio: 'inherit',
  shell: isWindows,
});

if (buildResult.status !== 0) {
  process.exit(buildResult.status ?? 1);
}

// 2. Run publish entry
const runResult = spawnSync('node', ['.publish/entry.js'], {
  cwd: root,
  stdio: 'inherit',
  shell: isWindows,
});

// 3. Clean transient .publish output
try {
  const fs = await import('node:fs');
  fs.rmSync(join(root, '.publish'), { recursive: true, force: true });
} catch {
  // ignore
}

process.exit(runResult.status ?? 0);
