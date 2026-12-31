# 🎵 서부시장 노가리집 · QR 신청곡 주크박스

매장에서 켜 둔 유튜브 플레이어(`player.html`)에 손님이 QR(`guest.html`)로 접속해 듣고 싶은 노래를 신청하면, **신청 순서대로 자동 재생**되고 신청곡이 끝나면 **매장 기본 플레이리스트**로 자동 복귀해 끊기지 않고 이어지는 주크박스입니다.

| 파일 | 역할 | 여는 쪽 |
|---|---|---|
| `guest.html` | 손님용 신청 페이지 (모바일 세로 우선). 링크 넣기 → 대기열에 추가만 가능. 정지·삭제·건너뛰기 버튼 없음 | 손님 폰 (QR) |
| `player.html` | 매장 플레이어 + 사장님 컨트롤 (재생/일시정지, 다음 곡, 대기열 관리, 기본곡 관리, 오후 5시 시작, 화면 꺼짐 방지, QR) | 매장 갤럭시 `Brave` / PC |
| `index.html` | 첫 화면 — 매장 플레이어 / 손님 신청곡으로 가는 링크 두 개 | 아무 주소나 열었을 때 |
| `README.md` | 이 문서 | — |

별도 빌드 도구 없이 순수 HTML/CSS/JS 파일 두 개로 바로 열립니다. (`preview/*.png` 미리보기 캡처는 저장소에 올리지 않습니다 — `.gitignore` 처리)

> **배포된 주소 (GitHub Pages)**
> - 첫 화면: https://raonface-boop.github.io/nogari-jukebox/
> - 매장 플레이어: https://raonface-boop.github.io/nogari-jukebox/player.html
> - 손님 신청곡: https://raonface-boop.github.io/nogari-jukebox/guest.html

---

## 1. 지금 바로 테스트하기 (같은 브라우저에서 두 탭)

### 방법 A (권장) — 로컬 서버로 열기

```bash
cd downloads/nogari-jukebox
python -m http.server 8080
# (Windows는 `py -m http.server 8080`)
```

브라우저 두 탭에서:

- 매장 플레이어: `http://localhost:8080/player.html`
- 손님 페이지: `http://localhost:8080/guest.html`

> `localhost`는 https와 같은 "보안 주소"로 취급돼서 **화면 꺼짐 방지(Wake Lock)** 도 테스트할 수 있습니다.

### 방법 B — 파일 더블클릭 (`file://`)

그냥 열어도 화면과 대기열 추가는 대부분 동작하지만, 브라우저에 따라
① 탭 사이 실시간 전달이 BroadcastChannel 대신 1.5초 폴링으로 늦게 반영되거나
② 유튜브 IFrame 플레이어가 `file://` 에서 막힐 수 있어 **방법 A를 권장**합니다.

### 테스트 순서 체크리스트

1. `player.html` 을 열고 `유튜브 플레이어 준비 완료` (상단 알약이 `대기 중`) 을 확인합니다.
2. 큰 **`▶ 오후 5시 시작`** 버튼 클릭 → 첫 기본곡이 재생됩니다. (브라우저 자동재생 정책 때문에 첫 재생은 반드시 이 버튼 탭이 필요합니다.)
3. `guest.html` 탭에서 유튜브 링크(`youtu.be/…`, `youtube.com/watch?v=…`, `youtube.com/shorts/…`, 11자리 영상 ID)를 붙여넣으면 제목이 자동으로 채워집니다 → `신청곡 넣기`.
4. `player.html` 의 **손님 신청곡 대기열**에 즉시 나타나는지 확인 → 현재 곡이 끝나면(`⏭ 다음 곡`으로도) 신청곡이 재생되고, 그 곡이 끝나면 다시 기본 플레이리스트로 이어집니다.
5. 사장님 컨트롤 확인: `재생/일시정지`, `⏭ 다음 곡`, `↑ ↓ ✕`(대기열 순서·삭제), `↩ 기본 플레이리스트 복귀`(대기열 비우고 기본곡 처음으로), `🔀 셔플`, 기본곡 추가/삭제, QR 주소 설정.

### 동작 원리 (로컬 테스트 모드)

- 상태는 `localStorage` 키 **`nogari_jukebox_state_v1`** 에 저장되고, `BroadcastChannel('nogari-jukebox')` + `storage` 이벤트 + 1.5초 폴링으로 두 탭이 동기화됩니다.
- 상태를 처음으로 되돌리려면 브라우저 콘솔에서 `localStorage.removeItem('nogari_jukebox_state_v1')` 후 새로고침.
- 콘솔에서 `__nogariJukebox.get()` 으로 현재 상태를 볼 수 있습니다.

