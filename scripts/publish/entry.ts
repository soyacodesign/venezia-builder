import fs from 'node:fs';
import path from 'node:path';
import { renderPublishedPage } from '../../svelte/publish/renderPage';
import { validatePage } from '../../core/validators/validatePage';
import type { ValidatedPage } from '../../core/types/page';

const args = process.argv.slice(2);
const defaultFixturePath = path.resolve(process.cwd(), 'scripts/publish/fixtures/gate-page.json');
let pageJsonPath: string = defaultFixturePath;
let outDir = path.resolve(process.cwd(), 'examples/published-output');

for (let i = 0; i < args.length; i += 1) {
  if (args[i] === '--page' && args[i + 1]) {
    pageJsonPath = path.resolve(process.cwd(), args[i + 1]!);
    i += 1;
  } else if (args[i] === '--out' && args[i + 1]) {
    outDir = path.resolve(process.cwd(), args[i + 1]!);
    i += 1;
  }
}

if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

if (!fs.existsSync(pageJsonPath)) {
  process.stderr.write(`Error: Page JSON file not found: ${pageJsonPath}\n`);
  process.exit(1);
}

const rawJson = JSON.parse(fs.readFileSync(pageJsonPath, 'utf-8'));
const page: ValidatedPage = validatePage(rawJson);
const settings = page.globalSettings;

// Cargar CSS plano de los bloques presentes en la página
const svelteBlocksDir = path.resolve(process.cwd(), 'svelte/blocks');
const loadedTypes = new Set<string>();

// Shared cross-block utilities (deduped containers, titles, subtitles, section padding)
const sharedCssPath = path.join(svelteBlocksDir, 'shared.styles.css');
let aggregatedBlockCss = fs.existsSync(sharedCssPath)
  ? fs.readFileSync(sharedCssPath, 'utf-8').trim()
  : '';

for (const block of page.blocks) {
  if (loadedTypes.has(block.type)) continue;
  loadedTypes.add(block.type);

  const cssFilePath = path.join(svelteBlocksDir, block.type, `${block.type}.styles.css`);
  if (!fs.existsSync(cssFilePath)) {
    process.stderr.write(`Error: missing styles file for block "${block.type}": ${cssFilePath}\n`);
    process.exit(1);
  }

  const content = fs.readFileSync(cssFilePath, 'utf-8').trim();
  aggregatedBlockCss += '\n' + content;
}

const result = renderPublishedPage(page, settings, aggregatedBlockCss);

const minified = result.css
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\s*([{}:;,>])\s*/g, '$1')
  .replace(/;}/g, '}')
  .trim();

fs.writeFileSync(path.join(outDir, 'index.html'), result.html, 'utf-8');
fs.writeFileSync(path.join(outDir, 'styles.css'), minified, 'utf-8');
