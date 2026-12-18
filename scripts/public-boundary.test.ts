import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const rootDir = process.cwd();
const scriptPath = path.resolve(rootDir, 'scripts/check-public-boundary.mjs');

function git(cwd: string, args: string[]) {
  return spawnSync('git', args, { cwd, encoding: 'utf-8' });
}

function writeFixtureFile(dir: string, relPath: string, content: string) {
  const fullPath = path.join(dir, relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content, 'utf-8');
}

function withGitRepo(
  files: { tracked: string[]; untracked?: string[] },
  callback: (dir: string) => void,
) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'public-boundary-'));
  try {
    const init = git(dir, ['init', '-q']);
    expect(init.status, init.stderr).toBe(0);

    for (const relPath of files.tracked) writeFixtureFile(dir, relPath, '# tracked\n');
    for (const relPath of files.untracked ?? []) {
      writeFixtureFile(dir, relPath, '# untracked\n');
    }
    for (const relPath of files.tracked) {
      const add = git(dir, ['add', '--', relPath]);
      expect(add.status, add.stderr).toBe(0);
    }

    callback(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function withGitRepoContents(files: Record<string, string>, callback: (dir: string) => void) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'public-boundary-'));
  try {
    const init = git(dir, ['init', '-q']);
    expect(init.status, init.stderr).toBe(0);
    for (const [relPath, content] of Object.entries(files)) {
      writeFixtureFile(dir, relPath, content);
    }
    for (const relPath of Object.keys(files)) {
      const add = git(dir, ['add', '--', relPath]);
      expect(add.status, add.stderr).toBe(0);
    }
    callback(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function runGuard(targetDir: string) {
  return spawnSync(process.execPath, [scriptPath, targetDir], {
    cwd: rootDir,
    encoding: 'utf-8',
  });
}

describe('scripts/check-public-boundary.mjs', () => {
  it('PASS: only public files are tracked; untracked local AGENTS.md is allowed', () => {
    withGitRepo({ tracked: ['README.md', 'docs/README.md'], untracked: ['AGENTS.md'] }, (dir) => {
      const result = runGuard(dir);
      expect(result.status, result.stderr).toBe(0);
      expect(result.stdout).toContain('Public boundary PASS');
      expect(result.stdout).toContain('2 tracked files checked');
    });
  });

  it.each([
    'AGENTS.md',
    'PLAYBOOK.md',
    'STATUS.md',
    'nested/AGENTS.md',
    'specs/roadmap.md',
    'docs/adr/0001-example.md',
    'docs/audit/report.md',
    'docs/integration/plan.md',
    'docs/elementor-v3-parity.md',
    'docs/kirki-review.md',
  ])('FAIL: rejects tracked internal documentation path %s', (forbiddenPath) => {
    withGitRepo({ tracked: [forbiddenPath] }, (dir) => {
      const result = runGuard(dir);
      expect(result.status).toBe(1);
      expect(result.stderr).toContain('Public boundary FAIL');
      expect(result.stderr).toContain(forbiddenPath);
    });
  });

  it.each([
    ['ACO', 'Internal note about ACO integration'],
    ['lowercase aco', "id: 'aco'"],
    ['acokontrol', 'Migrate acokontrol pages later'],
    ['ADR number', 'See ADR-034 for the decision'],
    ['private path', 'C:\\venezia-private\\STATUS.md'],
  ])('FAIL: rejects tracked content with internal reference (%s)', (_label, content) => {
    withGitRepoContents({ 'docs/notes.md': content }, (dir) => {
      const result = runGuard(dir);
      expect(result.status).toBe(1);
      expect(result.stderr).toContain('Public boundary FAIL');
      expect(result.stderr).toContain('docs/notes.md:1');
    });
  });

  it('PASS: does not flag ordinary words containing the letters aco or generic ADRs', () => {
    withGitRepoContents({ 'docs/notes.md': 'acompañar package dataColumn ADRs\n' }, (dir) => {
      const result = runGuard(dir);
      expect(result.status, result.stderr).toBe(0);
      expect(result.stdout).toContain('Public boundary PASS');
    });
  });

  it('FAIL: fails closed outside a git repository', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'public-boundary-no-git-'));
    try {
      const result = runGuard(dir);
      expect(result.status).toBe(1);
      expect(result.stderr).toContain('Public boundary FAIL');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('is wired into scripts/verify.mjs', () => {
    const verifyScript = fs.readFileSync(path.join(rootDir, 'scripts/verify.mjs'), 'utf-8');
    expect(verifyScript).toContain("'public boundary'");
    expect(verifyScript).toContain('check-public-boundary.mjs');
  });
});
