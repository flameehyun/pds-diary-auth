import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import * as api from '../lib/api.js';
import { planColor } from '../lib/moods.js';
import { Sticker } from './Doodles.jsx';

// 분야 설정: 분야 추가 · 보관 · 꺼내기 · 삭제를 한곳에서.
export default function PlanSettings({ plans, tasks, act, onAdd, onClose }) {
  const boxRef = useRef(null);
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    boxRef.current?.focus();
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const active = plans.filter((p) => !p.archived_at);
  const archived = plans.filter((p) => p.archived_at);
  const count = (id) => tasks.filter((t) => t.plan_id === id).length;

  const remove = (p) => {
    const n = count(p.id);
    if (
      !window.confirm(
        `"${p.title}" 분야를 완전히 삭제할까요?\n할 일 ${n}개와 그 실행·완료·회고 기록이 함께 지워지고, 되돌릴 수 없어요.\n(기록을 남기고 숨기기만 하려면 '보관'을 쓰세요.)`,
      )
    )
      return;
    act(async () => {
      try {
        await api.deletePlan(p.id);
      } catch (e) {
        if (/delete_plan/.test(e.message)) throw new Error('분야 삭제는 SQL 016을 실행한 뒤에 쓸 수 있어요.');
        throw e;
      }
    }, `"${p.title}" 분야를 삭제했어요.`);
  };

  const row = (p, isArchived) => {
    const col = planColor(plans, p.id);
    return (
      <li key={p.id} className={isArchived ? 'ps-row off' : 'ps-row'}>
        <span className="ps-name" style={{ background: col.bg, color: col.c }}>
          <i style={{ background: col.c }} />
          {p.title}
        </span>
        <span className="ps-n">할 일 {count(p.id)}</span>
        <span className="ps-acts">
          {isArchived ? (
            <button type="button" className="chip" onClick={() => act(() => api.setPlanArchived(p.id, false), '분야를 다시 꺼냈어요.')}>
              꺼내기
            </button>
          ) : (
            <button
              type="button"
              className="chip"
              disabled={active.length < 2}
              title={active.length < 2 ? '분야가 하나뿐이라 보관할 수 없어요' : undefined}
              onClick={() => act(() => api.setPlanArchived(p.id, true), '분야를 보관했어요. 기록은 그대로예요.')}
            >
              보관
            </button>
          )}
          <button type="button" className="chip ps-del" disabled={!isArchived && active.length < 2} onClick={() => remove(p)}>
            삭제
          </button>
        </span>
      </li>
    );
  };

  return createPortal(
    <div className="deco-back" onClick={onClose}>
      <div className="deco-box ps-box" role="dialog" aria-modal="true" aria-label="분야 설정" tabIndex={-1} ref={boxRef} onClick={(e) => e.stopPropagation()}>
        <div className="deco-head">
          <p className="deco-title serif">
            <Sticker kind="leaf" size={22} /> 분야 설정
          </p>
          <button type="button" className="deco-x" onClick={onClose} aria-label="닫기">
            ×
          </button>
        </div>

        <p className="deco-k">쓰는 분야 {active.length}</p>
        <ul className="ps-list">{active.map((p) => row(p, false))}</ul>
        <button type="button" className="ps-add" onClick={onAdd}>
          + 새 분야 추가
        </button>

        {archived.length > 0 && (
          <>
            <p className="deco-k">보관한 분야 {archived.length}</p>
            <ul className="ps-list">{archived.map((p) => row(p, true))}</ul>
          </>
        )}
        <p className="ps-hint">보관은 탭에서만 숨기고 기록은 남겨요. 삭제는 그 분야의 기록까지 지워요.</p>
      </div>
    </div>,
    document.body,
  );
}
