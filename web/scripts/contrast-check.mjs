#!/usr/bin/env node
function lum(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const f = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const [R, G, B] = [f(r), f(g), f(b)];
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}
function ratio(fg, bg) {
  const L1 = lum(fg);
  const L2 = lum(bg);
  const [a, b] = L1 > L2 ? [L1, L2] : [L2, L1];
  return (a + 0.05) / (b + 0.05);
}
const pairs = [
  ['header section dark', '#f5f3ee', '#0d0d0f'],
  ['header section light', '#191918', '#fffefa'],
  ['header slash dark', '#d8d5cf', '#0d0d0f'],
  ['header slash light', '#4f4e49', '#fffefa'],
  ['workspace label dark', '#c4c1ba', '#0d0d0f'],
  ['workspace label light', '#57564f', '#fffefa'],
];
let fail = 0;
for (const [name, fg, bg] of pairs) {
  const r = ratio(fg, bg);
  const ok = r >= 4.5;
  if (!ok) fail++;
  console.log(`${name}: ${r.toFixed(2)}:1 ${ok ? 'PASS' : 'FAIL'}`);
}
process.exit(fail ? 1 : 0);