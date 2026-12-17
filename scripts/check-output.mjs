#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { parse } from 'parse5';

function gateFail(message) {
  process.stderr.write(`Gate FAIL: ${message}\n`);
  process.exit(1);
}

// CLI: node scripts/check-output.mjs [dir] [--islands <allowlist.json>]
let targetDir = null;
let islandsFile = null;
const cliArgs = process.argv.slice(2);
for (let index = 0; index < cliArgs.length; index += 1) {
  const arg = cliArgs[index];
  if (arg === '--islands') {
    islandsFile = cliArgs[index + 1] ?? null;
    index += 1;
    if (!islandsFile) gateFail('--islands requires a JSON allowlist file');
  } else if (arg.startsWith('--islands=')) {
    islandsFile = arg.slice('--islands='.length);
    if (!islandsFile) gateFail('--islands requires a JSON allowlist file');
  } else if (!targetDir) {
    targetDir = arg;
  } else {
    gateFail(`Unknown argument: ${arg}`);
  }
}
targetDir = targetDir ?? path.resolve(process.cwd(), 'examples/published-output');

if (!fs.existsSync(targetDir)) {
  process.stderr.write(`Output directory not found: ${targetDir}\n`);
  process.exit(1);
}

// Island allowlist (ADR-001). Strict 0 KB JS by default; islands are opt-in.
const ISLAND_ID_PATTERN = /^[a-z][a-z0-9_-]{0,63}$/;
const ISLAND_MARKER_ATTRIBUTE = 'data-venezia-island';
const DEFAULT_ISLAND_MAX_GZIP_BYTES = 8 * 1024;
const DEFAULT_TOTAL_ISLAND_MAX_GZIP_BYTES = 16 * 1024;
const ISLAND_KINDS = new Set(['first-party', 'third-party']);
const ISLAND_SOURCES = new Set(['inline', 'external']);
const ISLAND_CONSENTS = new Set(['analytics', 'marketing', 'necessary']);
const ISLAND_DECLARATION_KEYS = new Set([
  'id',
  'name',
  'kind',
  'source',
  'src',
  'purpose',
  'consent',
  'maxGzipBytes',
]);
const ISLAND_ALLOWLIST_KEYS = new Set([
  'version',
  'islands',
  'maxInlineGzipBytes',
  'maxTotalInlineGzipBytes',
]);

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasControlCharacters(value) {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code < 0x20 || code === 0x7f) return true;
  }
  return false;
}

function isSafeIslandText(value) {
  return (
    typeof value === 'string' &&
    value.trim().length > 0 &&
    value.length <= 200 &&
    !hasControlCharacters(value)
  );
}

function isSafeHttpsUrl(value) {
  if (typeof value !== 'string' || /[\s<>"'`\\]/.test(value) || hasControlCharacters(value)) {
    return false;
  }
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    return false;
  }
  return parsed.protocol === 'https:' && parsed.hostname.length > 0;
}

function isPositiveBudget(value) {
  return typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= 10_000_000;
}

