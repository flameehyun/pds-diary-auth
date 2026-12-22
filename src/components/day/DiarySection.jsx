import { useEffect, useRef, useState } from 'react';
import * as api from '../../lib/api.js';
import { SectionHead } from '../ui.jsx';
import Thumb from '../Thumb.jsx';
import { questionOf } from '../../lib/questions.js';
import { Sticker } from '../Doodles.jsx';

// 하루 회고 틀 + 자유 일기 + 내가 고른 오늘의 추천곡. 쓰는 동안 1.2초 쉬면 자동 저장합니다.
// 줄 종이에 쓰듯: 한 줄 → 오늘의 노래 → 자유 일기 → 짧은 회고 세 칸
const LINES = [
  ['one_line', '오늘 한 줄', '오늘을 한 문장으로', 200],
  ['music', '♪ 오늘의 노래', '곡 제목 — 가수', 200],
];
const FIELDS = [
  ['good', '잘한 일', '작아도 괜찮아요', 1000],
  ['regret', '아쉬운 일', '다음엔 어떻게 해 볼까', 1000],
  ['tomorrow', '내일의 나에게', '내일 할 일, 하고 싶은 말', 1000],
];
const KEYS = ['one_line', 'good', 'regret', 'tomorrow', 'diary', 'music'];
const pick = (e) => Object.fromEntries(KEYS.map((k) => [k, e?.[k] ?? '']));

export default function DiarySection({ date, entry, photo, onPhoto, notify, onSaved }) {
  const [busy, setBusy] = useState(false);
  // 그날 사진: 고르면 줄여서 올리고, 썸네일·홈 카드에 쓰입니다.
  const pickPhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      await api.uploadPhoto(date, file);
      await onPhoto?.();
      notify?.('사진을 올렸어요.');
    } catch (err) {
      notify?.(err.message);
    } finally {
      setBusy(false);
    }
  };
  const dropPhoto = async () => {
    setBusy(true);
    try {
      await api.removePhoto(date);
      await onPhoto?.();
    } catch (err) {
      notify?.(err.message);
    } finally {
      setBusy(false);
    }
  };
  const [f, setF] = useState(() => pick(entry));
  const [status, setStatus] = useState('');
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

  // 오늘의 질문: 누르면 일기 맨 아래에 "Q. 질문"을 붙여 바로 이어 쓰게 합니다.
  const [qOff, setQOff] = useState(0);
  const question = questionOf(date, qOff);
  const freeRef = useRef(null);
  const writeWithQuestion = () => {
    const add = `${f.diary && !f.diary.endsWith("\n") ? "\n\n" : ""}Q. ${question}\n`;
    set("diary")({ target: { value: f.diary + add } });
    requestAnimationFrame(() => {
      const t = freeRef.current;
      if (t) {
        t.focus();
        t.selectionStart = t.selectionEnd = t.value.length;
      }
    });
  };

  const set = (k) => (e) => {
    const v = e.target.value;
    setF((x) => ({ ...x, [k]: v }));
    dirty.current = { ...(dirty.current ?? {}), [k]: v };
    setStatus('쓰는 중…');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(save, 1200);
  };

  return (
    <section className="sec diary-sec" aria-label="일기">
      <div className="split">
        <SectionHead mark="Diary" title="오늘의 일기" />
        <span className="small muted diary-status" role="status">
          {status}
        </span>
      </div>

      <div className="diary-photo">
        <Thumb date={date} entry={entry} photo={photo} />
        <div className="diary-photo-act">
          <label className="link small">
            {busy ? '올리는 중…' : photo ? '사진 바꾸기' : '오늘의 사진 올리기'}
            <input type="file" accept="image/*" hidden disabled={busy} onChange={pickPhoto} />
          </label>
          {photo && (
            <button className="link small" type="button" disabled={busy} onClick={dropPhoto}>
              사진 지우기
            </button>
          )}
        </div>
      </div>

      {LINES.map(([k, label, ph, max]) => (
        <label key={k} className="diary-line">
          <span className="diary-label">{label}</span>
          <input
            className="diary-input"
            maxLength={max}
            placeholder={ph}
            value={f[k]}
            onChange={set(k)}
            onBlur={save}
          />
        </label>
      ))}

      <div className="diary-q">
        <Sticker kind="sparkle" size={22} />
        <span className="diary-q-k">오늘의 질문</span>
        <span className="diary-q-text serif">{question}</span>
        <button type="button" className="link small" onClick={() => setQOff((n) => n + 1)}>
          다른 질문
        </button>
        <button type="button" className="chip diary-q-use" onClick={writeWithQuestion}>
          이 질문으로 쓰기
        </button>
      </div>

      <textarea
        ref={freeRef}
        className="diary-free"
        aria-label="자유 일기"
        rows={10}
        maxLength={10000}
        placeholder="오늘 있었던 일, 떠오른 생각을 편하게 적어요."
        value={f.diary}
        onChange={set('diary')}
        onBlur={save}
      />
      {f.diary.length > 9000 && <span className="small muted">{f.diary.length.toLocaleString()} / 10,000자</span>}

      <div className="diary-grid">
        {FIELDS.map(([k, label, ph, max]) => (
          <label key={k} className="diary-box">
            <span className="diary-label">{label}</span>
            <textarea
              className="diary-free diary-small"
              rows={3}
              maxLength={max}
              placeholder={ph}
              value={f[k]}
              onChange={set(k)}
              onBlur={save}
            />
          </label>
        ))}
      </div>
    </section>
  );
}
