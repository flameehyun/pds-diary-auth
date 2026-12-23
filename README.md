# PDS 다이어리 (T07 · 회원 인증·인가)

계획(Plan) → 실행(Do) → 회고(See)를 하루 한 페이지로 기록하는 다이어리입니다.
Supabase(PostgreSQL)에 저장하며, 새로고침해도 기록이 유지됩니다.

- **배포 주소:** https://pds-diary-auth.vercel.app
- **소스 코드:** https://github.com/flameehyun/pds-diary-auth

> T06 최종 제출(commit 9eb8056, https://pds-diary-xi.vercel.app/)을 이어 받아 로그인과 계정별 접근 제어를 붙였습니다.
> 첫 화면은 로그인 화면이고, 기록은 로그인한 계정의 것만 보입니다.

## T07 인증

| 파일 | 내용 |
|---|---|
| `supabase/007_auth.sql` | 모든 표에 `user_id` + 주인만 RLS, anon 권한 회수, T06 기록 이관, 할 일 한 건 함수, 계정 삭제 함수 |
| `supabase/008_session_check.sql` | 모든 요청 앞에서 세션 확인 → 로그아웃·비밀번호 변경 뒤 이전 토큰 401 |
| `supabase/009_not_found_404.sql` | 남의 할 일 한 건 읽기·수정·삭제를 404로 거절 |
| `src/components/AuthScreen.jsx` | 로그인·가입 화면 (실패 문구 하나로 통일) |
| `src/components/AccountPanel.jsx` | 비밀번호 바꾸기, 내보내기, 계정과 기록 지우기 |
| `supabase/010_observation.sql` | 5일 관찰 설정·계획 규칙 변경 기록 표(주인만), 분야 보관 칸 |
| `supabase/011_diary.sql` | 하루 회고 틀(오늘 한 줄·잘한 일·아쉬운 일·내일 할 일)과 오늘 들은 곡 칸 |
| `supabase/012_photos.sql` | 하루 사진(기록 썸네일)용 비공개 Storage 버킷과 "내 폴더만" 정책 |
| `supabase/013_goals.sql` | 홈의 이번 달 · 이번 주 목표 표와 "내 것만" 정책 |
| `supabase/014_habits_repeat.sql` | 습관 트래커(habits · habit_checks), 반복 할 일 규칙(task_rules, tasks.rule_id)과 "내 것만" 정책 |
| `supabase/015_day_stickers.sql` | 오늘 페이지에 붙인 스티커(day_entries.stickers, 하루 40개까지) |
| `supabase/016_delete_plan.sql` | 분야 삭제 함수 delete_plan (내 분야와 딸린 기록만 지움) |
| `supabase/017_top_task.sql` | 날짜마다 가장 중요한 할 일 1개와 정한 시각(day_entries.top_task_id, top_set_at) |
| `src/components/day/DiarySection.jsx` | 오늘의 일기: 회고 틀 + 자유 일기(자동 저장) + 내가 직접 적는 오늘의 추천곡 |
| `src/components/Journal.jsx` | 일기장: 지난 일기 모아 읽기·검색, 최근 5주 기분 달력, 요일별·기분별 평균 실행 시간 |
| `public/manifest.webmanifest`, `public/sw.js` | 폰 홈 화면에 설치(PWA). 화면 껍데기만 저장하고 내 기록·로그인 정보는 저장하지 않음 |
| `src/components/Observe.jsx` | 5일 관찰: 날짜별 지표, 1~5일차, 합계·평균과 손계산 식, 결측·중복·이상값·반올림·주 시작 규칙, 규칙 변경 전후 비교 |
| `src/App.jsx` | 해시 주소(#/home #/day #/log #/book #/history #/journal #/observe #/account)와 로그인 문지기, 분야 보관함 |

### 화면 주소

| 주소 | 화면 | 로그인 |
|---|---|---|
| `#/login` · `#/signup` | 로그인 · 가입 | 필요 없음 |
| `#/home` | 홈 (기록 카드·썸네일, 첫 화면) | 필요 |
| `#/day` | 오늘 페이지 (D-day·오늘 할 일·일기·사진) | 필요 |
| `#/log` | 공부 기록 (달력·타임테이블·실행 기록·메모·회고) | 필요 |
| `#/book` | 계획 노트 | 필요 |
| `#/history` | 누적 기록 | 필요 |
| `#/journal` | 일기장 · 기분 패턴 | 필요 |
| `#/observe` | 5일 관찰 | 필요 |
| `#/account` | 내 계정: 비밀번호 바꾸기, 내보내기, 계정과 기록 지우기 | 필요 |

로그인하지 않은 채 필요한 주소를 열면 자료 대신 로그인 화면이 나옵니다.

### 보안 요약

- 비밀번호: Supabase Auth가 bcrypt(계정마다 다른 솔트)로 저장. 앱은 비밀번호를 저장·기록하지 않음
- 사용자 식별: JWT 접근 토큰(1시간) + 리프레시 토큰, `Authorization` 헤더로만 전송(URL에 넣지 않음)
- 로그아웃·비밀번호 변경: 서버 세션을 지우고, 이전 토큰은 요청마다 세션을 확인해 401
- 다른 계정 자료: 목록에 섞이지 않고, 한 건 읽기·수정·삭제는 404, 남의 ID로 쓰기는 403
- 아직 못 막은 것: 로그인 시도 횟수 제한(앱 자체), 비밀번호 재설정, MFA, 감사 로그

## 구조

| 경로 | 내용 |
|---|---|
| `supabase/schema.sql` | 표 9개, 제약, `task_status` 뷰, 집계·완료·회고 함수, T06용 접근 정책 |
| `contracts/pds-schema-v2.json` | 표·칼럼·관계·날짜 규칙·집계 규칙 |
| `src/lib/api.js` | DB 읽기·쓰기 (검색·필터·정렬은 서버에서 처리) |
| `src/lib/date.js` | 날짜 규칙 (UTC 저장, Asia/Seoul 표시) |
| `src/components/DayPage.jsx` | 하루 페이지: 기록 달력, Plan·Do·Note·See·Diary |
| `src/components/PlanBook.jsx` | 계획 노트: 계획과 수정 이력, 회고 집계, 모든 할 일, 실행 기록, 키워드, 완료 중복 방지 |

## 처음 설정

1. **Supabase 프로젝트 만들기**: supabase.com에서 새 프로젝트를 만들어요(지역은 Northeast Asia (Seoul) 추천).
2. **DB 만들기**: 대시보드 → SQL Editor에서 `supabase/schema.sql` → `002`~`006` 순서로 Run.
3. **로그인 설정**: Authentication → Sign In / Providers → Email에서 Confirm email을 끄고, 최소 비밀번호 길이를 8로.
4. **내 계정 가입 후 인증 SQL**: 앱에서 가입한 뒤(계정 하나만 있을 때) `007` → `008` → `009` → `010` → `011` → `012` → `013` → `014` → `015` → `016` → `017` 순서로 Run.
5. **키 넣기**: `.env.example`을 `.env.local`로 복사하고, Project Settings → API의 URL과 **anon(publishable) 키**를 넣어요.
   **service_role(secret) 키는 어디에도 넣지 않아요.**
6. **실행**
   ```
   npm install
   npm run dev
   ```

## 배포 (Vercel)

1. GitHub에 **공개 저장소**로 올려요. `.env.local`은 `.gitignore`로 빠져 있어요.
2. Vercel → New Project → 저장소 선택 → Environment Variables에 `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`를 넣고 Deploy.
3. 정식 주소(`*.vercel.app`)가 시크릿 창에서 Vercel 로그인 없이 열리는지 확인해요. Vercel 로그인 화면이 뜨면 Settings → Deployment Protection에서 Vercel Authentication을 꺼요. (T07 배포: https://pds-diary-auth.vercel.app/)
4. 새 시크릿 창에서 결과물 주소와 소스 주소가 로그인 없이 열리는지 확인해요.

## 통과 기준 대응 (T06 기능)

| 기준 | 어디서 |
|---|---|
| C04~C08 계획 기간·우선순위·성공 기준·예상 시간, 수정해도 최초 계획 보존 | `plans` + `plan_revisions`(추가만), 계획 노트 → 계획 고치기 / 수정 이력 |
| C09~C17 할 일 CRUD, 마감일·우선순위·태그·예상 시간 | 하루 페이지 Plan, 계획 노트 → 모든 할 일 (삭제는 `deleted_at`) |
| C18~C20 검색·필터·정렬 | 계획 노트 → 모든 할 일. 분야·상태·우선순위(긴급·높음·보통·낮음)·마감일 범위·태그 필터, 서버 정렬 + 보조 기준(우선순위 → 번호), 기준을 화면에 표시 |
| C21~C22 완료 연속 두 번 → 기록 1건, 집계 +1 | `completions` 유니크 키 2개 + `complete_task`. 계획 노트 → "완료 요청 두 번 동시에 보내기" |
| C23~C27 실행 기록 시작·종료·소요 시간·막힘 사유, 계획 값 안 바뀜 | `executions` (새 줄로만 저장), 하루 페이지 Do |
| C28~C32 회고 집계 | `review_summary` 함수 (서울 기준 오늘, 대상 없으면 0) |
| C83 집계 값 → 근거 기록 | 계획 노트 → 회고 집계 숫자 누르기 |
| C33 개선점을 다음 계획에 반영 | 하루 페이지 See → `save_review`가 새 계획 버전과 이력에 회고를 연결 |
| C36 파일 하나로 내보내기 | 오른쪽 위 "JSON 내보내기" |
| C57 스크립트 문자열이 실행되지 않음 | React 기본 출력만 사용, `dangerouslySetInnerHTML` 없음 |
| C58 비밀키 노출 없음 | 브라우저에는 anon 키만, `.env.local`은 Git 제외 |

## 제출 전 점검

- [ ] 실제 계획 1개, 할 일 5개 이상, 실행 기록 3개 이상 입력 (예시 데이터 아님)
- [ ] 회고 집계가 모두 0은 아닌지 확인
- [ ] 할 일 제목에 `<img src=x onerror=alert(1)>`를 넣어 글자 그대로 보이는지 확인 → 확인 후 그 할 일은 삭제
- [ ] 저장소 전체에서 `service_role`, `sb_secret`, `eyJ` 검색 → anon 키 말고는 없어야 함 (`git log -p`도 확인)
- [ ] 배포 사이트 개발자 도구 → Network·Console에 service_role 키가 없는지 확인
- [ ] 새로고침 후 ID·날짜·값·단위가 같은지 확인
- [ ] 시크릿 창에서 결과물·소스 주소가 로그인 없이 열리는지 확인

## 짧은 확인 방법 (T07)

1. **어디로 가나요**: https://pds-diary-auth.vercel.app/#/book 를 새 시크릿 창에서 열어요.
2. **세 단계 안에 무엇을 하나요**: ① 로그인하지 않은 채 연다 ② "가입" 탭에서 새 이메일로 가입한다 ③ 오른쪽 위 "로그아웃"을 누른다.
3. **무엇이 보이면 통과인가요**: ①에서 자료 대신 로그인 화면, ②에서 남의 기록이 없는 빈 다이어리, ③에서 다시 로그인 화면이 보여요.
4. **안 될 때는 무엇이 보이나요**: 로그인 없이 계획·할 일이 보이거나, 가입 직후 다른 사람의 분야 탭이 보여요.

## 폰에 설치하기

- 안드로이드 크롬: 주소를 연 뒤 메뉴(⋮) → **홈 화면에 추가** 또는 **앱 설치**
- 아이폰 사파리: 공유 버튼 → **홈 화면에 추가**
