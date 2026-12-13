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

const result = renderPublishedPage(page, settings);

const minified = result.css
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\s*([{}:;,>])\s*/g, '$1')
  .replace(/;}/g, '}')
  .trim();

fs.writeFileSync(path.join(outDir, 'index.html'), result.html, 'utf-8');
fs.writeFileSync(path.join(outDir, 'styles.css'), minified, 'utf-8');
