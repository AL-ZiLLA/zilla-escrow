import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

function walk(dir: string, files: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) walk(path, files);
    else if (/\.ts$/.test(path)) files.push(path);
  }
  return files;
}

test('agent scripts do not create Gas Station policies', () => {
  const dir = join(import.meta.dirname, '../scripts/agent');
  const blob = walk(dir)
    .map((f) => readFileSync(f, 'utf8'))
    .join('\n');
  assert.ok(!/createGasStation|gasStationPolicy|GasStationPolicy/i.test(blob));
  assert.ok(!/createPolicy/i.test(blob.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')));
});