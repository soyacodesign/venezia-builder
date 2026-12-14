import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { chromium } from '@playwright/test';

const root = process.cwd();
const isWindows = process.platform === 'win32';
const bin = (name) => path.join(root, 'node_modules', '.bin', isWindows ? `${name}.cmd` : name);

const publish = spawnSync('node', ['scripts/publish.mjs'], {
  cwd: root,
  stdio: 'inherit',
  shell: isWindows,
});
if (publish.status !== 0) {
  process.exit(publish.status ?? 1);
}

const lighthouse = spawnSync(bin('lhci'), ['autorun', '--config', 'lighthouserc.cjs'], {
  cwd: root,
  stdio: 'inherit',
  shell: isWindows,
  env: {
    ...process.env,
    CHROME_PATH: chromium.executablePath(),
  },
});

process.exit(lighthouse.status ?? 1);
