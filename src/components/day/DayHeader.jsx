import * as api from '../../lib/api.js';
import { addDays, todayKST } from '../../lib/date.js';
import { MOODS, WEATHERS } from '../../lib/moods.js';
import { MoodFace, WeatherIcon, Sticker } from '../Doodles.jsx';
import ConditionGauge from '../ConditionGauge.jsx';

const WEEK = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];

// 다이어리 한 장의 머리: 큰 날짜, 앞뒤 날 이동, D-day(children), 기분·날씨·컨디션.
// 기분·날씨·컨디션은 고르지 않아도 되고, 고른 걸 다시 누르면 풀립니다.
export default function DayHeader({ date, setDate, entry, act, children }) {
  const today = todayKST();
  const [y, m, d] = date.split('-').map(Number);
  const weekday = WEEK[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];

  const toggleField = (field) => (id) =>
    act(() => api.upsertDayEntry({ entry_date: date, [field]: entry?.[field] === id ? null : id }));


  return (
    <header className="dp-head">
      <Sticker kind="star" size={34} className="dp-st" />
      <Sticker kind="heart" size={22} className="dp-st2" />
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
        <div className="dp-meta-group">
          <span className="dp-meta-label">기분</span>
          <DoodlePicker
            label="이날 기분"
            items={MOODS}
            value={entry?.mood}
            onPick={toggleField('mood')}
            icon={(x) => <MoodFace id={x.id} size={32} />}
          />
        </div>
        <div className="dp-meta-group">
          <span className="dp-meta-label">날씨</span>
          <DoodlePicker
            label="이날 날씨"
            items={WEATHERS}
            value={entry?.weather}
            onPick={toggleField('weather')}
            icon={(x) => <WeatherIcon id={x.id} size={30} />}
          />
        </div>
        <div className="dp-meta-group">
          <span className="dp-meta-label">컨디션</span>
          <ConditionGauge value={entry?.condition} onPick={toggleField('condition')} />
        </div>
      </div>
    </header>
  );
}

// 그림 버튼 고르기: 고른 것만 진하고 이름이 보이며, 다시 누르면 풀립니다.
function DoodlePicker({ label, items, value, onPick, icon }) {
  return (
    <div className="doodle-pick" role="radiogroup" aria-label={label}>
      {items.map((x) => (
        <button
          key={x.id}
          type="button"
          role="radio"
          aria-checked={value === x.id}
          title={x.name}
          className={value === x.id ? 'dpick on' : value ? 'dpick dim' : 'dpick'}
          onClick={() => onPick(x.id)}
        >
          {icon(x)}
          <span>{x.name}</span>
        </button>
      ))}
    </div>
  );
}
