# 🎵 서부시장 노가리집 · QR 신청곡 주크박스

매장에서 켜 둔 유튜브 플레이어(`player.html`)에 손님이 QR(`guest.html`)로 접속해 듣고 싶은 노래를 신청하면, **신청 순서대로 자동 재생**되고 신청곡이 끝나면 **매장 기본 플레이리스트**로 자동 복귀해 끊기지 않고 이어지는 주크박스입니다.

| 파일 | 역할 | 여는 쪽 |
|---|---|---|
| `guest.html` | 손님용 신청 페이지 (모바일 세로 우선). **노래 제목 검색(원곡 우선 정렬)** → 결과 카드 탭으로 대기열에 추가. 유튜브 링크 직접 신청은 접이식 보조 수단. 정지·삭제·건너뛰기 버튼 없음 | 손님 폰 (QR) |
| `player.html` | 매장 플레이어 + 사장님 컨트롤 (재생/일시정지, 다음 곡, 대기열 관리, **분위기 프리셋 6종 즉시 전환**, **🎂 생일축하 즉시 틀기**, 기본곡 관리, 오후 5시 시작, 화면 꺼짐 방지, QR) | 매장 갤럭시 `Brave` / PC |
| `index.html` | 첫 화면 — 매장 플레이어 / 손님 신청곡으로 가는 링크 두 개 | 아무 주소나 열었을 때 |
| `sw.js` · `manifest.json` · 아이콘 2종 | PWA(홈 화면 설치)용. Service Worker는 같은 출처의 주크박스 파일만 다루고 **외부 요청(Firebase·Google API 등)은 그대로 통과**시킴 | — |
| `assets/logo-full.png` · `assets/logo-fish.png` | 브랜드 로고(상단 간판) · 노가리 심볼(푸터/브랜드 줄) — 표시 크기의 2~3배로 리사이즈·최적화한 PNG (원본 `nogari-poster/logo_transparent_color.png`, `brand-mockups/assets/logo-fish.png`) | — |
| `README.md` | 이 문서 | — |

별도 빌드 도구 없이 순수 HTML/CSS/JS 파일로 바로 열립니다. (`preview/*.png` 미리보기 캡처는 저장소에 올리지 않습니다 — `.gitignore` 처리)

> **배포된 주소 (GitHub Pages)**
> - 첫 화면: https://raonface-boop.github.io/nogari-jukebox/
> - 매장 플레이어: https://raonface-boop.github.io/nogari-jukebox/player.html
> - 손님 신청곡: https://raonface-boop.github.io/nogari-jukebox/guest.html

---

## 1. 연결된 서비스 (이미 설정 완료)

### ① Firebase Realtime Database — 기기 간 실시간 동기화

| 항목 | 값 |
|---|---|
| Database URL | `https://nogari-jukebox-default-rtdb.asia-southeast1.firebasedatabase.app` |
| 상태 경로 | `/jukebox` → `…/jukebox.json` |
| 보안 규칙 | **테스트 모드** — **2027-01-30 만료 예정** (아래 「보안 규칙」 참고) |
| 동기화 방식 | REST API(`GET`/`PUT` + `ETag` 조건부 쓰기) + **SSE(`EventSource`) 실시간 구독** |