> ⚠️ 로컬 모드는 **같은 브라우저의 두 탭**에서만 이어집니다. 손님 폰과 매장 갤럭시는 서로 다른 기기라서 아래 2장의 배포(Firebase Realtime Database)가 필요합니다.

---

## 2. 실제 매장 배포 (무료: GitHub Pages + Firebase Realtime Database)

### 1단계 — GitHub Pages에 파일 올리기

1. GitHub에 **public** 저장소를 만듭니다 (예: `nogari-jukebox`).
2. 저장소 → **Add file → Upload files** 로 `guest.html`, `player.html` 두 파일을 올리고 커밋합니다. (README는 올려도 되고 안 올려도 됩니다.)
3. 저장소 → **Settings → Pages → Build and deployment**
   - Source: **Deploy from a branch**
   - Branch: **main** / **/ (root)** → Save
4. 1~2분 뒤 주소가 생깁니다.
   - 손님용: `https://<아이디>.github.io/nogari-jukebox/guest.html`
   - 매장용: `https://<아이디>.github.io/nogari-jukebox/player.html`

> 이 시점에도 두 주소는 각자 따로 동작합니다(같은 기기에서 열면 localStorage로 이어짐). 다른 기기끼리 이어지게 하려면 2단계.

### 2단계 — Firebase Realtime Database 연결

1. `https://console.firebase.google.com` → **프로젝트 추가** (예: `nogari-jukebox`).
2. **Build → Realtime Database → 데이터베이스 만들기** — 위치는 `asia-southeast1`(싱가포르), 보안 규칙은 일단 **테스트 모드**로 시작합니다.
3. **규칙(Rules)** 탭에 아래를 붙여넣고 게시합니다. (신청곡 대기열/기본곡 구조를 유지하는 최소 검증)

```json
{
  "rules": {
    "nogari": {
      "jukeboxState": {
        ".read": true,
        ".write": true,
        ".validate": "newData.hasChildren(['rev','updatedAt','queue','defaultPlaylist','settings']) && newData.child('queue').numChildren() <= 30 && newData.child('defaultPlaylist').numChildren() <= 50"
      }
    }
  }
}
```

> 테스트용 규칙입니다. 주소를 아는 사람이면 상태를 고칠 수 있으니, 나중에 Firebase **Anonymous Auth + App Check** 로 쓰기 권한을 좁히면 좋습니다. (매출·개인정보가 없어 프로토타입 단계에서는 이대로도 무방)

4. **프로젝트 설정(⚙) → 내 앱 → 웹 앱 추가** 후, 설정에 보이는 **`databaseURL`** 을 복사합니다.
   `https://<프로젝트>-default-rtdb.asia-southeast1.firebasedatabase.app`

5. `guest.html` 과 `player.html` **두 파일 모두** 아래 두 곳을 바꿉니다.

**① SDK 스크립트 추가** — 두 파일 모두 **본문의 인라인 `<script>` 보다 위**에 넣습니다. (`player.html` 은 맨 아래 `iframe_api` 스크립트 앞, `guest.html` 은 인라인 스크립트 앞)

```html
<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-database-compat.js"></script>
```

**② 저장소 어댑터 교체** — 각 파일의 `/* 2. 저장소 어댑터 ... */` 블록(`const Store = (function () { ... })();` 전체, `// TODO: Firebase 연결 시 이 부분 교체` 부분)을 아래 코드로 바꿉니다. `get / update / subscribe` 세 가지만 유지되므로 화면 코드는 손댈 필요가 없습니다.

```js
firebase.initializeApp({
  databaseURL: 'https://<프로젝트>-default-rtdb.asia-southeast1.firebasedatabase.app'
});
const stateRef = firebase.database().ref('nogari/jukeboxState');

const Store = (function () {
  let cache = defaultState();
  const listeners = [];
  function emit(src) { listeners.forEach(function (fn) { try { fn(cache, src); } catch (e) { console.error(e); } }); }

  // 다른 기기(손님 폰 포함)가 바꾼 상태를 실시간 수신
  stateRef.on('value', function (snap) {
    const incoming = normalize(snap.val());
    if (!incoming) return;
    if (incoming.rev > cache.rev || (incoming.rev === cache.rev && incoming.updatedAt >= cache.updatedAt)) {
      cache = incoming;
      emit('remote');
    }
  });

  function get() { return cache; }
  function subscribe(fn) { listeners.push(fn); try { fn(cache, 'init'); } catch (e) { console.error(e); } }

  function update(mutator) {
    // 트랜잭션: 두 기기가 동시에 신청해도 서로의 변경을 덮어쓰지 않음
    return stateRef.transaction(function (cur) {
      const base = normalize(cur) || defaultState();
      const draft = JSON.parse(JSON.stringify(base));
      if (mutator(draft) === false) return undefined;  // 취소
      draft.rev = (Number(base.rev) || 0) + 1;
      draft.updatedAt = Date.now();
      return draft;
    }).then(function (res) {
      const s = normalize(res.snapshot.val());
      if (s) { cache = s; emit('remote'); }
      return res.committed ? s : null;
    }).catch(function (err) { console.error(err); return null; });
  }

  return { get: get, update: update, subscribe: subscribe };
})();

window.__nogariJukebox = Store;
```

