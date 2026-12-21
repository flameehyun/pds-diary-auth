import { useState } from 'react';
import * as api from '../lib/api.js';
import { Sticker } from './Doodles.jsx';

// 이번 달 / 이번 주 목표 카드. 적고, 체크하고, 지우고, 지난 기간에 못 끝낸 목표를 가져옵니다.
// goals: 그 기간의 목표들, prevLeft: 바로 전 기간에 못 끝낸 목표들, goals === null 이면 013 SQL 안내.
export default function GoalCard({ scope, periodStart, title, sub, goals, prevLeft = [], prevName, act }) {
  const [text, setText] = useState('');
  if (goals === null) {
    return (
      <section className="hcard hgoal">
        <p className="hcard-label">{title}</p>
        <p className="hmuted">목표를 저장하려면 Supabase에서 013_goals.sql을 한 번 실행해 주세요.</p>
      </section>
    );
  }
  const done = goals.filter((g) => g.done).length;
  const pct = goals.length ? Math.round((done / goals.length) * 100) : 0;

  const add = (e) => {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    setText('');
    act(() => api.addGoal({ scope, period_start: periodStart, title: t }));
  };
  const carry = () =>
    act(async () => {
      for (const g of prevLeft) await api.addGoal({ scope, period_start: periodStart, title: g.title });
    }, `${prevName}에 남은 목표 ${prevLeft.length}개를 가져왔어요.`);

  return (
    <section className={`hcard hgoal tape ${scope === 'month' ? 'tape-d' : 'tape-e'}`}>
      <Sticker kind={scope === 'month' ? 'leaf' : 'sparkle'} size={26} className="corner-st goal-st" />
      <div className="hgoal-head">
        <div>
          <p className="hcard-label">{title}</p>
          <p className="hgoal-sub">{sub}</p>
        </div>
        <div className="hgoal-ring" style={{ '--p': pct }} aria-label={`${goals.length}개 중 ${done}개 달성`}>
          <span>{goals.length ? `${done}/${goals.length}` : '—'}</span>
        </div>
      </div>

      <ul className="hgoal-list">
        {goals.map((g) => (
          <li key={g.id} className={g.done ? 'done' : ''}>
            <button
              type="button"
              className={g.done ? 'gcheck on' : 'gcheck'}
              aria-pressed={g.done}
              aria-label={g.done ? `${g.title} 달성 취소` : `${g.title} 달성`}
              onClick={() => act(() => api.setGoalDone(g.id, !g.done))}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 12l5 5 9-10" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <span className="hgoal-title">{g.title}</span>
            <button
              type="button"
              className="hgoal-x"
              aria-label={`${g.title} 지우기`}
              onClick={() => act(() => api.deleteGoal(g.id))}
            >
              ×
            </button>
          </li>
        ))}
        {!goals.length && <li className="hmuted hgoal-empty">아직 목표가 없어요. 아래에 적어 보세요.</li>}
      </ul>

      <form className="hgoal-add" onSubmit={add}>
        <input
          className="hgoal-input"
          value={text}
          maxLength={200}
          placeholder={scope === 'month' ? '이번 달에 이루고 싶은 것' : '이번 주에 꼭 할 것'}
          aria-label={`${title} 적기`}
          onChange={(e) => setText(e.target.value)}
        />
        <button className="hgoal-plus" type="submit" aria-label="목표 더하기" disabled={!text.trim()}>
          +
        </button>
      </form>

      {prevLeft.length > 0 && (
        <button type="button" className="link small hgoal-carry" onClick={carry}>
          {prevName}에 남은 목표 {prevLeft.length}개 가져오기
        </button>
      )}
    </section>
  );
}
