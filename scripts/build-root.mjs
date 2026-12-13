import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const staging = path.join(root, '.package-src');
const dist = path.join(root, 'dist');
const isWindows = process.platform === 'win32';
const bin = (name) => path.join(root, 'node_modules', '.bin', isWindows ? `${name}.cmd` : name);

function copyDir(source, target) {
  fs.mkdirSync(target, { recursive: true });
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name.endsWith('.test.ts')) continue;
    const from = path.join(source, entry.name);
    const to = path.join(target, entry.name);
    if (entry.isDirectory()) copyDir(from, to);
    else fs.copyFileSync(from, to);
  }
}

fs.rmSync(dist, { recursive: true, force: true });
fs.rmSync(staging, { recursive: true, force: true });
fs.mkdirSync(staging, { recursive: true });

for (const dir of ['core', 'adapters', 'svelte', 'templates']) {
  copyDir(path.join(root, dir), path.join(staging, dir));
}
fs.copyFileSync(path.join(root, 'package.json'), path.join(staging, 'package.json'));

const packaged = spawnSync(
  bin('svelte-package'),
  ['-i', '.package-src', '-o', 'dist', '--tsconfig', 'tsconfig.json'],
  { cwd: root, stdio: 'inherit', shell: isWindows },
);

fs.rmSync(staging, { recursive: true, force: true });
fs.rmSync(path.join(dist, 'package.json'), { force: true });

if (packaged.status !== 0) {
  process.exit(packaged.status ?? 1);
}

// Overwrite core/adapters with the NodeNext build so Node consumers resolve them.
const core = spawnSync('node', ['scripts/build-core.mjs'], {
  cwd: root,
  stdio: 'inherit',
  shell: isWindows,
});

process.exit(core.status ?? 1);