- `guest.html`·`player.html`의 `Store` 어댑터(`get / update / subscribe`)가 두 파일에 **같은 코드**로 들어 있습니다. 외부 SDK 스크립트를 불러오지 않고 브라우저 기본 `fetch` + `EventSource`만 씁니다.
- **쓰기 충돌 방지**: 상태에는 `rev`(버전)와 `updatedAt`이 있고, 저장할 때 Firebase `ETag`로 `if-match` 조건부 PUT을 보냅니다. 두 기기가 동시에 신청하면 먼저 쓴 쪽이 이기고, 늦은 쪽은 `412`를 받아 **최신 상태를 다시 읽은 뒤 자기 변경을 다시 적용**합니다(최대 5회).
- **실시간 수신**: `EventSource`로 `/jukebox.json`을 구독해 `put`/`patch` 이벤트가 오면 곧바로 최신 상태를 다시 읽어 화면에 반영합니다. SSE가 막힌 네트워크에서도 15초 주기 GET + 탭이 다시 보일 때 GET으로 맞춥니다.
- **오프라인 폴백**: 네트워크·Firebase에 닿지 못하면 같은 브라우저의 `localStorage`(`nogari_jukebox_state_v1`) + `BroadcastChannel('nogari-jukebox')`에 저장하고 화면은 그대로 동작합니다. 연결이 돌아오면 밀린 변경을 조건부로 올려 보냅니다.
- **빈 DB 초기화**: DB가 비어(`null`) 있을 때 `player.html`을 열면 현재 기본곡(이문세 프리셋 25곡 · 셔플, `plVer: 3`, `presetId: 'leemunsae'`)과 함께 초기 상태가 자동으로 써집니다. 손님이 먼저 신청해도 같은 기본 상태가 함께 저장됩니다.
- `sw.js`는 `url.origin !== self.location.origin`인 요청(Firebase `*.firebasedatabase.app`, `www.googleapis.com` 등)을 **가로채지 않고 통과**시킵니다. (Service Worker는 GET만 다루고, 저장은 PUT/POST라 애초에 대상도 아님)

### ② YouTube Data API v3 — 노래 제목 검색

| 항목 | 값 |
|---|---|
| API 키 | `AIzaSyA_N1mDGuW4RIZrfTiqKZuvqeWq2Mvfw9I` (브라우저 코드에 포함) |
| 키 제한 | **HTTP 리퍼러 제한 `https://raonface-boop.github.io/*` + YouTube Data API v3 전용** |
| 쓰는 API | `search.list` (100유닛) + `videos.list` (1유닛) |
| 무료 쿼터 | 하루 10,000유닛 → 대략 **검색 약 100회/일** |
| 캐시 | 같은 검색어 결과는 `sessionStorage`에 **10분** 보관 (쿼터 절약) |

> ⚠️ **리퍼러 제한 때문에** `localhost`, `file://`, curl, 헤드리스 테스트처럼 `https://raonface-boop.github.io/`가 아닌 곳에서 부르면 `403 API_KEY_HTTP_REFERRER_BLOCKED`(또는 `PERMISSION_DENIED`)가 납니다. 검색은 **배포된 GitHub Pages 주소에서만** 동작하며, 그 밖의 환경에서는 안내 문구와 함께 「유튜브 링크로 직접 신청하기」가 자동으로 펼쳐집니다.
> - 쿼터가 떨어지거나 키가 막히면 `guest.html`은 “오늘 노래 검색 한도가 다 됐어요…” 안내를 띄우고 링크 직접 신청으로 유도합니다.
> - 키를 바꾸려면 `guest.html`의 `YT_API_KEY` 한 곳만 고치면 됩니다.

---

## 2. 손님 화면 — 제목 검색 & 원곡 우선 정렬 (`guest.html`)

### 사용 흐름

1. 맨 위 **노래 제목 (또는 가수+제목)** 칸에 제목을 적고 `검색`(또는 엔터).
2. 검색 결과 **최대 6곡**이 카드로 나옵니다: 16:9 썸네일 + 재생시간 + 정리한 곡명 + 채널명 (+ `- Topic` 공식 음원이면 **`원곡 음원`** 배지) + 오른쪽 **`신청`** 버튼.
3. 카드를 탭하면 즉시 대기열에 들어가고 **`OOO 신청했어요! (대기 N번째)`** 안내(카드 위 메시지 + 화면 아래 토스트)가 뜹니다.
4. **테이블 / 닉네임(선택)** 은 `localStorage`(`nogari_who_v1`)에 기억돼 다음 신청 때도 그대로 쓰입니다. 마지막 검색어는 `sessionStorage`(`nogari_query_v1`)에 남습니다.
5. 카드 아래 **`🔗 유튜브 링크로 직접 신청하기`**(접이식)에 기존 링크·붙여넣기·제목 자동 확인 기능이 그대로 있습니다.