6. 바꾼 두 파일을 GitHub에 다시 올리면 끝입니다. 손님 폰에서 `guest.html` 로 신청한 곡이 매장 갤럭시의 `player.html` 대기열에 몇 초 안에 들어옵니다.

> 무료(Spark) 한도: 저장 1GB / 월 다운로드 10GB — 텍스트 상태만 오가니 매장 하나에는 충분합니다.

### 3단계 — 손님용 QR 만들기

1. 매장 `player.html` → **손님용 QR → 손님 페이지 주소** 에 배포한 주소를 넣고 **`QR 만들기`**:
   `https://<아이디>.github.io/nogari-jukebox/guest.html`
   (배포 주소로 열었다면 `지금 주소 넣기` 버튼으로 바로 채울 수 있습니다)
2. QR 이미지가 나오면 인쇄해서 테이블에 붙이거나, 화면을 길게 눌러 이미지를 저장해 인쇄합니다.
3. QR 이미지는 무료 API(`api.qrserver.com`, 실패 시 `quickchart.io`)로 그립니다. 매장 네트워크에서 이 API가 막히면 주소를 네이버 QR 등 다른 QR 생성기에 넣어 인쇄하면 됩니다. (이미 저장된 주소는 그대로 남습니다)
4. 배포 후 매장 갤럭시는 `player.html` 주소를 북마크하거나 홈 화면에 추가해 두면 매일 열기 편합니다.

---

## 3. 매장 운영 팁 — 갤럭시 `Brave` + SoundAssistant + 드로이드팟

### 기기 세팅 (한 번만)

- **Brave**: `player.html`(배포 주소)을 열고 북마크/홈 화면 추가.
  - Brave 설정에서 **백그라운드 미디어 재생** 허용.
  - 갤럭시 설정 → 앱 → Brave → **배터리 → 제한 없음** (백그라운드에서 죽지 않게).
  - "다른 앱 위에 표시"는 드로이드팟에 필요(아래).
- **SoundAssistant → 멀티 사운드(동시 재생)**: 개별 앱 선택에서 **Brave만** 켜고 볼륨 100%, 당근·뮤즈 등 다른 앱은 0% 또는 끔. → 당근 알림음이 나도 음악 볼륨은 그대로 유지됩니다.
- **화면 꺼짐 방지**: `player.html` 의 **`☀ 화면 꺼짐 방지`** 토글을 켜면 화면이 꺼지지 않습니다. (https 또는 localhost에서만 동작. `▶ 오후 5시 시작` 을 누를 때도 자동으로 함께 시도합니다) 지원이 안 되면 갤럭시 설정 → 디스플레이 → **화면 자동 꺼짐**을 최대로 늘리거나, 개발자 옵션의 **화면 켜 둠**(충전 중)을 켭니다.

### 매일 17:00 드로이드팟으로 한 번 탭

1. 전날 영업이 끝나면 `player.html` 의 `⏸ 일시정지`(또는 아예 끊을 때는 `■ 완전 정지`)를 누르거나 앱을 그대로 둡니다. (다음 날 페이지를 새로 열어도 됩니다. 새로 열면 `▶ 오후 5시 시작` 버튼만 다시 누르면 됩니다.)
2. 드로이드팟에 **매일 17:00** 예약으로 `▶ 오후 5시 시작` 버튼 위치를 한 번 탭하도록 녹화해 둡니다.
   - 버튼은 세로 화면에서 영상 바로 아래 **늘 같은 자리**에 있고 터치 영역이 큽니다(76px 높이, 화면 너비 꽉 참).
   - 브라우저는 사용자 탭(제스처) 없이는 소리를 내지 못하기 때문에, 이 한 번의 탭이 **재생 시작 + 화면 꺼짐 방지** 를 함께 켭니다. 이후 곡 전환은 전부 자동입니다.
