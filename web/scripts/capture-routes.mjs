#!/usr/bin/env node
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const req = createRequire(path.join(process.env.PW_DIR ?? '/workspace/pwshot', 'package.json'));
let chromium;
try {
  chromium = req('playwright-core').chromium;
} catch {
  chromium = (await import('playwright-core')).chromium;
}

const BASE = process.env.BASE ?? 'http://127.0.0.1:3217';
const GATE_ENV = process.env.GATE_ENV ?? '/tmp/zilla-gate.env';
const OUT = process.env.OUT ?? path.join(import.meta.dirname, '..', '..', 'docs', 'screenshots', 'pr2-r3');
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
  '/states',
  '/recorded',
];

fs.mkdirSync(OUT, { recursive: true });
const gateLine = fs.readFileSync(GATE_ENV, 'utf8').split('\n').find((l) => l.startsWith('DEMO_PASSWORD='));
const gatePassword = gateLine?.slice('DEMO_PASSWORD='.length).trim();

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome' });
const ctx = await browser.newContext();
const page = await ctx.newPage();
if (gatePassword) {
  await page.goto(`${BASE}/unlock`, { waitUntil: 'networkidle' });
  await page.fill('input[name=password]', gatePassword);
  await Promise.all([
    page.waitForURL((u) => !u.pathname.startsWith('/unlock'), { timeout: 30000 }),
    page.click('button[type=submit]'),
  ]);
}
page.on('console', (m) => {
  if (m.type() === 'error') console.error(`console.error on route: ${m.text()}`);
});
page.on('pageerror', (e) => console.error(`pageerror: ${e.message}`));

for (const theme of ['dark', 'light']) {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of routes) {
      const res = await page.goto(BASE + route, { waitUntil: 'networkidle' });
      if (route !== '/unlock') {
        await page.evaluate((t) => {
          document.documentElement.dataset.theme = t;
          try {
            localStorage.setItem('zilla-escrow-theme', t);
          } catch {
            /* ignore */
          }
        }, theme);
      }
      const name = `${route === '/' ? 'landing' : route.slice(1).replace(/\//g, '-')}-${theme}-${width}`;
      const file = path.join(OUT, `${name}.png`);
      await page.screenshot({ path: file, fullPage: true });
      const status = res?.status() ?? 0;
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      console.log(`${name} status=${status} overflow=${overflow} -> ${file}`);
    }
  }
}
await browser.close();
console.log(`Saved ${routes.length * 4} screenshots to ${OUT}`);