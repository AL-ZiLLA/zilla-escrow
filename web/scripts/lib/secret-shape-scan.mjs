/**
 * Line-anchored secret-shape scan for tracked repo files (PR §4 / M1).
 */

/** Documented literals allowed in tests and examples (never real credentials). */
export const SECRET_SHAPE_ALLOWLIST = new Set([
  'LIVE_API_KEY:NOT-A-REAL-KEY:NOT-A-REAL-SECRET',
]);

export const SECRET_LINE_RULES = [
  {
    name: 'LIVE Circle API key',
    test: (line) => /^[^\n]*LIVE_API_KEY:[A-Za-z0-9]+:[A-Za-z0-9]+/.test(line.trim()),
  },
  {
    name: 'TEST Circle API key (full Console shape)',
    test: (line) => /^[^\n]*TEST_API_KEY:[a-f0-9]{32}:[a-f0-9]{32}/i.test(line.trim()),
  },
  {
    name: 'hex private key env assignment',
    test: (line) =>
      /(?:DEPLOYER_PK|CLIENT_PK|PROVIDER_PK|AGENT_PK|ARBITER_PK)\s*=\s*['"]?0x[a-f0-9]{64}\b/i.test(line) ||
      /(?:^|\s)(?:export\s+)?(?:DEPLOYER_PK|CLIENT_PK|PROVIDER_PK|AGENT_PK|ARBITER_PK)\s*=\s*['"]?0x[a-f0-9]{64}\b/i.test(
        line.trim(),
      ),
  },
  {
    name: 'non-empty CIRCLE_ENTITY_SECRET assignment',
    test: (line) => {
      const trimmed = line.trim();
      if (/^(?:export\s+)?CIRCLE_ENTITY_SECRET\s*=\s*$/i.test(trimmed)) return false;
      if (/^CIRCLE_ENTITY_SECRET\s*:\s*$/i.test(trimmed)) return false;
      return (
        /(?:^|\s)(?:export\s+)?CIRCLE_ENTITY_SECRET\s*=\s*(?:['"]([0-9a-fA-F]+)['"]|([0-9a-fA-F]{16,})\b)/i.test(
          line,
        ) ||
        /(?:^|\s)CIRCLE_ENTITY_SECRET\s*:\s*(?:['"]([0-9a-fA-F]+)['"]|([0-9a-fA-F]{16,})\b)/i.test(line)
      );
    },
  },
];

/**
 * @param {string} rel path relative to repo root
 * @param {string} text full file text
 * @returns {string | null} violation message
 */
export function scanFileForSecretShapes(rel, text) {
  if (rel.endsWith('.env.example') || rel === 'web/.env.example' || rel === '.env.example') {
    return scanAllowEmptyEnvExample(rel, text);
  }
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    if (SECRET_SHAPE_ALLOWLIST.has(trimmed)) continue;
    for (const rule of SECRET_LINE_RULES) {
      if (rule.test(line)) {
        return `${rel}:${i + 1}: secret shape (${rule.name}): ${trimmed.slice(0, 80)}`;
      }
    }
  }
  return null;
}

function scanAllowEmptyEnvExample(rel, text) {
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    if (/^CIRCLE_(API_KEY|ENTITY_SECRET|WALLET_SET_ID|AGENT_WALLET_ID)=$/.test(trimmed)) continue;
    if (SECRET_SHAPE_ALLOWLIST.has(trimmed)) continue;
    for (const rule of SECRET_LINE_RULES) {
      if (rule.test(line)) {
        return `${rel}:${i + 1}: secret shape (${rule.name}): ${trimmed.slice(0, 80)}`;
      }
    }
  }
  return null;
}

/**
 * @param {Iterable<string>} trackedPaths absolute or repo-relative paths
 * @param {(path: string) => string} readFile
 */
export function scanTrackedFiles(trackedPaths, readFile) {
  const violations = [];
  for (const rel of trackedPaths) {
    if (rel === 'web/scripts/lib/secret-shape-scan.mjs') continue;
    if (rel.startsWith('contracts/lib/')) continue;
    if (!/\.(ts|tsx|mjs|js|json|md|sol|example|yaml|yml|toml)$/i.test(rel) && !rel.endsWith('.env.example')) continue;
    const text = readFile(rel);
    const hit = scanFileForSecretShapes(rel, text);
    if (hit) violations.push(hit);
  }
  return violations;
}