3. 탭이 안 먹을 때 확인: ① `player.html` 이 최상위 탭으로 떠 있는지 ② 드로이드팟 접근성/오버레이 권한 ③ 버튼 위치 재녹화 ④ 페이지가 새로고침돼 상단으로 스크롤됐는지.
4. 영업 중에는 손님 신청곡이 자동으로 순서대로 재생되고, 없으면 기본 플레이리스트가 순서대로(또는 셔플로) 무한 반복됩니다. 손님 화면에는 정지·건너뛰기·삭제 버튼이 아예 없습니다.

### 기본 플레이리스트 관리

- 처음 들어 있는 **15곡은 이문세 대표곡 단곡**입니다(공식 음원 · Lee Moon Sae - Topic 채널): `광화문 연가` / `붉은 노을` / `옛사랑` / `가로수 그늘 아래 서면` / `소녀` / `조조할인` / `깊은 밤을 날아서` / `사랑이 지나가면` / `난 아직 모르잖아요` / `이별 이야기` / `가을이 오면` / `기억이란 사랑보다` / `알 수 없는 인생` / `빗속에서` / `애수`.
- 예전 예시 8곡(나훈아·장윤정·임영웅…)이 저장된 브라우저는, 그 목록을 **손대지 않은 그대로** 두었으면 새 이문세 15곡으로 자동 교체됩니다(`DEFAULT_PLAYLIST_VERSION` / `plVer`). 사용자가 추가·삭제·순서변경한 목록은 건드리지 않습니다.
- 유튜브가 임베드를 막은 영상은 **자동으로 건너뛰고** `최근 상태` 로그에 `재생 불가 … [외부 사이트 재생 금지(임베드 차단)]` 로 남습니다. 그런 곡은 ✕로 빼고 가게 곡으로 교체하세요.
- 기본곡 추가: 링크를 넣으면 제목이 자동으로 채워지고 `추가` 를 누르면 목록 끝에 붙습니다. `↑ ↓` 로 순서를 바꿀 수 있습니다.
- 플레이어 탭은 **한 기기에서 하나만** 여세요. (두 탭을 같이 열면 소리가 겹칩니다)

---

## 4. 구조와 확장 — "비슷한 노래" 자동 연결

### 상태 구조 (`nogari_jukebox_state_v1`)

```js
{
  v: 1, plVer: 2, rev: 12, updatedAt: 1767...,
  queue: [ { id, videoId, title, by, at } ],      // 손님 신청 대기열 (신청 순서)
  nowPlaying: { id, videoId, title, by, source: 'queue'|'default', startedAt } | null,
  defaultPlaylist: [ { id, videoId, title, by, at } ],
  settings: { shuffleDefault: false, qrUrl: 'https://…/guest.html' }
}
```

- `guest.html` 은 `queue` 에만 추가합니다. `player.html` 이 곡을 꺼내 재생하며 `nowPlaying` 을 갱신합니다.
- 두 파일의 `DEFAULT_PLAYLIST` 상수는 **첫 실행 때만** 쓰입니다. (이후엔 상태에 저장된 목록이 기준) 목록을 통째로 바꿀 때는 `DEFAULT_PLAYLIST_VERSION`을 올리면, 옛 기본 목록을 그대로 둔 브라우저만 자동으로 새 목록으로 바뀝니다.

### 확장: 신청곡 다음에 "비슷한 노래" 자동으로 잇기

YouTube IFrame API 자체에는 추천 기능이 없습니다. 그래서 **Last.fm 으로 비슷한 곡 이름을 얻고 → YouTube Data API로 그 곡의 영상 ID를 찾아 대기열에 자동으로 넣는** 방식이 현실적입니다.

**붙이는 자리**: `player.html` 의 `playNext()` 안, 신청곡을 꺼내 `loadVideo(pick.videoId)` 를 부르기 직전에 `prefetchSimilar(pick)` 을 한 번 호출합니다.

