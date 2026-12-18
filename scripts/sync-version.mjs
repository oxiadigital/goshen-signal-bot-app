#!/usr/bin/env node
// Sync the app version from the newest "## [x.y.z]" heading in CHANGELOG.md into every
// place the app shows or builds it, so the version always matches the changelog
// (same idea as the extension's manifest.json <-> CHANGELOG.md <-> README.txt).
//
// Usage:
//   node scripts/sync-version.mjs          update all files
//   node scripts/sync-version.mjs --check  verify all files are already in sync (exit 1 if not)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const check = process.argv.includes('--check');
const problems = [];
const log = (msg) => { if (!check) console.log(msg); };

/* ---------- 1. read the version from CHANGELOG.md ---------- */
const changelogPath = path.join(root, 'CHANGELOG.md');
const changelog = fs.readFileSync(changelogPath, 'utf8');
const m = changelog.match(/^##\s*\[(\d+)\.(\d+)\.(\d+)\]/m);
if (!m) {
  console.error('CHANGELOG.md: no "## [x.y.z]" version heading found');
  process.exit(1);
}
const version = `${m[1]}.${m[2]}.${m[3]}`;
// 1.13.13 -> 1013013 (monotonic; minor and patch may go up to 999)
const versionCode = Number(m[1]) * 1000000 + Number(m[2]) * 1000 + Number(m[3]);
log(`CHANGELOG.md -> v${version} (Android versionCode ${versionCode})`);

/* ---------- helpers ---------- */
function syncFile(file, transform, label) {
  if (!fs.existsSync(file)) return false;
  const before = fs.readFileSync(file, 'utf8');
  const after = transform(before);
  if (after === before) { log(`  ok      ${label}`); return true; }
  if (check) problems.push(`${label} is not in sync with CHANGELOG.md v${version}`);
  else { fs.writeFileSync(file, after); log(`  updated ${label}`); }
  return true;
}

/* ---------- 2. index.html (APK www + sibling html-app source) ---------- */
const stampHtml = (name) => (html) => {
  const re = /(<b id="ver">)[^<]*(<\/b>)/;
  if (!re.test(html)) {
    console.error(`${name}: missing <b id="ver">...</b> version marker in the About card`);
    process.exit(1);
  }
  return html.replace(re, `$1${version}$2`);
};
const wwwHtml = path.join(root, 'www', 'index.html');
const appHtml = path.resolve(root, '..', 'goshen-signal-bot-html-app', 'index.html');
const hasSource = fs.existsSync(appHtml);                         // dev checkout: keep www identical to the source html
const appLabel = '../goshen-signal-bot-html-app/index.html';
const wwwLabel = 'www/index.html';

function writeHtml(file, label, html) {
  const before = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
  if (before === html) { log(`  ok      ${label}`); return; }
  if (check) problems.push(`${label} is not in sync with CHANGELOG.md v${version}`);
  else { fs.writeFileSync(file, html); log(`  updated ${label}`); }
}
if (hasSource) {
  const source = fs.readFileSync(appHtml, 'utf8');
  const stamped = stampHtml(appLabel)(source);
  writeHtml(appHtml, appLabel, stamped);
  writeHtml(wwwHtml, wwwLabel, stamped);
} else {
  // CI / APK-only checkout: stamp the bundled www/index.html in place
  const stamped = stampHtml(wwwLabel)(fs.readFileSync(wwwHtml, 'utf8'));
  writeHtml(wwwHtml, wwwLabel, stamped);
}

/* ---------- 3. mirror this changelog next to the html-app source ---------- */
const appChangelog = path.resolve(root, '..', 'goshen-signal-bot-html-app', 'CHANGELOG.md');
if (fs.existsSync(path.dirname(appChangelog))) {
  const before = fs.existsSync(appChangelog) ? fs.readFileSync(appChangelog, 'utf8') : '';
  if (before === changelog) log('  ok      ../goshen-signal-bot-html-app/CHANGELOG.md');
  else if (check) problems.push('../goshen-signal-bot-html-app/CHANGELOG.md is not in sync with CHANGELOG.md');
  else { fs.writeFileSync(appChangelog, changelog); log('  updated ../goshen-signal-bot-html-app/CHANGELOG.md'); }
}

/* ---------- 4. package.json ---------- */
syncFile(path.join(root, 'package.json'), (txt) => {
  const pkg = JSON.parse(txt);
  pkg.version = version;
  return JSON.stringify(pkg, null, 2) + '\n';
}, 'package.json');

/* ---------- 5. README.md heading ---------- */
syncFile(path.join(root, 'README.md'), (txt) =>
  txt.replace(/^# ([^\r\n]*?)(?:\s*\(v\d+\.\d+\.\d+\))?\s*$/m, `# $1 (v${version})`),
'README.md');

/* ---------- 6. generated Android project (present after `npx cap add android`) ---------- */
for (const gradle of [
  path.join(root, 'android', 'app', 'build.gradle'),
  path.join(root, 'android', 'app', 'build.gradle.kts'),
]) {
  syncFile(gradle, (txt) => txt
    .replace(/versionCode\s+\d+/, `versionCode ${versionCode}`)
    .replace(/versionName\s+["'][^"']*["']/, `versionName "${version}"`),
  path.relative(root, gradle).replace(/\\/g, '/'));
}

/* ---------- result ---------- */
if (check) {
  if (problems.length) {
    console.error(`Version check failed (CHANGELOG.md is v${version}):`);
    for (const p of problems) console.error(`  - ${p}`);
    console.error('Run: node scripts/sync-version.mjs');
    process.exit(1);
  }
  console.log(`Version check OK: everything matches CHANGELOG.md v${version}`);
} else {
  console.log(`Done. App version is v${version}.`);
}
