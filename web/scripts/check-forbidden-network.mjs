#!/usr/bin/env node
/**
 * T23: Arc-present-and-correct scan (spec arc-testnet-2026-12-01).
 * Official Arc Testnet identifiers must appear. Arc mainnet must not ship as a chain.
 */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import {
  ALWAYS_FORBIDDEN,
  alwaysForbiddenViolationForLine,
  GATED_LABEL_ALLOWLIST,
  lineAllowsArcMainnet5042,
  loadConfigText,
  parseChainConfigFlags,
  violationForLine,
} from './lib/circle-claims-policy.mjs';
import { nextConfigEnvViolation, vercelEnvViolationForFile } from './lib/vercel-env-policy.mjs';

const REQUIRED = [
  '5042002',
  'Arc Testnet',
  'https://rpc.testnet.arc.io',
  'https://explorer.testnet.arc.io',
  '0x3600000000000000000000000000000000000000',
];

// Whole-id 5042 must not match 5042002. explorer.arc.io must not match explorer.testnet.arc.io.
const FORBIDDEN_MAINNET = [
  { name: 'Arc mainnet chain id 5042', re: /(?<![0-9])5042(?![0-9])/ },
  { name: 'rpc.mainnet.arc.io', re: /rpc\.mainnet\.arc\.io/i },
  { name: 'explorer.arc.io (mainnet)', re: /https?:\/\/explorer\.arc\.io/i },
];

const FALSE_POS = ['search', 'archive', 'architecture', 'parcel', 'monarch', 'arcade'];

for (const w of FALSE_POS) {
  for (const rule of FORBIDDEN_MAINNET) {
    if (rule.re.test(w)) {
      console.error(`Self-test fail: false-positive word matched ${rule.name}: ${w}`);
      process.exit(2);
    }
    rule.re.lastIndex = 0;
  }
}

if (FORBIDDEN_MAINNET[0].re.test('5042002')) {
  console.error('Self-test fail: 5042002 was treated as mainnet chain id 5042');
  process.exit(2);
}
FORBIDDEN_MAINNET[0].re.lastIndex = 0;
if (FORBIDDEN_MAINNET[2].re.test('https://explorer.testnet.arc.io')) {
  console.error('Self-test fail: testnet explorer was treated as mainnet explorer');
  process.exit(2);
}
FORBIDDEN_MAINNET[2].re.lastIndex = 0;
if (!FORBIDDEN_MAINNET[0].re.test('5042') || !FORBIDDEN_MAINNET[2].re.test('https://explorer.arc.io')) {
  console.error('Self-test fail: mainnet identifiers were not detected');
  process.exit(2);
}
FORBIDDEN_MAINNET[0].re.lastIndex = 0;
FORBIDDEN_MAINNET[2].re.lastIndex = 0;

const root = join(import.meta.dirname, '..');
const srcDirs = ['src/app', 'src/components', 'src/lib'].map((d) => join(root, d));
const nextStatic = join(root, '.next/static');
const nextServer = join(root, '.next/server/app');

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

function collectText(dirs, { ext = null } = {}) {
  const parts = [];
  for (const dir of dirs) {
    for (const file of walk(dir)) {
      const rel = relative(root, file).replaceAll('\\', '/');
      if (ext && !rel.match(ext)) continue;
      if (rel.includes('node_modules')) continue;
      parts.push({ rel, text: readFileSync(file, 'utf8') });
    }
  }
  return parts;
}

function scanForbidden(files, label) {
  for (const { rel, text } of files) {
    for (const rule of FORBIDDEN_MAINNET) {
      rule.re.lastIndex = 0;
      const m = rule.re.exec(text);
      if (!m) continue;
      const line = text.slice(0, m.index).split('\n').length;
      throw new Error(`${label} ${rel}:${line}: forbidden ${rule.name} matched "${m[0]}"`);
    }
  }
}

function requireAll(files, label) {
  const blob = files.map((f) => f.text).join('\n');
  const missing = REQUIRED.filter((s) => !blob.includes(s));
  if (missing.length) {
    throw new Error(`${label} is missing official Arc Testnet values: ${missing.join(', ')}`);
  }
}

const srcFiles = collectText(srcDirs);
scanForbidden(srcFiles, 'source');
requireAll(srcFiles, 'source');

const nextConfigPath = join(root, 'next.config.ts');
if (existsSync(nextConfigPath)) {
  const nextText = readFileSync(nextConfigPath, 'utf8');
  const nextViolation = nextConfigEnvViolation(nextText);
  if (nextViolation) throw new Error(nextViolation);
}
const repoRootEarly = join(root, '..');
for (const [rel, file] of [
  ['web/vercel.json', join(root, 'vercel.json')],
  ['vercel.json', join(repoRootEarly, 'vercel.json')],
]) {
  if (!existsSync(file)) continue;
  const v = vercelEnvViolationForFile(rel, readFileSync(file, 'utf8'));
  if (v) throw new Error(v);
}

