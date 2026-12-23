import { useEffect, useState } from 'react';
import * as api from '../../lib/api.js';
import { toKstDate, toKstTime, todayKST } from '../../lib/date.js';
import { CheckButton } from '../TaskBits.jsx';

// 오늘 가장 중요한 1개: 아침에 하나를 정하고 그것부터 끝냅니다. 정한 시각과 몇 번째로 끝냈는지도 보여 줍니다.
// 017_top_task.sql 전에는 이 기기(localStorage)에만 저장하고, 실행한 뒤 오늘 페이지를 열면 DB로 옮깁니다.
const NEW = '__new';
const key = (date) => `pds-top-task-${date}`;
const readLocal = (date) => {
  try {
    return JSON.parse(localStorage.getItem(key(date)));
  } catch {
    return null;
  }
};
const noColumn = (e) => /top_task_id/.test(e.message);

export default function TopTask({ date, entry, plan, plans, dayTasks, tasks, completions, act, onToggle }) {
  const isToday = date === todayKST();
  const [local, setLocal] = useState(() => readLocal(date));
  const [editing, setEditing] = useState(false);
  const [pick, setPick] = useState('');
  const [title, setTitle] = useState('');
  const [pid, setPid] = useState(plan.id);
  const [busy, setBusy] = useState(false);

  const id = entry?.top_task_id ?? local?.id ?? null;
  const task = tasks.find((t) => t.id === id) ?? null;
  const setAt = entry?.top_task_id ? entry.top_set_at : local?.at;

  const putLocal = (v) => {
    if (v) localStorage.setItem(key(date), JSON.stringify(v));
    else localStorage.removeItem(key(date));
    setLocal(v);
  };
  const save = async (taskId) => {
    try {
      await api.upsertDayEntry({ entry_date: date, top_task_id: taskId });
      putLocal(null);
    } catch (e) {
      if (!noColumn(e)) throw e;
      putLocal({ id: taskId, at: new Date().toISOString() });
    }
  };

  // DB에 칸이 생겼는데 이 기기에만 남아 있으면 한 번 옮깁니다.
  const moveId = entry && 'top_task_id' in entry && !entry.top_task_id && task ? local?.id : null;
  useEffect(() => {
    if (moveId) act(() => save(moveId));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moveId]);

  if (!task && !isToday) return null;

  const open = dayTasks.filter((t) => !t.is_done);
  const choice = pick || (open.length ? '' : NEW);

  if (!task || editing) {
    const submit = async (e) => {
      e.preventDefault();
      if (busy || !choice || (choice === NEW && !title.trim())) return;
      setBusy(true);
      const ok = await act(async () => {
        const taskId =
          choice === NEW
            ? await api.createTaskId(pid, { title, due_date: date, priority: '높음', tags: [], estimated_minutes: 60 })
            : choice;
        await save(taskId);
        return true;
      }, '오늘 가장 중요한 1개를 정했어요. 이것부터 끝내요!');
      setBusy(false);
      if (!ok) return;
      setEditing(false);
      setPick('');
      setTitle('');
    };
    return (
      <form className="top1" onSubmit={submit}>
        <p className="top1-label">오늘 가장 중요한 1개</p>
        <p className="small muted top1-hint">하나만 정하고, 그것부터 끝내요.</p>
        <div className="top1-row">
          {open.length > 0 && (
            <select className="input" aria-label="가장 중요한 할 일 고르기" value={choice} onChange={(e) => setPick(e.target.value)}>
              <option value="">할 일에서 고르기</option>
              {open.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
              <option value={NEW}>+ 새로 적기</option>
            </select>
          )}
          {choice === NEW && (
            <>
              {plans.length > 1 && (
                <select className="input top1-plan" aria-label="분야" value={pid} onChange={(e) => setPid(e.target.value)}>
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              )}
              <input
                className="input"
                aria-label="가장 중요한 할 일"
                placeholder="오늘 꼭 끝낼 일 하나"
                maxLength={200}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </>
          )}
          <button className="btn btn-primary" disabled={busy || !choice || (choice === NEW && !title.trim())}>
            정하기
          </button>
          {editing && (
            <button className="btn" type="button" onClick={() => setEditing(false)}>
              취소
            </button>
          )}
        </div>
      </form>
    );
  }

  // 그날 끝낸 일들 중 몇 번째로 끝냈는지 (지운 할 일은 뺌)
  const alive = new Set(tasks.map((t) => t.id));
  const order = completions
    .filter((c) => !c.canceled_at && alive.has(c.task_id) && toKstDate(c.completed_at) === date)
    .sort((a, b) => a.completed_at.localeCompare(b.completed_at))
    .findIndex((c) => c.task_id === task.id);
  return (
    <div className="top1">
      <p className="top1-label">{isToday ? '오늘' : '이날'} 가장 중요한 1개</p>
      <div className="top1-row">
        <CheckButton task={task} onToggle={onToggle} />
        <p className={task.is_done ? 'top1-title done' : 'top1-title'}>{task.title}</p>
        {isToday && (
          <button className="link" type="button" onClick={() => setEditing(true)}>
            {task.is_done ? '다시 정하기' : '바꾸기'}
          </button>
        )}
      </div>
      <p className="small muted top1-hint">
        {setAt && `${toKstDate(setAt) === date ? '' : `${toKstDate(setAt)} `}${toKstTime(setAt)}에 정했어요`}
        {order === 0 && ' · 가장 먼저 끝냈어요'}
        {order > 0 && ` · ${order + 1}번째로 끝냈어요`}
      </p>
    </div>
  );
}
