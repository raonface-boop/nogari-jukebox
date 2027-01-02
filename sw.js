/* 서부시장 노가리집 주크박스 — 최소 Service Worker
 *
 * 목적
 *  - Brave/Chrome이 player.html을 "앱 설치"(standalone PWA)로 설치할 수 있게 fetch 핸들러를 등록한다.
 *  - 같은 출처(GitHub Pages)의 주크박스 파일만 다룬다. Firebase Realtime Database
 *    (*.firebasedatabase.app)·YouTube IFrame API·Google API(www.googleapis.com)·oEmbed·noembed·
 *    QR 생성 API 등 외부 출처 요청은 절대 가로채지 않고 그대로 통과시킨다.
 *  - network-first: 항상 네트워크에서 최신 파일을 받아(HTTP 캐시는 no-cache로 재검증)
 *    player.html이 낡은 버전에 묶이지 않게 한다. 네트워크가 없을 때만 캐시로 대신 응답한다.
 *  - 알림 클릭(notificationclick) 시 새 창을 열지 않고 이미 열려 있는 주크박스 창을 포커스한다.
 *  - v6.1: 원본 카세트(Walky) 사진 · 신청곡 접수/영수증사진 출력 접수 타이틀 · 유튜브 제목 조회 성공/실패 UX ·
 *    사진 3:4 구도 맞춤(이동/확대) · 포토 영수증 상단 실제 노가리집 로고 — 캐시 이름만 올려 재접속 시 v6.1 화면이 바로 받아지게 한다.
 *  - v6.2: 포토 영수증 미리보기 미세 조정 — 상단 로고 60% 축소 · 하단 문구 '언제나 행복하세요' · 사진-문구 여백 확대 ·
 *    하단 문구 Regular 70% 크기 — 캐시 이름만 올려 재접속 시 v6.2 화면이 바로 받아지게 한다.
 *  - v6.3: 포토 영수증 상단 로고 20% 추가 축소 — 미리보기 로고 폭 50.4% → 40.3%(인쇄용 1비트 로고 192×113 → 154×91).
 *    다른 UI·문구·여백은 v6.2 그대로 — 캐시 이름만 올려 재접속 시 v6.3 화면이 바로 받아지게 한다.
 *  - v6.4: 사진 3:4 구도 맞춤 '위치 조절' 수정(1.0x 오버스캔으로 모든 사진이 양방향으로 끌어 옮겨짐 · window 레벨 포인터/터치 폴백)
 *    · player.html 의도치 않은 ST_PAUSED 자동 복구·3초 재생 건강 점검·음소거/볼륨 복구·라디오 대기 8초 제한.
 *    캐시 이름을 올려 재접속 시 v6.4 화면이 바로 받아지게 한다.
 */
const CACHE_NAME = 'nogari-jukebox-v6.4';
const SCOPE_PATH = new URL('./', self.location.href).pathname; // 예: /nogari-jukebox/
const CORE_ASSETS = [
  './',
  './index.html',
  './player.html',
  './guest.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './assets/logo-full.png',
  './assets/logo-fish.png',
  './assets/nogari-walky-original.jpg',
  './assets/logo-receipt.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      // 일부 파일이 실패해도 설치는 계속 진행 (개별 실패는 무시)
      return Promise.all(CORE_ASSETS.map(function (url) {
        return cache.add(url).catch(function () {});
      }));
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (key) {
        return key.indexOf('nogari-jukebox-') === 0 && key !== CACHE_NAME;
      }).map(function (key) {
        return caches.delete(key);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

// 이미 열려 있는 주크박스 창(scope 안)을 찾아 포커스한다. 없으면 새 창을 연다.
function focusExistingClient() {
  return self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      let inScope = false;
      try { inScope = (new URL(c.url).pathname.indexOf(SCOPE_PATH) === 0); } catch (e) { inScope = false; }
      if (!inScope) continue;
      try {
        if (typeof c.focus === 'function') return c.focus().then(function () { return c; });
      } catch (e) {}
      try {
        if (typeof c.navigate === 'function') return c.navigate(c.url).then(function () { return c; });
      } catch (e) {}
    }
    if (self.clients.openWindow) return self.clients.openWindow('./player.html');
    return null;
  });
}

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  event.waitUntil(focusExistingClient());
});

self.addEventListener('fetch', function (event) {
  const req = event.request;

  // GET이 아니면 손대지 않는다.
  if (req.method !== 'GET') return;

  let url;
  try { url = new URL(req.url); } catch (e) { return; }

  // 외부 출처(YouTube API·oEmbed·QR API 등)는 절대 가로채지 않고 그대로 통과.
  if (url.origin !== self.location.origin) return;

  // 주크박스 폴더(scope) 밖의 같은 출처 요청도 그대로 통과.
  if (url.pathname.indexOf(SCOPE_PATH) !== 0) return;

  // Service Worker 파일 자체는 캐시하지 않고 통과.
  if (url.pathname === SCOPE_PATH + 'sw.js') return;

  event.respondWith(
    fetch(req, { cache: 'no-cache' }).then(function (res) {
      // 정상 응답이면 캐시에 최신본을 덮어 저장 (응답은 그대로 사용자에게 전달)
      if (res && res.ok && res.type === 'basic') {
        const copy = res.clone();
        caches.open(CACHE_NAME).then(function (cache) {
          cache.put(req, copy).catch(function () {});
        }).catch(function () {});
      }
      return res;
    }).catch(function () {
      // 오프라인 등 네트워크 실패 시에만 캐시로 대체
      return caches.match(req).then(function (hit) {
        if (hit) return hit;
        if (req.mode === 'navigate') return caches.match('./player.html');
        return new Response('오프라인 상태예요. 인터넷 연결을 확인해 주세요.', {
          status: 503,
          statusText: 'Offline',
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      });
    })
  );
});
