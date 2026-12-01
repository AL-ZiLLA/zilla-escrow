import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  nextConfigEnvViolation,
  vercelEnvViolationForFile,
} from '../scripts/lib/vercel-env-policy.mjs';

test('Vercel json must not enable trust screenshot fixture', () => {
  assert.ok(vercelEnvViolationForFile('vercel.json', '{"env":{"NEXT_PUBLIC_TRUST_CHIPS_FIXTURE":"1"}}'));
  assert.equal(vercelEnvViolationForFile('vercel.json', '{"buildCommand":"pnpm build"}'), null);
});

test('deprecated NEXT_PUBLIC_AGENT_IDENTITY_FIXTURE fails in vercel.json', () => {
  const hit = vercelEnvViolationForFile(
    'vercel.json',
  'NEXT_PUBLIC_AGENT_IDENTITY_FIXTURE=1\n',
  );
  assert.ok(hit?.includes('NEXT_PUBLIC_AGENT_IDENTITY_FIXTURE'));
});

test('planted next.config env block is rejected', () => {
  const planted = `export default { env: { NEXT_PUBLIC_TRUST_CHIPS_FIXTURE: '1' } };`;
  assert.ok(nextConfigEnvViolation(planted)?.includes('TRUST_CHIPS_FIXTURE'));
});

test('.env.production is scanned', () => {
  const hit = vercelEnvViolationForFile(
    'web/.env.production',
    'NEXT_PUBLIC_AGENT_IDENTITY_FIXTURE=true\n',
  );
  assert.ok(hit);
});

test('next.config does not inject forbidden env', () => {
  const configPath = join(import.meta.dirname, '../next.config.ts');
  const text = readFileSync(configPath, 'utf8');
  assert.equal(nextConfigEnvViolation(text), null);
});