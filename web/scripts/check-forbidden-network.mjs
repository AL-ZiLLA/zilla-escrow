#!/usr/bin/env node
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = join(import.meta.dirname, '..');
const srcRoot = join(root, 'src');
const allow = new Set([
  'src/lib/chains/config.ts',
  'src/lib/chains/types.ts',
  'src/lib/chains/registry.ts',
  'src/lib/escrow/design-model.ts',
  'src/data/run.json',
  'src/data/run-v1.json',
  'src/data/run-v2.json',
  'src/data/escrow/sample-agreement.json',
  'src/data/escrow/legacy-demo-agreement.json',
  'src/data/escrow/legacy-demo-states.json',
]);

const forbiddenPatterns = [
  { name: 'Arbitrum One mainnet chain id', re: /\b42161\b/ },
  { name: 'Hardcoded Arbiscan explorer host', re: /sepolia\.arbiscan\.io/ },
  { name: 'Hardcoded Arbitrum Sepolia chain id', re: /\b421614\b/ },
];

function walk(dir, files = []) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
  const stat = statSync(path);
    if (stat.isDirectory()) walk(path, files);
    else if (/\.(ts|tsx|js|jsx|mjs|css|json)$/.test(entry)) files.push(path);
  }
  return files;
}

const failures = [];
for (const file of walk(srcRoot)) {
  const rel = relative(root, file).replaceAll('\\', '/');
  if (allow.has(rel)) continue;
  const text = readFileSync(file, 'utf8');
  for (const { name, re } of forbiddenPatterns) {
    if (re.test(text)) failures.push(`${rel}: ${name}`);
  }
}

if (failures.length) {
  console.error('Forbidden network literals found:\n' + failures.map((f) => `  - ${f}`).join('\n'));
  process.exit(1);
}

console.log('Network check passed (no forbidden literals outside allowlist).');