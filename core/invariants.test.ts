// core/invariants.test.ts
import { describe, it, expect } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Eliminación de comentarios consciente de literales (string literals).
 * Máquina de estados simple para comillas simples, dobles y template literals (respetando escapes).
 */
export function stripComments(code: string): string {
  let result = '';
  let i = 0;
  const n = code.length;
  let inString: null | "'" | '"' | '`' = null;
  let lastNonWhitespace = '';

  while (i < n) {
    const char = code[i]!;

    if (inString !== null) {
      result += char;
      if (char === '\\') {
        // saltar siguiente caracter escapado dentro del string
        if (i + 1 < n) {
          result += code[i + 1]!;
          i += 2;
          continue;
        }
      } else if (char === inString) {
        inString = null;
      }
      i += 1;
      continue;
    }

    // No estamos en string
    if (char === "'" || char === '"' || char === '`') {
      inString = char;
      result += char;
      lastNonWhitespace = char;
      i += 1;
      continue;
    }

    if (char === '/' && i + 1 < n) {
      const next = code[i + 1]!;
      if (next === '/') {
        // Comentario de línea: saltar hasta \n o fin
        i += 2;
        while (i < n && code[i] !== '\n') {
          i += 1;
        }
        continue;
      } else if (next === '*') {
        // Comentario de bloque: saltar hasta */
        i += 2;
        while (i + 1 < n && !(code[i] === '*' && code[i + 1] === '/')) {
          i += 1;
        }
        i += 2; // saltar */
        continue;
      } else if (lastNonWhitespace === '' || '=(,:[!&|?{};+*-%<>~^'.includes(lastNonWhitespace)) {
        // Literal Regex: saltar hasta '/' respetando clases [...] y escapes
        result += char;
        i += 1;
        let inClass = false;
        while (i < n) {
          const rChar = code[i]!;
          result += rChar;
          if (rChar === '\\') {
            if (i + 1 < n) {
              result += code[i + 1]!;
              i += 2;
              continue;
            }
          } else if (rChar === '[') {
            inClass = true;
          } else if (rChar === ']' && inClass) {
            inClass = false;
          } else if (rChar === '/' && !inClass) {
            i += 1;
            // consumir flags
            while (i < n && /[a-z]/i.test(code[i]!)) {
              result += code[i]!;
              i += 1;
            }
            break;
          }
          i += 1;
        }
        lastNonWhitespace = '/';
        continue;
      }
    }

    result += char;
    if (!/\s/.test(char)) {
      lastNonWhitespace = char;
    }
    i += 1;
  }

  return result;
}

function getFilesRecursively(dir: string, excludeTests = true): string[] {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  let files: string[] = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files = files.concat(getFilesRecursively(fullPath, excludeTests));
    } else if (entry.isFile() && (entry.name.endsWith('.ts') || entry.name.endsWith('.svelte'))) {
      if (excludeTests && entry.name.endsWith('.test.ts')) {
        continue;
      }
      files.push(fullPath);
    }
  }

  return files;
}

