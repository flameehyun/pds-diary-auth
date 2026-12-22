import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { dayLabel } from '../lib/date.js';

// 통합 검색: 할 일 · 일기 · 목표 · 반복 · 습관 · D-day를 한 번에. Ctrl+K(맥 ⌘K)나 / 로 열어요.
const FIELDS = [
  ['one_line', '한 줄'],
  ['diary', '일기'],
  ['good', '잘한 일'],
  ['regret', '아쉬운 일'],
  ['tomorrow', '내일의 나에게'],
  ['music', '노래'],
];

function snippet(text, q) {
  const i = text.toLowerCase().indexOf(q);
  if (i < 0) return text.slice(0, 60);
  const s = Math.max(0, i - 20);
  return `${s ? '…' : ''}${text.slice(s, i + q.length + 40)}${i + q.length + 40 < text.length ? '…' : ''}`;
}

function Mark({ text, q }) {
  const i = text.toLowerCase().indexOf(q);
  if (i < 0) return text;
  return (
    <>
      {text.slice(0, i)}
      <mark>{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  );
}

export default function SearchPanel({ data, plans, onClose, goDay, goView }) {
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const inputRef = useRef(null);
  useEffect(() => inputRef.current?.focus(), []);

  const query = q.trim().toLowerCase();
  const results = useMemo(() => {
    if (!query) return [];
    const has = (s) => (s ?? '').toLowerCase().includes(query);
    const out = [];
    const planName = Object.fromEntries(plans.map((p) => [p.id, p.title]));
    data.tasks.forEach((t) => {
      if (has(t.title) || t.tags?.some(has))
        out.push({
          kind: '할 일',
          key: `t${t.id}`,
          title: t.title,
          sub: `${dayLabel(t.due_date)} · ${planName[t.plan_id] ?? ''}${t.tags?.length ? ` · #${t.tags.join(' #')}` : ''}`,
          go: () => goDay(t.due_date),
          date: t.due_date,
        });
    });
    data.dayEntries.forEach((e) => {
      const f = FIELDS.find(([k]) => has(e[k]));
      if (f)
        out.push({
          kind: '일기',
          key: `d${e.entry_date}`,
          title: snippet(e[f[0]], query),
          sub: `${dayLabel(e.entry_date)} · ${f[1]}`,
          go: () => goDay(e.entry_date),
          date: e.entry_date,
        });
    });
    (data.goals ?? []).forEach((g) => {
      if (has(g.title))
        out.push({
          kind: g.scope === 'month' ? '달 목표' : '주 목표',
          key: `g${g.id}`,
          title: g.title,
          sub: `${g.period_start.slice(0, 7).replace('-', '.')}${g.done ? ' · 달성' : ''}`,
          go: () => goView('log'),
          date: g.period_start,
        });
    });
    (data.taskRules ?? []).forEach((r) => {
      if (has(r.title))
        out.push({ kind: '반복', key: `r${r.id}`, title: r.title, sub: planName[r.plan_id] ?? '', go: () => goView('book'), date: '' });
    });
    (data.habits ?? []).forEach((h) => {
      if (has(h.title)) out.push({ kind: '습관', key: `h${h.id}`, title: h.title, sub: '홈 · 습관 트래커', go: () => goView('home'), date: '' });
    });
    (data.ddays ?? []).forEach((d) => {
      if (has(d.title))
        out.push({ kind: 'D-day', key: `y${d.id}`, title: d.title, sub: dayLabel(d.target_date), go: () => goDay(d.target_date), date: d.target_date });
    });
    return out.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 60);
  }, [query, data, plans, goDay, goView]);

  const pick = (r) => {
    r.go();
    onClose();
  };
  const onKey = (e) => {
    if (e.key === 'Escape') onClose();
    else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSel((s) => Math.min(results.length - 1, s + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSel((s) => Math.max(0, s - 1));
    } else if (e.key === 'Enter' && results[sel]) pick(results[sel]);
  };
  const counts = results.reduce((m, r) => ({ ...m, [r.kind]: (m[r.kind] ?? 0) + 1 }), {});

  return createPortal(
    <div className="deco-back srch-back" onClick={onClose}>
      <div className="srch-box" role="dialog" aria-modal="true" aria-label="검색" onClick={(e) => e.stopPropagation()}>
        <div className="srch-in">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M16.5 16.5L21 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setSel(0);
            }}
            onKeyDown={onKey}
            placeholder="할 일, 일기, 목표, 습관을 한 번에 찾기"
            aria-label="검색어"
          />
          <kbd>Esc</kbd>
        </div>
        {query && (
          <p className="srch-count">
            {results.length ? Object.entries(counts).map(([k, n]) => `${k} ${n}`).join(' · ') : '찾는 기록이 없어요.'}
          </p>
        )}
        <ul className="srch-list" role="listbox" aria-label="검색 결과">
          {results.map((r, i) => (
            <li key={r.key} role="option" aria-selected={i === sel}>
              <button type="button" className={i === sel ? 'on' : ''} onMouseEnter={() => setSel(i)} onClick={() => pick(r)}>
                <span className="srch-kind">{r.kind}</span>
                <span className="srch-main">
                  <b>
                    <Mark text={r.title} q={query} />
                  </b>
                  <i>{r.sub}</i>
                </span>
              </button>
            </li>
          ))}
        </ul>
        {!query && <p className="srch-tip">↑ ↓ 로 고르고 Enter로 열어요. 어디서든 Ctrl+K 나 / 를 누르면 열려요.</p>}
      </div>
    </div>,
    document.body,
  );
}