function validateIslandDeclaration(input) {
  if (!isPlainObject(input)) gateFail('Invalid island allowlist: declaration must be an object');
  for (const key of Object.keys(input)) {
    if (!ISLAND_DECLARATION_KEYS.has(key)) {
      gateFail(`Invalid island allowlist: unknown island field "${key}"`);
    }
  }
  if (typeof input.id !== 'string' || !ISLAND_ID_PATTERN.test(input.id)) {
    gateFail('Invalid island allowlist: island id must match ^[a-z][a-z0-9_-]{0,63}$');
  }
  if (!isSafeIslandText(input.name) || !isSafeIslandText(input.purpose)) {
    gateFail(`Invalid island allowlist: island "${input.id}" needs name and purpose`);
  }
  if (typeof input.kind !== 'string' || !ISLAND_KINDS.has(input.kind)) {
    gateFail(`Invalid island allowlist: island "${input.id}" has an invalid kind`);
  }
  if (typeof input.source !== 'string' || !ISLAND_SOURCES.has(input.source)) {
    gateFail(`Invalid island allowlist: island "${input.id}" has an invalid source`);
  }
  if (
    input.consent !== undefined &&
    (typeof input.consent !== 'string' || !ISLAND_CONSENTS.has(input.consent))
  ) {
    gateFail(`Invalid island allowlist: island "${input.id}" has an invalid consent`);
  }
  if (input.source === 'external') {
    if (!isSafeHttpsUrl(input.src)) {
      gateFail(`Invalid island allowlist: external island "${input.id}" requires an HTTPS src`);
    }
  } else if (input.src !== undefined) {
    gateFail(`Invalid island allowlist: inline island "${input.id}" must not declare src`);
  }
  if (input.maxGzipBytes !== undefined && !isPositiveBudget(input.maxGzipBytes)) {
    gateFail(`Invalid island allowlist: island "${input.id}" maxGzipBytes is invalid`);
  }
  return { ...input };
}

function loadIslandAllowlist(file) {
  let raw;
  try {
    raw = fs.readFileSync(file, 'utf-8');
  } catch {
    gateFail(`Island allowlist not found: ${file}`);
  }
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    gateFail('Island allowlist is not valid JSON');
  }
  if (!isPlainObject(parsed)) gateFail('Invalid island allowlist: must be an object');
  for (const key of Object.keys(parsed)) {
    if (!ISLAND_ALLOWLIST_KEYS.has(key)) {
      gateFail(`Invalid island allowlist: unknown field "${key}"`);
    }
  }
  if (parsed.version !== 1) gateFail('Invalid island allowlist: version must be 1');
  if (!Array.isArray(parsed.islands) || parsed.islands.length > 50) {
    gateFail('Invalid island allowlist: islands must be an array (max 50)');
  }
  const islands = new Map();
  for (const entry of parsed.islands) {
    const declaration = validateIslandDeclaration(entry);
    if (islands.has(declaration.id)) {
      gateFail(`Invalid island allowlist: duplicate island id "${declaration.id}"`);
    }
    islands.set(declaration.id, declaration);
  }
  const maxInline =
    parsed.maxInlineGzipBytes === undefined
      ? DEFAULT_ISLAND_MAX_GZIP_BYTES
      : parsed.maxInlineGzipBytes;
  const maxTotal =
    parsed.maxTotalInlineGzipBytes === undefined
      ? DEFAULT_TOTAL_ISLAND_MAX_GZIP_BYTES
      : parsed.maxTotalInlineGzipBytes;
  if (!isPositiveBudget(maxInline)) {
    gateFail('Invalid island allowlist: maxInlineGzipBytes is invalid');
  }
  if (!isPositiveBudget(maxTotal)) {
    gateFail('Invalid island allowlist: maxTotalInlineGzipBytes is invalid');
  }
  if (maxTotal < maxInline) {
    gateFail(
      'Invalid island allowlist: maxTotalInlineGzipBytes cannot be lower than maxInlineGzipBytes',
    );
  }
  return { islands, maxInline, maxTotal };
}

const islandAllowlist = islandsFile ? loadIslandAllowlist(islandsFile) : null;
const usedIslands = new Map();
let totalInlineIslandGzipBytes = 0;
let inlineIslandCount = 0;
let externalIslandCount = 0;

// 1. Recorrido recursivo de archivos
function getFilesRecursively(dir) {
  let results = [];
  const list = fs.readdirSync(dir, { withFileTypes: true });
  for (const dirent of list) {
    const fullPath = path.join(dir, dirent.name);
    if (dirent.isDirectory()) {
      results = results.concat(getFilesRecursively(fullPath));
    } else if (dirent.isFile()) {
      results.push(fullPath);
    }
  }
  return results;
}

