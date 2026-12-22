import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { configured, supabase } from './lib/supabase.js';
import * as api from './lib/api.js';
import { dowOf, todayKST } from './lib/date.js';
import SeoulClock from './components/SeoulClock.jsx';
import { DiaryLogo } from './components/icons.jsx';
import { moodOf, planColor } from './lib/moods.js';
import CreatePlan from './components/CreatePlan.jsx';
import DayPage from './components/DayPage.jsx';
import PlanBook from './components/PlanBook.jsx';
import ExportPanel from './components/ExportPanel.jsx';
import History from './components/History.jsx';
import AuthScreen from './components/AuthScreen.jsx';
import AccountPanel from './components/AccountPanel.jsx';
import Observe from './components/Observe.jsx';
import Journal from './components/Journal.jsx';
import FloatTools from './components/FloatTools.jsx';
import Home from './components/Home.jsx';
import { Sticker, setStickerMood, useStickerTheme } from './components/Doodles.jsx';
import DecoPanel from './components/DecoPanel.jsx';
import SearchPanel from './components/SearchPanel.jsx';
import { useReminders } from './components/Reminders.jsx';

const EMPTY = {
  tasks: [],
  executions: [],
  completions: [],
  reviews: [],
  revisions: [],
  summary: null,
  dayEntries: [],
  keywords: [],
  postpones: [],
  ddays: [],
  timeBlocks: [],
  goals: [],
  habits: [],
  habitChecks: [],
  taskRules: [],
};
const PLAN_KEY = 'pds-selected-plan';
const addDaysISO = (d, n) => {
  const x = new Date(`${d}T00:00:00Z`);
  x.setUTCDate(x.getUTCDate() + n);
  return x.toISOString().slice(0, 10);
};
const THEME_KEY = 'pds-theme';

