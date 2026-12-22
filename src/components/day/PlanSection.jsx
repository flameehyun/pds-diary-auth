import { useEffect, useState } from 'react';
import * as api from '../../lib/api.js';
import { addDays, dayLabel, shortDate } from '../../lib/date.js';
import { CheckButton, TaskComment, TaskForm, taskMeta, useCompletion } from '../TaskBits.jsx';
import { PrioBadge, SectionHead } from '../ui.jsx';
import { planColor } from '../../lib/moods.js';

// Plan 구역: 지난 회고의 다짐, 분야별로 거를 수 있는 오늘 할 일, 할 일 적기
export default function PlanSection({ date, plan, plans, reviews, dayTasks, upcoming = [], act, notify, openBook }) {
  const { toggle } = useCompletion(act, notify);
  const [editing, setEditing] = useState(null);
  useEffect(() => setEditing(null), [date]);

  const pledge = reviews.find((r) => r.plan_id === plan.id && r.review_date < date);
  const shown = dayTasks;
  // 분야별로 묶어서, 분야 이름과 그 분야의 목표(성공 기준)를 위에 보여 줍니다.
  const groups = [];
  for (const t of shown) {
    let g = groups.find((x) => x.id === t.plan_id);
    if (!g) groups.push((g = { id: t.plan_id, plan: plans.find((p) => p.id === t.plan_id), tasks: [] }));
    g.tasks.push(t);
  }

  return (
    <section className="sec dp-plan">
      <SectionHead mark="Plan" title="오늘 할 일" />
      {pledge && (
        <p className="pledge">
          지난 회고의 다짐 · {pledge.improvement}{' '}
          <span className="muted small">
            (R-{pledge.no}, {dayLabel(pledge.review_date)})
          </span>
        </p>
      )}

      {groups.map((g) => {
        const col = planColor(plans, g.id);
        const done = g.tasks.filter((t) => t.is_done).length;
        return (
          <div key={g.id} className="dp-group" style={{ '--pc': col.c, '--pbg': col.bg }}>
            <div className="dp-group-head">
              <span className="dp-group-name">{g.plan?.title ?? '분야'}</span>
              <span className="dp-group-count">
                {done}/{g.tasks.length}
              </span>
              {g.plan?.success_criteria && <p className="dp-group-goal">목표 · {g.plan.success_criteria}</p>}
            </div>
      {g.tasks.map((t) =>
        editing === t.id ? (
          <TaskForm key={t.id} planId={plan.id} plans={plans} initial={t} act={act} onDone={() => setEditing(null)} />
        ) : (
          <TaskRow
            key={t.id}
            t={t}
            date={date}
            plans={plans}
            act={act}
            onToggle={toggle}
            onEdit={() => setEditing(t.id)}
          />
        ),
      )}
          </div>
        );
      })}
      {shown.length === 0 && (
        <p className="muted">
          이날 마감인 할 일이 없어요. 할 일은 계획 노트에서 세워요.
        </p>
      )}
      {upcoming.length > 0 && (
        <div className="dp-up">
          <p className="dp-up-k">다가오는 할 일 · 7일 안</p>
          <ul>
            {upcoming.map((t) => {
              const col = planColor(plans, t.plan_id);
              return (
                <li key={t.id}>
                  <span className="dp-up-d">{dayLabel(t.due_date)}</span>
                  <span className="dp-up-p" style={{ color: col.c, background: col.bg }}>
                    {plans.find((p) => p.id === t.plan_id)?.title}
                  </span>
                  <span className="dp-up-t">{t.title}</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {openBook && (
        <button className="link" type="button" onClick={() => openBook('plan')}>
          계획 노트에서 할 일 세우기 →
        </button>
      )}
      <p className="small muted">
        ✓ 끝냄 · △ 일부만 함 (완료로 세지 않아요) · 미루면 마감일이 다음 날로 바뀌고 원래 날짜가 기록돼요
      </p>

      <details>
        <summary>+ 할 일 적기</summary>
        <TaskForm key={date + plan.id} planId={plan.id} plans={plans} defaultDue={date} act={act} />
      </details>
    </section>
  );
}

// 할 일 한 줄: 체크, 제목·정보·코멘트, 세모(일부만 함)·미루기·고치기
function TaskRow({ t, date, plans, act, onToggle, onEdit }) {
  const tomorrow = addDays(date, 1);
  const partialOn = t.partial && !t.is_done;
  return (
    <div className="task-row dashed">
      <CheckButton task={t} onToggle={onToggle} />
      <div className="grow">
        <p className={t.is_done ? 'task-title done' : 'task-title'}>
          <PrioBadge value={t.priority} />
          {t.title}
        </p>
        <p className="small muted">
          {taskMeta(t)}
          {t.due_date < date && !t.is_done && (
            <strong className="warn"> · 밀린 일 (마감 {shortDate(t.due_date)})</strong>
          )}
        </p>
        <TaskComment key={t.id + (t.comment ?? '')} task={t} act={act} />
      </div>
      <div className="row-actions">
        <button
          className={partialOn ? 'tri on' : 'tri'}
          aria-pressed={partialOn}
          aria-label="일부만 함 (세모)"
          disabled={t.is_done}
          onClick={() => act(() => api.setPartial(t.id, !t.partial))}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 4L21 20H3z" />
          </svg>
        </button>
        <button
          className="btn"
          disabled={t.is_done}
          onClick={() => act(() => api.postponeTask(t.id, tomorrow), `"${t.title}" 할 일을 ${shortDate(tomorrow)}로 미뤘어요.`)}
        >
          내일로 미루기
        </button>
        <button className="link" onClick={onEdit}>
          고치기
        </button>
      </div>
    </div>
  );
}
