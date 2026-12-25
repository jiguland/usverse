# usverse · 어스버스

> 우리 사이에도 매일 다른 우주가 있다 — 오늘의 운세와 관계 궁합

- **라이브**: https://usverse.kr/ (GitHub Pages · `jiguland.github.io/usverse/`)
- **성격**: 정적 클라이언트 앱 + Supabase Free 백엔드 (`$0/mo` · 서울 리전) · localStorage 즉시 저장(오프라인 우선) + 온라인일 때 조용히 클라우드 동기화 · GitHub Pages 배포 · PWA 설치 지원

## 화면

| 화면 | 내용 |
| --- | --- |
| **메인** | 오늘 날짜 · 주간 스트립(오늘은 오늘 캐릭터만 표시, 기록한 날은 캐릭터 무드 스탬프) · 오늘 캐릭터 + 오비트 무드 링(5무드 조각이 8° 간격으로 360°를 채움, 글자 라벨 없이 무드 얼굴 아이콘만 — 노브·활성 배지·강조 조각이 항상 같은 무드 칸, 활성 배지는 검은 테두리 대신 파스텔 헤일로 — `◎ 링` 토글) · `— N점 —` · 단답형 한 줄 · `오늘의 운세 ›` 시트(60갑자 일진, 오행 밸런스, 금전/일/연애/관계/컨디션, 행운 색·숫자·시간) |
| **어스** | ① **매일 궁합**(기본 탭) — 친구·직접 등록 인물 카드(오늘 점수·단답형 판정), 상세 시트(오행 시너지·조심할 점·추천 액션), **2~6인 모임 케미** 다중 선택<br>② **친구 관리** — 비공개 초대 링크(**`https://usverse.kr/?c=USV-XXXX`** 짧은 링크, 친구 코드 발급 전에만 `?invite=…&uid=…` 폴백) · 받은 사람이 `친구 추가`를 누르면 **양방향 친구**(서로의 어스에 자동으로 나타남) · 내 친구 코드 `USV-1234` 복사 · **코드로 친구 추가**(상대 `USV-####` 입력 → 양방향 친구, 대소문자·공백·하이픈 자동 정규화, 내 코드 차단·이미 친구 안내) · 혼자 몰래 보는 비친구 직접 등록(닉네임+캐릭터/색+생년월일·MBTI — 생년월일을 넣으면 띠를 자동 계산해 `닭띠 자동` 배지로 표시, 띠 수동 선택 없음)<br>③ **MBTI 궁합** — 기본 궁합 + 오늘 일진(천간·지지 오행) 보정으로 16유형을 높은 순 정렬, `기본 85 -3` 같은 투명한 내역과 `금 기운 · 말투 주의` 이유 배지, 오늘의 포인트 한 줄, `전체/최고/보통/주의` 필터 · 페이지 오른쪽 위 **새로고침** 아이콘으로 클라우드에서 최신 친구·기록 당겨오기 (세그먼트 순서 `친구 관리 · 매일 궁합 · MBTI 궁합`, 어스에 들어오면 매일 궁합이 기본) |
| **기록** | 월간 무드 스탬프 캘린더(오늘 칸은 날짜 숫자+캐릭터만, 점수 텍스트 없음, 아래에서 한 줄 일기·수동 무드 따로 저장) · 오늘의 5무드 선택(완전 행복/괜찮음/기본/시무룩/녹아내림) + 한 줄 일기 · 저장하면 클라우드에도 푸시(오프라인이면 다음 동기화에) |
| **설정** | 내 캐릭터(A~Z 26종 · 16색 팔레트 + 직접 색 · 닉네임 · 생년월일 · 태어난 시간(텍스트 입력: `1446`→`14:46`, `930`→`09:30`, `모름` 버튼) · MBTI), 초대 링크 · 친구 코드 · 클라우드 동기화 상태, **문의 · 오류 제보**(종류 칩 `오류 제보`/`아이디어`/`기타` + 내용 → 접수 토스트 `접수했어요 · 확인 후 반영할게요`), 다크 모드, 데이터 초기화 |