const allFiles = getFilesRecursively(targetDir);

// 1. Cero archivos .js, .mjs o .cjs a cualquier profundidad
const jsFiles = allFiles.filter(
  (f) => f.endsWith('.js') || f.endsWith('.mjs') || f.endsWith('.cjs'),
);
if (jsFiles.length > 0) {
  process.stderr.write(`Gate FAIL: JavaScript files found in output: ${jsFiles.join(', ')}\n`);
  process.exit(1);
}

const htmlFile = path.join(targetDir, 'index.html');
if (!fs.existsSync(htmlFile)) {
  process.stderr.write(`Gate FAIL: index.html not found in ${targetDir}\n`);
  process.exit(1);
}

const htmlContent = fs.readFileSync(htmlFile, 'utf-8');

// Marcadores de hidratación Svelte
if (/<!--\[|<!--\]/.test(htmlContent)) {
  process.stderr.write('Gate FAIL: Svelte hydration comment markers found in HTML\n');
  process.exit(1);
}

// 2. Parse HTML con parse5
let document;
try {
  document = parse(htmlContent);
} catch (e) {
  process.stderr.write(`Gate FAIL: HTML parse error: ${String(e)}\n`);
  process.exit(1);
}

// Recorrido de AST para verificar:
// - Cero <script> salvo type="application/ld+json" y sin src
// - JSON-LD parseable con @type
// - Cero on*= attributes
// - Cero href/src con javascript:, data:, vbscript:
// - Headings: exactamente un <h1> y sin saltos de nivel
// - Recolectar ids y tokens de clase sb-*
let h1Count = 0;
const headingsSequence = [];
let inlineCssContent = '';
const documentIds = new Set();
const sbClassesUsed = new Set();

