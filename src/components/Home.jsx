import { useEffect, useState } from 'react';
import * as api from '../lib/api.js';
import { fetchSeoulWeather } from '../lib/weather.js';
import { addDays, daysBetween, dowOf, fmtMinutes, shortDate, toKstDate, todayKST } from '../lib/date.js';
import { tasksOnDay } from '../lib/dayTasks.js';
import { MOODS, conditionOf, moodOf, weatherOf } from '../lib/moods.js';
import Thumb from './Thumb.jsx';
import ConditionGauge from './ConditionGauge.jsx';
import GoalCard from './GoalCard.jsx';
import { DayClose, MyLinks } from './HomeExtras.jsx';
import HomeBoard from './HomeBoard.jsx';
import HabitCard from './HabitCard.jsx';
import WeekReport from './WeekReport.jsx';
import InsightCard from './InsightCard.jsx';
import StartGuide from './StartGuide.jsx';
import { MoodFace, Sprout, Squiggle, Sticker, WeatherIcon } from './Doodles.jsx';

// 홈: 기록을 카드로 모아 보는 첫 화면. 카드를 누르면 해당 화면으로 갑니다.
const dLabel = (n) => (n > 0 ? `D-${n}` : n === 0 ? 'D-DAY' : `D+${-n}`);
const hasWriting = (e) => e && (e.one_line?.trim() || e.diary?.trim() || e.music?.trim() || e.good?.trim());

