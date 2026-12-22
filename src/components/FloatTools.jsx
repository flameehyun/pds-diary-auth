import { useEffect, useRef, useState } from 'react';
import * as api from '../lib/api.js';
import { addDays, todayKST } from '../lib/date.js';
import { tasksOnDay } from '../lib/dayTasks.js';
import { Sticker } from './Doodles.jsx';
import { NotifySettings } from './Reminders.jsx';

// 화면 오른쪽 아래 둥근 + 버튼: 빠른 추가 · 집중 타이머 · 명상 타이머 · 알림 설정
export default function FloatTools({ plan, data, act }) {
  const [open, setOpen] = useState(false);
  const [panel, setPanel] = useState(null); // 'add' | 'focus' | 'calm'
  const pick = (p) => {
    setPanel(p);
    setOpen(false);
  };
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && (setOpen(false), setPanel(null));
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <>
      <div className={open ? 'fab-wrap open' : 'fab-wrap'}>
        {open && (
          <div className="fab-menu" role="menu">
            <button role="menuitem" type="button" onClick={() => pick('add')}>
              <Sticker kind="flower" size={22} /> 빠른 추가
            </button>
            <button role="menuitem" type="button" onClick={() => pick('focus')}>
              <Sticker kind="star" size={22} /> 집중 타이머
            </button>
            <button role="menuitem" type="button" onClick={() => pick('calm')}>
              <Sticker kind="moon" size={22} /> 명상 타이머
            </button>
            <button role="menuitem" type="button" onClick={() => pick('notify')}>
              <Sticker kind="sparkle" size={22} /> 알림 설정
            </button>
          </div>
        )}
        <button
          type="button"
          className="fab"
          aria-label={open ? '도구 닫기' : '빠른 도구 열기'}
          aria-expanded={open}
          onClick={() => setOpen((x) => !x)}
        >
          <span aria-hidden="true">+</span>
        </button>
      </div>
      {panel && (
        <div className="sheet-back" onClick={(e) => e.target === e.currentTarget && setPanel(null)}>
          <div className="sheet" role="dialog" aria-modal="true">
            <button type="button" className="sheet-x" aria-label="닫기" onClick={() => setPanel(null)}>
              ×
            </button>
            {panel === 'add' && <QuickAdd plan={plan} act={act} done={() => setPanel(null)} />}
            {panel === 'focus' && <FocusTimer plan={plan} data={data} act={act} />}
            {panel === 'calm' && <CalmTimer />}
            {panel === 'notify' && <NotifySettings data={data} />}
          </div>
        </div>
      )}
    </>
  );
}

function QuickAdd({ plan, act, done }) {
  const today = todayKST();
  const [kind, setKind] = useState('task');
  const [text, setText] = useState('');
  const [due, setDue] = useState(today);
  const KINDS = [
    ['task', '할 일'],
    ['line', '오늘 한 줄'],
    ['goal', '이번 주 목표'],
  ];
  const submit = async (e) => {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    const dow = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7;
    const ok =
      kind === 'task'
        ? await act(
            () =>
              api.createTask(plan.id, { title: t, due_date: due, priority: '보통', tags: [], estimated_minutes: 30 }),
            '할 일을 적었어요.',
          )
        : kind === 'line'
          ? await act(() => api.upsertDayEntry({ entry_date: today, one_line: t }), '오늘 한 줄을 남겼어요.')
          : await act(
              () => api.addGoal({ scope: 'week', period_start: addDays(today, -dow), title: t }),
              '이번 주 목표를 적었어요.',
            );
    if (ok !== undefined) done();
  };
  return (
    <form className="qa" onSubmit={submit}>
      <p className="sheet-title serif">
        빠르게 적기 <Sticker kind="flower" size={24} />
      </p>
      <div className="qa-kinds" role="radiogroup" aria-label="무엇을 적을까요">
        {KINDS.map(([k, label]) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={kind === k}
            className={kind === k ? 'chip on' : 'chip'}
            onClick={() => setKind(k)}
          >
            {label}
          </button>
        ))}
      </div>
      <input
        className="input"
        autoFocus
        value={text}
        maxLength={200}
        onChange={(e) => setText(e.target.value)}
        placeholder={kind === 'task' ? `${plan?.title ?? ''}에 넣을 할 일` : kind === 'line' ? '오늘을 한 문장으로' : '이번 주에 꼭 할 것'}
        aria-label="내용"
      />
      {kind === 'task' && (
        <div className="qa-due">
          {[
            [today, '오늘'],
            [addDays(today, 1), '내일'],
          ].map(([d, label]) => (
            <button key={d} type="button" className={due === d ? 'chip on' : 'chip'} onClick={() => setDue(d)}>
              {label}
            </button>
          ))}
        </div>
      )}
      <button className="btn btn-primary" type="submit" disabled={!text.trim() || (kind === 'task' && !plan)}>
        적기
      </button>
    </form>
  );
}

const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

// 끝나면 부드러운 종소리 (브라우저 소리, 파일 없음)
function chime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [523.25, 659.25, 783.99].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      const t = ctx.currentTime + i * 0.18;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 1.7);
    });
  } catch {
    /* 소리를 못 내도 괜찮음 */
  }
}