- 왼쪽 슬라이드 드로어: `메인 / 어스(미니 U 캐릭터 아이콘) / 기록 / 설정(기어 아이콘)` + `다크 모드` 스위치(저장됨)
- **스토리 카드 저장·공유 (v9 → v12에서 버튼 분리)**: 매일 궁합·MBTI 궁합·모임 케미 상세 시트의 `저장` / `공유` 2버튼. `저장`은 `navigator.share`를 부르지 않고 `<a download>`로 PNG 다운로드만 실행(토스트 `카드를 저장했어요 (다운로드·갤러리에서 확인)`), `공유`는 Web Share API(파일) 지원 시 OS 공유 시트·미지원 시 다운로드 폴백(+안내 토스트). HTML5 Canvas로 인스타 스토리 9:16(1080×1920) PNG 생성. 라이트/다크 테마 반영 · 생년월일·시간 원문 미노출 · 광고 배너 없음
- **스토리 카드 디자인 통일 (v13)**: **매일 궁합·MBTI 궁합 카드도 v10 승인 시안의 디자인 언어로 통일** — usverse 워드마크·날짜·뱃지(`오늘의 매일 궁합`/`MBTI 궁합`)·제목(`나 × 상대이름`) · 2인 대칭 오르빗(캐릭터 유리 원·`나`/`상대` 뱃지·`MBTI · 오행`) + 중앙 점수 진행 링(0~100, MBTI는 `기본 85 · 오늘 +3` 캡션) + 하트 연결 아크 · Gowun Dodum 헤드라인 + 형광펜 하이라이트 · 2칸 유리 포인트 카드(매일: `오늘의 케미 포인트`/`조심할 포인트`, MBTI: `잘 맞는 포인트`/`부딪힐 포인트`) · `우리 둘의 오늘 밸런스` 4지표(케미·대화·텐션·안정감 — 두 사람의 일주 오행·지지·MBTI·오늘 일진에서 결정론적으로 계산) · 추천 스트립(`오늘의 추천`/`오늘의 팁`) · `오늘 너랑 나 몇 점?` + `usverse.kr` 푸터. 모임 케미 카드(v10)는 그대로 두고 공통 헬퍼만 재사용한다
- **짧은 초대 링크 (v11)**: 초대 링크를 `https://usverse.kr/?c=USV-XXXX`(29자)로 단축. `?c=`로 들어오면 친구 코드 확인 시트(닉네임 없이 코드만) → `친구 추가` 시 `upsertProfile` + `acceptInvite(코드)`로 양방향 연결. 클라우드 동기화로 친구 코드가 새로 생기면 표시 중인 링크도 자동 갱신. 온보딩 전 신규 유저도 코드가 보존돼 가입 완료 후 시트가 뜨고, 예전 `?invite=…&uid=…` 링크는 그대로 호환된다.
- **궁합 대칭성 수정 (v14)**: 서로 다른 기기에서 `지구 → 주디`와 `주디 → 지구`가 다른 점수(52 vs 60)·문구로 나오던 버그 수정 — ① 사주 궁합 기본 케미가 `elementRelation(상대, 나)` 방향으로 계산돼 상극이 `-6`(나를 누름)과 `+3`(내가 누름)으로 비대칭이던 문제, ② 지터·추천·조심·헤드라인 시드가 `생일·일주 id`를 호출 순서대로 이어 붙여 순서/기기 표현(생년월일 vs 초대 일주)에 따라 달라지던 문제. 두 사람을 일주·이름·캐릭터·MBTI 기반 결정론적 키로 정렬(`canonKeyOf`·`pairSeedKey`)해 **점수·기본 케미/오늘 기운/대화 호흡/밸런스 4지표·추천·조심·verdict·헤드라인·태그를 100% 대칭**으로 산출한다. `내 토 · 상대 목 / 나를 누르는 기운` ↔ `내 목 · 상대 토 / 내가 누르는 기운`처럼 조회자 시점 문구만 미러링. 오늘 일진 보정은 원래 두 사람 각각의 관계를 합산(대칭)하므로 그대로 유지.
- **검색·공유 메타 (v15)**: title `usverse · 어스버스 — 오늘의 운세와 관계 궁합` · description · canonical · og:site_name/locale · twitter:title/description · JSON-LD(WebApplication) · `robots.txt` · `sitemap.xml` · 정적 `<h1>`+소개 문단(`#seo-intro`, `app.js` init에서 제거 → JS 실행 시 화면 그대로) · `privacy.html` 신설
- 상단 바: 햄버거 · `usverse` 텍스트 워드마크 · 알림 벨(알림 시트를 열면 오늘의 운세·MBTI·궁합·한 줄 일기 안내, 본 뒤 빨간 점 해제)
- **홈 화면에 추가 안내**: 설치 앱(standalone)이 아니면 실행할 때마다 바텀 시트로 안내 — 항상 큰 기본 버튼 `홈 화면에 추가하기`가 `오늘 그만 보기` / `다시 보지 않기` 위에 있다. Android Chrome은 `beforeinstallprompt`로 네이티브 설치 창, 설치 창이 없는 환경(iOS·인앱·PC 등)에서는 누르면 주소를 클립보드에 복사하고 인라인 설치 안내를 펼친다(토스트 `주소를 복사했어요 · Chrome/Safari에서 열어 주세요`). `오늘 그만 보기`(24시간) / `다시 보지 않기`(localStorage)

