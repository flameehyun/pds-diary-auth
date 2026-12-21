import { useState } from 'react';
import { addDays, monthCells, todayKST } from '../../lib/date.js';
import { moodOf, weatherOf } from '../../lib/moods.js';
import GoalCard from '../GoalCard.jsx';

const DOW = ['일', '월', '화', '수', '목', '금', '토'];

// 기본은 한 달 전체, 버튼을 누르면 이번 주 한 줄만 보여 줍니다.
export default function Calendar({ date, setDate, recorded, entryByDate, goals = [], act }) {
  const [open, setOpen] = useState(true);
  const { y, mo, cells } = monthCells(date);
  const today = todayKST();
  const count = cells.filter((d) => d && recorded.has(d)).length;
  const weekStart = addDays(date, -new Date(`${date}T00:00:00Z`).getUTCDay());
  const shown = open ? cells : Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  // 목표: 달은 그달 1일, 주는 그 줄의 월요일 (홈의 목표 카드와 같은 기준)
  const monthStart = `${y}-${String(mo).padStart(2, '0')}-01`;
  const rows = [];
  for (let i = 0; i < shown.length; i += 7) rows.push(shown.slice(i, i + 7));
  const mondayOfRow = (row) => {
    const d = row.find(Boolean);
    return addDays(d, 1 - new Date(`${d}T00:00:00Z`).getUTCDay());
  };
  const selRow = rows.find((r) => r.includes(date)) ?? rows[0];
  const [pickedWeek, setPickedWeek] = useState(null);
  const week = pickedWeek && rows.some((r) => mondayOfRow(r) === pickedWeek) ? pickedWeek : mondayOfRow(selRow);
  const goalsOf = (scope, start) => (goals ?? []).filter((g) => g.scope === scope && g.period_start === start);
  const weekNo = rows.findIndex((r) => mondayOfRow(r) === week) + 1;
  const hasGoals = goals !== null && act;

  return (
    <section className="card cal-card" aria-label="기록 달력">
      <div className="split">
        <p className="h3">
          {open ? `${y}년 ${mo}월` : `${mo}월 이번 주`} <span className="small muted">· 이번 달 기록 {count}일</span>
        </p>
        <button className="link" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? '한 주만 보기' : '한 달 보기'}
        </button>
      </div>
      <div className={hasGoals ? 'cal-head cal8' : 'cal-head'}>
        {DOW.map((d) => (
          <span key={d}>{d}</span>
        ))}
        {hasGoals && <span>주 목표</span>}
      </div>
      <div className={hasGoals ? 'cal cal8' : 'cal'}>
        {rows.map((row) => {
          const mon = mondayOfRow(row);
          const wg = goalsOf('week', mon);
          const wdone = wg.filter((g) => g.done).length;
          return [
            ...row.map((d, i) => (d ? renderDay(d) : <span key={`b${mon}${i}`} />)),
            hasGoals && (
              <button
                key={`w${mon}`}
                type="button"
                className={`cal-wgoal${mon === week ? ' on' : ''}${wg.length && wdone === wg.length ? ' full' : ''}`}
                aria-pressed={mon === week}
                aria-label={`${mon} 주 목표 ${wg.length}개 중 ${wdone}개 달성`}
                onClick={() => setPickedWeek(mon)}
              >
                {wg.length ? (
                  <>
                    <span className="cal-wstar" aria-hidden="true">★</span>
                    {wdone}/{wg.length}
                  </>
                ) : (
                  '+'
                )}
              </button>
            ),
          ];
        })}
      </div>
      {hasGoals && (
        <div className="cal-goals">
          <GoalCard
            scope="month"
            periodStart={monthStart}
            title="이 달 목표"
            sub={`${mo}월`}
            goals={goalsOf('month', monthStart)}
            act={act}
          />
          <GoalCard
            scope="week"
            periodStart={week}
            title="이 주 목표"
            sub={`${mo}월 ${weekNo || ''}주차`}
            goals={goalsOf('week', week)}
            act={act}
          />
        </div>
      )}
      {goals === null && <p className="small muted">달·주 목표를 쓰려면 013_goals.sql을 실행해 주세요.</p>}
    </section>
  );

  // 날짜 칸 하나: 기분 색으로 칠하고, 날씨 아이콘과 기록 점을 붙입니다.
  function renderDay(d) {
    const has = recorded.has(d);
    const entry = entryByDate[d];
    const mood = entry?.mood ? moodOf(entry.mood) : null;
    const weather = weatherOf(entry?.weather);
    const cls = `cal-day${has ? ' has' : ''}${d === date ? ' sel' : ''}${d === today ? ' today' : ''}`;
    return (
      <button
        key={d}
        onClick={() => setDate(d)}
        aria-current={d === date ? 'date' : undefined}
        aria-label={`${d} ${has ? '기록 있음' : '기록 없음'}`}
        className={cls}
        style={has && mood ? { '--cell': mood.tint } : undefined}
      >
        <span>{Number(d.slice(8))}</span>
        {weather && (
          <span className="cal-wx" aria-hidden="true">
            {weather.icon}
          </span>
        )}
        <span
          className="dot"
          style={{ background: has ? (mood ? mood.main : '#9AA1AF') : 'transparent' }}
          aria-hidden="true"
        />
      </button>
    );
  }
}