### 원곡자 우선 랭킹 로직

검색은 `search.list`(`part=snippet&type=video&videoCategoryId=10&videoEmbeddable=true&regionCode=KR&maxResults=15`) → `videos.list`(`part=contentDetails,snippet,status`) 1회로 끝냅니다.

**거르기**
- `status.embeddable === false` 또는 비공개 → 제외
- 생방송·예약 방송(`liveBroadcastContent !== 'none'`) → 제외
- 재생시간 60초 미만(쇼츠) → 제외
- 재생시간 600초(10분) 초과(모음집·메들리·콘서트) → 제외 — 단, 검색어에 `모음`·`메들리`·`1시간`·`한시간`을 직접 넣었으면 허용

**점수** (높을수록 위, 같으면 유튜브 검색 관련도 순서 유지)

| 조건 | 점수 |
|---|---|
| 채널명이 ` - Topic`으로 끝남 (공식 원곡 음원) | **+55** |
| 채널명에 `official` 또는 공식 음원 유통사(`1thek`, `stone music`, `bugs`, `genie`, `smtown`, `jyp`, `hybe`, `yg`, `kakao entertainment`, `warner`, `sony`, `universal`, `starship`, `bighit`, `danall`) | **+22** |
| 제목에 `official audio` / `음원` / `원곡` | **+12** |
| 채널의 아티스트명이 검색어에 들어 있음 (가수+제목으로 검색한 경우) | **+15** |
| 제목에 `cover`, `커버`, `리메이크`, `remake`, `노래방`, `mr`, `inst`, `모음`, `메들리` — **키워드당** | **−70** |
| 제목에 `instrumental`, `반주`, `tj`, `금영`, `가라오케`, `1시간`, `연속듣기`, `playlist`, `플레이리스트`, `shorts`, `리액션`, `reaction`, `직캠`, `fancam`, `버스킹`, `일반인`, `라이브`, `live`, `ver.`, `version`, `remix`, `리믹스`, `tribute` — **키워드당** | **−45** |

- 감점 키워드는 **사용자가 검색어에 직접 넣은 말이면 그 키워드만 빼고** 적용합니다. (예: “임영웅 라이브”로 검색하면 `라이브`는 감점하지 않음)
- 영문 약어는 단어 경계에서만 찾습니다(`mr`이 `dream`에, `live`가 `olive`에 걸리지 않게).
- 카드에 보이는 곡명은 HTML 엔티티(`&quot;` 등)를 풀고, `(Official Audio)`·`[MV]`·`【가사】`처럼 **부가 설명만 든 괄호는 떼어** 깔끔하게 보여 줍니다. 원곡 음원(`- Topic`)은 대기열에 `가수 – 곡명` 형태로 저장합니다.

실제 확인 결과(2026-12-31): `널 보낸 후에` → **최재훈 - Topic**이 1위, `소주 한 잔` → **Lim Chang Jung - Topic**, `응급실` → **izi(Oh Jin Sung) - Topic**이 1위로 올라옵니다.

---

## 3. 바로 테스트하기 (같은 브라우저에서 두 탭)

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
> 단, **노래 제목 검색은 리퍼러 제한 때문에 `localhost`에서 동작하지 않습니다** (`403`). 검색은 배포 주소에서 확인하고, 로컬에서는 링크 직접 신청으로 시험하세요. 동기화(Firebase)는 `localhost`에서도 됩니다.

### 방법 B — 파일 더블클릭 (`file://`)

화면과 대기열 추가는 대부분 동작하지만 브라우저에 따라 유튜브 IFrame 플레이어가 `file://` 에서 막힐 수 있어 **방법 A를 권장**합니다.