## 캐릭터 팔레트 (16색)

크림 `#FFF3DC` · 버터 `#FFEFA3` · 레몬 `#FBE87E` · 피치 `#FFD3BF` · 살구 `#FFC299` · 코랄핑크 `#FFB7C5` · 로즈 `#F4B8C4` · 라벤더 `#DDD0FF` · 퍼플미스트 `#C8C2FA` · 스카이 `#C7E5FF` · 페리윙클 `#B9CEFF` · 아쿠아 `#BEEFF2` · 민트 `#D3F5DC` · 세이지 `#CBE0C9` · 라임 `#E0F4B8` · 웜그레이 `#DEDBD4` (+ 직접 색 선택)

- 기본 캐릭터: **U** (민트 `#D3F5DC`)
- 130개 벡터: A~Z × 5무드(happy/ok/basic/gloomy/melted) — `vectors.js`
  - 몸통 `var(--body-color)`, 외곽선 `var(--ink-color)`(다크 모드에서 크림색 `#F2EFEA`로 자동 전환), 눈·얼굴 획 `var(--eye-color)`(파스텔 몸통 위에서 항상 어둡게 유지)

## 60갑자 · 궁합 엔진 (`saju.js`, `mbti.js`)

- **일주(일진)**: `(JDN + 49) mod 60` (0 = 甲子). 기준일 검증:
  - 2000-01-01 = 戊午(54), 2000-01-07 = 甲子(0), 2026-12-23 = **辛未(7)** — 병오년 경자월 신미일, 2026-12-24 = **壬申(8)** — 병오년 경자월 임신일 (외부 만세력 4곳 교차 확인)
  - 1900-01-31 = 甲辰(40) · 1900-01-01 = 甲戌(10) · 1996-03-14 = **庚戌(46·일간 금)** · 1996-03-18 甲寅 · 1996-03-19 乙卯 · 1996-03-28 甲子 · 1997-03-14 乙卯(51·일간 목)
  - 음력·타임존 무관: `parseDateStr`는 로컬 연·월·일 정수로 파싱하고 일주는 정수 JDN 공식만 쓴다(`new Date('YYYY-MM-DD')` UTC 파싱 미사용)
- **연주**: 입춘(2/4) 기준 · **월주**: 24절기 입절일 근사(오호둔) · **시주**: 오호둔(출생 시간이 있을 때만)
- **오행 상생상극**(목화토금수) + **지지 관계**(육합·삼합·충·형·해·같은 지지)
- **오늘의 운세**: 오늘 일진 천간·지지 ↔ 내 일주·연지 관계 + 부족 오행 보정 + 날짜 시드 지터 → 점수(30~99)·5영역(금전/일/연애/관계/컨디션)·단답 팁·행운 색/숫자/시간. 같은 날은 항상 같고, 날짜가 바뀌면 달라진다.
- **궁합**: 내 일주 ↔ 친구 일주(초대 링크는 생일 대신 일주 인덱스·연지·MBTI만 담음) + 오늘 일진 영향. 정보가 띠/MBTI만 있으면 그 기준으로 계산.
- **MBTI**: `base(내 유형, 상대 유형)`(고정 기본 궁합) + 오늘 일진의 천간 오행(가중치 1.0)·지지 오행(가중치 0.6) 보정(-5~+5, 랜덤 없음) → `score = clamp(base + delta, 30, 99)`. 16유형을 높은 순 정렬하고 각 행에 `기본 85 -3` 내역과 `금 기운 · 말투 주의` 같은 이유 배지, 매일 바뀌는 `오늘의 포인트` 한 줄 표시. 예: 2026-12-23 신미일(금·토) × ENFP×INTJ = 85 -3 = 82 (`금 기운 · 말투 주의`)

