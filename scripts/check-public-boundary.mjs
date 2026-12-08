#!/usr/bin/env node
// BAMM public-boundary guard.
// Checks that a folder holds only finished, harmless Learn content before it
// reaches the public bamm-installers repository. Plain Node, no dependencies.
//
//   node check-public-boundary.mjs <folder> [--artifacts <subfolder>]
//
// <folder>       the tree to scan (studio: learn/dist; public repo: site)
// --artifacts    where artifact folders live inside <folder> (default: "learn"
//                in the public repo layout; use "." for the studio dist)
//
// Exit 0 = clean, 1 = findings, 2 = usage error. There is no override flag.

import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, relative, extname, basename, sep } from 'node:path';

const ALLOWED_EXT = new Set([
  '.html', '.css', '.js', '.json', '.svg', '.png', '.jpg', '.jpeg', '.webp',
  '.gif', '.mp4', '.webm', '.vtt', '.woff2', '.txt', '.ico',
  '.pdf', // finished documents (e.g. a white paper), never source
]);
const ALLOWED_BARE = new Set(['CNAME', '.nojekyll']);
const REFUSED_NAMES = [
  /\.map$/i, /\.(ts|tsx|jsx|mo|did)$/i, /\.(pem|key|p12|pfx)$/i, /^\.env/i,
  /^package(-lock)?\.json$/i, /^(yarn\.lock|pnpm-lock\.yaml)$/i,
];
const REFUSED_DIRS = new Set(['node_modules', '.git', 'src']);
const TEXT_EXT = new Set(['.html', '.css', '.js', '.json', '.svg', '.vtt', '.txt']);