### 테스트 순서 체크리스트

1. `player.html` 을 열고 상단 알약이 `대기 중`, 「최근 상태」에 `Firebase 실시간 연결됨` 이 보이는지 확인합니다.
2. 큰 **`▶ 오후 5시 시작`** 버튼 클릭 → 첫 기본곡이 재생됩니다. (브라우저 자동재생 정책 때문에 첫 재생은 반드시 이 버튼 탭이 필요합니다.)
3. `guest.html` 탭에서 제목 검색 → 결과 카드 탭 → `player.html` 의 **손님 신청곡 대기열**에 몇 초 안에 나타나는지 확인합니다. (다른 기기·다른 브라우저에서도 Firebase를 통해 이어집니다)
4. 손님 폰에서 신청 → 매장 갤럭시에서 재생·삭제·순서변경·기본곡 복귀가 서로 즉시 반영되는지 확인합니다.
5. 사장님 컨트롤 확인: `재생/일시정지`, `⏭ 다음 곡`, `↑ ↓ ✕`(대기열 순서·삭제), `↩ 기본 플레이리스트 복귀`, `🔀 셔플`, 기본곡 추가/삭제, QR 주소 설정, `■ 완전 정지`.

### 상태 디버그

- 콘솔에서 `__nogariJukebox.get()` → 현재 상태, `__nogariJukebox.remote()` → Firebase 연결 여부, `__nogariJukebox.refresh()` → 지금 다시 읽기.
- 로컬에 남은 상태를 지우려면 콘솔에서 `localStorage.removeItem('nogari_jukebox_state_v1')` 후 새로고침. (Firebase의 실제 상태는 지워지지 않습니다)
- DB 전체를 직접 보고 싶으면 브라우저에서 `https://nogari-jukebox-default-rtdb.asia-southeast1.firebasedatabase.app/jukebox.json` 을 여세요.

---

## 4. Firebase 보안 규칙 — ⚠️ 2027-01-30 만료

지금은 Firebase 콘솔에서 만든 **테스트 모드** 규칙으로 동작합니다. 테스트 모드는 **2027-01-30에 만료**되며, 그 뒤에는 읽기·쓰기가 막혀 신청곡 동기화가 멈춥니다. 그 전에 아래 중 하나로 바꿔 주세요.

**가장 간단한 방법 — 만료 없는 규칙으로 교체** (Firebase 콘솔 → Realtime Database → 규칙 탭)

```json
{
  "rules": {
    "jukebox": {
      ".read": true,
      ".write": true,
      ".validate": "newData.hasChildren(['rev','updatedAt','queue','defaultPlaylist','settings']) && newData.child('queue').numChildren() <= 30 && newData.child('defaultPlaylist').numChildren() <= 50"
    }
  }
}
```

- 위 규칙은 만료가 없고, 상태 모양(필수 필드·대기열 30곡·기본곡 50곡 제한)을 최소한으로 검증합니다. 주소를 아는 사람이면 상태를 고칠 수 있으니 (매출·개인정보가 없는 프로토타입 단계에서는 이 정도로 무방) 여유가 되면 **Firebase Anonymous Auth + App Check** 로 쓰기 권한을 좁히는 것이 좋습니다.
- 자동 만료를 피하려면 콘솔의 「규칙 게시」로 직접 규칙을 넣으면 됩니다(테스트 모드의 만료일은 새 규칙을 게시하면 사라집니다).
- 무료(Spark) 한도: 저장 1GB / 월 다운로드 10GB — 텍스트 상태만 오가니 매장 하나에는 충분합니다.

---

## 5. 매장 운영 팁 — 갤럭시 `Brave` + SoundAssistant + 드로이드팟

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

### 분위기 프리셋 6종 · 🎂 생일축하 즉시 틀기

`player.html` 맨 위(시작 버튼 아래)에 **분위기 칩 6개**와 **`🎂 생일축하 즉시 틀기`** 버튼이 있습니다.

