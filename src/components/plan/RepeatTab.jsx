import { useState } from 'react';
import * as api from '../../lib/api.js';

// 반복 할 일: 고른 요일마다 이 분야에 할 일을 자동으로 만듭니다(오늘부터 7일치, 하루 한 번).
const DOW = ['일', '월', '화', '수', '목', '금', '토'];
const PRESETS = [
  ['매일', [0, 1, 2, 3, 4, 5, 6]],
  ['평일', [1, 2, 3, 4, 5]],
  ['주말', [0, 6]],
];

export default function RepeatTab({ plan, rules, act }) {
  const [f, setF] = useState({ title: '', weekdays: [1], priority: '보통', estimated_minutes: 30 });
  const mine = (rules ?? []).filter((r) => r.plan_id === plan.id);
  const flip = (d) =>
    setF((x) => ({
      ...x,
      weekdays: x.weekdays.includes(d) ? x.weekdays.filter((y) => y !== d) : [...x.weekdays, d].sort(),
    }));
  const label = (ws) => {
    const hit = PRESETS.find(([, p]) => p.length === ws.length && p.every((d) => ws.includes(d)));
    return hit ? hit[0] : ws.map((d) => DOW[d]).join('·');
  };

  if (rules === null) {
    return (
      <p className="muted">
        반복 할 일을 쓰려면 Supabase SQL Editor에서 <code>supabase/014_habits_repeat.sql</code>을 한 번 실행해 주세요.
      </p>
    );
  }

  return (
    <div className="repeat">
      <h2 className="serif h2">반복 할 일</h2>
      <p className="small muted">
        고른 요일마다 이 분야에 할 일이 자동으로 생겨요. 앱을 열 때 오늘부터 7일치를 미리 만들고, 지운 날은 다시 만들지 않아요.
        만든 할 일에는 <b>#반복</b> 태그가 붙어요.
      </p>

      <form
        className="repeat-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!f.title.trim() || !f.weekdays.length) return;
          act(() => api.addTaskRule({ ...f, plan_id: plan.id }), '반복 할 일을 만들었어요. 다음에 열 때 할 일이 채워져요.').then(
            (r) => r !== undefined && setF((x) => ({ ...x, title: '' })),
          );
        }}
      >
        <input
          className="input"
          required
          maxLength={200}
          value={f.title}
          onChange={(e) => setF((x) => ({ ...x, title: e.target.value }))}
          placeholder="예: 주간 회의 준비, 영어 단어 30개"
        />
        <div className="repeat-days" role="group" aria-label="요일">
          {PRESETS.map(([name, ws]) => (
            <button key={name} type="button" className="chip" onClick={() => setF((x) => ({ ...x, weekdays: ws }))}>
              {name}
            </button>
          ))}
          <span className="repeat-sep" />
          {DOW.map((d, i) => (
            <button
              key={d}
              type="button"
              aria-pressed={f.weekdays.includes(i)}
              className={f.weekdays.includes(i) ? 'repeat-dow on' : 'repeat-dow'}
              onClick={() => flip(i)}
            >
              {d}
            </button>
          ))}
        </div>
        <div className="repeat-row">
          <select className="input" value={f.priority} onChange={(e) => setF((x) => ({ ...x, priority: e.target.value }))} aria-label="우선순위">
            {['높음', '보통', '낮음'].map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
          <label className="repeat-min">
            <input
              className="input"
              type="number"
              min={5}
              step={5}
              value={f.estimated_minutes}
              onChange={(e) => setF((x) => ({ ...x, estimated_minutes: e.target.value }))}
              aria-label="예상 시간(분)"
            />
            분
          </label>
          <button className="btn btn-primary" disabled={!f.weekdays.length}>
            반복 만들기
          </button>
        </div>
      </form>

      {mine.length ? (
        <ul className="repeat-list">
          {mine.map((r) => (
            <li key={r.id}>
              <span className="repeat-badge">{label(r.weekdays)}</span>
              <b>{r.title}</b>
              <span className="small muted">
                {r.priority} · {r.estimated_minutes}분
              </span>
              <button
                type="button"
                className="link small"
                onClick={() => act(() => api.deleteTaskRule(r.id), '반복을 멈췄어요. 이미 만든 할 일은 남아 있어요.')}
              >
                멈추기
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="small muted">아직 반복 할 일이 없어요.</p>
      )}
    </div>
  );
}