function walk(node) {
  if (node.nodeName === 'h1') h1Count += 1;
  if (/^h[1-6]$/.test(node.nodeName)) {
    headingsSequence.push(Number.parseInt(node.nodeName.slice(1), 10));
  }

  if (node.nodeName === 'style') {
    for (const child of node.childNodes || []) {
      if (child.nodeName === '#text') {
        inlineCssContent += child.value || '';
      }
    }
  }

  if (node.nodeName === 'img') {
    const attrs = new Map((node.attrs || []).map((attr) => [attr.name, attr.value]));
    for (const required of ['alt', 'width', 'height', 'loading', 'decoding']) {
      if (!attrs.has(required)) {
        process.stderr.write(`Gate FAIL: <img> missing ${required} attribute\n`);
        process.exit(1);
      }
    }
    if (attrs.get('loading') !== 'lazy') {
      process.stderr.write('Gate FAIL: <img> must use loading="lazy"\n');
      process.exit(1);
    }
    if (attrs.get('decoding') !== 'async') {
      process.stderr.write('Gate FAIL: <img> must use decoding="async"\n');
      process.exit(1);
    }
  }

  if (node.nodeName === 'link') {
    const attrs = new Map((node.attrs || []).map((attr) => [attr.name, attr.value]));
    const rel = attrs.get('rel') ?? '';
    const href = attrs.get('href') ?? '';
    if (rel.includes('stylesheet') && /^https?:/i.test(href)) {
      process.stderr.write(`Gate FAIL: external stylesheet is not allowed: ${href}\n`);
      process.exit(1);
    }
  }

  if (node.nodeName === 'script') {
    const attrs = new Map((node.attrs || []).map((attr) => [attr.name, attr.value]));
    const typeAttr = attrs.get('type');
    const srcAttr = attrs.get('src');
    const markerAttr = attrs.get(ISLAND_MARKER_ATTRIBUTE);

    let scriptText = '';
    for (const child of node.childNodes || []) {
      if (child.nodeName === '#text') {
        scriptText += child.value || '';
      }
    }

    if (typeAttr === 'application/ld+json' && !markerAttr) {
      if (srcAttr !== undefined) {
        gateFail(`<script> with src found: ${srcAttr}`);
      }

      // Validar contenido JSON-LD
      try {
        const parsedJson = JSON.parse(scriptText);
        const nodes = Array.isArray(parsedJson) ? parsedJson : [parsedJson];
        for (const item of nodes) {
          if (!item || typeof item !== 'object' || !item['@type']) {
            gateFail('JSON-LD missing required @type');
          }
        }
      } catch (err) {
        gateFail(`Invalid JSON in application/ld+json: ${String(err)}`);
      }
    } else if (!markerAttr) {
      if (srcAttr !== undefined) {
        gateFail(`<script> with src found: ${srcAttr}`);
      }
      gateFail(`Non-JSON-LD <script> found: type=${typeAttr ?? 'none'}`);
    } else {
      const islandId = markerAttr.trim();
      const declaration = islandAllowlist?.islands.get(islandId);
      if (!islandAllowlist) {
        gateFail(`Island script "${islandId}" is not allowed without an island allowlist`);
      }
      if (!declaration) {
        gateFail(`Undeclared island script "${islandId}"`);
      }
      if (usedIslands.has(islandId)) {
        gateFail(`Duplicate island script "${islandId}"`);
      }
      if (srcAttr !== undefined) {
        if (declaration.source !== 'external') {
          gateFail(`Island "${islandId}" is declared inline but uses src`);
        }
        if (srcAttr !== declaration.src) {
          gateFail(`Island "${islandId}" script src does not match its declaration`);
        }
        if (scriptText.trim().length > 0) {
          gateFail(`External island "${islandId}" must not contain inline script`);
        }
        externalIslandCount += 1;
        usedIslands.set(islandId, { source: 'external' });
      } else {
        if (declaration.source !== 'inline') {
          gateFail(`Island "${islandId}" is declared external but has no src`);
        }
        const gzipBytes = gzipSync(Buffer.from(scriptText, 'utf-8')).length;
        const perIslandBudget =
          declaration.maxGzipBytes ?? islandAllowlist.maxInline ?? DEFAULT_ISLAND_MAX_GZIP_BYTES;
        if (gzipBytes > perIslandBudget) {
          gateFail(
            `Island "${islandId}" inline gzip exceeds budget (${gzipBytes} B > ${perIslandBudget} B)`,
          );
        }
        totalInlineIslandGzipBytes += gzipBytes;
        inlineIslandCount += 1;
        usedIslands.set(islandId, { source: 'inline', gzipBytes });
      }
    }
  }

  for (const attr of node.attrs || []) {
    if (attr.name === 'id' && attr.value) {
      documentIds.add(attr.value.trim());
    }

    if (attr.name === 'class' && attr.value) {
      const tokens = attr.value.trim().split(/\s+/);
      for (const token of tokens) {
        if (token.startsWith('sb-')) {
          sbClassesUsed.add(token);
        }
      }
    }

    if (/^on[a-z]+/i.test(attr.name)) {
      process.stderr.write(
        `Gate FAIL: Inline event handler found on <${node.nodeName}>: ${attr.name}\n`,
      );
      process.exit(1);
    }

    if (attr.name === 'href' || attr.name === 'src' || attr.name === 'action') {
      const val = attr.value.trim().toLowerCase();
      if (val.startsWith('javascript:') || val.startsWith('vbscript:') || val.startsWith('data:')) {
        process.stderr.write(
          `Gate FAIL: Forbidden URL scheme in <${node.nodeName} ${attr.name}="${attr.value}">\n`,
        );
        process.exit(1);
      }
    }
  }

  for (const child of node.childNodes || []) {
    walk(child);
  }
}

walk(document);

if (h1Count !== 1) {
  process.stderr.write(`Gate FAIL: Expected exactly one <h1>, found ${h1Count}\n`);
  process.exit(1);
}