describe('Invariants Enforcement (I1 & I2)', () => {
  const rootDir = fileURLToPath(new URL('..', import.meta.url));
  const coreDir = path.resolve(rootDir, 'core');
  const svelteDir = path.resolve(rootDir, 'svelte');

  const i1Patterns = [
    /from\s+['"]svelte(\/.*)?['"]/,
    /from\s+['"]node:.*['"]/,
    /\b(window|document|localStorage|navigator)\s*\./,
    /\bglobalThis\s*\[\s*['"](window|document|localStorage|navigator)['"]\s*\]/,
    /\bfetch\s*\(/,
  ];

  // {@html} prohibido en todo core/ y svelte/ sin excepción
  const htmlPatterns = [/\{@html\b/];

  // Handlers inline de evento prohibidos solo en output publicado (core/** y svelte/blocks/**)
  const inlineHandlerPatterns = [/<[^>]+\son[a-z]+\s*=/i, /\son[a-z]+\s*=\s*['"{]/i];

  // El contenido de <style> es CSS crudo: una interpolación se descarta en silencio en vez de renderizarse
  const styleInterpolationPatterns = [/<style\b[^>]*>\s*\{/];

  // I6: funciones CSS diferidas — prohibidas en el CSS de los bloques (el tamaño fluido va por StyleProps)
  const blockCssFunctionPatterns = [/\b(calc|clamp|min|max)\s*\(/];

  function isBlockPath(filePath: string): boolean {
    return filePath.startsWith(path.resolve(svelteDir, 'blocks'));
  }

  // Allowlist de directorios de aplicación cliente exentos de la restricción de inlineHandlerPatterns
  const exemptClientDirs = [
    path.resolve(svelteDir, 'editor'),
    path.resolve(svelteDir, 'settings'),
    path.resolve(svelteDir, 'controls'),
    path.resolve(svelteDir, 'stores'),
    path.resolve(svelteDir, 'i18n'),
    path.resolve(svelteDir, 'media'),
    path.resolve(svelteDir, 'templates'),
  ];

  // Exención I8-11: svelte/blocks/<type>/editor/**
  const blockEditorPattern = new RegExp(
    `\\${path.sep}blocks\\${path.sep}[^\\${path.sep}]+\\${path.sep}editor\\${path.sep}`,
  );

  function isExemptFromHandlers(filePath: string): boolean {
    if (exemptClientDirs.some((exemptDir) => filePath.startsWith(exemptDir))) return true;
    return blockEditorPattern.test(filePath);
  }

  it('I1: core/ (runtime) NUNCA importa Svelte, node:*, ni accede a APIs de browser/runtime', () => {
    const coreFiles = getFilesRecursively(coreDir, true);
    expect(coreFiles.length).toBeGreaterThan(0);

    for (const file of coreFiles) {
      const rawContent = fs.readFileSync(file, 'utf-8');
      const content = stripComments(rawContent);
      for (const pattern of i1Patterns) {
        const match = pattern.exec(content);
        expect(
          match,
          `File ${path.relative(rootDir, file)} violates I1 with pattern ${pattern.toString()}`,
        ).toBeNull();
      }
    }
  });

  it('I2 ({@html}): core/ y svelte/ NUNCA contienen {@html}', () => {
    const allFiles = [
      ...getFilesRecursively(coreDir, true),
      ...getFilesRecursively(svelteDir, true),
    ];

    for (const file of allFiles) {
      const rawContent = fs.readFileSync(file, 'utf-8');
      const content = stripComments(rawContent);
      for (const pattern of htmlPatterns) {
        const match = pattern.exec(content);
        expect(
          match,
          `File ${path.relative(rootDir, file)} violates I2 ({@html}) with pattern ${pattern.toString()}`,
        ).toBeNull();
      }
    }
  });

  it('I2 (handlers inline): core/ y código de output publicado NUNCA contienen on*=', () => {
    const publishedOutputFiles = [
      ...getFilesRecursively(coreDir, true),
      ...getFilesRecursively(svelteDir, true).filter((f) => !isExemptFromHandlers(f)),
    ];

    for (const file of publishedOutputFiles) {
      const rawContent = fs.readFileSync(file, 'utf-8');
      const content = stripComments(rawContent);
      for (const pattern of inlineHandlerPatterns) {
        const match = pattern.exec(content);
        expect(
          match,
          `File ${path.relative(rootDir, file)} violates I2 (inline handlers) with pattern ${pattern.toString()}`,
        ).toBeNull();
      }
    }
  });

  // Self-tests obligatorios de los patrones y stripComments
  it('Self-test F6 & stripComments: respeta literales de string con barras y comentarios reales', () => {
    // Fixture F6: URL que contiene // dentro de string literal no debe truncar el resto del código
    const f6Code = 'const u = "https://a"; const w = window.location;';
    const strippedF6 = stripComments(f6Code);
    expect(i1Patterns.some((p) => p.test(strippedF6))).toBe(true);

    // Comentario real de línea sí se elimina
    const commentCode = 'const x = 1; // no uses window.location aquí\nconst y = 2;';
    const strippedComment = stripComments(commentCode);
    expect(i1Patterns.some((p) => p.test(strippedComment))).toBe(false);

    // Comentario de bloque sí se elimina
    const blockCode = 'const x = 1; /* window.alert(1) */ const y = 2;';
    const strippedBlock = stripComments(blockCode);
    expect(i1Patterns.some((p) => p.test(strippedBlock))).toBe(false);
  });

  it('Self-test de patrones I1: detecta violaciones reales y no falsos positivos en comentarios o variables', () => {
    const positiveFixtures = [
      "import { onMount } from 'svelte'",
      "import * as fs from 'node:fs'",
      'const x = window.location.href;',
      'const d = document.body;',
      "const s = globalThis['document'];",
      "const l = globalThis['localStorage'];",
      'fetch("https://api.example.com")',
    ];

    for (const fixture of positiveFixtures) {
      const detected = i1Patterns.some((p) => p.test(fixture));
      expect(detected, `Pattern should detect positive fixture: "${fixture}"`).toBe(true);
    }

    const negativeFixtures = [
      '// window is not available here',
      '/* document access is forbidden */',
      'const windowSize = 100;',
      'const documentTitle = "hello";',
      'const myFetchFunction = () => {};',
      'const R = /["\']/; // no uses window.location aquí',
    ];

    for (const fixture of negativeFixtures) {
      const stripped = stripComments(fixture);
      const detected = i1Patterns.some((p) => p.test(stripped));
      expect(detected, `Pattern should NOT detect negative fixture: "${fixture}"`).toBe(false);
    }
  });

  it('I2 (style): ningún <style> contiene interpolación; usar bind:this + textContent', () => {
    const allFiles = [
      ...getFilesRecursively(coreDir, true),
      ...getFilesRecursively(svelteDir, true),
    ];
    for (const file of allFiles) {
      const content = stripComments(fs.readFileSync(file, 'utf-8'));
      for (const pattern of styleInterpolationPatterns) {
        expect(
          pattern.exec(content),
          `File ${path.relative(rootDir, file)} interpola dentro de <style>`,
        ).toBeNull();
      }
    }
  });

  it('Self-test de patrones I2 y ámbito: bloquea {@html} en todo ámbito y handlers solo en output publicado', () => {
    // {@html} debe bloquearse en cualquier ruta (incluso settings)
    const htmlFixture = '<section>{@html raw}</section>';
    expect(htmlPatterns.some((p) => p.test(htmlFixture))).toBe(true);

    // Renderer con inline handler debe ser detectado por inlineHandlerPatterns
    const rendererErrorFixture = '<img src="https://x/a.png" onerror="evil()" />';
    expect(inlineHandlerPatterns.some((p) => p.test(rendererErrorFixture))).toBe(true);

    // Botón de settings con onclick: detectado por el regex de handler pero exento por ruta
    const settingsButton = '<button onclick={() => count++}>';
    const fakeSettingsPath = path.resolve(svelteDir, 'settings', 'SiteSettingsPanel.svelte');
    expect(isExemptFromHandlers(fakeSettingsPath)).toBe(true);
    expect(inlineHandlerPatterns.some((p) => p.test(settingsButton))).toBe(true);

    // Ruta de renderer NO está exenta
    const fakeRendererPath = path.resolve(svelteDir, 'blocks', 'hero', 'HeroRenderer.svelte');
    expect(isExemptFromHandlers(fakeRendererPath)).toBe(false);

    // Ruta de editor de bloque SÍ está exenta (I8-11)
    const fakeEditorPath = path.resolve(svelteDir, 'blocks', 'hero', 'editor', 'HeroEditor.svelte');
    expect(isExemptFromHandlers(fakeEditorPath)).toBe(true);

    // Handler en ruta de renderer sigue bloqueado
    expect(inlineHandlerPatterns.some((p) => p.test(rendererErrorFixture))).toBe(true);

    // Interpolación en style detectada
    const badStyle = '<style>{css}</style>';
    expect(styleInterpolationPatterns.some((p) => p.test(badStyle))).toBe(true);

    // bind:this en style vacío no detectado
    const goodStyle = '<style bind:this={el}></style>';
    expect(styleInterpolationPatterns.some((p) => p.test(goodStyle))).toBe(false);
  });

  it('I6: svelte/blocks/** NUNCA contiene funciones CSS diferidas (calc/clamp/min/max)', () => {
    const blockFiles = getFilesRecursively(path.resolve(svelteDir, 'blocks'), true);
    expect(blockFiles.length).toBeGreaterThan(0);

    for (const file of blockFiles) {
      const rawContent = fs.readFileSync(file, 'utf-8');
      const content = stripComments(rawContent);
      for (const pattern of blockCssFunctionPatterns) {
        const match = pattern.exec(content);
        expect(
          match,
          `File ${path.relative(rootDir, file)} violates I6 (deferred CSS functions) with pattern ${pattern.toString()}`,
        ).toBeNull();
      }
    }
  });

  it('Self-test de I6: detecta funciones CSS diferidas y no falsos positivos en media queries o vars', () => {
    // Detectado
    const badClamp = 'font-size: clamp(1rem, 2vw, 2rem);';
    expect(blockCssFunctionPatterns.some((p) => p.test(badClamp))).toBe(true);

    const badCalc = 'width: calc(100% - 20px);';
    expect(blockCssFunctionPatterns.some((p) => p.test(badCalc))).toBe(true);

    // No detectado
    const validMedia = '@media (max-width: 768px)';
    expect(blockCssFunctionPatterns.some((p) => p.test(validMedia))).toBe(false);

    const validVar = 'var(--sb-x, 1px)';
    expect(blockCssFunctionPatterns.some((p) => p.test(validVar))).toBe(false);

    // Helper isBlockPath test
    expect(isBlockPath(path.resolve(svelteDir, 'blocks', 'hero', 'HeroRenderer.svelte'))).toBe(
      true,
    );
    expect(isBlockPath(path.resolve(svelteDir, 'editor', 'Canvas.svelte'))).toBe(false);
  });
});
