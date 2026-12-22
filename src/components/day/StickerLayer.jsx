import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as api from '../../lib/api.js';
import { STICKER_KINDS, Sticker } from '../Doodles.jsx';

// 오늘 페이지 스티커: "스티커 붙이기"를 누르면 아래 서랍에서 골라 붙이고, 끌어서 옮기고, 돌리고, 키울 수 있어요.
// 015_day_stickers.sql 전에는 이 기기(localStorage)에만 저장합니다.
const MAX = 40;
const localKey = (date) => `pds-stickers-${date}`;
const readLocal = (date) => {
  try {
    return JSON.parse(localStorage.getItem(localKey(date))) ?? [];
  } catch {
    return [];
  }
};

export default function StickerLayer({ date, entry, notify }) {
  const fromDb = Array.isArray(entry?.stickers) ? entry.stickers : null;
  const [items, setItems] = useState(() => (fromDb?.length ? fromDb : readLocal(date)));
  const [editing, setEditing] = useState(false);
  const [sel, setSel] = useState(-1);
  const layerRef = useRef(null);
  const drag = useRef(null);
  const timer = useRef(null);
  const dbOk = useRef(fromDb !== null);
  const dirty = useRef(false);
  if (fromDb !== null) dbOk.current = true;
  const dbJson = JSON.stringify(fromDb);

  // 기록을 늦게 불러오거나 다른 기기에서 바뀌면 맞춥니다(저장 대기 중일 땐 내 화면 우선).
  useEffect(() => {
    if (dirty.current || drag.current) return;
    setItems(fromDb?.length ? fromDb : readLocal(date));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, dbJson]);

  const persist = (next) => {
    window.clearTimeout(timer.current);
    dirty.current = true;
    timer.current = window.setTimeout(async () => {
      localStorage.setItem(localKey(date), JSON.stringify(next));
      if (!dbOk.current && entry && !('stickers' in entry)) return void (dirty.current = false); // 칸이 아직 없음 → 이 기기에만
      try {
        await api.upsertDayEntry({ entry_date: date, stickers: next });
        dbOk.current = true;
      } catch (e) {
        if (!/stickers/.test(e.message)) notify?.(`스티커를 저장하지 못했어요: ${e.message}`);
      } finally {
        dirty.current = false;
      }
    }, 600);
  };
  const update = (fn) =>
    setItems((cur) => {
      const next = fn(cur);
      persist(next);
      return next;
    });

  const add = (k) => {
    if (items.length >= MAX) return notify?.(`스티커는 하루 ${MAX}개까지 붙일 수 있어요.`);
    const box = layerRef.current.getBoundingClientRect();
    const y = Math.max(20, Math.min(box.height - 60, window.innerHeight / 2 - box.top));
    update((cur) => [...cur, { k, x: 40 + Math.random() * 20, y: Math.round(y), r: Math.round(Math.random() * 30 - 15), s: 52 }]);
    setSel(items.length);
  };

  const onDown = (i) => (e) => {
    if (!editing) return;
    e.preventDefault();
    e.stopPropagation();
    setSel(i);
    const box = layerRef.current.getBoundingClientRect();
    drag.current = { i, box, dx: e.clientX, dy: e.clientY, x0: items[i].x, y0: items[i].y };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onMove = (e) => {
    const d = drag.current;
    if (!d) return;
    const x = Math.max(0, Math.min(96, d.x0 + ((e.clientX - d.dx) / d.box.width) * 100));
    const y = Math.max(0, Math.min(d.box.height - 30, d.y0 + (e.clientY - d.dy)));
    setItems((cur) => cur.map((it, j) => (j === d.i ? { ...it, x, y: Math.round(y) } : it)));
  };
  const onUp = () => {
    if (!drag.current) return;
    drag.current = null;
    setItems((cur) => {
      persist(cur);
      return cur;
    });
  };
  const tweak = (patch) => update((cur) => cur.map((it, j) => (j === sel ? { ...it, ...patch(it) } : it)));

  return (
    <>
      <div
        ref={layerRef}
        className={editing ? 'stk-layer editing' : 'stk-layer'}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerDown={() => editing && setSel(-1)}
        aria-hidden={!editing}
      >
        {items.map((it, i) => (
          <span
            key={i}
            className={`stk-item${sel === i && editing ? ' on' : ''}`}
            style={{ left: `${it.x}%`, top: it.y, transform: `rotate(${it.r}deg)` }}
            onPointerDown={onDown(i)}
          >
            <Sticker kind={it.k} size={it.s} set="raw" />
          </span>
        ))}
        {editing && sel >= 0 && items[sel] && (
          <div className="stk-tools" style={{ left: `min(${items[sel].x}%, calc(100% - 210px))`, top: items[sel].y + items[sel].s + 6 }} onPointerDown={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => tweak((it) => ({ r: it.r - 15 }))} aria-label="왼쪽으로 돌리기">
              ↺
            </button>
            <button type="button" onClick={() => tweak((it) => ({ r: it.r + 15 }))} aria-label="오른쪽으로 돌리기">
              ↻
            </button>
            <button type="button" onClick={() => tweak((it) => ({ s: Math.max(28, it.s - 10) }))} aria-label="작게">
              −
            </button>
            <button type="button" onClick={() => tweak((it) => ({ s: Math.min(120, it.s + 10) }))} aria-label="크게">
              +
            </button>
            <button
              type="button"
              className="stk-del"
              onClick={() => {
                update((cur) => cur.filter((_, j) => j !== sel));
                setSel(-1);
              }}
              aria-label="떼기"
            >
              떼기
            </button>
          </div>
        )}
      </div>

      <button type="button" className={editing ? 'stk-toggle on' : 'stk-toggle'} onClick={() => (setEditing((x) => !x), setSel(-1))}>
        <Sticker kind="bow" size={20} set="raw" />
        {editing ? '다 붙였어요' : '스티커 붙이기'}
      </button>

      {editing &&
        createPortal(
        <div className="stk-drawer" role="toolbar" aria-label="스티커 서랍">
          <p>
            눌러서 붙이고, 끌어서 옮겨요. 붙인 스티커를 누르면 돌리기·크기·떼기가 나와요. ({items.length}/{MAX})
          </p>
          <div className="stk-kinds">
            {STICKER_KINDS.map((k) => (
              <button key={k} type="button" onClick={() => add(k)} aria-label={`${k} 붙이기`}>
                <Sticker kind={k} size={34} set="raw" />
              </button>
            ))}
          </div>
        </div>,
          document.body,
        )}
    </>
  );
}