// Verificar saltos de nivel en headings
for (let i = 1; i < headingsSequence.length; i += 1) {
  const prev = headingsSequence[i - 1];
  const curr = headingsSequence[i];
  if (curr > prev + 1) {
    process.stderr.write(`Gate FAIL: Heading level skipped from h${prev} to h${curr}\n`);
    process.exit(1);
  }
}

// 3. Presupuesto CSS (I8-20): gzip <= 10240 B (promesa) y CSS + HTML crudo <= 14336 B (CWND 14 KB)
let externalCssContent = '';
for (const file of allFiles) {
  if (file.endsWith('.css')) {
    externalCssContent += fs.readFileSync(file, 'utf-8') + '\n';
  }
}

const totalCssBytes =
  Buffer.byteLength(externalCssContent, 'utf-8') + Buffer.byteLength(inlineCssContent, 'utf-8');
const maxGzipCssBytes = 10 * 1024; // 10240 B
const maxRawCssHtmlBytes = 14 * 1024; // 14336 B

if (totalCssBytes === 0) {
  process.stderr.write(
    'Gate FAIL: No CSS found in published output (<link rel="stylesheet"> or <style>)\n',
  );
  process.exit(1);
}

// HTML/CSS budgets measure the static core: declared island script bodies are
// budgeted separately by island rules (ADR-001).
const coreHtmlContent = htmlContent.replace(
  /<script\b[^>]*data-venezia-island\b[^>]*>[\s\S]*?<\/script>/gi,
  '',
);
const cssPayload = Buffer.from(externalCssContent + '\n' + inlineCssContent, 'utf-8');
const gzipCssBytes = gzipSync(cssPayload).length;
const rawCssHtmlBytes = totalCssBytes + Buffer.byteLength(coreHtmlContent, 'utf-8');
const totalGzipBytes = gzipSync(
  Buffer.concat([Buffer.from(coreHtmlContent, 'utf-8'), cssPayload]),
).length;
const maxHtmlBytes = 50 * 1024;
const maxTotalGzipBytes = 8 * 1024;
const maxRawCssHtmlHardBytes = 20 * 1024;

if (Buffer.byteLength(coreHtmlContent, 'utf-8') > maxHtmlBytes) {
  process.stderr.write(
    `Gate FAIL: HTML exceeds 50 KB budget (${Buffer.byteLength(coreHtmlContent, 'utf-8')} bytes)\n`,
  );
  process.exit(1);
}

if (gzipCssBytes > maxGzipCssBytes) {
  process.stderr.write(
    `Gate FAIL: Total CSS gzip exceeds 10 KB budget (${gzipCssBytes} bytes > ${maxGzipCssBytes} bytes; raw CSS: ${totalCssBytes} bytes)\n`,
  );
  process.exit(1);
}

if (totalGzipBytes > maxTotalGzipBytes) {
  process.stderr.write(
    `Gate FAIL: HTML+CSS gzip exceeds 8 KB budget (${totalGzipBytes} bytes > ${maxTotalGzipBytes} bytes)\n`,
  );
  process.exit(1);
}

if (rawCssHtmlBytes > maxRawCssHtmlHardBytes) {
  process.stderr.write(
    `Gate FAIL: CSS+HTML exceeds 20 KB hard budget (${rawCssHtmlBytes} bytes > ${maxRawCssHtmlHardBytes} bytes)\n`,
  );
  process.exit(1);
}

// Presupuesto total de islas inline declaradas (ADR-001)
if (islandAllowlist && totalInlineIslandGzipBytes > islandAllowlist.maxTotal) {
  gateFail(
    `Total inline island gzip exceeds budget (${totalInlineIslandGzipBytes} B > ${islandAllowlist.maxTotal} B)`,
  );
}