```js
const LASTFM_KEY = '<Last.fm API 키>';        // https://www.last.fm/api  (무료)
const YT_DATA_KEY = '<YouTube Data API 키>';   // Google Cloud Console (무료 일 10,000 유닛)

// 신청곡 제목이 "아티스트 - 제목" 이 아니면 정확도가 떨어짐 → 제목 메모를 그렇게 쓰거나, 관리자가 제목을 다듬게 안내
async function prefetchSimilar(pick) {
  if (pick.by === '비슷한 곡') return;               // 자동 추천이 꼬리물지 않게 한 번만
  const m = (pick.title || '').split(/\s[-–—]\s/);
  if (m.length < 2) return;                           // 아티스트 구분이 안 되면 건너뜀
  const [artist, track] = [m[0].trim(), m.slice(1).join(' - ').trim()];

  const lf = await (await fetch('https://ws.audioscrobbler.com/2.0/?method=track.getsimilar'
    + '&artist=' + encodeURIComponent(artist) + '&track=' + encodeURIComponent(track)
    + '&limit=10&format=json&api_key=' + LASTFM_KEY)).json();
  const cands = (lf.similartracks && lf.similartracks.track) || [];
  const s = Store.get();

  for (const c of cands) {                            // 유사도 높은 순
    if (Number(c.match) < 0.5) break;
    if ([...s.defaultPlaylist, ...s.queue].some(x => x.title.indexOf(c.name) >= 0)) continue; // 이미 있는 곡 제외
    const q = c.artist.name + ' ' + c.name + ' official';
    const yt = await (await fetch('https://www.googleapis.com/youtube/v3/search?part=snippet&type=video'
      + '&videoCategoryId=10&maxResults=1&q=' + encodeURIComponent(q) + '&key=' + YT_DATA_KEY)).json();
    const vid = yt.items && yt.items[0] && yt.items[0].id && yt.items[0].id.videoId;
    if (!vid) continue;
    Store.update(function (d) {
      d.queue.push({ id: 'sim_' + Date.now().toString(36), videoId: vid,
        title: c.artist.name + ' – ' + c.name, by: '비슷한 곡', at: Date.now() });
    });
    return;                                           // 신청곡 하나당 비슷한 곡 하나만
  }
}
```

- 유사도(`match`) 문턱값, 신청곡 하나당 몇 곡까지 붙일지는 취향껏 조정하세요. `by: '비슷한 곡'` 이라 손님 화면 대기열에도 구분돼 보입니다.
- **API 키 주의**: 브라우저 코드에 키가 그대로 보입니다. Google Cloud 설정에서 **HTTP 리퍼러 제한**(`https://<아이디>.github.io/*`)을 걸고, YouTube Data API는 사용량 알림을 켜 두세요. 더 안전하게 하려면 Firebase Cloud Functions 프록시를 두고 키를 서버에만 둡니다.
- **쿼터**: YouTube Data API 무료 쿼터는 하루 10,000 유닛, `search.list` 1회 = 100 유닛 → 하루 약 100회 검색. Last.fm은 무료입니다.
- 유튜브 재생 오류는 이미 `onError` → 자동 건너뛰기로 처리되니, 추천된 영상이 임베드 불가여도 멈추지 않습니다.

---

## 5. 알려진 제한 사항

- **로컬 테스트 모드(localStorage + BroadcastChannel)** 는 같은 브라우저의 두 탭에서만 동작합니다. 실제 손님 폰 ↔ 매장 기기는 2장의 Firebase 배포가 필요합니다.
- **유튜브 재생에는 인터넷이 필요**하고, 임베드가 막힌 영상(일부 공식 MV·저작권 설정)은 재생할 수 없습니다 → `onError`(101/150 등) 또는 40초 무응답 시 자동 건너뛰고 다음 곡으로 넘어갑니다. 기본 플레이리스트 15곡(이문세 단곡 · 공식 음원 채널)은 oEmbed 200으로 확인한 공개 영상이지만, 임베드 허용 여부는 유튜브가 언제든 바꿀 수 있어 **매장에서 한 번씩 직접 재생해 보고 안 되는 곡은 빼야 합니다.**
- **브라우저 자동재생 정책**: 첫 재생은 `▶ 오후 5시 시작` 버튼 탭(사용자 제스처)이 꼭 필요합니다. 페이지를 새로고침하면 다시 눌러야 합니다.
- **화면 꺼짐 방지(Wake Lock)** 는 https 또는 localhost에서만 동작합니다.
- **제목 자동 확인(oEmbed)** 과 **QR 이미지 생성(api.qrserver.com → quickchart.io)** 은 외부 무료 API라, 막히면 제목은 직접 입력하고 QR은 다른 생성기를 쓰면 됩니다.
- **플레이어 탭은 한 기기에서 하나만** 여세요. 새로고침하면 그 세션의 '지금 재생 중' 표시는 초기화됩니다.
- 유튜브 광고가 붙을 수 있고, 매장에서의 공개 재생(유튜브 약관·음원 저작권)은 별도 확인이 필요한 부분입니다.
- 상태 저장 키 `nogari_jukebox_state_v1` / 채널 `nogari-jukebox` 는 두 파일에서 동일해야 합니다.
