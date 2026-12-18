import { useEffect, useRef, useState } from 'react';
import * as api from '../../lib/api.js';
import { moodOf } from '../../lib/moods.js';
import { pickMusic } from '../../lib/music.js';
import { SectionHead } from '../ui.jsx';

// 하루 회고 틀 + 자유 일기 + 오늘의 추천 음악. 쓰는 동안 1.2초 쉬면 자동 저장합니다.
const FIELDS = [
  ['one_line', '오늘 한 줄', '오늘을 한 문장으로', 200, 1],
  ['good', '잘한 일', '작아도 괜찮아요', 1000, 2],
  ['regret', '아쉬운 일', '다음엔 어떻게 해 볼까', 1000, 2],
  ['tomorrow', '내일 할 일', '내일의 나에게', 1000, 2],
];
const KEYS = ['one_line', 'good', 'regret', 'tomorrow', 'diary', 'music'];
const pick = (e) => Object.fromEntries(KEYS.map((k) => [k, e?.[k] ?? '']));

export default function DiarySection({ date, entry, onSaved }) {
  const [f, setF] = useState(() => pick(entry));
  const [status, setStatus] = useState('');
  const [shift, setShift] = useState(0);
  const dirty = useRef(null);
  const timer = useRef(0);

  const save = async () => {
    const patch = dirty.current;
    if (!patch) return;
    dirty.current = null;
    setStatus('저장 중…');
    try {
      await api.upsertDayEntry({ entry_date: date, ...patch });
      const t = new Date().toLocaleTimeString('ko-KR', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit' });
      setStatus(`저장됨 ${t}`);
      onSaved?.();
    } catch (e) {
      dirty.current = { ...patch, ...dirty.current };
      setStatus(`저장 못 함: ${e.message}`);
    }
  };

  // 날짜를 바꾸거나 화면을 떠나면 남은 글을 바로 저장합니다.
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      save();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [date],
  );

  const set = (k) => (e) => {
    const v = e.target.value;
    setF((x) => ({ ...x, [k]: v }));
    dirty.current = { ...(dirty.current ?? {}), [k]: v };
    setStatus('쓰는 중…');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(save, 1200);
  };

  const mood = moodOf(entry?.mood);
  const song = pickMusic(date, entry?.mood ?? 'clear', shift);

  return (
    <section className="sec diary-sec" aria-label="일기">
      <div className="split">
        <SectionHead mark="Diary" title="오늘의 일기" />
        <span className="small muted diary-status" role="status">
          {status}
        </span>
      </div>

      <div className="music-card">
        <div>
          <p className="eyebrow">오늘의 추천 음악 · {mood.name}</p>
          <p className="music-title">
            {song.title} <span className="muted">— {song.artist}</span>
          </p>
        </div>
        <div className="music-actions">
          <a className="btn" href={song.url} target="_blank" rel="noopener noreferrer">
            유튜브에서 듣기
          </a>
          <button className="btn" type="button" onClick={() => setShift((s) => s + 1)}>
            다른 곡
          </button>
        </div>
        <label className="field">
          오늘 들은 곡
          <input
            className="input"
            maxLength={200}
            value={f.music}
            placeholder={`${song.title} — ${song.artist}`}
            onChange={set('music')}
            onBlur={save}
          />
        </label>
      </div>

      <div className="diary-grid">
        {FIELDS.map(([k, label, ph, max, rows]) => (
          <label key={k} className={k === 'one_line' ? 'field wide' : 'field'}>
            {label}
            {rows === 1 ? (
              <input className="input" maxLength={max} placeholder={ph} value={f[k]} onChange={set(k)} onBlur={save} />
            ) : (
              <textarea
                className="input diary-area"
                rows={rows}
                maxLength={max}
                placeholder={ph}
                value={f[k]}
                onChange={set(k)}
                onBlur={save}
              />
            )}
          </label>
        ))}
        <label className="field wide">
          자유 일기
          <textarea
            className="input diary-area diary-free"
            rows={8}
            maxLength={10000}
            placeholder="오늘 있었던 일, 떠오른 생각을 편하게 적어요."
            value={f.diary}
            onChange={set('diary')}
            onBlur={save}
          />
          <span className="small muted">{f.diary.length.toLocaleString()} / 10,000자</span>
        </label>
      </div>
    </section>
  );
}
