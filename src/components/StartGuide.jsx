import { useState } from 'react';
import { Sticker } from './Doodles.jsx';

// 시작하기: 처음 쓰는 사람이 4단계를 끝낼 때까지 홈 맨 위에 보입니다. 다 하면 사라져요.
const KEY = 'pds-start-hide';

export default function StartGuide({ data, today, goDay, setView }) {
  const [hide, setHide] = useState(() => localStorage.getItem(KEY) === '1');
  const entry = data.dayEntries.find((e) => e.entry_date === today);
  const steps = [
    ['할 일 하나 적기', data.tasks.length > 0, () => setView('book'), '계획 노트로'],
    ['오늘 기분 고르기', !!entry?.mood, () => goDay(today), '오늘 페이지로'],
    ['오늘 한 줄 남기기', !!entry?.one_line?.trim(), () => goDay(today), '오늘 페이지로'],
    ['습관 하나 만들기', data.habits === null || (data.habits ?? []).length > 0, () => document.querySelector('.hhabit')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), '습관 카드로'],
  ];
  const done = steps.filter((s) => s[1]).length;
  if (hide || done === steps.length) return null;

  return (
    <section className="hstart">
      <Sticker kind="sparkle" size={30} className="hstart-st" />
      <div className="hstart-head">
        <div>
          <p className="hcard-label">시작하기</p>
          <p className="hstart-title serif">
            {done}/{steps.length} · 이것만 하면 일지가 내 것이 돼요
          </p>
        </div>
        <button
          type="button"
          className="link small"
          onClick={() => {
            localStorage.setItem(KEY, '1');
            setHide(true);
          }}
        >
          다음에
        </button>
      </div>
      <span className="hstart-bar" aria-hidden="true">
        <i style={{ width: `${(done / steps.length) * 100}%` }} />
      </span>
      <ol className="hstart-steps">
        {steps.map(([t, ok, go, label]) => (
          <li key={t} className={ok ? 'ok' : ''}>
            <span className="hstart-dot" aria-hidden="true">
              {ok ? '✓' : ''}
            </span>
            <span>{t}</span>
            {!ok && (
              <button type="button" className="chip" onClick={go}>
                {label}
              </button>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