function useCountdown(total, onEnd) {
  const [left, setLeft] = useState(total);
  const [running, setRunning] = useState(false);
  const endAt = useRef(0);
  const endRef = useRef(onEnd);
  endRef.current = onEnd;
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      const l = Math.max(0, Math.round((endAt.current - Date.now()) / 1000));
      setLeft(l);
      if (l === 0) {
        setRunning(false);
        endRef.current?.();
      }
    }, 250);
    return () => clearInterval(id);
  }, [running]);
  return {
    left,
    running,
    start: () => {
      endAt.current = Date.now() + left * 1000;
      setRunning(true);
    },
    pause: () => setRunning(false),
    reset: (t = total) => {
      setRunning(false);
      setLeft(t);
    },
  };
}

function Ring({ pct, children, breathe }) {
  return (
    <div className={breathe ? 'tring breathe' : 'tring'} style={{ '--p': pct }}>
      <div className="tring-in">{children}</div>
    </div>
  );
}

function FocusTimer({ data, act }) {
  const today = todayKST();
  const tasks = tasksOnDay(data, today).filter((t) => !t.is_done);
  const [mins, setMins] = useState(25);
  const [taskId, setTaskId] = useState(tasks[0]?.id ?? '');
  const startedAt = useRef(null);
  const save = async (endIso) => {
    if (!taskId || !startedAt.current) return;
    const s = startedAt.current;
    startedAt.current = null;
    if (Date.parse(endIso) - Date.parse(s) < 60000) return; // 1분 미만은 남기지 않음
    await act(() => api.createExecution({ task_id: taskId, started_at: s, ended_at: endIso }), '집중한 시간을 실행 기록에 남겼어요.');
  };
  const cd = useCountdown(mins * 60, () => {
    chime();
    save(new Date().toISOString());
  });
  const begin = () => {
    if (!startedAt.current) startedAt.current = new Date().toISOString();
    cd.start();
  };
  const stop = () => {
    cd.reset(mins * 60);
    save(new Date().toISOString());
  };
  const pct = 100 - (cd.left / (mins * 60)) * 100;
  return (
    <div className="timer">
      <p className="sheet-title serif">
        집중 타이머 <Sticker kind="star" size={24} />
      </p>
      <Ring pct={pct}>
        <span className="tring-time serif">{fmt(cd.left)}</span>
        <span className="hmuted">{cd.running ? '집중하는 중' : startedAt.current ? '잠깐 쉬는 중' : '준비'}</span>
      </Ring>
      {!startedAt.current && (
        <>
          <div className="qa-due" role="radiogroup" aria-label="시간">
            {[15, 25, 50].map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={mins === m}
                className={mins === m ? 'chip on' : 'chip'}
                onClick={() => {
                  setMins(m);
                  cd.reset(m * 60);
                }}
              >
                {m}분
              </button>
            ))}
          </div>
          <label className="field">
            어떤 할 일에 집중할까요? (끝나면 실행 기록에 남아요)
            <select className="input" value={taskId} onChange={(e) => setTaskId(e.target.value)}>
              <option value="">기록 없이 타이머만</option>
              {tasks.map((t) => (
                <option key={t.id} value={t.id}>
                  T-{t.no} {t.title}
                </option>
              ))}
            </select>
          </label>
        </>
      )}
      <div className="timer-btns">
        {cd.running ? (
          <button className="btn" type="button" onClick={cd.pause}>
            잠깐 멈춤
          </button>
        ) : (
          <button className="btn btn-primary" type="button" onClick={begin}>
            {startedAt.current ? '이어서' : '시작'}
          </button>
        )}
        {startedAt.current && (
          <button className="btn" type="button" onClick={stop}>
            {taskId ? '끝내고 기록하기' : '끝내기'}
          </button>
        )}
      </div>
    </div>
  );
}

function CalmTimer() {
  const [mins, setMins] = useState(3);
  const [phase, setPhase] = useState('들이쉬고');
  const cd = useCountdown(mins * 60, chime);
  useEffect(() => {
    if (!cd.running) return;
    // 4초 들이쉬고 · 4초 내쉬고
    const id = setInterval(() => setPhase((p) => (p === '들이쉬고' ? '내쉬고' : '들이쉬고')), 4000);
    return () => clearInterval(id);
  }, [cd.running]);
  const pct = 100 - (cd.left / (mins * 60)) * 100;
  const done = cd.left === 0;
  return (
    <div className="timer calm">
      <p className="sheet-title serif">
        명상 타이머 <Sticker kind="moon" size={24} />
      </p>
      <Ring pct={pct} breathe={cd.running}>
        <span className="tring-phase serif">{done ? '수고했어요' : cd.running ? phase : '편하게 앉아요'}</span>
        <span className="hmuted">{fmt(cd.left)}</span>
      </Ring>
      {!cd.running && cd.left === mins * 60 && (
        <div className="qa-due" role="radiogroup" aria-label="시간">
          {[1, 3, 5, 10].map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={mins === m}
              className={mins === m ? 'chip on' : 'chip'}
              onClick={() => {
                setMins(m);
                cd.reset(m * 60);
              }}
            >
              {m}분
            </button>
          ))}
        </div>
      )}
      <p className="hmuted calm-tip">원이 커질 때 숨을 들이쉬고, 작아질 때 천천히 내쉬어요.</p>
      <div className="timer-btns">
        {cd.running ? (
          <button className="btn" type="button" onClick={cd.pause}>
            잠깐 멈춤
          </button>
        ) : done ? (
          <button className="btn btn-primary" type="button" onClick={() => cd.reset(mins * 60)}>
            다시 하기
          </button>
        ) : (
          <button className="btn btn-primary" type="button" onClick={cd.start}>
            {cd.left < mins * 60 ? '이어서' : '시작'}
          </button>
        )}
      </div>
    </div>
  );
}
