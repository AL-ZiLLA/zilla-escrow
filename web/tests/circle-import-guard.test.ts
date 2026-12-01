import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

function walk(dir: string, files: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) walk(path, files);
    else files.push(path);
  }
  return files;
}

test('@circle-fin is not imported under web/src', () => {
  const root = join(import.meta.dirname, '../src');
  const hits: string[] = [];
  for (const file of walk(root)) {
    if (!/\.(ts|tsx)$/.test(file)) continue;
    const text = readFileSync(file, 'utf8');
    if (text.includes('@circle-fin')) hits.push(file);
  }
  assert.deepEqual(hits, []);
});