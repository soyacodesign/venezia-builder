#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const isWindows = process.platform === 'win32';
const bin = (name) => join(root, 'node_modules', '.bin', isWindows ? `${name}.cmd` : name);
const demoDir = join(root, 'examples', 'sveltekit-demo');

const action = process.argv[2] ?? 'build';
const extraArgs = process.argv.slice(3);

const result = spawnSync(bin('vite'), [action, ...extraArgs], {
  cwd: demoDir,
  stdio: 'inherit',
  shell: isWindows,
});

process.exit(result.status ?? 0);
