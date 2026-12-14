#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { parse } from 'parse5';

const targetDir = process.argv[2] ?? path.resolve(process.cwd(), 'examples/published-output');

if (!fs.existsSync(targetDir)) {
  process.stderr.write(`Output directory not found: ${targetDir}\n`);
  process.exit(1);
}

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
    const typeAttr = (node.attrs || []).find((a) => a.name === 'type');
    const srcAttr = (node.attrs || []).find((a) => a.name === 'src');

    if (srcAttr) {
      process.stderr.write(`Gate FAIL: <script> with src found: ${srcAttr.value}\n`);
      process.exit(1);
    }

    if (!typeAttr || typeAttr.value !== 'application/ld+json') {
      process.stderr.write(
        `Gate FAIL: Non-JSON-LD <script> found: type=${typeAttr?.value ?? 'none'}\n`,
      );
      process.exit(1);
    }

    // Validar contenido JSON-LD
    let scriptText = '';
    for (const child of node.childNodes || []) {
      if (child.nodeName === '#text') {
        scriptText += child.value || '';
      }
    }
    try {
      const parsedJson = JSON.parse(scriptText);
      const nodes = Array.isArray(parsedJson) ? parsedJson : [parsedJson];
      for (const item of nodes) {
        if (!item || typeof item !== 'object' || !item['@type']) {
          process.stderr.write('Gate FAIL: JSON-LD missing required @type\n');
          process.exit(1);
        }
      }
    } catch (err) {
      process.stderr.write(`Gate FAIL: Invalid JSON in application/ld+json: ${String(err)}\n`);
      process.exit(1);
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

const cssPayload = Buffer.from(externalCssContent + '\n' + inlineCssContent, 'utf-8');
const gzipCssBytes = gzipSync(cssPayload).length;
const rawCssHtmlBytes = totalCssBytes + Buffer.byteLength(htmlContent, 'utf-8');
const totalGzipBytes = gzipSync(
  Buffer.concat([Buffer.from(htmlContent, 'utf-8'), cssPayload]),
).length;
const maxHtmlBytes = 50 * 1024;
const maxTotalGzipBytes = 8 * 1024;
const maxRawCssHtmlHardBytes = 20 * 1024;

if (Buffer.byteLength(htmlContent, 'utf-8') > maxHtmlBytes) {
  process.stderr.write(
    `Gate FAIL: HTML exceeds 50 KB budget (${Buffer.byteLength(htmlContent, 'utf-8')} bytes)\n`,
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

process.stdout.write(
  `Gate PASS: 0 KB JS, 1 h1, valid structure, CSS gzip ${gzipCssBytes} B / crudo ${totalCssBytes} B, HTML ${Buffer.byteLength(htmlContent, 'utf-8')} B, total gzip ${totalGzipBytes} B (CSS+HTML ${rawCssHtmlBytes} B)\n`,
);
process.exit(0);
