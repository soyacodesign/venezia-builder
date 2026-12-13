import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

describe('scripts/check-output.mjs (Gate 0 KB JS & Quality)', () => {
  const rootDir = process.cwd();
  const scriptPath = path.resolve(rootDir, 'scripts/check-output.mjs');

  function createTestFixture(files: Record<string, string>): string {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-test-'));
    for (const [relPath, content] of Object.entries(files)) {
      const fullPath = path.join(tmpDir, relPath);
      fs.mkdirSync(path.dirname(fullPath), { recursive: true });
      fs.writeFileSync(fullPath, content, 'utf-8');
    }
    return tmpDir;
  }

  function runGate(targetDir: string) {
    return spawnSync('node', [scriptPath, targetDir], {
      cwd: rootDir,
      encoding: 'utf-8',
    });
  }

  const validHtml = `<!doctype html>
<html>
<head>
  <title>Valid</title>
  <link rel="stylesheet" href="styles.css" />
  <script type="application/ld+json">{"@type":"WebSite","name":"Test"}</script>
</head>
<body>
  <main>
    <section id="h1" class="sb-hero sb-h1">
      <h1 class="sb-hero-title">Title</h1>
    </section>
  </main>
</body>
</html>`;

  const validCss = `
:root { --sb-c-primary: #000; }
.sb-hero { display: block; }
.sb-hero-title { font-size: 2rem; }
`;

  it('PASS: valid minimal output exits with code 0', () => {
    const dir = createTestFixture({
      'index.html': validHtml,
      'styles.css': validCss,
    });
    try {
      const res = runGate(dir);
      expect(res.status).toBe(0);
      expect(res.stdout).toContain('Gate PASS');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('FAIL (1): JS file in subdirectory fails gate', () => {
    const dir = createTestFixture({
      'index.html': validHtml,
      'styles.css': validCss,
      'sub/app.js': 'console.log("leak");',
    });
    try {
      const res = runGate(dir);
      expect(res.status).not.toBe(0);
      expect(res.stderr).toContain('JavaScript files found');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('FAIL (2): onclick inline handler fails gate', () => {
    const htmlWithOnclick = validHtml.replace(
      '<h1 class="sb-hero-title">Title</h1>',
      '<h1 class="sb-hero-title" onclick="x()">Title</h1>',
    );
    const dir = createTestFixture({
      'index.html': htmlWithOnclick,
      'styles.css': validCss,
    });
    try {
      const res = runGate(dir);
      expect(res.status).not.toBe(0);
      expect(res.stderr).toContain('Inline event handler found');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('FAIL (3): multiple h1 elements fail gate', () => {
    const htmlWithTwoH1 = validHtml.replace('</h1>', '</h1><h1 class="sb-hero-title">Second</h1>');
    const dir = createTestFixture({
      'index.html': htmlWithTwoH1,
      'styles.css': validCss,
    });
    try {
      const res = runGate(dir);
      expect(res.status).not.toBe(0);
      expect(res.stderr).toContain('Expected exactly one <h1>');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('FAIL (4a): script without type application/ld+json fails gate', () => {
    const badScriptHtml = validHtml.replace('type="application/ld+json"', 'type="text/javascript"');
    const dir = createTestFixture({
      'index.html': badScriptHtml,
      'styles.css': validCss,
    });
    try {
      const res = runGate(dir);
      expect(res.status).not.toBe(0);
      expect(res.stderr).toContain('Non-JSON-LD <script> found');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('FAIL (4b): script with src attribute fails gate', () => {
    const badScriptHtml = validHtml.replace(
      'type="application/ld+json"',
      'type="application/ld+json" src="leak.json"',
    );
    const dir = createTestFixture({
      'index.html': badScriptHtml,
      'styles.css': validCss,
    });
    try {
      const res = runGate(dir);
      expect(res.status).not.toBe(0);
      expect(res.stderr).toContain('<script> with src found');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('FAIL (5a): incompressible CSS exceeding 10 KB gzip fails gate', async () => {
    // Generar bytes pseudoaleatorios incompresibles para superar 10 KB en gzip
    const rand = (await import('node:crypto')).randomBytes(11000);
    const randomCss = validCss + '\n/* ' + rand.toString('base64') + ' */\n';
    const dir = createTestFixture({
      'index.html': validHtml,
      'styles.css': randomCss,
    });
    try {
      const res = runGate(dir);
      expect(res.status).not.toBe(0);
      expect(res.stderr).toContain('Total CSS gzip exceeds 10 KB budget');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('FAIL (5b): raw CSS exceeding 14 KB fails gate even if gzip is small', () => {
    // 15 KB de CSS altamente compresible: gzip < 10 KB pero crudo > 14 KB
    const repetitiveCss = validCss + '\n' + '.sb-rule { color: blue; margin: 0; }\n'.repeat(500);
    const dir = createTestFixture({
      'index.html': validHtml,
      'styles.css': repetitiveCss,
    });
    try {
      const res = runGate(dir);
      expect(res.status).not.toBe(0);
      expect(res.stderr).toContain('Raw CSS exceeds 14 KB reference');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('PASS: total CSS + HTML between 14 KB and 20 KB passes gate when raw CSS <= 14 KB', () => {
    // HTML grande con contenido trivial (p. ej. párrafos largos) superando 14 KB en total pero CSS pequeño
    const largeHtml = validHtml.replace('</main>', '<p>' + 'A'.repeat(16000) + '</p></main>');
    const dir = createTestFixture({
      'index.html': largeHtml,
      'styles.css': validCss,
    });
    try {
      const res = runGate(dir);
      expect(res.status).toBe(0);
      expect(res.stdout).toContain('Gate PASS');
      expect(res.stderr).toContain('Gate WARN (informational): CSS+HTML');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('FAIL (6): missing CSS rule for sb-* class used in HTML fails gate', () => {
    const htmlWithExtraClass = validHtml.replace(
      'class="sb-hero-title"',
      'class="sb-hero-title sb-hero-extra"',
    );
    const dir = createTestFixture({
      'index.html': htmlWithExtraClass,
      'styles.css': validCss,
    });
    try {
      const res = runGate(dir);
      expect(res.status).not.toBe(0);
      expect(res.stderr).toContain('CSS rule missing for class "sb-hero-extra"');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('FAIL (7): href with javascript: scheme fails gate', () => {
    const htmlWithJsHref = validHtml.replace(
      '</h1>',
      '</h1><a href="javascript:alert(1)">Click</a>',
    );
    const dir = createTestFixture({
      'index.html': htmlWithJsHref,
      'styles.css': validCss,
    });
    try {
      const res = runGate(dir);
      expect(res.status).not.toBe(0);
      expect(res.stderr).toContain('Forbidden URL scheme');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('FAIL (8): Svelte hydration comment marker fails gate', () => {
    const htmlWithComment = validHtml.replace('<main>', '<main><!--[-->');
    const dir = createTestFixture({
      'index.html': htmlWithComment,
      'styles.css': validCss,
    });
    try {
      const res = runGate(dir);
      expect(res.status).not.toBe(0);
      expect(res.stderr).toContain('Svelte hydration comment markers found');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('FAIL (9): CSS with // at line start fails gate', () => {
    const badCss = '// svelte/blocks/hero/hero.styles.css\n' + validCss;
    const dir = createTestFixture({
      'index.html': validHtml,
      'styles.css': badCss,
    });
    try {
      const res = runGate(dir);
      expect(res.status).not.toBe(0);
      expect(res.stderr).toContain('CSS contains "//" at line start');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('FAIL (10): CSS with unbalanced braces fails gate', () => {
    const badCss = validCss + '\n.sb-extra { color: red;';
    const dir = createTestFixture({
      'index.html': validHtml,
      'styles.css': badCss,
    });
    try {
      const res = runGate(dir);
      expect(res.status).not.toBe(0);
      expect(res.stderr).toContain('Unbalanced braces in CSS');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('FAIL (11): form with javascript: action fails gate', () => {
    const htmlWithBadAction = validHtml.replace(
      '</h1>',
      '</h1><form action="javascript:alert(1)"><button type="submit">Submit</button></form>',
    );
    const dir = createTestFixture({
      'index.html': htmlWithBadAction,
      'styles.css': validCss,
    });
    try {
      const res = runGate(dir);
      expect(res.status).not.toBe(0);
      expect(res.stderr).toContain('Forbidden URL scheme');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('FAIL (9.b): CSS with var(--sb-ghost) without fallback fails gate', () => {
    const badCss = validCss + '\n.sb-hero-title { color: var(--sb-ghost); }';
    const dir = createTestFixture({
      'index.html': validHtml,
      'styles.css': badCss,
    });
    try {
      const res = runGate(dir);
      expect(res.status).not.toBe(0);
      expect(res.stderr).toContain(
        'CSS references undefined custom property --sb-ghost without fallback',
      );
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('PASS: valid CSS with defined token or token with fallback does not fail', () => {
    const goodCss = `
:root { --sb-c-primary: #000; --sb-c-text: #333; }
.sb-hero { display: block; color: var(--sb-c-text); }
.sb-hero-title { font-size: 2rem; color: var(--sb-c-text, inherit); }
`;
    const dir = createTestFixture({
      'index.html': validHtml,
      'styles.css': goodCss,
    });
    try {
      const res = runGate(dir);
      expect(res.status).toBe(0);
      expect(res.stdout).toContain('Gate PASS');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('PASS: valid CSS with url("https://...") and content: "}" does not trigger false positives', () => {
    const cssWithQuotes =
      validCss +
      '\n.sb-icon::after { content: "}"; background: url("https://example.com/icon.png"); }\n';
    const dir = createTestFixture({
      'index.html': validHtml,
      'styles.css': cssWithQuotes,
    });
    try {
      const res = runGate(dir);
      expect(res.status).toBe(0);
      expect(res.stdout).toContain('Gate PASS');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
