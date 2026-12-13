import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

interface PackageJson {
  files?: string[];
  exports?: Record<string, string | Record<string, string>>;
  peerDependencies?: Record<string, string>;
  svelte?: string;
}

const root = process.cwd();
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf-8')) as PackageJson;

function exportTargets(exports: PackageJson['exports']): string[] {
  const targets: string[] = [];

  for (const entry of Object.values(exports ?? {})) {
    if (typeof entry === 'string') {
      targets.push(entry);
      continue;
    }
    for (const target of Object.values(entry)) {
      if (typeof target === 'string') targets.push(target);
    }
  }

  return targets;
}

describe('package.json packaging', () => {
  it('points every export to an existing file', () => {
    for (const target of exportTargets(pkg.exports)) {
      if (target.includes('*')) continue;
      // The full Svelte build is produced by `build:root` during verify.
      if (target.startsWith('./dist/svelte/')) continue;
      expect(fs.existsSync(path.join(root, target)), `missing export target: ${target}`).toBe(true);
    }
  });

  it('keeps wildcard exports resolvable', () => {
    const wildcard = pkg.exports?.['./templates/*.json'];
    expect(wildcard).toBe('./dist/templates/*.json');

    const templates = fs
      .readdirSync(path.join(root, 'templates'))
      .filter((file) => file.endsWith('.json'));
    expect(templates.length).toBeGreaterThan(0);
  });

  it('exports the Supabase adapter from the compiled dist', () => {
    expect(pkg.exports?.['./adapters/supabase']).toEqual({
      types: './dist/adapters/supabaseAdapter.d.ts',
      default: './dist/adapters/supabaseAdapter.js',
    });
  });

  it('exports the runtime from compiled core', () => {
    expect(pkg.exports?.['./core']).toEqual({
      types: './dist/core/index.d.ts',
      default: './dist/core/index.js',
    });
  });

  it('points the root at the built Svelte package', () => {
    expect(pkg.svelte).toBe('./dist/svelte/index.js');
    expect(pkg.exports?.['.']).toEqual({
      types: './dist/svelte/index.d.ts',
      svelte: './dist/svelte/index.js',
      default: './dist/svelte/index.js',
    });
  });

  it('declares svelte as a peer dependency and ships only dist assets', () => {
    expect(pkg.peerDependencies?.svelte).toBeTruthy();
    expect(pkg.files).toContain('dist');
    expect(pkg.files).not.toContain('core');
    expect(pkg.files).not.toContain('svelte');
  });
});
