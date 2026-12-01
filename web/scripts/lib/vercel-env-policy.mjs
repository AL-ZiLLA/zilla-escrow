/**
 * Production / Vercel deploy must not enable screenshot fixtures or deprecated env shims.
 */

/** Env keys that only exist for local screenshot builds — never in Vercel / production config. */
export const DEPRECATED_DEPLOY_ENV_KEYS = [
  'NEXT_PUBLIC_TRUST_CHIPS_FIXTURE',
  'NEXT_PUBLIC_AGENT_IDENTITY_FIXTURE',
];

export const FORBIDDEN_VERCEL_ENV_KEYS = DEPRECATED_DEPLOY_ENV_KEYS;

const ASSIGNMENT_RE = (key) =>
  new RegExp(`${key}(?:\\s*[:=]|"\\s*:)\\s*['"]?[^\\s#'"\\n,}]+`, 'im');

/**
 * @param {string} rel
 * @param {string} text
 * @returns {string | null}
 */
export function vercelEnvViolationForFile(rel, text) {
  const norm = rel.replaceAll('\\', '/');
  const vercelish =
    /(?:^|\/)(?:vercel\.json|\.vercel\/.*)$/.test(norm) ||
    norm.endsWith('.env.production') ||
    norm.endsWith('.env.production.local') ||
    norm === 'web/next.config.ts' ||
    norm === 'next.config.ts' ||
    norm === 'web/.env.production' ||
    norm === '.env.production';
  if (!vercelish && !norm.includes('vercel')) return null;

  for (const key of FORBIDDEN_VERCEL_ENV_KEYS) {
    const re = ASSIGNMENT_RE(key);
    if (re.test(text)) {
      return `${rel}: production/Vercel config must not set ${key}`;
    }
  }
  return null;
}

/**
 * next.config must not inject forbidden env at build time.
 * @param {string} text
 * @returns {string | null}
 */
export function nextConfigEnvViolation(text) {
  for (const key of FORBIDDEN_VERCEL_ENV_KEYS) {
    if (/\benv\s*:\s*\{/.test(text) && new RegExp(`['"]?${key}['"]?\\s*:`).test(text)) {
      return `next.config: must not set env.${key}`;
    }
    if (ASSIGNMENT_RE(key).test(text)) {
      return `next.config: must not set ${key}`;
    }
  }
  return null;
}