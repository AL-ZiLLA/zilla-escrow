import test from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { readFileSync as readFs } from 'node:fs';
import { join } from 'node:path';
import {
  scanFileForSecretShapes,
  scanTrackedFiles,
  SECRET_SHAPE_ALLOWLIST,
} from '../scripts/lib/secret-shape-scan.mjs';

function repoRoot() {
  return join(import.meta.dirname, '../..');
}

function trackedFiles(): string[] {
  return execSync('git ls-files', { encoding: 'utf8', cwd: repoRoot() })
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
}

test('tracked files have no secret shapes (line-anchored)', () => {
  const violations = scanTrackedFiles(trackedFiles(), (rel) =>
    readFs(join(repoRoot(), rel), 'utf8'),
  );
  assert.deepEqual(violations, []);
});

test('a real-shaped secret on a line is detected', () => {
  const fake = `CIRCLE_ENTITY_SECRET=${'deadbeef'.repeat(4)}dead\n`;
  const hit = scanFileForSecretShapes('fake.env', fake);
  assert.ok(hit?.includes('CIRCLE_ENTITY_SECRET'));
});

test('DEPLOYER_PK hex assignment is detected', () => {
  const pk = `0x${'ab'.repeat(32)}`;
  const hit = scanFileForSecretShapes('.env', `DEPLOYER_PK=${pk}\n`);
  assert.ok(hit?.includes('private key'));
});

test('empty CIRCLE_ENTITY_SECRET= in .env.example is allowed', () => {
  const hit = scanFileForSecretShapes('web/.env.example', 'CIRCLE_ENTITY_SECRET=\n');
  assert.equal(hit, null);
});

test('export CIRCLE_ENTITY_SECRET hex assignment is detected', () => {
  const secret = `${'deadbeef'.repeat(4)}dead`;
  assert.ok(scanFileForSecretShapes('x.env', `export CIRCLE_ENTITY_SECRET=${secret}\n`));
});

test('quoted CIRCLE_ENTITY_SECRET assignment is detected', () => {
  const secret = 'cafebabe'.padEnd(32, '0');
  assert.ok(scanFileForSecretShapes('x.env', `CIRCLE_ENTITY_SECRET = '${secret}'\n`));
});

test('YAML CIRCLE_ENTITY_SECRET hex is detected', () => {
  const secret = `${'abcd'.repeat(8)}`;
  assert.ok(scanFileForSecretShapes('deploy.yml', `CIRCLE_ENTITY_SECRET: ${secret}\n`));
  assert.ok(scanFileForSecretShapes('deploy.yml', `CIRCLE_ENTITY_SECRET: "${secret}"\n`));
});

test('allowlisted test placeholders do not false-positive', () => {
  for (const line of SECRET_SHAPE_ALLOWLIST) {
    assert.equal(scanFileForSecretShapes('x.txt', `${line}\n`), null);
  }
});

test('TEST_API_KEY with short segments in unit test is allowed', () => {
  const line = "  assert.doesNotThrow(() => assertTestnetApiKey('TEST_API_KEY:abc:secret'));\n";
  assert.equal(scanFileForSecretShapes('web/tests/agent-scripts.test.ts', line), null);
});