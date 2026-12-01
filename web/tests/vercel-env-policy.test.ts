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

test('next.config does not inject forbidden env', () => {
  const configPath = join(import.meta.dirname, '../next.config.ts');
  const text = readFileSync(configPath, 'utf8');
  assert.equal(nextConfigEnvViolation(text), null);
});