if (existsSync(nextStatic) || existsSync(nextServer)) {
  const built = [
    ...collectText([nextStatic]),
    ...walk(nextServer)
      .filter((file) => /\.(html|rsc|body|js|css|json|txt)$/.test(file))
      .map((file) => ({
        rel: relative(root, file).replaceAll('\\', '/'),
        text: readFileSync(file, 'utf8'),
      })),
  ];
  scanForbidden(built, 'build');
  requireAll(built, 'build');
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
  const live = [];
  for (const route of routes) {
    const headers = cookie ? { cookie } : {};
    const res = await fetch(BASE + route, { headers, redirect: 'follow' });
    const html = await res.text();
    live.push({ rel: `live-html${route}`, text: html });
  }
  scanForbidden(live, 'live-html');
}

const repoRoot = join(root, '..');
const configText = loadConfigText(join(root, 'src/lib/chains/config.ts'));
const claimFlags = parseChainConfigFlags(configText);

const claimDirs = [
  join(root, 'src/app'),
  join(root, 'src/components'),
  join(root, 'src/lib'),
  join(repoRoot, 'README.md'),
  join(repoRoot, 'docs'),
];
const claimFiles = [];
for (const dir of claimDirs) {
  if (!existsSync(dir)) continue;
  const st = statSync(dir);
  if (st.isDirectory()) walk(dir, claimFiles);
  else claimFiles.push(dir);
}
for (const file of claimFiles) {
  const relFromRepo = relative(repoRoot, file).replaceAll('\\', '/');
  const rel = file.startsWith(repoRoot) ? relFromRepo : relative(root, file).replaceAll('\\', '/');
  const text = readFileSync(file, 'utf8');
  if (rel.endsWith('chains/config.ts') || GATED_LABEL_ALLOWLIST.some((p) => rel.endsWith(p) || rel.includes(p))) {
    continue;
  }
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const always = alwaysForbiddenViolationForLine(rel, line);
    if (always) throw new Error(`${rel}:${i + 1}: forbidden ${always}`);
    const v = violationForLine(line, rel, claimFlags);
    if (v) throw new Error(`${v} (line ${i + 1})`);
  }
}

// Self-test: gated policy module matches expectations
const mockOff = { hasAgentProfile: false, hasGasStationVerified: false, hasSpendPolicy: false };
const mockOn = { hasAgentProfile: true, hasGasStationVerified: true, hasSpendPolicy: true };
if (!violationForLine('Circle Wallet live', 'x.md', mockOff)) {
  console.error('Self-test fail: Circle Wallet should fail without agentProfile');
  process.exit(2);
}
if (violationForLine('Circle Wallet live', 'x.md', mockOn)) {
  console.error('Self-test fail: Circle Wallet should pass with agentProfile');
  process.exit(2);
}
if (!violationForLine('Gas Station sponsors', 'x.md', { hasAgentProfile: true, hasGasStationVerified: false })) {
  console.error('Self-test fail: Gas Station should fail without gasStationVerified');
  process.exit(2);
}
if (violationForLine('Gas Station sponsors', 'x.md', mockOn)) {
  console.error('Self-test fail: Gas Station should pass when gasStationVerified is true');
  process.exit(2);
}
if (!violationForLine('CCTP bridge', 'x.md', mockOn)) {
  console.error('Self-test fail: CCTP should always fail');
  process.exit(2);
}
if (!violationForLine('AgentSpendPolicy live', 'x.md', mockOff)) {
  console.error('Self-test fail: AgentSpendPolicy should fail without spendPolicy');
  process.exit(2);
}
if (violationForLine('AgentSpendPolicy live', 'x.md', mockOn)) {
  console.error('Self-test fail: AgentSpendPolicy should pass with spendPolicy');
  process.exit(2);
}
if (!violationForLine('Now using Circle Wallet in production', 'README.md', mockOff)) {
  console.error('Self-test fail: root README Circle Wallet claim should fail without agentProfile');
  process.exit(2);
}
if (!lineAllowsArcMainnet5042('README.md', 'no mainnet, including Arc mainnet (5042)')) {
  console.error('Self-test fail: README Arc mainnet 5042 carve-out missing');
  process.exit(2);
}
if (alwaysForbiddenViolationForLine('README.md', 'no mainnet, including Arc mainnet (5042)')) {
  console.error('Self-test fail: README 5042 disclaimer was forbidden');
  process.exit(2);
}
for (const w of ['search', 'archive', '5042002']) {
  for (const rule of ALWAYS_FORBIDDEN) {
    if (rule.name.includes('5042') && rule.re.test(w) && w === '5042002') {
      console.error('Self-test fail: 5042002 matched mainnet 5042 rule');
      process.exit(2);
    }
    rule.re.lastIndex = 0;
  }
}

console.log('T23 Arc-present-and-correct scan passed.');
