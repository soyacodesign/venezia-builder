/* eslint-disable no-console */
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const root = process.cwd();
const isWindows = process.platform === 'win32';
const pnpm = isWindows ? 'pnpm.cmd' : 'pnpm';

function run(command, cwd = root) {
  execSync(command, { cwd, stdio: 'inherit', shell: isWindows });
}

function write(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content, 'utf8');
}

function killTree(child) {
  if (!child.pid) return;
  if (isWindows) {
    try {
      execSync(`taskkill /pid ${child.pid} /T /F`, { stdio: 'ignore' });
    } catch {
      // process already gone
    }
  } else {
    child.kill('SIGKILL');
  }
}

async function waitFor(url, timeoutMs = 60000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // server not ready yet
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

run(`${pnpm} pack`);
const tarball = fs
  .readdirSync(root)
  .filter((file) => /^venezia-builder-.*\.tgz$/.test(file))
  .map((file) => ({ file, mtime: fs.statSync(file).mtimeMs }))
  .sort((a, b) => b.mtime - a.mtime)[0]?.file;

if (!tarball) throw new Error('pnpm pack did not produce a tarball');
const tarballPath = path.resolve(root, tarball);

const dir = path.join(os.tmpdir(), 'venezia-dogfood');
try {
  fs.rmSync(dir, { recursive: true, force: true });
} catch {
  await new Promise((resolve) => setTimeout(resolve, 500));
  fs.rmSync(dir, { recursive: true, force: true });
}
fs.mkdirSync(dir, { recursive: true });
console.log(`Dogfood dir: ${dir}`);

write(
  path.join(dir, 'package.json'),
  JSON.stringify(
    {
      name: 'venezia-dogfood',
      private: true,
      version: '0.0.0',
      type: 'module',
      scripts: {
        check: 'svelte-check --tsconfig ./tsconfig.json',
        build: 'vite build',
        preview: 'vite preview --port 4175 --strictPort',
      },
      devDependencies: {
        '@sveltejs/adapter-static': '3.0.10',
        '@sveltejs/kit': '2.70.3',
        '@sveltejs/vite-plugin-svelte': '7.3.0',
        svelte: '5.57.0',
        'svelte-check': '4.7.6',
        typescript: '5.9.3',
        vite: '8.3.0',
      },
      dependencies: {
        'venezia-builder': `file:${tarballPath}`,
      },
    },
    null,
    2,
  ),
);

write(
  path.join(dir, 'svelte.config.js'),
  `import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

export default {
  preprocess: vitePreprocess(),
  kit: {
    adapter: adapter({ fallback: 'index.html' })
  }
};
`,
);

write(
  path.join(dir, 'vite.config.ts'),
  `import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({ plugins: [sveltekit()] });
`,
);

write(
  path.join(dir, 'vite.publish.config.ts'),
  `import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
  plugins: [svelte()],
  build: {
    ssr: 'publish-entry.ts',
    outDir: '.publish',
    emptyOutDir: true
  }
});
`,
);

write(
  path.join(dir, 'publish-entry.ts'),
  `import fs from 'node:fs';
import path from 'node:path';
import { validatePage } from 'venezia-builder/core';
import { getPageBlockCss, renderPublishedPage } from 'venezia-builder';
import traditionalGym from 'venezia-builder/templates/traditional_gym.json';
import crossfitBox from 'venezia-builder/templates/crossfit_box.json';
import martialArts from 'venezia-builder/templates/martial_arts.json';
import yogaPilates from 'venezia-builder/templates/yoga_pilates.json';

const templates = {
  traditional_gym: traditionalGym,
  crossfit_box: crossfitBox,
  martial_arts: martialArts,
  yoga_pilates: yogaPilates,
};

for (const [slug, template] of Object.entries(templates)) {
  const page = validatePage(template);
  const result = renderPublishedPage(page, page.globalSettings, getPageBlockCss(page));
  const out = path.resolve('static/published', slug);
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'index.html'), result.html, 'utf8');
  fs.writeFileSync(path.join(out, 'styles.css'), result.css, 'utf8');
  console.log('Published', slug, ':', result.html.length, 'bytes HTML');
}
`,
);

write(
  path.join(dir, 'tsconfig.json'),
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
);

write(
  path.join(dir, 'src', 'app.html'),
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
);

write(
  path.join(dir, 'src', 'routes', '+page.svelte'),
  `<script lang="ts">
  import { onMount } from 'svelte';
  import { EditorApp, EditorStore } from 'venezia-builder';
  import { LocalStorageAdapter } from 'venezia-builder/adapters/localStorage';
  import 'venezia-builder/styles.css';

  const adapter = new LocalStorageAdapter({ key: 'venezia_dogfood' });
  const store = new EditorStore();

  onMount(() => {
    store.load(adapter);
  });
</script>

<svelte:head>
  <title>Venezia Dogfood</title>
</svelte:head>

<EditorApp {adapter} {store} />
`,
);

console.log('Installing tarball in clean project...');
run(`${pnpm} install`, dir);

console.log('Syncing SvelteKit...');
run(`${pnpm} exec svelte-kit sync`, dir);

console.log('Building the published page with the installed package...');
run(`${pnpm} exec vite build --config vite.publish.config.ts`, dir);
run('node .publish/publish-entry.js', dir);

console.log('Checking types...');
run(`${pnpm} run check`, dir);

console.log('Building the editor app...');
run(`${pnpm} run build`, dir);

const server = spawn(pnpm, ['run', 'preview'], {
  cwd: dir,
  stdio: 'inherit',
  shell: isWindows,
});

const browser = await chromium.launch();
const context = await browser.newContext();
const report = [];

try {
  await waitFor('http://localhost:4175/');
  const page = await context.newPage();

  await page.goto('http://localhost:4175/');
  await page.locator('header.editor-topbar').waitFor();
  const editorAxe = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  report.push({ route: '/', violations: editorAxe.violations.length });

  for (const slug of ['traditional_gym', 'crossfit_box', 'martial_arts', 'yoga_pilates']) {
    await page.goto(`http://localhost:4175/published/${slug}/`);
    const h1Count = await page.locator('h1').count();
    const scriptCount = await page.locator('script').count();
    const publishedAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    report.push({
      route: `/published/${slug}/`,
      violations: publishedAxe.violations.map((violation) => ({
        id: violation.id,
        impact: violation.impact,
        targets: violation.nodes.map((node) => node.target),
      })),
      h1Count,
      scriptCount,
    });
  }
} finally {
  await context.close();
  await browser.close();
  killTree(server);
}

console.log('DOGFOOD REPORT ' + JSON.stringify(report, null, 2));

const published = report.filter((entry) => entry.route.startsWith('/published/'));
const editor = report.find((entry) => entry.route === '/');
const failed =
  published.length !== 4 ||
  published.some(
    (entry) =>
      entry.h1Count !== 1 ||
      entry.scriptCount !== 0 ||
      (Array.isArray(entry.violations) && entry.violations.length > 0),
  ) ||
  !editor ||
  editor.violations !== 0;

if (failed) {
  console.error('DOGFOOD FAIL');
  process.exit(1);
}

console.log('DOGFOOD PASS: tarball editor + 4 published templates validated.');
