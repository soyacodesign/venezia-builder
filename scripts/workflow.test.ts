import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const workflow = fs.readFileSync(path.join(root, '.github/workflows/ci.yml'), 'utf-8');

describe('GitHub Actions workflow hardening (AUD-013)', () => {
  it('pins every external action to a full commit SHA', () => {
    const uses = [...workflow.matchAll(/^\s*uses:\s*(\S+)/gm)].map((match) => match[1]!);
    expect(uses.length).toBeGreaterThan(0);

    for (const action of uses) {
      if (action.startsWith('./')) continue;
      const [name, ref] = action.split('@');
      expect(ref, `${name} must be pinned to a 40-character SHA`).toMatch(/^[0-9a-f]{40}$/);
    }
  });

  it('uses least-privilege permissions and no pull_request_target', () => {
    expect(workflow).toContain('permissions:');
    expect(workflow).toContain('contents: read');
    expect(workflow).not.toContain('pull_request_target');
  });

  it('runs on a pinned runner with timeouts and concurrency', () => {
    expect(workflow).toContain('runs-on: ubuntu-24.04');
    expect(workflow).not.toContain('ubuntu-latest');
    expect(workflow.match(/timeout-minutes:/g)?.length).toBeGreaterThanOrEqual(2);
    expect(workflow).toContain('concurrency:');
    expect(workflow).toContain('cancel-in-progress: true');
  });

  it('covers Node 22 and 24 plus a nightly schedule', () => {
    expect(workflow).toContain("'22.14.0'");
    expect(workflow).toContain("'24'");
    expect(workflow).toContain('schedule:');
    expect(workflow).toContain('cron:');
  });

  it('disables checkout credential persistence', () => {
    expect(workflow.match(/persist-credentials: false/g)?.length).toBe(2);
  });

  it('keeps pinned actions updated through Dependabot', () => {
    const dependabot = fs.readFileSync(path.join(root, '.github/dependabot.yml'), 'utf-8');
    expect(dependabot).toContain('package-ecosystem: github-actions');
    expect(dependabot).toContain('interval: weekly');
  });
});
