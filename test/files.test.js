const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const read = file => readFileSync(join(__dirname, '..', file), 'utf8');

test('everything the app loads is kept for offline use', () => {
  const kept = new Set(JSON.parse(read('files.json')));
  const used = [
    ...[...read('index.html').matchAll(/<(?:script|link)[^>]* (?:src|href)="([^"#]+)"/g)].map(m => m[1]),
    ...[...read('style.css').matchAll(/url\(([^)"]+)\)/g)].map(m => m[1]),
    ...JSON.parse(read('manifest.webmanifest')).icons.map(i => i.src),
  ];
  assert.ok(used.length > 8);
  for (const file of used) assert.ok(kept.has(file), `${file} is not in files.json`);
  for (const file of kept) assert.ok(read(file === './' ? 'index.html' : file).length, file);
});
