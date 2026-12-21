import * as api from '../../lib/api.js';
import { addDays, todayKST } from '../../lib/date.js';
import { CONDITIONS, MOODS, WEATHERS } from '../../lib/moods.js';
import { ChipGroup } from '../ui.jsx';

const WEEK = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];

// 다이어리 한 장의 머리: 큰 날짜, 앞뒤 날 이동, D-day(children), 기분·날씨·컨디션.
// 기분·날씨·컨디션은 고르지 않아도 되고, 고른 걸 다시 누르면 풀립니다.
export default function DayHeader({ date, setDate, entry, act, children }) {
  const today = todayKST();
  const [y, m, d] = date.split('-').map(Number);
  const weekday = WEEK[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];

  const toggleField = (field) => (id) =>
    act(() => api.upsertDayEntry({ entry_date: date, [field]: entry?.[field] === id ? null : id }));

  const iconChip = (x) => (
    <>
      <span aria-hidden="true">{x.icon}</span>
      {x.name}
    </>
  );

  return (
    <header className="dp-head">
      <div className="dp-top">
        <div>
          <p className="dp-ym">
            {y}. {String(m).padStart(2, '0')}
          </p>
          <h1 className="dp-date">
            <span className="dp-num">{d}</span>
            <span className="dp-wd">{weekday}</span>
          </h1>
        </div>
        <nav className="dp-nav" aria-label="날짜 이동">
          <button type="button" onClick={() => setDate(addDays(date, -1))} aria-label="이전 날">
            ‹
          </button>
          <button type="button" className="dp-today" disabled={date === today} onClick={() => setDate(today)}>
            오늘
          </button>
          <button type="button" onClick={() => setDate(addDays(date, 1))} aria-label="다음 날">
            ›
          </button>
        </nav>
      </div>

      {children}

      <div className="dp-meta">
        <span className="dp-meta-label">기분</span>
        <ChipGroup
          label="이날 기분"
          items={MOODS}
          value={entry?.mood}
          onPick={toggleField('mood')}
          renderItem={(x) => (
            <>
              <span className="dot" style={{ background: x.main }} aria-hidden="true" />
              {x.name}
            </>
          )}
        />
        <span className="dp-meta-label">날씨</span>
        <ChipGroup label="이날 날씨" items={WEATHERS} value={entry?.weather} onPick={toggleField('weather')} renderItem={iconChip} />
        <span className="dp-meta-label">컨디션</span>
        <ChipGroup
          label="이날 컨디션"
          items={CONDITIONS}
          value={entry?.condition}
          onPick={toggleField('condition')}
          renderItem={iconChip}
        />
      </div>
    </header>
  );
}