// [rule id, pattern, explanation]
const REFUSED_TEXT = [
  ['source-map', /sourceMappingURL/, 'source map reference'],
  ['private-key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'private key'],
  ['stripe-key', /\b(sk|rk|pk)_(live|test)_[A-Za-z0-9]{8,}/, 'Stripe key'],
  ['aws-key', /\bAKIA[0-9A-Z]{16}\b/, 'cloud access key'],
  ['github-token', /\bgh[pousr]_[A-Za-z0-9]{20,}/, 'GitHub token'],
  ['canister-id', /\b[a-z0-9]{5}-[a-z0-9]{5}-[a-z0-9]{5}-[a-z0-9]{5}-cai\b/, 'ICP canister id'],
  ['loopback', /\b(localhost|127\.0\.0\.1|0\.0\.0\.0)\b/, 'loopback address'],
  ['api-path', /["'`(\s]\/api\//, 'internal API path'],
  ['process-env', /\bprocess\.env\b/, 'environment access'],
  ['require', /\brequire\s*\(/, 'CommonJS require (unbundled source)'],
  ['bare-import', /^\s*import\s[^;]*\sfrom\s+['"][^./]/m, 'bare module import (unbundled source)'],
  ['internal-name', /\b(BAMM_DATA_DIR|trades-strategy-core|bamm-contracts|engineTick|commerceEntitlement|licenseHealService|machineIdentityService)\b/, 'BAMM internal name'],
  ['network-call', /\b(fetch\s*\(|XMLHttpRequest|WebSocket\s*\(|sendBeacon|EventSource\s*\()/, 'network call'],
  ['third-party-script', /<script[^>]+src\s*=\s*["']?(https?:)?\/\//i, 'script from another host'],
];

const LIMITS = { html: 1.5 * 1024 * 1024, media: 25 * 1024 * 1024 };
const MEDIA_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.mp4', '.webm']);

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) {
      out.push({ path: p, dir: true, name });
      if (!REFUSED_DIRS.has(name)) walk(p, out);
    } else {
      out.push({ path: p, dir: false, name, size: st.size });
    }
  }
  return out;
}

export function checkTree(root, { artifacts = 'learn' } = {}) {
  const findings = [];
  const add = (file, rule, msg, line) =>
    findings.push({ file: relative(root, file) || basename(file), rule, msg, line });

  for (const e of walk(root)) {
    if (e.dir) {
      if (REFUSED_DIRS.has(e.name)) add(e.path, 'refused-dir', `folder "${e.name}" is not allowed`);
      continue;
    }
    const ext = extname(e.name).toLowerCase();
    if (REFUSED_NAMES.some((re) => re.test(e.name))) {
      add(e.path, 'refused-file', `file type not allowed in public`);
      continue;
    }
    if (!ALLOWED_EXT.has(ext) && !ALLOWED_BARE.has(e.name)) {
      add(e.path, 'unknown-type', `extension "${ext || e.name}" is not on the allowlist`);
      continue;
    }
    if (ext === '.html' && e.size > LIMITS.html) add(e.path, 'size', 'page over 1.5 MB');
    if (MEDIA_EXT.has(ext) && e.size > LIMITS.media) add(e.path, 'size', 'media over 25 MB');
    if (TEXT_EXT.has(ext)) {
      const lines = readFileSync(e.path, 'utf8').split(/\r?\n/);
      lines.forEach((text, i) => {
        for (const [rule, re, why] of REFUSED_TEXT) {
          // Guard's own patterns are not content; the guard script is .mjs and never scanned.
          if (re.test(text)) add(e.path, rule, why, i + 1);
        }
      });
    }
  }

  // Artifact folders: <artifacts>/<slug>/ and <artifacts>/<slug>/v<n>/ each need index.html + artifact.json.
  const artRoot = join(root, artifacts);
  if (existsSync(artRoot) && statSync(artRoot).isDirectory()) {
    for (const slug of readdirSync(artRoot)) {
      const sp = join(artRoot, slug);
      if (!statSync(sp).isDirectory()) continue;
      const folders = [sp, ...readdirSync(sp).filter((n) => /^v\d+$/.test(n)).map((n) => join(sp, n))];
      for (const f of folders) checkArtifactFolder(f, add);
    }
  }
  return findings;
}

function checkArtifactFolder(folder, add) {
  const idx = join(folder, 'index.html');
  const man = join(folder, 'artifact.json');
  if (!existsSync(idx)) return add(folder, 'artifact-index', 'artifact folder has no index.html');
  const html = readFileSync(idx, 'utf8');
  if (!/<meta\s+name=["']bamm-artifact["']\s+content=["'][a-z0-9-]+@\d+["']/i.test(html))
    add(idx, 'artifact-meta', 'missing <meta name="bamm-artifact" content="<id>@<version>">');
  const csp = html.match(/<meta\s+http-equiv=["']Content-Security-Policy["']\s+content=(["'])(.*?)\1/i);
  if (!csp || !/connect-src\s+'none'/.test(csp[2]))
    add(idx, 'artifact-csp', "missing Content-Security-Policy with connect-src 'none'");
  if (!existsSync(man)) return add(folder, 'artifact-manifest', 'artifact folder has no artifact.json');
  let m;
  try { m = JSON.parse(readFileSync(man, 'utf8')); } catch { return add(man, 'artifact-manifest', 'artifact.json is not valid JSON'); }
  if (!['approved', 'published'].includes(m.status)) add(man, 'artifact-status', `status is "${m.status}", must be approved or published`);
  if (!m.approvedBy) add(man, 'artifact-approval', 'approvedBy is empty');
  if (!Array.isArray(m.sources) || m.sources.length === 0) add(man, 'artifact-sources', 'sources[] is empty');
}

// CLI
const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].split(sep).pop());
if (isMain) {
  const args = process.argv.slice(2);
  const root = args.find((a) => !a.startsWith('--'));
  const ai = args.indexOf('--artifacts');
  const artifacts = ai >= 0 ? args[ai + 1] : 'learn';
  if (!root || !existsSync(root)) {
    console.error('usage: check-public-boundary.mjs <folder> [--artifacts <subfolder>]');
    process.exit(2);
  }
  const findings = checkTree(root, { artifacts });
  if (findings.length === 0) {
    console.log(`public-boundary: clean (${root})`);
    process.exit(0);
  }
  for (const f of findings) console.log(`${f.file}${f.line ? ':' + f.line : ''}  [${f.rule}]  ${f.msg}`);
  console.log(`public-boundary: ${findings.length} finding(s). Fix the content or the rule in a reviewed PR; there is no override.`);
  process.exit(1);
}
