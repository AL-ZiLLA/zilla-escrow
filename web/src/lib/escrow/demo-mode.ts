/** Server-only helper: pass the result into client screens as `demoMode`. */
export function serverDemoMode() {
  return process.env.NEXT_PUBLIC_DEMO_MODE === 'true';
}