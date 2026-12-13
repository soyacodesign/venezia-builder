import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const dist = path.join(root, 'dist');

fs.rmSync(dist, { recursive: true, force: true });

const isWindows = process.platform === 'win32';
const tsc = path.join(root, 'node_modules', '.bin', isWindows ? 'tsc.cmd' : 'tsc');
const result = spawnSync(tsc, ['-p', 'tsconfig.build.json'], {
  cwd: root,
  stdio: 'inherit',
  shell: isWindows,
});

process.exit(result.status ?? 1);
