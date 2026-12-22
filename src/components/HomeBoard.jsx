import { useState } from 'react';

// 홈 배치: 보기(오늘·이번 주·이번 달·전체)마다 꺼낼 카드와 순서·크기를 따로 기억합니다(이 기기 localStorage).
const KEY = 'pds-home-v1';

export const CARDS = {
  today: '오늘',
  habits: '습관 트래커',
  report: '주간 리포트',
  insight: '나의 패턴',
  wx: '서울 날씨',
  dayclose: '하루 마무리',
  mgoal: '이번 달 목표',
  wgoal: '이번 주 목표',
  dday: 'D-day',
  study: '최근 7일 공부',
  late: '밀린 할 일',
  mood: '최근 2주 기분',
  month: '이달 기록',
  obs: '5일 관찰',
  links: '내 링크',
  retro: '이달 돌아보기',
};
// 그 시각에만 보이는 카드 안내
const WHEN = { dayclose: '밤 8시~새벽 4시에 보여요', obs: '5일 관찰을 시작하면 보여요' };

const VIEWS = [
  ['day', '오늘'],
  ['week', '이번 주'],
  ['month', '이번 달'],
  ['all', '전체'],
];
const c = (id, size = 1) => ({ id, size });
const DEFAULTS = {
  day: [c('today', 2), c('wx'), c('dayclose', 3), c('habits', 3), c('wgoal'), c('late'), c('dday')],
  week: [c('insight', 3), c('report', 3), c('wgoal'), c('study', 2), c('habits', 3), c('mood', 2), c('late'), c('dday'), c('obs')],
  month: [c('insight', 3), c('mgoal'), c('month'), c('mood'), c('habits', 3), c('retro', 3)],
  all: [
    c('today', 2), c('wx'), c('dayclose', 3), c('insight', 3), c('habits', 3), c('mgoal'), c('wgoal'), c('dday'), c('study'), c('late'),
    c('mood'), c('month'), c('obs'), c('links'), c('report', 3), c('retro', 3),
  ],
};

function load() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY));
    if (v && v.layouts) return v;
  } catch {
    /* 처음이거나 깨진 값이면 기본 배치 */
  }
  return { view: 'all', layouts: {} };
}

export default function HomeBoard({ blocks }) {
  const [st, setSt] = useState(load);
  const [editing, setEditing] = useState(false);
  const [dragId, setDragId] = useState(null);
  const view = st.view;
  const layout = (st.layouts[view] ?? DEFAULTS[view]).filter((x) => CARDS[x.id]);

  const save = (next) => {
    setSt(next);
    localStorage.setItem(KEY, JSON.stringify(next));
  };
  const setLayout = (l) => save({ ...st, layouts: { ...st.layouts, [view]: l } });
  const move = (i, d) => {
    const j = i + d;
    if (j < 0 || j >= layout.length) return;
    const l = [...layout];
    [l[i], l[j]] = [l[j], l[i]];
    setLayout(l);
  };
  const dropOn = (targetId) => {
    if (!dragId || dragId === targetId) return;
    const l = layout.filter((x) => x.id !== dragId);
    const at = l.findIndex((x) => x.id === targetId);
    l.splice(at, 0, layout.find((x) => x.id === dragId));
    setLayout(l);
  };
  const shown = new Set(layout.map((x) => x.id));
  const hidden = Object.keys(CARDS).filter((id) => !shown.has(id));

  return (
    <>
      <div className="hboard-bar">
        <div className="hviews" role="tablist" aria-label="홈 보기">
          {VIEWS.map(([id, name]) => (
            <button key={id} type="button" role="tab" aria-selected={view === id} onClick={() => save({ ...st, view: id })}>
              {name}
            </button>
          ))}
        </div>
        <button type="button" className={editing ? 'hedit on' : 'hedit'} onClick={() => setEditing((e) => !e)}>
          {editing ? '완료' : '배치 편집'}
        </button>
      </div>

      {editing && (
        <div className="htray">
          <p className="small">
            <b>{VIEWS.find(([id]) => id === view)[1]}</b> 보기에 꺼낼 카드를 고르세요. 카드를 끌어 놓거나 ← → 로 순서를 바꾸고, 크기를 골라요.
          </p>
          <div className="htray-chips">
            {hidden.length ? (
              hidden.map((id) => (
                <button key={id} type="button" className="htray-chip" onClick={() => setLayout([...layout, c(id, ['retro', 'habits', 'report', 'insight'].includes(id) ? 3 : 1)])}>
                  + {CARDS[id]}
                </button>
              ))
            ) : (
              <span className="hmuted small">모든 카드를 꺼냈어요.</span>
            )}
            <button
              type="button"
              className="link small htray-reset"
              onClick={() => {
                const { [view]: _drop, ...rest } = st.layouts;
                save({ ...st, layouts: rest });
              }}
            >
              기본 배치로
            </button>
          </div>
        </div>
      )}

      {!layout.length && !editing && (
        <p className="hboard-empty hmuted">
          이 보기에는 꺼낸 카드가 없어요. <b>배치 편집</b>에서 보고 싶은 카드를 꺼내 보세요.
        </p>
      )}

      {layout.map((x, i) => {
        const node = blocks[x.id];
        if (!node && !editing) return null;
        return (
          <div
            key={x.id}
            className={`hslot s${x.size}${editing ? ' editing' : ''}${dragId === x.id ? ' dragging' : ''}`}
            draggable={editing}
            onDragStart={() => setDragId(x.id)}
            onDragEnd={() => setDragId(null)}
            onDragOver={(e) => editing && e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              dropOn(x.id);
            }}
          >
            {node || <div className="hcard hslot-ghost">{CARDS[x.id]} · {WHEN[x.id] ?? '지금은 비어 있어요'}</div>}
            {editing && (
              <div className="hslot-tools">
                <span className="hslot-name">{CARDS[x.id]}</span>
                <button type="button" onClick={() => move(i, -1)} aria-label={`${CARDS[x.id]} 앞으로`} disabled={i === 0}>
                  ←
                </button>
                <button type="button" onClick={() => move(i, 1)} aria-label={`${CARDS[x.id]} 뒤로`} disabled={i === layout.length - 1}>
                  →
                </button>
                <span className="hslot-sizes" role="radiogroup" aria-label="크기">
                  {[
                    [1, '1칸'],
                    [2, '2칸'],
                    [3, '전체'],
                  ].map(([n, t]) => (
                    <button
                      key={n}
                      type="button"
                      role="radio"
                      aria-checked={x.size === n}
                      onClick={() => setLayout(layout.map((y) => (y.id === x.id ? { ...y, size: n } : y)))}
                    >
                      {t}
                    </button>
                  ))}
                </span>
                <button
                  type="button"
                  className="hslot-hide"
                  onClick={() => setLayout(layout.filter((y) => y.id !== x.id))}
                  aria-label={`${CARDS[x.id]} 숨기기`}
                >
                  숨기기
                </button>
              </div>
            )}
          </div>
        );
      })}
    </>
  );
}