| 칩 | 곡 수 | 예시 |
|---|---|---|
| 이문세 (기본값) | 25곡 | 광화문 연가 · 옛사랑 · 그대와 영원히 · 슬픈 사랑의 노래 · 그녀의 웃음소리뿐 … |
| 시티팝 | 20곡 | 김현철 · 빛과 소금 · 윤상 · 박성신 · 장필순 · 유재하 · 타케우치 마리야(Plastic Love) · 안리 · 大貫妙子 … |
| 올드팝송 | 24곡 | Queen · Billy Joel · Eagles · Stevie Wonder · Carpenters · Bee Gees · Elton John · Beatles · Simon & Garfunkel · ABBA · Chicago · Air Supply |
| 김광석 | 20곡 | 서른 즈음에 · 사랑했지만 · 이등병의 편지 · 먼지가 되어 · 거리에서 · 그날들 … |
| 2000 락발라드 | 23곡 | 버즈 · YB(윤도현) · 플라워 · 최재훈 · izi(응급실) · 임창정 · M.C the MAX · 야다 · 더 크로스 · 이승철 · FT아일랜드 · 넬 |
| 최신가요 | 25곡 | DAY6 · 아이유 · aespa · 뉴진스 · QWER · 로제 · 악뮤 · 잔나비 · 성시경 · 지드래곤 · 이무진 · (여자)아이들 · 아이브 · 르세라핌 |

- **칩을 한 번 탭하면** 확인 창 없이 지금 듣던 곡을 끊고 그 분위기의 플레이리스트(셔플)로 갈아끼운 뒤 **바로 첫 곡이 재생**됩니다. 셔플은 한 바퀴(전곡)를 중복 없이 다 돈 뒤 다시 섞습니다.
- 대기열에 **손님 신청곡이 남아 있을 때**는 대기열을 지우지 않고 분위기 곡을 먼저 튼 다음, 끝나면 신청곡이 이어서 나옵니다. (안내문으로 알려 줌)
- 기본 플레이리스트 목록에서 곡을 추가·삭제·순서변경하면 그 목록은 **‘직접 편집한 목록’**이 되어 칩 강조가 꺼집니다. 다음에 칩을 누르면 그 분위기 곡으로 다시 채워집니다.
- **`🎂 생일축하 즉시 틀기`**: 누르는 순간 지금 곡을 끊고 생일축하 노래를 바로 재생합니다. 끝나면 원래 듣던 대기열/분위기로 **자동 복귀**합니다. (생일곡: `JOY – Happy Birthday To You`(SM, 2:55) → 재생 불가 시 `생일 축하합니다 (한국어)` → `터보 – 생일 축하곡` 순서로 자동 대체)
- 모든 곡(6종 137곡 + 생일곡 3곡)은 **2026-12-31 YouTube Data API v3 `videos.list`** 로 공개 · `status.embeddable === true` · 재생시간 60~600초(단곡) · 생방송 아님을 직접 확인한 영상 ID만 넣었습니다. 가능한 한 `- Topic` 공식 원곡 음원 채널을 쓰고, 구곡·최신곡 일부는 아티스트/레이블 공식 채널입니다. (모음집·메들리·1시간·노래방·커버·리메이크 제외)
- **기존 기본 목록 자동 이전**: 저장된 목록이 손대지 않은 옛 이문세 15곡(`plVer: 2`)이나 예시 8곡(`plVer: 1`) 그대로면 새 **이문세 프리셋 25곡 · 셔플**로 자동 교체됩니다. 직접 편집한 목록은 그대로 둡니다.
- 임베드 허용 여부는 유튜브가 언제든 바꿀 수 있어, **매장에서 한 번씩 직접 재생해 보고** 안 되는 곡은 ✕로 빼면 됩니다. (재생 불가 곡은 자동으로 건너뛰고 `최근 상태` 로그에 남습니다)