export default function Home({ data, obs, photos, goDay, setView, act, plans = [] }) {
  const today = todayKST();
  const [wx, setWx] = useState(null); // null 불러오는 중, false 실패
  useEffect(() => {
    fetchSeoulWeather().then(setWx, () => setWx(false));
  }, []);
  const hour = Number(new Date().toLocaleString('en-US', { timeZone: 'Asia/Seoul', hour: 'numeric', hourCycle: 'h23' }));
  const greet =
    hour >= 5 && hour < 11 ? '좋은 아침이에요' : hour < 17 && hour >= 11 ? '좋은 오후예요' : hour < 22 && hour >= 17 ? '좋은 저녁이에요' : '늦은 밤이에요';
  const byDate = Object.fromEntries(data.dayEntries.map((e) => [e.entry_date, e]));
  const todayEntry = byDate[today];

  const todayTasks = tasksOnDay(data, today);
  const doneToday = todayTasks.filter((t) => t.is_done).length;
  const late = data.tasks.filter((t) => !t.is_done && t.due_date < today).sort((a, b) => a.due_date.localeCompare(b.due_date));

  // 최근 7일 공부 시간
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const minutesOn = Object.fromEntries(week.map((d) => [d, 0]));
  data.executions.forEach((e) => {
    const d = toKstDate(e.started_at);
    if (d in minutesOn) minutesOn[d] += e.actual_minutes;
  });
  const weekTotal = week.reduce((s, d) => s + minutesOn[d], 0);
  const weekMax = Math.max(60, ...week.map((d) => minutesOn[d]));

  // 최근 14일 기분
  const twoWeeks = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13));

  const ddays = [...(data.ddays ?? [])].sort((a, b) => a.target_date.localeCompare(b.target_date));
  const obsDay = obs ? daysBetween(obs.start_date, today) + 1 : null;

  // 목표: 달은 1일, 주는 월요일(서울 날짜) 기준
  const dowMon = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7;
  const weekStart = addDays(today, -dowMon);
  const prevWeekStart = addDays(weekStart, -7);
  const monthStart = `${today.slice(0, 7)}-01`;
  const prevMonthStart = `${addDays(monthStart, -1).slice(0, 7)}-01`;
  const firstDow = (new Date(`${monthStart}T00:00:00Z`).getUTCDay() + 6) % 7;
  const weekNo = Math.ceil((Number(today.slice(8)) + firstDow) / 7);
  const goalsOf = (scope, start) => (data.goals ?? []).filter((g) => g.scope === scope && g.period_start === start);
  const leftover = (scope, prev, cur) => {
    const have = new Set(goalsOf(scope, cur).map((g) => g.title));
    return goalsOf(scope, prev).filter((g) => !g.done && !have.has(g.title));
  };

  // 이번 달: 일기 쓴 날, 사진 남긴 날, 끝낸 할 일
  const month = today.slice(0, 7);
  const wroteDays = data.dayEntries.filter((e) => e.entry_date.startsWith(month) && hasWriting(e)).length;
  const photoDays = Object.keys(photos).filter((d) => d.startsWith(month)).length;
  // 연속 기록: 오늘(또는 어제)부터 거꾸로, 일기·사진·끝낸 할 일 중 하나라도 있는 날이 이어진 수
  const activeDays = new Set([
    ...data.dayEntries.filter(hasWriting).map((e) => e.entry_date),
    ...Object.keys(photos),
    ...data.completions.filter((c) => !c.canceled_at).map((c) => toKstDate(c.completed_at)),
  ]);
  let streak = 0;
  for (let d = activeDays.has(today) ? today : addDays(today, -1); activeDays.has(d); d = addDays(d, -1)) streak += 1;
  const doneMonth = data.completions.filter((c) => !c.canceled_at && toKstDate(c.completed_at).startsWith(month)).length;
  // 가장 길게 이어간 기록
  let best = 0;
  let run = 0;
  let prev = null;
  [...activeDays].sort().forEach((d) => {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  });
  const flame = streak >= 14 ? 'star' : streak >= 7 ? 'fire' : streak >= 3 ? 'spark' : 'seed';

  // 이달 돌아보기
  const monthGoals = goalsOf('month', monthStart);
  const monthGoalDone = monthGoals.filter((g) => g.done).length;
  const monthMinutes = data.executions.filter((e) => toKstDate(e.started_at).startsWith(month)).reduce((s, e) => s + e.actual_minutes, 0);
  const monthEntries = data.dayEntries.filter((e) => e.entry_date.startsWith(month) && e.entry_date <= today);
  const moodCount = MOODS.map((m) => ({ ...m, n: monthEntries.filter((e) => e.mood === m.id).length }));
  const moodTotal = moodCount.reduce((s, m) => s + m.n, 0);
  const taskPlan = Object.fromEntries(data.tasks.map((t) => [t.id, t.plan_id]));
  const perPlan = {};
  data.completions
    .filter((c) => !c.canceled_at && toKstDate(c.completed_at).startsWith(month) && taskPlan[c.task_id])
    .forEach((c) => (perPlan[taskPlan[c.task_id]] = (perPlan[taskPlan[c.task_id]] ?? 0) + 1));
  const topPlanId = Object.keys(perPlan).sort((a, b) => perPlan[b] - perPlan[a])[0];
  const topPlan = topPlanId ? plans.find((p) => String(p.id) === topPlanId) : null;
  const bestLine = [...monthEntries].sort((a, b) => b.entry_date.localeCompare(a.entry_date)).find((e) => e.mood === 'clear' && e.one_line?.trim());

  // 카드 묶음: 보기(오늘·주·달·전체)마다 HomeBoard가 골라 배치합니다.
  const blocks = {
    report: <WeekReport data={data} />,
    insight: <InsightCard data={data} />,
    habits: <HabitCard habits={data.habits} checks={data.habitChecks} act={act} />,
    today: (
        <section className="hcard hcard-today tape tape-a" onClick={() => goDay(today)} role="link" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && goDay(today)}>
          <Thumb date={today} entry={todayEntry} photo={photos[today]} className="hcard-thumb" />
          <div className="hcard-body">
            <p className="hcard-label">오늘 · {dowOf(today)}요일</p>
            <p className="hcard-big serif">{todayEntry?.one_line?.trim() || '오늘의 한 줄을 아직 안 썼어요'}</p>
            <p className="hstate">
              {todayEntry?.mood && (
                <span>
                  <MoodFace id={todayEntry.mood} size={20} /> {moodOf(todayEntry.mood).name}
                </span>
              )}
              {weatherOf(todayEntry?.weather) && (
                <span>
                  <WeatherIcon id={todayEntry.weather} size={20} /> {weatherOf(todayEntry.weather).name}
                </span>
              )}
              {conditionOf(todayEntry?.condition) && <ConditionGauge value={todayEntry.condition} small />}
              {!todayEntry?.mood && !todayEntry?.weather && !todayEntry?.condition && (
                <span className="hmuted">오늘 기분·날씨·컨디션을 아직 안 골랐어요</span>
              )}
            </p>
            <p className="hcard-meta">
              할 일 {doneToday} / {todayTasks.length}
              {todayEntry?.music?.trim() && <> · ♪ {todayEntry.music.trim()}</>}
            </p>
          </div>
          <span className="hcard-go" aria-hidden="true">
            오늘 페이지 →
          </span>
        </section>
    ),
    wx: (
        <section className="hcard hcard-wx">
          <Sticker kind="cloud" size={34} className="corner-st" />
          <p className="hcard-label">서울 날씨</p>
          {wx ? (
            <>
              <div className="hwx-main">
                <WeatherIcon id={wx.id} size={64} />
                <p className="hwx-temp serif">{wx.temp}°</p>
              </div>
              <p className="hmuted">
                {weatherOf(wx.id)?.name} · 체감 {wx.feels}°
                <br />
                최고 {wx.max}° · 최저 {wx.min}° · 비 올 확률 {wx.rain}%
              </p>
              {act && todayEntry?.weather !== wx.id && (
                <button
                  className="btn hwx-btn"
                  type="button"
                  onClick={() => act(() => api.upsertDayEntry({ entry_date: today, weather: wx.id }), '오늘 날씨를 기록했어요.')}
                >
                  오늘 날씨로 기록하기
                </button>
              )}
            </>
          ) : (
            <p className="hmuted">{wx === false ? '날씨를 불러오지 못했어요.' : '날씨를 불러오는 중…'}</p>
          )}
        </section>
    ),
    dayclose: act && (hour >= 20 || hour < 4) && <DayClose today={today} entry={todayEntry} act={act} />,
    mgoal: (
        <GoalCard
          scope="month"
          periodStart={monthStart}
          title="이번 달 목표"
          sub={`${Number(monthStart.slice(5, 7))}월`}
          goals={data.goals === null ? null : goalsOf('month', monthStart)}
          prevLeft={data.goals ? leftover('month', prevMonthStart, monthStart) : []}
          prevName="지난달"
          act={act}
        />
    ),
    wgoal: (
        <GoalCard
          scope="week"
          periodStart={weekStart}
          title="이번 주 목표"
          sub={`${Number(today.slice(5, 7))}월 ${weekNo}주차`}
          goals={data.goals === null ? null : goalsOf('week', weekStart)}
          prevLeft={data.goals ? leftover('week', prevWeekStart, weekStart) : []}
          prevName="지난주"
          act={act}
        />
    ),
    dday: (
        <section className="hcard tape tape-b">
          <Sticker kind="star" size={28} className="corner-st" />
          <p className="hcard-label">D-day</p>
          {ddays.length ? (
            <ul className="hlist">
              {ddays.slice(0, 4).map((d) => (
                <li key={d.id} className="ticket">
                  <b className="hnum">{dLabel(daysBetween(today, d.target_date))}</b>
                  <span className="ellipsis">{d.title}</span>
                  <span className="hmuted">{shortDate(d.target_date)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="hmuted">오늘 페이지에서 D-day를 더할 수 있어요.</p>
          )}
        </section>
    ),
    study: (
        <section className="hcard" onClick={() => setView('log')} role="link" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setView('log')}>
          <p className="hcard-label">최근 7일 공부</p>
          <p className="hcard-num serif">{fmtMinutes(weekTotal)}</p>
          <div className="hbars" aria-hidden="true">
            {week.map((d) => (
              <div key={d} className="hbar">
                <span style={{ height: `${Math.max(3, (minutesOn[d] / weekMax) * 100)}%` }} className={d === today ? 'on' : ''} />
                <i>{dowOf(d)}</i>
              </div>
            ))}
          </div>
        </section>
    ),
    late: (
        <section className="hcard" onClick={() => setView('day')} role="link" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setView('day')}>
          <p className="hcard-label">밀린 할 일</p>
          <p className="hcard-num serif">{late.length}개</p>
          <ul className="hlist small">
            {late.slice(0, 3).map((t) => (
              <li key={t.id}>
                <span className="hmuted">{shortDate(t.due_date)}</span>
                <span className="ellipsis">{t.title}</span>
              </li>
            ))}
            {!late.length && (
              <li className="hmuted hempty">
                <Sticker kind="leaf" size={22} /> 밀린 일이 없어요. 잘하고 있어요!
              </li>
            )}
          </ul>
        </section>
    ),
    mood: (
        <section className="hcard" onClick={() => setView('journal')} role="link" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setView('journal')}>
          <Sticker kind="heart" size={26} className="corner-st" />
          <p className="hcard-label">최근 2주 기분</p>
          <div className="hmoods">
            {twoWeeks.map((d) => {
              const m = byDate[d]?.mood;
              return (
                <span key={d} title={`${shortDate(d)} ${m ? moodOf(m).name : '기록 없음'}`} className={m ? 'on' : ''}>
                  {m ? <MoodFace id={m} size={26} /> : <i>{Number(d.slice(8))}</i>}
                </span>
              );
            })}
          </div>
          <p className="hmuted small">
            {shortDate(twoWeeks[0])} – {shortDate(today)}
          </p>
        </section>
    ),
    month: (
        <section className="hcard">
          <div className="hstreak">
            <Sprout days={streak} size={44} />
            <div>
              <p className="hcard-label">{Number(month.slice(5))}월 기록</p>
              <p className="hstreak-text">{streak ? `${streak}일째 이어서 기록 중` : '오늘 기록하면 새싹이 나요'}</p>
            </div>
          </div>
          <ul className="hstats">
            <li>
              <b className="serif">{wroteDays}</b>일기 쓴 날
            </li>
            <li>
              <b className="serif">{photoDays}</b>사진 남긴 날
            </li>
            <li>
              <b className="serif">{doneMonth}</b>끝낸 할 일
            </li>
          </ul>
        </section>
    ),
    obs: obs && (
          <section className="hcard hobs" onClick={() => setView('observe')} role="link" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setView('observe')}>
            <p className="hcard-label">5일 관찰</p>
            <p className="hcard-num serif">{obsDay > 5 ? '끝' : `${Math.max(1, obsDay)}일차`}</p>
            <div className="hsteps" aria-hidden="true">
              {[1, 2, 3, 4, 5].map((n) => (
                <span key={n} className={n <= obsDay ? 'on' : ''} />
              ))}
            </div>
            <p className="hmuted small ellipsis">{obs.question}</p>
          </section>
        ),
    links: (
        <MyLinks />
    ),
    retro: (
        <section className="hcard hcard-wide hretro tape tape-c">
          <Sticker kind="flower" size={34} className="corner-st" />
          <p className="hcard-label">{Number(month.slice(5))}월 돌아보기</p>
          <div className="hretro-grid">
            <div className="hretro-stat">
              <span>이 달 목표</span>
              <b className="serif">{monthGoals.length ? `${Math.round((monthGoalDone / monthGoals.length) * 100)}%` : '–'}</b>
              <i>{monthGoals.length ? `${monthGoalDone}/${monthGoals.length}개 달성` : '목표를 적어 보세요'}</i>
            </div>
            <div className="hretro-stat">
              <span>공부한 시간</span>
              <b className="serif">{fmtMinutes(monthMinutes)}</b>
              <i>{doneMonth}개 끝냄</i>
            </div>
            <div className="hretro-stat">
              <span>제일 열심히 한 분야</span>
              <b className="serif ellipsis">{topPlan ? topPlan.title : '–'}</b>
              <i>{topPlan ? `${perPlan[topPlanId]}개 끝냄` : '아직 끝낸 일이 없어요'}</i>
            </div>
            <div className="hretro-stat">
              <span>최장 연속 기록</span>
              <b className="serif">{best}일</b>
              <i>지금 {streak}일째</i>
            </div>
          </div>
          <div className="hretro-mood">
            <span className="hretro-k">기분</span>
            {moodTotal ? (
              <>
                <div className="hretro-bar">
                  {moodCount.filter((m) => m.n).map((m) => (
                    <span key={m.id} style={{ flex: m.n, background: m.glow }} title={`${m.name} ${m.n}일`} />
                  ))}
                </div>
                <div className="hretro-legend">
                  {moodCount.filter((m) => m.n).map((m) => (
                    <span key={m.id}>
                      <MoodFace id={m.id} size={18} /> {m.name} {m.n}
                    </span>
                  ))}
                </div>
              </>
            ) : (
              <p className="hmuted small">기분을 남기면 이 달의 기분이 모여요.</p>
            )}
          </div>
          {bestLine && (
            <p className="hretro-quote serif">
              “{bestLine.one_line.trim()}” <span className="hmuted small">— {shortDate(bestLine.entry_date)} 상쾌한 날</span>
            </p>
          )}
        </section>
    ),
  };

  return (
    <div className="home">
      <header className="home-greet">
        <p className="home-hello serif">
          {greet}
          <Sticker kind={hour >= 18 || hour < 5 ? 'moon' : 'sparkle'} size={30} className="hello-st" />
        </p>
        <Squiggle width={150} className="hello-sq" />
        <span className={`hflame hflame-${flame}`} title={`가장 길게 이어간 기록 ${best}일`}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path d="M12 2c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3-1-3 0-6 1-8.5z" fill="currentColor" />
            <path d="M12 12.5c.6 1.4 2 2 2 3.6a2 2 0 0 1-4 0c0-1 .8-1.6 2-3.6z" fill="#fff" opacity=".75" />
          </svg>
          <b>{streak}</b>일 연속
        </span>
        <p className="hmuted">
          {Number(today.slice(5, 7))}월 {Number(today.slice(8))}일 {dowOf(today)}요일 · 오늘도 한 줄 남겨 볼까요?
        </p>
      </header>

      <StartGuide data={data} today={today} goDay={goDay} setView={setView} />
      <HomeBoard blocks={blocks} />
    </div>
  );
}
