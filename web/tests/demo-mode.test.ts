import test from 'node:test';
import assert from 'node:assert/strict';
import { serverDemoMode } from '../src/lib/escrow/demo-mode';

test('serverDemoMode is off unless DEMO_MODE=true', () => {
  const prev = process.env.DEMO_MODE;
  delete process.env.DEMO_MODE;
  assert.equal(serverDemoMode(), false);
  process.env.DEMO_MODE = 'true';
  assert.equal(serverDemoMode(), true);
  if (prev === undefined) delete process.env.DEMO_MODE;
  else process.env.DEMO_MODE = prev;
});