### 검증

```bash
node --check app.js && node --check share-card.js && node --check saju.js && node --check mbti.js && node --check vectors.js
node test_engine.js   # 142개 단언 통과 (일진·만세력 기준일·결정성·날짜별 변화·초대 인코딩·MBTI 오행 보정·문구 톤·v14 대칭성 8,850쌍×5일 + 크로스기기 8,850회)
node test_card.js     # 166개 단언 통과 (모임 카드 v10 + 매일·MBTI 카드 v13 모델 — 결정론·생년월일 미노출·동점 쌍 분리·16유형/60일 전수·v14 dailyModel/MBTI 대칭)
```

## PWA

- `manifest.json` — `name: usverse`, `display: standalone`, `theme_color/background_color: #FFFDF9`, icons 192/512
- 아이콘 — 실제 **U** 캐릭터 벡터를 크림 `#FFFDF9` 배경에 올린 `icon-512.png` · `icon-192.png` · `apple-touch-icon.png`(180) · `favicon.png`(64)
- **동적 아이콘** — 저장된 내 캐릭터+색으로 `apple-touch-icon`(180) · `icon`(64·192)을 canvas PNG data URL로 덮어쓴다(`app.js` · `applyCharacterIcon`). 설정의 `내 캐릭터 아이콘 저장`은 512×512 `usverse-icon-{캐릭터}.png`를 내려준다. 초기화하거나 캐릭터가 없으면 위 정적 파일로 폴백
  - iOS Safari: `apple-touch-icon` 동적 반영(홈 화면에 추가 시). Android Chrome WebAPK는 `manifest.json`의 정적 아이콘(U)을 쓰므로 동적 아이콘 미반영
- `sw.js` — 앱 셸 캐시(stale-while-revalidate)로 오프라인에서도 열림 · 홈 화면에 추가(설치) 가능 (캐시 버전 `usverse-v15`)
- **OG 이미지** — `og-image.png` (1200×630, 실제 캐릭터 벡터 + Pretendard) · `index.html`에 Open Graph / Twitter `summary_large_image` 메타 (`og:image`·`twitter:image`에 `?v=4` 버전 쿼리로 카카오톡 캐시 갱신 유도)

## 클라우드 (Supabase Free · $0/mo · Northeast Asia (Seoul))

- **프로젝트 URL**: `https://paytbebvodpegxphvyyz.supabase.co` (org `usverse` · 프로젝트 `usverse` · Free 플랜)
- **브라우저 키**: 공개 **publishable key**만 `cloud.js`에 있다. 직접 테이블 접근은 전부 잠김(RLS on + 정책 0 + 권한 회수) — 오직 SECURITY DEFINER RPC 로만 동작한다. `service_role`·DB 비밀번호는 프론트·깃 어디에도 없다.
- **로그인 없음**: 기기마다 무작위 `user_id`(공개 식별자)와 `sync_token`(비밀 · 이 기기 localStorage에만 저장)을 만든다. 프로필 수정·기록·친구 목록은 `sync_token`이 맞아야만 가능하다.
- **프라이버시**: 생년월일·태어난 시간 원문은 절대 서버로 보내지 않는다. 올리는 건 닉네임 · 캐릭터 · 색 · **일주 인덱스(0~59)** · **띠(0~11)** · MBTI 뿐. 친구 목록에도 `sync_token`은 절대 안 나온다.
- **테이블** (`supabase_schema.sql`):
  - `usverse_profiles` — `user_id` PK · `sync_token` · `nickname` · `char_code` · `color` · `day_pillar_idx` · `zodiac` · `mbti` · `friend_code`(`USV-1234`) · `updated_at`
  - `usverse_friend_edges` — `owner_id` → `friend_id` (unique, 양방향은 두 행으로 유지) · `usverse_accept_invite`가 두 행을 한 번에 넣는다
  - `usverse_mood_logs` — `(user_id, date_str)` PK · `mood`(happy/ok/basic/gloomy/melted) · `note` · `updated_at`
  - `usverse_feedback` — `id` · `user_id` · `nickname` · `category`(bug/idea/other) · `message` · `app_version` · `user_agent` · `created_at`
