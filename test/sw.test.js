// 서비스워커 정합성 시험 — sw.js 의 OWN·CDN 목록이 index.html·manifest.json 과 맞는지, 캐시 버전이 올라갔는지 (정적 검사)
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const H = require('./helpers.js');

const read = f => fs.readFileSync(path.join(H.APP_DIR, f), 'utf8');

test('sw.js: 캐시 이름은 book-tracker-vN 이고 이 앱 접두사만 지운다 · 바깥 주소는 다루지 않는다', () => {
  const sw = read('sw.js');
  const m = /const CACHE = 'book-tracker-v(\d+)'/.exec(sw);
  assert.ok(m && +m[1] >= 18, '캐시 이름 book-tracker-vN (18 이상)');
  assert.ok(sw.includes("k.startsWith('book-tracker-') && k !== CACHE"), '다른 앱의 캐시를 지우지 않아야 한다');
  assert.ok(!/gstatic|CDN_HOSTS|no-cors/.test(sw.replace(/^\s*\/\/.*$/gm, '')), '바깥 주소·내용을 볼 수 없는 응답은 다루지 않는다');
  assert.ok(!/res\.type === 'opaque'/.test(sw), 'opaque 응답을 저장하지 않는다');
});

test('index.html 은 바깥 스크립트를 부르지 않고, 부르는 스크립트는 전부 sw.js OWN 에 있다', () => {
  const sw = read('sw.js'); const html = read('index.html');
  const OWN = JSON.parse(/const OWN = (\[[\s\S]*?\]);/.exec(sw)[1]);
  assert.deepEqual([...html.matchAll(/<script src="(https?:[^"]+)"/g)].map(x => x[1]), [], '바깥 스크립트 없음');
  const local = [...html.matchAll(/<script src="(\.\/[^"]+)"/g)].map(x => x[1]);
  assert.equal(local.length, 3, 'Firebase 세 파일');
  for (const u of local) { assert.ok(OWN.includes(u), u + ' 가 OWN 에 없다'); assert.ok(fs.existsSync(path.join(H.APP_DIR, u)), u + ' 파일이 없다'); }
});

test('sw.js 의 OWN 목록 = 이 앱의 파일 (index.html·manifest 가 가리키는 것 모두, 실제로 있는 것만)', () => {
  const sw = read('sw.js'); const html = read('index.html');
  const OWN = JSON.parse(/const OWN = (\[[\s\S]*?\]);/.exec(sw)[1]);
  assert.ok(OWN.includes('./') && OWN.includes('./index.html'), '시작 주소와 index.html 둘 다');
  const ownFiles = OWN.map(u => u.replace(/^\.\//, '')).filter(Boolean);
  const manifest = JSON.parse(read('manifest.json'));
  const referenced = [
    ...[...html.matchAll(/href="\.\/([^"]+\.(?:json|svg))"/g)].map(m => m[1]),   // manifest, apple-touch-icon (2026-10-15 상대 경로)
    ...manifest.icons.map(i => i.src.replace(/^\.\//, '')),
  ];
  for (const f of referenced) assert.ok(ownFiles.includes(f), `${f} 가 sw.js OWN 에 없다 (미리 받아 두지 않으면 오프라인에서 빠진다)`);
  for (const f of ownFiles) assert.ok(fs.existsSync(path.join(H.APP_DIR, f)), `OWN 의 ${f} 파일이 저장소에 없다 (install 이 실패한다)`);
  // 2026-10-15 전용 주소(minsung-books.web.app)로 옮기며 상대 경로로 — 옛 /book-tracker/ 와 새 주소 루트 양쪽에서 맞는다
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  assert.ok(html.includes("navigator.serviceWorker.register('./sw.js')"));
});
