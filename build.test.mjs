import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const build = fileURLToPath(new URL('./build.mjs', import.meta.url));
const fromRepo = path => readFileSync(new URL(path, import.meta.url), 'utf8');

test('Mix&Match builds from checked-in sources without rewriting another edition', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'lunamix-support-'));
  try {
    mkdirSync(join(cwd, 'big', 'source'), { recursive: true });
    for (const name of ['support.en.md', 'privacy-policy.en.md']) {
      writeFileSync(join(cwd, 'big', 'source', name), fromRepo(`big/source/${name}`));
    }
    mkdirSync(join(cwd, 'kids'));
    writeFileSync(join(cwd, 'kids', 'support.html'), 'leave as-is');
    execFileSync(process.execPath, [build, 'big'], { cwd });
    for (const path of ['big/support.html', 'big/privacy.html', 'index.html']) {
      assert.equal(readFileSync(join(cwd, path), 'utf8'), fromRepo(path), path);
    }
    assert.equal(readFileSync(join(cwd, 'kids', 'support.html'), 'utf8'), 'leave as-is');
    const support = fromRepo('big/support.html');
    assert.match(support, /Rockets, Dinosaurs and Funnies are free/);
    assert.match(support, /one-time purchases/);
    assert.match(support, /Restore Purchases/);
    assert.match(support, /Pictures\/Lunamix/);
    assert.doesNotMatch(support, /three worlds|no in-app purchases/i);
    assert.match(fromRepo('big/privacy.html'), /one-time in-app purchases/);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});

test('an unknown edition fails before writing any files', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'lunamix-support-'));
  try {
    const result = spawnSync(process.execPath, [build, 'typo'], { cwd, encoding: 'utf8' });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Usage: node build\.mjs/);
    assert.deepEqual(readdirSync(cwd), []);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});