- **RPC**: `usverse_upsert_profile` · `usverse_get_public_card` · `usverse_accept_invite` · `usverse_get_friends` · `usverse_remove_friend` · `usverse_save_log` · `usverse_get_logs` · `usverse_delete_log` · `usverse_submit_feedback`
- **동기화 방식** (`cloud.js` + `app.js`): localStorage에 즉시 저장하고, ① 시작/온라인/탭 복귀/설정 저장/초대 수락 때 프로필 upsert → 기록 양방향 병합(`updated_at` 최신 우선, 밀린 것 푸시) → 친구 목록 pull. 어스 화면 오른쪽 위 **새로고침** 버튼은 즉시 pull + 《새 친구 N명을 불러왔어요》 토스트.
- **받은 문의 보기**: Supabase Dashboard → 프로젝트 `usverse` → **Table Editor → `usverse_feedback`** (최신순). 문의 테이블은 쓰기 전용이라 앱·공개 API로는 아무도 읽을 수 없다.
- **검증** (`test_cloud.py`): 29개 라운드트립 단언 — 양방향 친구(Alice↔Bob 서로 조회) · 잘못된 토큰 거부 · 직접 테이블 읽기 401 · 문의 접수 등. 테스트가 만든 행은 대시보드 SQL로 정리한다(파일 상단 주석 참고).

## 한계 (MVP)

- **기기 간 로그인 이어쓰기 없음**: 신원(`user_id`+`sync_token`)이 이 기기의 `localStorage`에 있어서, 다른 기기에서 열면 새 신원이 된다(같은 기기·브라우저에서는 클라우드 동기화됨).
- **초대 링크**: 기본 `?c=USV-####`(친구 코드) — 공개 조회 RPC 없이도 `acceptInvite`로 양방향 친구를 맺는다. 친구 코드가 아직 없을 때(오프라인 첫 실행 등)만 `?invite=<base64url>&uid=<user_id>` 폴백 — `invite` 안에는 닉네임·캐릭터·색·일주 인덱스(0~59)·연지(0~11)·MBTI만 담는다. 생년월일·시간 원문은 담지 않으며 화면에도 표시하지 않는다.
- 궁합·운세는 재미·참고용이며 절기 경계는 근사(월주 입절일 ±1일)다.

## 파일

```
index.html      앱 셸 (상단 바 · 드로어 · 시트 · 온보딩 컨테이너 · 검색 메타/JSON-LD)
styles.css      라이트/다크 토큰, 모바일 퍼스트(max-width 440px)
app.js          화면 렌더 · 상태(localStorage) · 이벤트
saju.js         60갑자 일진 · 오행 · 지지 관계 · 운세/궁합/모임 케미 · 초대 인코딩
cloud.js        Supabase 백엔드 클라이언트 (공개 publishable 키 · RPC 호출)
share-card.js   인스타 스토리 9:16(1080×1920) 결과 카드 PNG 생성 (Canvas)
mbti.js         16유형 궁합 · 날짜 시드 자동 갱신
vectors.js      A~Z × 5무드 SVG 벡터 130개 (viewBox 0 0 2000 2000)
manifest.json   PWA 매니페스트
sw.js           서비스 워커 (캐시 usverse-v15)
privacy.html    개인정보처리방침 (Supabase 클라우드 동기화·쿠팡 파트너스 반영)
robots.txt · sitemap.xml   검색 크롤러 안내
icon-*.png · apple-touch-icon.png · favicon.png   PWA 아이콘
og-image.png    공유 미리보기 이미지 (1200×630)
test_engine.js  엔진 테스트 (node)
test_card.js    모임 카드 v10 + 매일·MBTI 카드 v13 모델 테스트 (node)
test_cloud.py   Supabase RPC 라운드트립 테스트 (python requests)
supabase_schema.sql  Supabase 테이블·RLS·RPC 스키마
```
