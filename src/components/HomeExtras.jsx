import { useState } from 'react';
import * as api from '../lib/api.js';
import { MOODS } from '../lib/moods.js';
import { MoodFace, Sticker } from './Doodles.jsx';

// 하루 마감: 기분 → 한 줄 → 잘한 일 → 내일의 나에게, 한 장씩 넘기며 채웁니다.
const STEPS = [
  ['mood', '오늘 기분은 어땠어요?'],
  ['one_line', '오늘을 한 문장으로'],
  ['good', '오늘 잘한 일 하나'],
  ['tomorrow', '내일의 나에게'],
];
export function DayClose({ today, entry, act }) {
  const firstEmpty = STEPS.findIndex(([k]) => !entry?.[k]?.trim?.() && !(k === 'mood' && entry?.mood));
  const [step, setStep] = useState(firstEmpty < 0 ? STEPS.length : firstEmpty);
  const [text, setText] = useState('');
  const save = async (k, v) => {
    await act(() => api.upsertDayEntry({ entry_date: today, [k]: v }));
    setText('');
    setStep((s) => s + 1);
  };
  const finished = step >= STEPS.length;
  return (
    <section className="hcard hcard-span2 dclose tape tape-e">
      <Sticker kind="moon" size={30} className="corner-st" />
      <p className="hcard-label">오늘 마무리하기</p>
      {finished ? (
        <div className="dclose-done">
          <Sticker kind="sparkle" size={40} />
          <p className="serif dclose-q">오늘도 수고했어요. 푹 자요!</p>
        </div>
      ) : (
        <>
          <div className="dclose-dots" aria-label={`${STEPS.length}단계 중 ${step + 1}단계`}>
            {STEPS.map(([k], i) => (
              <span key={k} className={i < step ? 'on' : i === step ? 'now' : ''} />
            ))}
          </div>
          <p className="serif dclose-q">{STEPS[step][1]}</p>
          {STEPS[step][0] === 'mood' ? (
            <div className="dclose-moods">
              {MOODS.map((m) => (
                <button key={m.id} type="button" className="dpick" aria-label={m.name} title={m.name} onClick={() => save('mood', m.id)}>
                  <MoodFace id={m.id} size={40} />
                  <span>{m.name}</span>
                </button>
              ))}
            </div>
          ) : (
            <form
              className="hgoal-add"
              onSubmit={(e) => {
                e.preventDefault();
                if (text.trim()) save(STEPS[step][0], text.trim());
              }}
            >
              <input
                className="hgoal-input"
                value={text}
                maxLength={STEPS[step][0] === 'one_line' ? 200 : 1000}
                onChange={(e) => setText(e.target.value)}
                placeholder="짧게 적어도 괜찮아요"
                aria-label={STEPS[step][1]}
              />
              <button className="hgoal-plus" type="submit" aria-label="다음" disabled={!text.trim()}>
                →
              </button>
            </form>
          )}
          <button type="button" className="link small" onClick={() => setStep((s) => s + 1)}>
            건너뛰기
          </button>
        </>
      )}
    </section>
  );
}

// 내 링크: GitHub · 벨로그 · SKT-aleph 등. 이 기기(localStorage)에 저장합니다.
const LINK_KEY = 'pds-links';
const DEFAULT_LINKS = [
  { name: 'GitHub', url: 'https://github.com/flameehyun', icon: 'gh' },
  { name: '벨로그', url: '', icon: 'velog' },
  { name: 'SKT-aleph', url: '', icon: 'aleph' },
];
const loadLinks = () => {
  try {
    return JSON.parse(localStorage.getItem(LINK_KEY)) ?? DEFAULT_LINKS;
  } catch {
    return DEFAULT_LINKS;
  }
};
const safeUrl = (u) => {
  const t = u.trim();
  if (!t) return '';
  const full = /^https?:\/\//i.test(t) ? t : `https://${t}`;
  try {
    return new URL(full).protocol.startsWith('http') ? full : '';
  } catch {
    return '';
  }
};
function LinkIcon({ icon }) {
  if (icon === 'gh')
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.7c-2.8.6-3.4-1.3-3.4-1.3-.5-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.4 1.1 2.9.8.1-.7.4-1.1.6-1.3-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.8 1a9.6 9.6 0 0 1 5 0c1.9-1.3 2.8-1 2.8-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.4 4.7-4.6 5 .4.3.7.9.7 1.9V21c0 .3.2.6.7.5A10 10 0 0 0 12 2z"
        />
      </svg>
    );
  if (icon === 'velog')
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
        <rect x="2" y="2" width="20" height="20" rx="5" fill="currentColor" opacity="0.9" />
        <path d="M7 8l2.6 8L15 8.4c.8 1 1 2.3.4 3.8" fill="none" stroke="var(--glass-strong, #fff)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  if (icon === 'aleph')
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M8 7l8 10M15.5 7.5c-.5 2 .2 3.5 1.5 4M8.5 16.5c.4-2-.3-3.6-1.6-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  return <Sticker kind="star" size={22} />;
}
export function MyLinks() {
  const [links, setLinks] = useState(loadLinks);
  const [edit, setEdit] = useState(false);
  const [draft, setDraft] = useState(links);
  const saveAll = () => {
    const next = draft.filter((l) => l.name.trim()).map((l) => ({ ...l, name: l.name.trim(), url: safeUrl(l.url) }));
    setLinks(next);
    localStorage.setItem(LINK_KEY, JSON.stringify(next));
    setEdit(false);
  };
  return (
    <section className="hcard hlinks tape tape-b">
      <Sticker kind="heart" size={26} className="corner-st" />
      <div className="split">
        <p className="hcard-label">내 링크</p>
        <button
          type="button"
          className="link small"
          onClick={() => (edit ? saveAll() : (setDraft(links), setEdit(true)))}
        >
          {edit ? '저장' : '고치기'}
        </button>
      </div>
      {edit ? (
        <div className="hlinks-edit">
          {draft.map((l, i) => (
            <div key={i} className="hlinks-row">
              <input
                className="hgoal-input hlinks-name"
                value={l.name}
                aria-label="이름"
                onChange={(e) => setDraft(draft.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
              />
              <input
                className="hgoal-input"
                value={l.url}
                placeholder="주소 (예: velog.io/@아이디)"
                aria-label={`${l.name} 주소`}
                onChange={(e) => setDraft(draft.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))}
              />
              <button type="button" className="hgoal-x" style={{ opacity: 1 }} aria-label={`${l.name} 빼기`} onClick={() => setDraft(draft.filter((_, j) => j !== i))}>
                ×
              </button>
            </div>
          ))}
          <button type="button" className="link small" onClick={() => setDraft([...draft, { name: '새 링크', url: '', icon: 'etc' }])}>
            + 링크 더하기
          </button>
        </div>
      ) : (
        <div className="hlinks-list">
          {links.map((l, i) =>
            l.url ? (
              <a key={i} className="hlink" href={l.url} target="_blank" rel="noopener noreferrer">
                <LinkIcon icon={l.icon} />
                <span>{l.name}</span>
              </a>
            ) : (
              <button key={i} type="button" className="hlink empty" onClick={() => (setDraft(links), setEdit(true))}>
                <LinkIcon icon={l.icon} />
                <span>{l.name}</span>
                <small>주소 넣기</small>
              </button>
            ),
          )}
        </div>
      )}
    </section>
  );
}