// 상단 인덱스 탭 (다이어리 옆에 붙은 색 인덱스처럼)
const NAV = [
  { id: 'home', label: '홈', short: '홈', d: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z' },
  { id: 'day', label: '오늘 페이지', short: '오늘', d: 'M5 5h14v15H5zM5 9h14M9 3v4M15 3v4' },
  { id: 'log', label: '공부 기록', short: '공부', d: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l3 2' },
  { id: 'book', label: '계획 노트', short: '노트', d: 'M6 4h11a1 1 0 0 1 1 1v15H7a2 2 0 0 1-2-2V5a1 1 0 0 1 1-1zM9 9h6M9 13h6' },
  { id: 'history', label: '누적 기록', short: '누적', d: 'M5 20V10M10 20V5M15 20v-7M20 20v-11' },
  { id: 'journal', label: '일기장', short: '일기', d: 'M12 20s-7-4.3-7-9.5A3.5 3.5 0 0 1 12 8a3.5 3.5 0 0 1 7 2.5C19 15.7 12 20 12 20z' },
  { id: 'observe', label: '5일 관찰', short: '관찰', d: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z' },
];

// 처음에는 기기 설정(밝게/어둡게)을 따르고, 버튼으로 바꾸면 그 선택을 기억합니다.
// 밝은 화면 배색. 기본(세이지)은 styles.css의 :root 값, 나머지는 data-palette로 덮어씁니다.
const PALETTE_KEY = 'pds-palette';
const PALETTES = [
  ['sage', '세이지', '#3f4d45'],
  ['sand', '모래', '#7a5a3c'],
  ['mist', '안개', '#3e5466'],
  ['sky', '하늘', '#3d7fb3'],
  ['lilac', '라벤더', '#5a4f6e'],
  ['rose', '장미', '#7d4b52'],
];
const initialPalette = () => localStorage.getItem(PALETTE_KEY) ?? 'sage';
document.documentElement.dataset.palette = initialPalette();
// 어두운 화면 배색. 기본(밤하늘 네이비)은 styles.css, 나머지는 data-night로 덮어씁니다.
const NIGHT_KEY = 'pds-night';
const NIGHTS = [
  ['navy', '밤하늘', '#3a4f9e'],
  ['dawn', '새벽 보라', '#6b4f9e'],
  ['aurora', '오로라', '#2f7a78'],
  ['dusk', '노을', '#9e5a6b'],
  ['ink', '먹', '#5a5f6e'],
];
const initialNight = () => localStorage.getItem(NIGHT_KEY) ?? 'navy';
document.documentElement.dataset.night = initialNight();

const initialTheme = () =>
  localStorage.getItem(THEME_KEY) ?? (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'night' : 'day');

// 화면 주소: #/day · #/book · #/history · #/account 는 로그인한 사람만, #/login · #/signup 은 누구나.
const DATA_VIEWS = ['home', 'day', 'log', 'book', 'history', 'journal', 'observe', 'account'];
const readRoute = () => (window.location.hash.replace(/^#\/?/, '') || 'login').split('?')[0];

function useHashRoute() {
  const [route, setRoute] = useState(readRoute);
  useEffect(() => {
    const on = () => setRoute(readRoute());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const go = useCallback((r) => {
    if (readRoute() !== r) window.location.hash = '#/' + r;
  }, []);
  return [route, go];
}

// 로그인 문지기: 세션이 없으면 어떤 주소로 와도 로그인 화면, 있으면 다이어리.
export default function App() {
  const [session, setSession] = useState(undefined); // undefined = 확인 중
  const [route, go] = useHashRoute();

  useEffect(() => {
    if (!configured) {
      setSession(null);
      return undefined;
    }
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) document.documentElement.dataset.theme = initialTheme();
  }, [session]);

  // 로그인 상태에서 로그인·가입 주소로 오면 오늘 페이지로, 모르는 주소도 오늘 페이지로.
  useEffect(() => {
    if (session && !DATA_VIEWS.includes(route)) go('home');
  }, [session, route, go]);

  if (session === undefined) return <p className="muted auth-wait">확인 중…</p>;
  if (!session) {
    return (
      <AuthScreen
        mode={route === 'signup' ? 'signup' : 'login'}
        setMode={(m) => go(m)}
        wanted={DATA_VIEWS.includes(route)}
      />
    );
  }
  const view = DATA_VIEWS.includes(route) ? route : 'home';
  return <Diary key={session.user.id} user={session.user} view={view} setView={go} />;
}

function Diary({ user, view, setView }) {
  const [plans, setPlans] = useState([]);
  const [planId, setPlanId] = useState(() => localStorage.getItem(PLAN_KEY) ?? '');
  const [data, setData] = useState(EMPTY);
  const [obsState, setObs] = useState({ obs: null, changes: [] });
  const [photos, setPhotos] = useState({});
  const refreshPhotos = useCallback(() => api.fetchPhotos().then(setPhotos), []);
  const [version, setVersion] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [theme, setTheme] = useState(initialTheme);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  const [palette, setPalette] = useState(initialPalette);
  const [night, setNight] = useState(initialNight);
  const pickNight = (id) => {
    setNight(id);
    localStorage.setItem(NIGHT_KEY, id);
    document.documentElement.dataset.night = id;
  };
  const pickPalette = (id) => {
    setPalette(id);
    localStorage.setItem(PALETTE_KEY, id);
    document.documentElement.dataset.palette = id;
  };
  const toggleTheme = () =>
    setTheme((t) => {
      const next = t === 'night' ? 'day' : 'night';
      localStorage.setItem(THEME_KEY, next);
      return next;
    });
  const [decoOpen, setDecoOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  useReminders(data);
  // 어디서든 Ctrl+K(⌘K) 또는 / 로 검색 열기 (글 쓰는 중에는 / 무시)
  useEffect(() => {
    const onKey = (e) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
      if ((e.key === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const [date, setDate] = useState(todayKST());
  const [showExport, setShowExport] = useState(false);
  const [addingPlan, setAddingPlan] = useState(false);
  const [bookFocus, setBookFocus] = useState(null);
  const planIdRef = useRef(planId);
  planIdRef.current = planId;

  const toastTimer = useRef(0);
  const notify = useCallback((msg) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 3500);
  }, []);

  const genDayRef = useRef('');
  const reload = useCallback(async () => {
    if (!configured) return;
    try {
      const [ps, ob, rc] = await Promise.all([api.fetchPlans(), api.fetchObservation(), api.fetchRuleChanges()]);
      setPlans(ps);
      setObs({ obs: ob, changes: rc ?? [] });
      if (!ps.length) {
        setData(EMPTY);
        return;
      }
      const live = ps.filter((x) => !x.archived_at);
      const p = live.find((x) => x.id === planIdRef.current) ?? live[0] ?? ps[0];
      const [
        tasks,
        executions,
        completions,
        reviews,
        revisions,
        summary,
        dayEntries,
        keywords,
        postpones,
        ddays,
        timeBlocks,
        goals,
        habits,
        habitChecks,
        taskRules,
      ] = await Promise.all([
        api.fetchAllTasks(),
        api.fetchExecutions(),
        api.fetchCompletions(),
        api.fetchReviews(),
        api.fetchRevisions(p.id),
        api.fetchSummary(p.id),
        api.fetchDayEntries(),
        api.fetchKeywords(),
        api.fetchPostpones(),
        api.fetchDdays(),
        api.fetchTimeBlocks(),
        api.fetchGoals(),
        api.fetchHabits(),
        api.fetchHabitChecks(addDaysISO(todayKST(), -120)),
        api.fetchTaskRules(),
      ]);
      // 반복 할 일: 날짜나 규칙이 바뀌었을 때만, 앞으로 7일치를 만들어 두고 다시 불러옵니다.
      const genKey = `${todayKST()}|${(taskRules ?? []).map((r) => r.id).join(",")}`;
      if (taskRules?.length && genDayRef.current !== genKey) {
        genDayRef.current = genKey;
        if ((await api.generateRuleTasks(taskRules, todayKST())) > 0) return reload();
      }
      setData({
        tasks,
        executions,
        completions,
        reviews,
        revisions,
        summary,
        dayEntries,
        keywords,
        postpones,
        ddays,
        timeBlocks,
        goals,
        habits,
        habitChecks,
        taskRules,
      });
      setVersion((v) => v + 1);
      setError('');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload, planId]);
  useEffect(() => {
    refreshPhotos();
  }, [refreshPhotos]);

  // 화면에서 데이터를 바꾸는 모든 동작은 이 함수를 거쳐 저장 → 다시 불러오기를 합니다.
  const act = useCallback(
    async (fn, okMsg) => {
      try {
        const r = await fn();
        await reload();
        if (okMsg) notify(typeof okMsg === 'function' ? okMsg(r) : okMsg);
        return r;
      } catch (e) {
        notify(`저장하지 못했어요: ${e.message}`);
        return undefined;
      }
    },
    [reload, notify],
  );

  // 보관한 분야는 탭에서 숨기고, 보관함에서 다시 꺼낼 수 있습니다.
  const activePlans = plans.filter((p) => !p.archived_at);
  const archivedPlans = plans.filter((p) => p.archived_at);
  const plan = activePlans.find((p) => p.id === planId) ?? activePlans[0] ?? null;
  const choosePlan = (id) => {
    localStorage.setItem(PLAN_KEY, id);
    setPlanId(id);
    setAddingPlan(false);
  };

  const entryByDate = useMemo(
    () => Object.fromEntries(data.dayEntries.map((d) => [d.entry_date, d])),
    [data.dayEntries],
  );
  const mood = moodOf(entryByDate[date]?.mood);
  // 스티커 '기분 따라'는 오늘(서울) 고른 기분을 봅니다.
  const todayMood = entryByDate[todayKST()]?.mood ?? null;
  useEffect(() => setStickerMood(todayMood), [todayMood]);
  const stickerTheme = useStickerTheme();
  // 기분 색: 밤 모드에서는 밝은 쪽 색을 글자·버튼에, 어두운 쪽을 바탕에 씁니다.
  // 차분한 한 가지 색으로 통일합니다. 기분은 작은 점·썸네일에만 씁니다.
  const themeStyle = { '--glow': 'transparent', '--mood': theme === 'night' ? mood.glow : mood.main };

  const logout = async () => {
    localStorage.removeItem(PLAN_KEY);
    await api.signOut();
    setView('login');
  };

  const openBook = (focus) => {
    setBookFocus(focus ?? null);
    setView('book');
  };

  return (
    <div className="app" style={themeStyle}>
      {/* 상단 바: 다이어리 표지처럼. 왼쪽 로고·제목·날짜 도장, 오른쪽 인덱스 탭 */}
      <header className="topbar">
        <div className="topbar-in">
          <div className="brand-box">
            <button type="button" className="brand-home" onClick={() => setView('home')} title="홈으로">
            <DiaryLogo />
            <div>
              <p className="eyebrow">PLAN · DO · SEE</p>
              <p className="brand">나의 계획 일지</p>
            </div>
            </button>
            <span className="date-stamp">
              {todayKST().replaceAll('-', '. ')} {dowOf(todayKST())}
            </span>
          </div>
          <div className="top-tools">
            <div className="user-box">
              <button
                className={view === 'account' ? 'user-btn on' : 'user-btn'}
                onClick={() => setView('account')}
                title="내 계정"
              >
                {user.email}
              </button>
              <button className="user-btn" onClick={logout}>
                로그아웃
              </button>
            </div>
            {view !== 'login' && view !== 'signup' && (
              <button type="button" className="deco-btn srch-btn" onClick={() => setSearchOpen(true)} title="통합 검색 (Ctrl+K)" aria-label="검색">
                <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2.2" />
                  <path d="M16.5 16.5L21 21" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                </svg>
                <span className="deco-label">검색</span>
              </button>
            )}
            {searchOpen && (
              <SearchPanel
                data={data}
                plans={plans}
                onClose={() => setSearchOpen(false)}
                goView={setView}
                goDay={(d) => {
                  setDate(d);
                  setView('day');
                }}
              />
            )}
            <button type="button" className="deco-btn" onClick={() => setDecoOpen(true)} aria-haspopup="dialog" title="테마 설정: 밝기·배색·스티커">
              <span className="deco-sw" style={{ '--sw': (theme === 'night' ? NIGHTS.find(([id]) => id === night) : PALETTES.find(([id]) => id === palette))?.[2] }} />
              <Sticker kind="star" size={16} />
              <span className="deco-label">테마 설정</span>
            </button>
            {decoOpen && (
              <DecoPanel
                theme={theme}
                setThemeTo={(k) => theme !== k && toggleTheme()}
                swatches={theme === 'night' ? NIGHTS : PALETTES}
                current={theme === 'night' ? night : palette}
                pick={(id) => (theme === 'night' ? pickNight(id) : pickPalette(id))}
                sticker={stickerTheme}
                onClose={() => setDecoOpen(false)}
              />
            )}
          </div>
          <div className="top-right">
            {plan && (
              <nav className="top-nav" aria-label="화면 고르기">
                {NAV.map(({ id, label }) => (
                  <button
                    key={id}
                    className={view === id ? `nav-btn on nav-${id}` : `nav-btn nav-${id}`}
                    aria-current={view === id ? 'page' : undefined}
                    onClick={() => (id === 'book' ? openBook(null) : setView(id))}
                  >
                    {label}
                  </button>
                ))}
                <button className="nav-btn ghost" aria-expanded={showExport} onClick={() => setShowExport((x) => !x)}>
                  JSON 내보내기
                </button>
              </nav>
            )}
          </div>
        </div>
      </header>

      <div className="wrap">
        {!['home', 'day'].includes(view) && (
          <p className="notice" role="note">
            {user.email} 계정으로 로그인했어요. 이 계정의 기록만 보이고, 다른 계정의 기록은 서버가 내주지 않아요.
          </p>
        )}

        {view === 'account' && <AccountPanel user={user} notify={notify} onBack={() => setView('day')} />}

        {!configured && (
          <div className="card error">
            Supabase 설정이 없어요. <code>.env.example</code>을 <code>.env.local</code>로 복사해 URL과 anon 키를 넣은 뒤
            다시 실행하세요.
          </div>
        )}
        {error && (
          <div className="card error" role="alert">
            데이터를 불러오지 못했어요: {error}
          </div>
        )}
        {configured && loading && <p className="muted">불러오는 중…</p>}

        {showExport && plan && <ExportPanel onClose={() => setShowExport(false)} />}

        {configured && !loading && !plan && !error && <CreatePlan act={act} onCreated={choosePlan} />}

        {/* 오늘 페이지는 분야와 상관없이 하루를 보므로 분야 줄을 숨깁니다. */}
        {plan && ['log', 'book', 'history'].includes(view) && (
          <nav className="plan-tabs" aria-label="분야 고르기">
            <span className="plan-tabs-label">분야</span>
            {activePlans.map((p) => {
              const col = planColor(plans, p.id);
              const on = p.id === plan.id;
              return (
                <button
                  key={p.id}
                  className={on ? 'plan-tab on' : 'plan-tab'}
                  aria-pressed={on}
                  onClick={() => choosePlan(p.id)}
                  style={{ '--pc': col.c, '--pbg': col.bg }}
                >
                  <span className="dot" style={{ background: col.c }} aria-hidden="true" />
                  {p.title}
                </button>
              );
            })}
            <button className="plan-tab add" aria-expanded={addingPlan} onClick={() => setAddingPlan((a) => !a)}>
              + 분야 추가
            </button>
            <button
              className="plan-tab add"
              onClick={() =>
                window.confirm(`"${plan.title}" 분야를 보관할까요? 기록은 그대로 남고 탭에서만 숨겨져요.`) &&
                act(() => api.setPlanArchived(plan.id, true), '분야를 보관했어요. 보관함에서 다시 꺼낼 수 있어요.')
              }
            >
              이 분야 보관
            </button>
            {archivedPlans.length > 0 && (
              <select
                className="plan-tab add"
                aria-label="보관함에서 꺼내기"
                value=""
                onChange={(e) =>
                  e.target.value && act(() => api.setPlanArchived(e.target.value, false), '분야를 다시 꺼냈어요.')
                }
              >
                <option value="">보관함 ({archivedPlans.length})</option>
                {archivedPlans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} 꺼내기
                  </option>
                ))}
              </select>
            )}
          </nav>
        )}
        {plan && addingPlan && (
          <CreatePlan
            act={act}
            heading="새 분야 추가"
            hint="공부·업무 분야 하나(예: 팀프로젝트, 보안팀 업무)를 계획으로 적어요. 기간·성공 기준·예상 시간은 나중에 고칠 수 있어요."
            onCreated={choosePlan}
            onCancel={() => setAddingPlan(false)}
          />
        )}

        <div key={view} className="view-in">
        {plan && (view === 'day' || view === 'log') && (
          <DayPage
            mode={view === 'day' ? 'diary' : 'log'}
            photos={photos}
            refreshPhotos={refreshPhotos}
            plan={plan}
            plans={plans}
            data={data}
            date={date}
            setDate={setDate}
            entryByDate={entryByDate}
            act={act}
            notify={notify}
            openBook={openBook}
          />
        )}
        {view === 'home' && (
          <Home
            act={act}
            plans={plans}
            data={data}
            obs={obsState.obs}
            photos={photos}
            setView={setView}
            goDay={(d) => {
              setDate(d);
              setView('day');
            }}
          />
        )}
        {view === 'journal' && (
          <Journal
            data={data}
            photos={photos}
            goDay={(d) => {
              setDate(d);
              setView('day');
            }}
          />
        )}
        {view === 'observe' && <Observe data={data} obs={obsState.obs} changes={obsState.changes} act={act} />}
        {plan && view === 'history' && (
          <History
            plans={plans}
            data={data}
            goDay={(d) => {
              setDate(d);
              setView('day');
            }}
          />
        )}
        {plan && view === 'book' && (
          <PlanBook
            plan={plan}
            plans={plans}
            data={data}
            version={version}
            act={act}
            notify={notify}
            focus={bookFocus}
            setFocus={setBookFocus}
            goDay={(d) => {
              setDate(d);
              setView('day');
            }}
          />
        )}

        </div>

        <footer className="foot">
          <SeoulClock />
          <p>시각은 UTC로 저장해 서울 시간으로 표시하고, 시간 값은 모두 분 단위 정수입니다.</p>
        </footer>
      </div>
      <FloatTools plan={plan} data={data} act={act} />
      <nav className="bottom-tabs" aria-label="화면 고르기 (아래)">
        {NAV.map(({ id, short, d }) => (
          <button
            key={id}
            type="button"
            className={view === id ? 'btab on' : 'btab'}
            aria-current={view === id ? 'page' : undefined}
            onClick={() => (id === 'book' ? openBook(null) : setView(id))}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
              <path d={d} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>{short}</span>
          </button>
        ))}
      </nav>
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
