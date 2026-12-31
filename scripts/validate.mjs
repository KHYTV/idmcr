#!/usr/bin/env node
// CI / local validator. Usage: node scripts/validate.mjs   (Node 18+, no npm install)
// Same rules as admin/check.html (scripts/validate-core.js), plus Node-only checks:
// referenced files exist, strings.js ko/en key parity, no root-absolute paths in site code.
import { readFile, access, readdir } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
await import(pathToFileURL(path.join(ROOT, 'scripts/validate-core.js')).href);
const V = globalThis.DCLValidate;

const files = {};
for (const name of V.FILES) {
  try { files[name] = await readFile(path.join(ROOT, 'data', name + '.json'), 'utf8'); } catch { files[name] = null; }
}
const res = V.validate(files, { today: new Date() });

// referenced files must exist
for (const r of res.refs) {
  try { await access(path.join(ROOT, decodeURIComponent(r.path))); }
  catch { res.errors.push({ file: r.file, id: r.id, field: r.field, ko: `파일을 찾을 수 없습니다: ${r.path}`, en: `File not found: ${r.path}` }); }
}

// Independently sourced reference photographs: verify local image files, IDs, sources and alt text.
const { STOCK_PHOTOS } = await import(pathToFileURL(path.join(ROOT,'assets/js/lib/stock-photos.js')).href);
const knownPhotoIds = new Set(['projects','publications','news'].flatMap(n => JSON.parse(files[n]).items.map(x => x.id)));
for (const [id, photo] of Object.entries(STOCK_PHOTOS)) {
  let valid = knownPhotoIds.has(id) && /^assets\/img\/stock\/[a-z0-9-]+\.webp$/.test(photo.path) &&
    /^https:\/\/www\.pexels\.com\/photo\//.test(photo.source) && photo.alt?.ko && photo.alt?.en;
  if (valid) { try { await access(path.join(ROOT,photo.path)); } catch { valid = false; } }
  if (!valid) res.errors.push({file:'stock-photos.js',id,field:'photo',ko:'참고 사진 메타데이터 또는 파일을 확인하세요',en:'Check reference photograph metadata and file'});
}

// strings.js key parity
const { STRINGS } = await import(pathToFileURL(path.join(ROOT, 'assets/js/lib/strings.js')).href);
const ko = Object.keys(STRINGS.ko), en = new Set(Object.keys(STRINGS.en));
const missing = ko.filter((k) => !en.has(k)).concat([...en].filter((k) => !(k in STRINGS.ko)));
if (missing.length) res.errors.push({ file: 'strings.js', id: '', field: '', ko: 'ko/en 키가 다릅니다: ' + missing.join(', '), en: 'ko/en keys differ: ' + missing.join(', ') });

// data-i18n keys used in HTML must exist
const htmlFiles = (await readdir(ROOT)).filter((f) => f.endsWith('.html'));
for (const f of htmlFiles) {
  const src = await readFile(path.join(ROOT, f), 'utf8');
  for (const m of src.matchAll(/data-i18n="([^"]+)"/g)) {
    if (!(m[1] in STRINGS.ko)) res.errors.push({ file: f, id: '', field: 'data-i18n', ko: `없는 문구 키: ${m[1]}`, en: `Unknown string key: ${m[1]}` });
  }
  if (f !== '404.html') {
    for (const m of src.matchAll(/(?:href|src)="([^"]+)"/g)) {
      const u = m[1];
      if (u.startsWith('/')) res.errors.push({ file: f, id: '', field: 'href', ko: `"/"로 시작하는 경로: ${u}`, en: `Root-absolute path: ${u}` });
      else if (!/^(https?:|mailto:|tel:|#|data:)/.test(u)) {
        const p = u.split('#')[0].split('?')[0];
        if (p) { try { await access(path.join(ROOT, p)); } catch { res.errors.push({ file: f, id: '', field: 'href', ko: `파일 없음: ${p}`, en: `Missing file: ${p}` }); } }
      }
    }
    if (/\sstyle="/.test(src)) res.errors.push({ file: f, id: '', field: 'style', ko: 'style 속성은 쓸 수 없습니다 (CSP)', en: 'style attributes are not allowed (CSP)' });
  }
}

for (const w of res.warnings) console.log('WARN  ' + V.format(w));
for (const e of res.errors) console.log('ERROR ' + V.format(e));
console.log(`\n${res.errors.length} error(s), ${res.warnings.length} warning(s), ${res.placeholders} placeholder record(s).`);
process.exit(res.errors.length ? 1 : 0);