### 기본 플레이리스트 관리

- 처음 들어 있는 목록은 **이문세 프리셋 25곡**(이문세 대표곡 15곡 + 그대와 영원히 · 그녀의 웃음소리뿐 · 슬픈 사랑의 노래 · 사랑은 늘 도망가 · 내 사랑 '심수봉' · 오래된 사진처럼 · 오래된 이야기 · 사랑의 꽃 · 바보스럽게 · 슬픔도 지나고 나면)입니다.
- 예전 예시 8곡(`plVer: 1`)·이문세 15곡(`plVer: 2`)이 저장된 브라우저·Firebase는, 그 목록을 **손대지 않은 그대로** 두었으면 새 이문세 프리셋(25곡 · 셔플)으로 자동 교체됩니다(`DEFAULT_PLAYLIST_VERSION` / `plVer`). 사용자가 추가·삭제·순서변경한 목록은 건드리지 않습니다.
- 유튜브가 임베드를 막은 영상은 **자동으로 건너뛰고** `최근 상태` 로그에 `재생 불가 … [외부 사이트 재생 금지(임베드 차단)]` 로 남습니다. 그런 곡은 ✕로 빼고 가게 곡으로 교체하세요.
- 기본곡 추가: 링크를 넣으면 제목이 자동으로 채워지고 `추가` 를 누르면 목록 끝에 붙습니다. `↑ ↓` 로 순서를 바꿀 수 있습니다.
- 플레이어 탭은 **한 기기에서 하나만** 여세요. (두 탭을 같이 열면 소리가 겹칩니다)

### 손님용 QR 만들기

1. 매장 `player.html` → **손님용 QR → 손님 페이지 주소** 에 배포한 주소를 넣고 **`QR 만들기`**: `https://raonface-boop.github.io/nogari-jukebox/guest.html` (배포 주소로 열었다면 `지금 주소 넣기` 버튼으로 바로 채울 수 있습니다)
2. QR 이미지가 나오면 인쇄해서 테이블에 붙이거나, 화면을 길게 눌러 이미지를 저장해 인쇄합니다.
3. QR 이미지는 무료 API(`api.qrserver.com`, 실패 시 `quickchart.io`)로 그립니다. 매장 네트워크에서 이 API가 막히면 주소를 네이버 QR 등 다른 QR 생성기에 넣어 인쇄하면 됩니다. (이미 저장된 주소는 그대로 남습니다)

---

## 6. 상태 구조

```js
{
  v: 1, plVer: 3, presetId: 'leemunsae', rev: 12, updatedAt: 1767...,
  queue: [ { id, videoId, title, by, at } ],      // 손님 신청 대기열 (신청 순서)
  nowPlaying: { id, videoId, title, by, source: 'queue'|'default'|'birthday', startedAt } | null,
  defaultPlaylist: [ { id, videoId, title, by, at } ],
  settings: { shuffleDefault: false, qrUrl: 'https://…/guest.html' }
}
```

- `guest.html` 은 `queue` 에만 추가합니다. `player.html` 이 곡을 꺼내 재생하며 `nowPlaying` 을 갱신합니다. `guest.html` 의 `normalize` 도 `presetId`·`source: 'birthday'` 를 그대로 보존하므로, 손님이 신청해도 분위기 프리셋 표시는 유지됩니다.
- `presetId`: 지금 적용된 분위기 프리셋 id(`leemunsae`·`citypop`·`oldpop`·`kimkwangseok`·`rockballad`·`latest`). 빈 문자열이면 ‘직접 편집한 목록’.
- 두 파일의 `DEFAULT_PLAYLIST` 상수는 **첫 실행 때만** 쓰입니다. (이후엔 상태에 저장된 목록이 기준) 목록을 통째로 바꿀 때는 `DEFAULT_PLAYLIST_VERSION`을 올리면, 옛 기본 목록을 그대로 둔 브라우저만 자동으로 새 목록으로 바뀝니다.
- 저장 위치: Firebase `/jukebox`(진짜 상태) + 각 기기의 `localStorage` `nogari_jukebox_state_v1`(오프라인 폴백·같은 브라우저 탭 동기화). 두 파일의 키·경로·채널(`nogari-jukebox`)은 서로 같아야 합니다.

