import test from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { join } from 'node:path';

const PATTERNS = [
  { name: 'LIVE Circle API key', re: /LIVE_API_KEY:[A-Za-z0-9]+:[A-Za-z0-9]+/ },
  { name: 'TEST key with fake secret segment', re: /TEST_API_KEY:[a-f0-9]{32}:[a-f0-9]{32}/i },
  { name: 'raw private key', re: /0x[a-f0-9]{64}/i },
  { name: 'entity secret assignment', re: /CIRCLE_ENTITY_SECRET\s*=\s*[^\s#]+/ },
];

test('tracked diff has no secret shapes', () => {
  const diff = execSync('git diff origin/main...HEAD', { encoding: 'utf8', cwd: joinRepo() });
  for (const { name, re } of PATTERNS) {
    assert.ok(!re.test(diff), `secret shape in diff: ${name}`);
  }
});

test('agent script diff hunks have no Circle key material', () => {
  const diff = execSync('git diff origin/main...HEAD -- web/scripts/agent web/.env.example .env.example', {
    encoding: 'utf8',
    cwd: joinRepo(),
  });
  for (const { name, re } of PATTERNS) {
    assert.ok(!re.test(diff), `secret shape in agent diff: ${name}`);
  }
});

function joinRepo() {
  return join(import.meta.dirname, '../..');
}