// I8-23: el bloqueo crudo se aplica al CSS; CSS+HTML es referencia informativa
if (totalCssBytes > maxRawCssHtmlBytes) {
  process.stderr.write(
    `Gate FAIL: Raw CSS exceeds 14 KB reference (${totalCssBytes} B > ${maxRawCssHtmlBytes} B)\n`,
  );
  process.exit(1);
}
if (rawCssHtmlBytes > maxRawCssHtmlBytes) {
  process.stderr.write(
    `Gate WARN (informational): CSS+HTML ${rawCssHtmlBytes} B exceeds the 14 KB initial-window reference\n`,
  );
}

// Sintaxis CSS: comentarios '//' no existen en CSS y descartan la regla siguiente
const combinedCss = externalCssContent + '\n' + inlineCssContent;

const defined = new Set(
  [...combinedCss.matchAll(/--sb-[a-z0-9-]+\s*:/g)].map((m) => m[0].replace(/\s*:$/, '')),
);
const withFallback = new Set(
  [...combinedCss.matchAll(/var\(\s*(--sb-[a-z0-9-]+)\s*,/g)].map((m) => m[1]),
);
for (const m of combinedCss.matchAll(/var\(\s*(--sb-[a-z0-9-]+)\s*\)/g)) {
  if (!defined.has(m[1]) && !withFallback.has(m[1])) {
    process.stderr.write(
      `Gate FAIL: CSS references undefined custom property ${m[1]} without fallback\n`,
    );
    process.exit(1);
  }
}

if (/^\s*\/\//m.test(combinedCss)) {
  process.stderr.write(
    'Gate FAIL: CSS contains "//" at line start (invalid CSS; rule after it is dropped)\n',
  );
  process.exit(1);
}

// Balance de llaves, ignorando comentarios y strings
function bracesBalanced(css) {
  let depth = 0;
  let i = 0;
  let quote = null;
  while (i < css.length) {
    const c = css[i];
    const n = css[i + 1];
    if (quote) {
      if (c === '\\') {
        i += 2;
        continue;
      }
      if (c === quote) quote = null;
      i += 1;
      continue;
    }
    if (c === '"' || c === "'") {
      quote = c;
      i += 1;
      continue;
    }
    if (c === '/' && n === '*') {
      i = css.indexOf('*/', i + 2);
      if (i === -1) return false;
      i += 2;
      continue;
    }
    if (c === '{') depth += 1;
    if (c === '}') {
      depth -= 1;
      if (depth < 0) return false;
    }
    i += 1;
  }
  return depth === 0;
}

if (!bracesBalanced(combinedCss)) {
  process.stderr.write('Gate FAIL: Unbalanced braces in CSS\n');
  process.exit(1);
}

// Cobertura de clases sb-*
for (const token of sbClassesUsed) {
  // Si es la clase de instancia sb-<id> de un id presente en el documento, se omite
  if (token.startsWith('sb-')) {
    const potentialId = token.slice(3);
    if (documentIds.has(potentialId)) {
      continue;
    }
  }

  // Verificar si la clase aparece como selector en el CSS (.token)
  const classRegex = new RegExp(`\\.${escapeRegex(token)}(?=[\\s.#:\\[>,{]|$)`);
  if (!classRegex.test(combinedCss)) {
    process.stderr.write(`Gate FAIL: CSS rule missing for class "${token}" used in HTML\n`);
    process.exit(1);
  }
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const islandSummary =
  inlineIslandCount + externalIslandCount > 0
    ? `, declared islands: ${inlineIslandCount} inline (${totalInlineIslandGzipBytes} B gzip), ${externalIslandCount} external`
    : '';
process.stdout.write(
  `Gate PASS: 0 KB JS, 1 h1, valid structure, CSS gzip ${gzipCssBytes} B / crudo ${totalCssBytes} B, HTML ${Buffer.byteLength(coreHtmlContent, 'utf-8')} B, total gzip ${totalGzipBytes} B (CSS+HTML ${rawCssHtmlBytes} B)${islandSummary}\n`,
);
process.exit(0);