### 구조와 확장 — "비슷한 노래" 자동 연결 (아이디어 메모)

YouTube IFrame API 자체에는 추천 기능이 없습니다. 그래서 **Last.fm 으로 비슷한 곡 이름을 얻고 → YouTube Data API로 그 곡의 영상 ID를 찾아 대기열에 자동으로 넣는** 방식이 현실적입니다. (아직 구현하지 않음. 아래 `YT_DATA_KEY` 자리에는 위 `YT_API_KEY`를 쓰면 됩니다.)

```js
const LASTFM_KEY = '<Last.fm API 키>';        // https://www.last.fm/api  (무료)
const YT_DATA_KEY = '<YouTube Data API 키>';   // 위 ②의 키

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
    if ([...s.defaultPlaylist, ...s.queue].some(x => x.title.indexOf(c.name) >= 0)) continue;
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

---

## 7. 알려진 제한 사항

- **검색 API 키는 브라우저 코드에 그대로 보입니다.** Google Cloud에서 HTTP 리퍼러 제한(`https://raonface-boop.github.io/*`)과 YouTube Data API v3 전용 설정이 걸려 있어 다른 주소에서는 쓸 수 없습니다. 더 안전하게 하려면 Firebase Cloud Functions 프록시를 두고 키를 서버에만 둡니다.
- **YouTube Data API 쿼터**는 하루 10,000유닛(검색 약 100회). 같은 검색어는 10분 캐시로 아껴 쓰지만 손님이 많으면 하루 중에 한도가 찰 수 있고, 그때는 링크 직접 신청으로 안내가 바뀝니다.
- **Firebase 테스트 모드 규칙은 2027-01-30에 만료**됩니다. 위 4장의 규칙으로 미리 교체하세요.
- **Firebase 주소를 아는 사람이면 상태를 고칠 수 있는 테스트 모드**입니다. 매출·개인정보는 없지만, 나중에 Anonymous Auth + App Check로 좁히는 것을 권장합니다.
- **유튜브 재생에는 인터넷이 필요**하고, 임베드가 막힌 영상(일부 공식 MV·저작권 설정)은 재생할 수 없습니다 → `onError`(101/150 등) 또는 40초 무응답 시 자동 건너뛰고 다음 곡으로 넘어갑니다. 프리셋 6종 137곡·생일곡 3곡은 2026-12-31 YouTube Data API v3 `videos.list` 로 `status.embeddable === true`·공개·단곡(60~600초)을 확인한 영상이지만, 임베드 허용 여부는 유튜브가 언제든 바꿀 수 있어 **매장에서 한 번씩 직접 재생해 보고 안 되는 곡은 빼야 합니다.**
- **검색 결과의 원곡 판별은 규칙 기반 점수**입니다. `- Topic`(공식 음원) 채널이 최우선이라 대부분 원곡이 올라오지만, 원곡자의 리메이크 앨범이나 다른 가수의 커버가 `- Topic`으로 올라온 경우(예: `소주 한 잔`의 Yang Da Il - Topic)까지는 제목만으로 완벽히 구분하지 못합니다. 손님이 카드의 채널명·썸네일을 보고 고를 수 있습니다.
- **브라우저 자동재생 정책**: 첫 재생은 `▶ 오후 5시 시작` 버튼 탭(사용자 제스처)이 꼭 필요합니다. 페이지를 새로고침하면 다시 눌러야 합니다.
- **화면 꺼짐 방지(Wake Lock)** 는 https 또는 localhost에서만 동작합니다.
- **제목 자동 확인(oEmbed)** 과 **QR 이미지 생성(api.qrserver.com → quickchart.io)** 은 외부 무료 API라, 막히면 제목은 직접 입력하고 QR은 다른 생성기를 쓰면 됩니다.
- **플레이어 탭은 한 기기에서 하나만** 여세요. 새로고침하면 그 세션의 '지금 재생 중' 표시는 초기화됩니다.
- 유튜브 광고가 붙을 수 있고, 매장에서의 공개 재생(유튜브 약관·음원 저작권)은 별도 확인이 필요한 부분입니다.

