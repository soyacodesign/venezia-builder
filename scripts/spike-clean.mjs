/* eslint-disable no-console */
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs, { readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const pnpm = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm';
execSync(`${pnpm} pack`, { cwd: process.cwd(), stdio: 'inherit' }); // falla si el pack falla

const candidates = readdirSync('.')
  .filter((f) => /^venezia-builder-.*\.tgz$/.test(f))
  .map((f) => ({ f, t: statSync(f).mtimeMs }))
  .sort((a, b) => b.t - a.t);

if (candidates.length === 0) throw new Error('pnpm pack did not produce a .tgz');
const tgzPath = path.resolve(candidates[0].f);
const tgzBytes = statSync(tgzPath).size;
const tgzHash = createHash('sha256').update(fs.readFileSync(tgzPath)).digest('hex').slice(0, 16);
console.log(`Tarball: ${path.basename(tgzPath)} (${tgzBytes} B, sha256:${tgzHash})`);

const tmpDir = path.join(os.tmpdir(), 'venezia-spike-clean');
if (fs.existsSync(tmpDir)) {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
fs.mkdirSync(tmpDir, { recursive: true });

console.log('Spike dir:', tmpDir);

// Create minimal SvelteKit package.json in tmpDir
const minimalPkg = {
  name: 'spike-clean',
  version: '0.0.1',
  type: 'module',
  scripts: {
    check: 'svelte-check --tsconfig ./tsconfig.json',
    build: 'vite build',
  },
  devDependencies: {
    '@sveltejs/kit': '2.70.3',
    '@sveltejs/vite-plugin-svelte': '7.3.0',
    '@sveltejs/adapter-static': '3.0.10',
    svelte: '5.57.0',
    'svelte-check': '4.7.6',
    typescript: '5.9.3',
    vite: '8.3.0',
  },
  dependencies: {
    'venezia-builder': `file:${tgzPath}`,
  },
};

fs.writeFileSync(path.join(tmpDir, 'package.json'), JSON.stringify(minimalPkg, null, 2), 'utf8');

fs.writeFileSync(
  path.join(tmpDir, 'svelte.config.js'),
  `import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

export default {
  preprocess: vitePreprocess(),
  kit: {
    adapter: adapter({ fallback: 'index.html' })
  }
};
`,
  'utf8',
);

fs.writeFileSync(
  path.join(tmpDir, 'vite.config.ts'),
  `import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [sveltekit()]
});
`,
  'utf8',
);

fs.writeFileSync(
  path.join(tmpDir, 'tsconfig.json'),
  JSON.stringify(
    {
      extends: './.svelte-kit/tsconfig.json',
      compilerOptions: {
        allowJs: true,
        checkJs: true,
        esModuleInterop: true,
        forceConsistentCasingInFileNames: true,
        resolveJsonModule: true,
        skipLibCheck: true,
        sourceMap: true,
        strict: true,
        moduleResolution: 'bundler',
      },
    },
    null,
    2,
  ),
  'utf8',
);

fs.mkdirSync(path.join(tmpDir, 'src', 'routes'), { recursive: true });

fs.writeFileSync(
  path.join(tmpDir, 'src', 'app.html'),
  `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    %sveltekit.head%
  </head>
  <body data-sveltekit-preload-data="hover">
    <div style="display: contents">%sveltekit.body%</div>
  </body>
</html>
`,
  'utf8',
);

fs.writeFileSync(
  path.join(tmpDir, 'src', 'routes', '+page.svelte'),
  `<script lang="ts">
  import { EditorApp, getPageBlockCss } from 'venezia-builder';
  import { SupabaseAdapter } from 'venezia-builder/adapters/supabase';
  import traditionalGym from 'venezia-builder/templates/traditional_gym.json';
  import 'venezia-builder/styles.css';

  const sharedCss = getPageBlockCss({ blocks: [] });
  const templateBlocks = traditionalGym.blocks?.length ?? 0;
</script>

<h1>Clean Spike Test</h1>
<p>CSS bytes: {sharedCss.length}</p>
<p>Template blocks: {templateBlocks}</p>
<p>Adapter: {SupabaseAdapter.name}</p>
<EditorApp />
`,
  'utf8',
);

console.log('Installing dependencies in clean project...');
execSync(`${pnpm} install`, { cwd: tmpDir, stdio: 'inherit' });

fs.writeFileSync(
  path.join(tmpDir, 'runtime-check.mjs'),
  `import { validatePage, BLOCK_TYPES } from 'venezia-builder/core';
if (typeof validatePage !== 'function') throw new Error('missing validatePage');
if (!Array.isArray(BLOCK_TYPES) || BLOCK_TYPES.length === 0) throw new Error('missing BLOCK_TYPES');
console.log('Runtime core OK:', BLOCK_TYPES.length, 'blocks');
`,
  'utf8',
);

console.log('Checking Node runtime from venezia-builder/core...');
execSync('node runtime-check.mjs', { cwd: tmpDir, stdio: 'inherit' });

console.log('Syncing svelte-kit in clean project...');
execSync(`${pnpm} exec svelte-kit sync`, { cwd: tmpDir, stdio: 'inherit' });

console.log('Running svelte-check in clean project...');
execSync(`${pnpm} run check`, { cwd: tmpDir, stdio: 'inherit' });

console.log('Running build in clean project...');
execSync(`${pnpm} run build`, { cwd: tmpDir, stdio: 'inherit' });

console.log('SPIKE PASS: Clean SvelteKit installation and compilation succeeded with 0 errors.');
