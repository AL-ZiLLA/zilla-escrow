#!/usr/bin/env node
/**
 * T23: forbidden second-network wording scan (spec ui-overhaul-v2).
 */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

const FORBIDDEN =
  /(?<![A-Za-z0-9_$])arc(?![A-Za-z0-9_$])|arc[\s_-]*testnet|arc[\s_-]*network/gi;

const NEGATIVE = ['search', 'archive', 'architecture', 'parcel', 'monarch', 'arcade'];
const POSITIVE = ['Arc', 'ARC', 'arc-testnet', 'Arc Testnet', 'arc_network', 'arcTestnet'];

for (const w of NEGATIVE) {
  if (FORBIDDEN.test(w)) {
    console.error(`Self-test fail: negative word matched: ${w}`);
    process.exit(2);
  }
  FORBIDDEN.lastIndex = 0;
}
for (const w of POSITIVE) {
  if (!FORBIDDEN.test(w)) {
    console.error(`Self-test fail: positive word did not match: ${w}`);
    process.exit(2);
  }
  FORBIDDEN.lastIndex = 0;
}

const root = join(import.meta.dirname, '..');
const srcDirs = ['src/app', 'src/components', 'src/lib'].map((d) => join(root, d));
const nextStatic = join(root, '.next/static');
const nextServer = join(root, '.next/server/app');

const allowlist = new Set();

function scanText(rel, text) {
  FORBIDDEN.lastIndex = 0;
  const m = FORBIDDEN.exec(text);
  if (!m) return;
  if (allowlist.has(rel)) return;
  const line = text.slice(0, m.index).split('\n').length;
  throw new Error(`${rel}:${line}: matched "${m[0]}"`);
}

function walk(dir, files = []) {
  if (!existsSync(dir)) return files;
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    const stat = statSync(path);
    if (stat.isDirectory()) walk(path, files);
    else files.push(path);
  }
  return files;
}

function scanDir(dir, opts = { ext: null }) {
  for (const file of walk(dir)) {
    const rel = relative(root, file).replaceAll('\\', '/');
    if (opts.ext && !rel.match(opts.ext)) continue;
    if (rel.includes('node_modules')) continue;
    const text = readFileSync(file, 'utf8');
    scanText(rel, text);
  }
}

for (const dir of srcDirs) scanDir(dir);

scanDir(nextStatic);
for (const file of walk(nextServer)) {
  const rel = relative(root, file).replaceAll('\\', '/');
  if (!/\.(html|rsc|body|js|css|json|txt|map)$/.test(rel)) continue;
  scanText(rel, readFileSync(file, 'utf8'));
}

const BASE = process.env.CHECK_NETWORK_BASE;
const GATE_ENV = process.env.GATE_ENV;
if (BASE && GATE_ENV) {
  const { readFileSync: read } = await import('node:fs');
  const line = read(GATE_ENV, 'utf8').split('\n').find((l) => l.startsWith('DEMO_PASSWORD='));
  const password = line?.slice('DEMO_PASSWORD='.length).trim();
  const routes = [
    '/',
    '/unlock',
    '/connect',
    '/create',
    '/accept',
    '/agreement',
    '/milestones',
    '/timeline',
    '/scope',
    '/fund',
    '/proof',
    '/proof/p1',
    '/release',
    '/changes',
    '/dispute',
    '/activity',
    '/recorded',
    '/states',
    '/manifest.webmanifest',
    '/robots.txt',
  ];
  const cookie = password
    ? await (async () => {
        const res = await fetch(`${BASE}/api/unlock`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ password, next: '/' }),
          redirect: 'manual',
        });
        const set = res.headers.getSetCookie?.() ?? [];
        return set.map((c) => c.split(';')[0]).join('; ');
      })()
    : '';
  for (const route of routes) {
    const headers = cookie ? { cookie } : {};
    const res = await fetch(BASE + route, { headers, redirect: 'follow' });
    const html = await res.text();
    scanText(`live-html${route}`, html);
  }
}

console.log('T23 forbidden-network scan passed.');