---

## 8. 브랜드 UI — B안 · 크림·블루 간판 (2026-12-31 적용)

시안 2종(A안 딥 네이비 / B안 크림·블루 간판) 비교에서 **B안**을 최종 선택해 `guest.html` · `player.html` · `index.html`에 그대로 적용했습니다. (기준 시안: `downloads/nogari-jukebox/brand-mockups/mockup-B-cream.png`, `mockup-B-cream-player.png`)

| 토큰 | 값 | 쓰는 곳 |
|---|---|---|
| 크림 배경 | `#fbf7ee` (상단 옅은 옐로 글로우 `rgba(250,204,21,.22)` → 하단 `#f7f1e2`) | `body` |
| 로열 블루 | `#1d4ed8` | 카드 `2px` 테두리·`4px 4px 0` 오프셋 그림자, 굵은 타이포, 헤더 `6px double` 이중 실선, 뱃지·테두리 |
| 잉크 블루 | `#10246b` | 곡 제목·본문 굵은 글씨 |
| 노가리 옐로우 | `#facc15` | 검색·신청·시작·생일축하 버튼, `원곡 음원` 배지, 헤드라인 "신청곡" 마커 하이라이트 |
| 옐로 틴트 | `#fff7d1` | 신청 안내 박스, 상태 안내(`notice`), 활성 컨트롤 |
| 화이트 카드 | `#ffffff` | 모든 카드 |

- **상단**: 실제 로고 `assets/logo-full.png` + `── 서부시장 한식포차 · 노가리집 ──`(플레이어는 `── STORE PLAYER · 매장 플레이어 ──` + `매장 플레이어` 헤드라인) → 아래 `6px double` 블루 룰.
- **하단 푸터**(세 페이지 공통): `assets/logo-fish.png` + `매일 17:00 - 02:00 · @west__nohgali`.
- **매장 플레이어**: 상단 바는 노가리 심볼 + `서부시장 노가리집 · 주크박스` + 상태 알약(재생 중 = 옐로), 분위기 칩은 흰 바탕/블루 테두리, **선택된 칩은 로열 블루 바탕 + 크림 글씨 + 옐로 곡 수**, `🎂 생일축하 즉시 틀기`는 옐로 틴트 바탕(재생 중엔 로열 블루 바탕), 활성 컨트롤(셔플 켜짐·화면 꺼짐 방지 켜짐)은 옐로 바탕, `■ 완전 정지`는 레드 외곽선.
- `manifest.json`: `theme_color: "#1d4ed8"`, `background_color: "#fbf7ee"` / `<meta name="theme-color">`도 세 페이지 모두 `#1d4ed8`.
- `sw.js`: 캐시 `nogari-jukebox-v2`로 올리고 `CORE_ASSETS`에 `assets/logo-full.png` · `assets/logo-fish.png` 추가 (외부 출처 통과 규칙은 그대로).
- 기능(Firebase 실시간 동기화, 원곡 우선 검색, 링크 직접 신청 접이식, 분위기 프리셋 6종 137곡, 생일축하 즉시 틀기, 완전 정지, `userPaused`, 오후 5시 시작, Wake Lock, QR 만들기)은 로직 변경 없이 그대로입니다. `guest.html`의 「지금 나오는 노래」 카드만 재생 상태에 따라 `재생 중 / 대기 중` 표시가 바뀌도록 추가했습니다.
