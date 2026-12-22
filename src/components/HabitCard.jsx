import { useState } from 'react';
import * as api from '../lib/api.js';
import { addDays, todayKST } from '../lib/date.js';
import { Sticker } from './Doodles.jsx';

// 습관 트래커: 습관마다 이번 달 칸을 채워 갑니다. 오늘·지난 날만 누를 수 있어요.
export const HABIT_COLORS = {
  mint: '#9fd8c0',
  pink: '#ffb7c5',
  sky: '#a8d4ff',
  lemon: '#ffe08a',
  lilac: '#c9b8ff',
  peach: '#ffc9a8',
};

export default function HabitCard({ habits, checks, act }) {
  const today = todayKST();
  const [month, setMonth] = useState(today.slice(0, 7));
  const [title, setTitle] = useState('');
  const [color, setColor] = useState('mint');
  const [editing, setEditing] = useState(false);

  const y = Number(month.slice(0, 4));
  const m = Number(month.slice(5, 7));
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const dates = Array.from({ length: days }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`);
  const base = new Set((checks ?? []).map((c) => `${c.habit_id}|${c.check_date}`));
  // 누르면 화면부터 바로 바꾸고(낙관적 반영), 저장이 끝나면 서버 값으로 맞춥니다. 실패하면 되돌려요.
  const [over, setOver] = useState({});
  const has = { has: (k) => (k in over ? over[k] : base.has(k)) };
  const shiftMonth = (n) => {
    const d = new Date(Date.UTC(y, m - 1 + n, 1));
    setMonth(d.toISOString().slice(0, 7));
  };
  const streakOf = (id) => {
    let n = 0;
    for (let d = has.has(`${id}|${today}`) ? today : addDays(today, -1); has.has(`${id}|${d}`); d = addDays(d, -1)) n++;
    return n;
  };
  const toggle = (h, d) => {
    const k = `${h.id}|${d}`;
    const next = !has.has(k);
    setOver((o) => ({ ...o, [k]: next }));
    act(() => api.setHabitCheck(h.id, d, next)).then(() =>
      setOver((o) => {
        const { [k]: _done, ...rest } = o;
        return rest;
      }),
    );
  };
  const doneToday = (habits ?? []).filter((h) => has.has(`${h.id}|${today}`)).length;

  if (habits === null) {
    return (
      <section className="hcard hhabit">
        <p className="hcard-label">습관 트래커</p>
        <p className="hmuted small">Supabase SQL Editor에서 supabase/014_habits_repeat.sql을 한 번 실행하면 켜져요.</p>
      </section>
    );
  }

  return (
    <section className="hcard hhabit tape tape-d">
      <Sticker kind="leaf" size={30} className="corner-st" />
      <div className="split">
        <div>
          <p className="hcard-label">습관 트래커</p>
          <p className="hhabit-sum serif">
            오늘 {doneToday}/{habits.length}
            {habits.length > 0 && doneToday === habits.length && <span className="hhabit-all"> 다 했어요!</span>}
          </p>
        </div>
        <div className="hhabit-nav">
          <button type="button" onClick={() => shiftMonth(-1)} aria-label="이전 달">
            ‹
          </button>
          <span>{m}월</span>
          <button type="button" onClick={() => shiftMonth(1)} aria-label="다음 달" disabled={month >= today.slice(0, 7)}>
            ›
          </button>
          <button type="button" className="link small" onClick={() => setEditing((e) => !e)}>
            {editing ? '완료' : '고치기'}
          </button>
        </div>
      </div>

      {habits.length ? (
        <div className="hhabit-rows">
          {habits.map((h) => {
            const c = HABIT_COLORS[h.color] ?? HABIT_COLORS.mint;
            const cnt = dates.filter((d) => has.has(`${h.id}|${d}`)).length;
            const on = has.has(`${h.id}|${today}`);
            const st = streakOf(h.id);
            return (
              <div key={h.id} className="hhabit-row" style={{ '--hc': c }}>
                <button
                  type="button"
                  className={on ? 'hhabit-today on' : 'hhabit-today'}
                  onClick={() => toggle(h, today)}
                  aria-pressed={on}
                  title={on ? '오늘 체크 지우기' : '오늘 했어요'}
                >
                  {on ? '✓' : ''}
                </button>
                <div className="hhabit-name">
                  <b>{h.title}</b>
                  <i>
                    {cnt}일{st > 1 ? ` · ${st}일 연속` : ''}
                  </i>
                </div>
                <div className="hhabit-grid" role="group" aria-label={`${h.title} ${m}월 기록`}>
                  {dates.map((d) => {
                    const done = has.has(`${h.id}|${d}`);
                    const future = d > today;
                    return (
                      <button
                        key={d}
                        type="button"
                        disabled={future}
                        className={`${done ? 'on' : ''}${d === today ? ' now' : ''}`}
                        onClick={() => toggle(h, d)}
                        title={`${Number(d.slice(8))}일 ${done ? '함' : future ? '' : '안 함'}`}
                      />
                    );
                  })}
                </div>
                {editing && (
                  <button
                    type="button"
                    className="hhabit-del"
                    onClick={() => act(() => api.archiveHabit(h.id), '습관을 정리했어요. 지난 기록은 남아 있어요.')}
                    aria-label={`${h.title} 그만하기`}
                  >
                    ×
                  </button>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <p className="hmuted small">매일 체크할 습관을 하나 만들어 보세요. 예: 물 2L, 스트레칭, 책 10쪽</p>
      )}

      {(editing || !habits.length) && (
        <form
          className="hhabit-add"
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            act(() => api.addHabit(title, color), '습관을 만들었어요.').then((r) => r !== undefined && setTitle(''));
          }}
        >
          <input className="hgoal-input" maxLength={40} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="새 습관" />
          <span className="hhabit-colors" role="radiogroup" aria-label="색">
            {Object.entries(HABIT_COLORS).map(([k, v]) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={color === k}
                aria-label={k}
                style={{ '--hc': v }}
                onClick={() => setColor(k)}
              />
            ))}
          </span>
          <button className="hgoal-plus" aria-label="습관 추가">
            +
          </button>
        </form>
      )}
    </section>
  );
}
