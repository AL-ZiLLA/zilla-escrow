/** Server-only: internal demo /states library. Never expose via NEXT_PUBLIC_*. */
export function serverDemoMode(): boolean {
  return process.env.DEMO_MODE === 'true';
}