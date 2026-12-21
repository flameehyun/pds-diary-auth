import { useMemo, useState } from 'react';
import { addDays, dayLabel, fmtMinutes, toKstDate, todayKST } from '../lib/date.js';
import { conditionOf, MOODS, moodOf, weatherOf } from '../lib/moods.js';
import Thumb from './Thumb.jsx';
import { Sticker } from './Doodles.jsx';

// 일기장: 지난 일기를 모아 읽고 찾기 + 기분·실행 시간 패턴
const TEXT_KEYS = ['one_line', 'good', 'regret', 'tomorrow', 'diary', 'music'];
const LABELS = { good: '잘한 일', regret: '아쉬운 일', tomorrow: '내일 할 일' };
const DOW = ['월', '화', '수', '목', '금', '토', '일']; // 주는 월요일 시작
const dowMon = (d) => (new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7;
const round1 = (x) => Math.round(x * 10) / 10;

export default function Journal({ data, photos = {}, goDay }) {
  const [q, setQ] = useState('');
  const today = todayKST();

  const minutesByDate = useMemo(() => {
    const m = {};
    data.executions.forEach((e) => {
      const d = toKstDate(e.started_at);
      m[d] = (m[d] ?? 0) + e.actual_minutes;
    });
    return m;
  }, [data.executions]);

  const entries = useMemo(
    () =>
      data.dayEntries
        .filter((e) => TEXT_KEYS.some((k) => e[k]?.trim()))
        .sort((a, b) => b.entry_date.localeCompare(a.entry_date)),
    [data.dayEntries],
  );
  const needle = q.trim().toLowerCase();
  const shown = needle ? entries.filter((e) => TEXT_KEYS.some((k) => e[k]?.toLowerCase().includes(needle))) : entries;

  return (
    <div className="journal">
      <Patterns data={data} minutesByDate={minutesByDate} today={today} goDay={goDay} />

      <section className="card">
        <div className="split">
          <h2 className="h3">일기장 · {entries.length}일</h2>
          <input
            className="input journal-search"
            type="search"
            placeholder="일기에서 찾기 (예: 시험, 산책)"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="일기 검색"
          />
        </div>
        {!entries.length && (
          <div className="empty-doodle">
            <Sticker kind="flower" size={48} />
            <p className="muted">아직 쓴 일기가 없어요. 오늘 페이지의 "오늘의 일기"에 첫 장을 적어 보세요.</p>
          </div>
        )}
        {needle && (
          <p className="small muted">
            "{q.trim()}" 찾은 날 {shown.length}일
          </p>
        )}
        <ol className="journal-list">
          {shown.map((e) => (
            <JournalEntry
              key={e.entry_date}
              e={e}
              photo={photos[e.entry_date]}
              minutes={minutesByDate[e.entry_date] ?? 0}
              goDay={goDay}
            />
          ))}
        </ol>
      </section>
    </div>
  );
}

function JournalEntry({ e, photo, minutes, goDay }) {
  const mood = e.mood ? moodOf(e.mood) : null;
  const w = weatherOf(e.weather);
  const c = conditionOf(e.condition);
  return (
    <li className="journal-entry" style={mood ? { '--jm': mood.main } : undefined}>
      <button type="button" className="journal-thumb" onClick={() => goDay(e.entry_date)} aria-label={`${dayLabel(e.entry_date)} 페이지 열기`}>
        <Thumb date={e.entry_date} entry={e} photo={photo} />
      </button>
      <div className="split">
        <p className="journal-date">
          {dayLabel(e.entry_date)} <span className="muted small">{e.entry_date.slice(0, 4)}</span>
        </p>
        <p className="small muted">
          {mood && <span className="journal-mood">{mood.name}</span>} {w && `${w.icon} ${w.name}`}{' '}
          {c && `${c.icon} ${c.name}`} {minutes > 0 && `· 실행 ${fmtMinutes(minutes)}`}
        </p>
      </div>
      {e.one_line?.trim() && <p className="journal-one">“{e.one_line.trim()}”</p>}
      {['good', 'regret', 'tomorrow'].map(
        (k) =>
          e[k]?.trim() && (
            <p key={k} className="journal-part">
              <b>{LABELS[k]}</b> {e[k].trim()}
            </p>
          ),
      )}
      {e.diary?.trim() && <p className="journal-text">{e.diary.trim()}</p>}
      <div className="split">
        <span className="small muted">{e.music?.trim() && `♪ ${e.music.trim()}`}</span>
        <button className="btn" onClick={() => goDay(e.entry_date)}>
          이 날 페이지 열기
        </button>
      </div>
    </li>
  );
}

function Patterns({ data, minutesByDate, today, goDay }) {
  // 최근 5주(월요일 시작) 기분 달력
  const start = addDays(today, -dowMon(today) - 28);
  const cells = Array.from({ length: 35 }, (_, i) => addDays(start, i));
  const entryBy = Object.fromEntries(data.dayEntries.map((e) => [e.entry_date, e]));

  const inRange = cells.filter((d) => d <= today);
  const moodCount = MOODS.map((m) => {
    const days = inRange.filter((d) => entryBy[d]?.mood === m.id);
    const mins = days.map((d) => minutesByDate[d] ?? 0);
    return { ...m, n: days.length, avg: days.length ? round1(mins.reduce((a, b) => a + b, 0) / days.length) : null };
  });

  // 최근 4주 요일별 평균 실행 시간 (분)
  const last28 = Array.from({ length: 28 }, (_, i) => addDays(today, -27 + i));
  const byDow = DOW.map((_, i) => {
    const ds = last28.filter((d) => dowMon(d) === i);
    const sum = ds.reduce((a, d) => a + (minutesByDate[d] ?? 0), 0);
    return round1(sum / ds.length);
  });
  const maxDow = Math.max(1, ...byDow);

  return (
    <section className="card patterns">
      <h2 className="h3">기분·실행 패턴</h2>
      <div className="pattern-grid">
        <div>
          <p className="small muted">최근 5주 기분 (월요일 시작)</p>
          <div className="mood-cal">
            {DOW.map((d) => (
              <span key={d} className="mood-dow">
                {d}
              </span>
            ))}
            {cells.map((d) => {
              const m = entryBy[d]?.mood ? moodOf(entryBy[d].mood) : null;
              return (
                <button
                  key={d}
                  className={d === today ? 'mood-cell today' : 'mood-cell'}
                  disabled={d > today}
                  style={m ? { background: m.main } : undefined}
                  title={`${dayLabel(d)}${m ? ` · ${m.name}` : ''}`}
                  aria-label={`${dayLabel(d)}${m ? ` 기분 ${m.name}` : ' 기분 기록 없음'}`}
                  onClick={() => goDay(d)}
                >
                  {Number(d.slice(8))}
                </button>
              );
            })}
          </div>
          <ul className="mood-legend">
            {moodCount.map((m) => (
              <li key={m.id}>
                <span className="dot" style={{ background: m.main }} /> {m.name} {m.n}일
                {m.avg !== null && <span className="muted"> · 평균 실행 {m.avg}분</span>}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="small muted">최근 4주 요일별 평균 실행 시간 (분, 기록 없는 날은 0분)</p>
          <div className="dow-bars">
            {byDow.map((v, i) => (
              <div key={DOW[i]} className="dow-bar">
                <span className="dow-val">{v}</span>
                <span className="dow-fill" style={{ height: `${(v / maxDow) * 100}%` }} />
                <span className="dow-name">{DOW[i]}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
