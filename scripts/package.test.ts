import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

interface PackageJson {
  files?: string[];
  exports?: Record<string, string | Record<string, string>>;
  peerDependencies?: Record<string, string>;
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
      expect(fs.existsSync(path.join(root, target)), `missing export target: ${target}`).toBe(true);
    }
  });

  it('keeps wildcard exports resolvable', () => {
    const wildcard = pkg.exports?.['./templates/*.json'];
    expect(wildcard).toBe('./templates/*.json');

    const templates = fs
      .readdirSync(path.join(root, 'templates'))
      .filter((file) => file.endsWith('.json'));
    expect(templates.length).toBeGreaterThan(0);
  });

  it('exports the Supabase adapter', () => {
    expect(pkg.exports?.['./adapters/supabase']).toEqual({
      types: './adapters/supabaseAdapter.ts',
      default: './adapters/supabaseAdapter.ts',
    });
  });

  it('declares svelte as a peer dependency and ships templates', () => {
    expect(pkg.peerDependencies?.svelte).toBeTruthy();
    expect(pkg.files).toContain('templates');
  });
});
