import { useMemo, useState } from 'react';
import * as api from '../lib/api.js';
import { addDays, dayLabel, todayKST, toKstDate, toKstTime } from '../lib/date.js';

// 5일 관찰: 1일차 전에 질문·지표·단위·계산 규칙을 한 번 정하고,
// 날짜별 값과 합계·평균, 규칙을 바꾼 시점을 한 화면에 보여 줍니다.
// 아래 규칙은 화면·설명서·손계산이 모두 같은 식을 쓰도록 여기 한 곳에만 둡니다.
export const METRICS = {
  exec_minutes: {
    name: '하루 실제 실행 시간',
    unit: '분',
    calc: '그날(서울 시간, 시작 시각 기준) 실행 기록의 실제 분을 모두 더한 값',
    dup: '시작·종료 시각과 할 일이 모두 같은 실행 기록이 2건 이상이면 1건만 셉니다.',
    outlier: '실행 기록 한 건이 720분(12시간)을 넘으면 이상값으로 보고 합계에서 뺍니다(화면에 표시).',
    limit: 720,
  },
  done_tasks: {
    name: '하루 끝낸 할 일 수',
    unit: '개',
    calc: '그날(서울 시간, 완료 시각 기준) 완료 처리한 할 일 수(완료 취소한 것과 지운 할 일은 뺌)',
    dup: '같은 할 일이 같은 날 여러 번 완료로 남아 있으면 1개로 셉니다.',
    outlier: '하루 30개를 넘으면 이상값으로 보고 그날 값을 합계에서 뺍니다(화면에 표시).',
    limit: 30,
  },
};
export const COMMON_RULES = {
  missing: '그날 기록이 하나도 없으면 0으로 채우지 않고 "기록 없음"으로 두며, 일차·합계·평균에 넣지 않습니다.',
  rounding: '평균 = 합계 ÷ 일수. 소수점 둘째 자리에서 반올림해 첫째 자리까지 적습니다.',
  week: '한 주는 월요일에 시작합니다.',
  day: '날짜는 Asia/Seoul 기준 달력 날짜입니다.',
};
const OBS_DAYS = 5;
const round1 = (x) => Math.round(x * 10) / 10;
const mondayOf = (d) => {
  const dow = (new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7; // 월=0
  return addDays(d, -dow);
};

// 날짜별 값 계산 (결측·중복·이상값 규칙 적용)
export function dailyValues(metric, data) {
  const m = METRICS[metric];
  const byDate = new Map();
  const get = (d) => {
    if (!byDate.has(d)) byDate.set(d, { value: 0, n: 0, dup: 0, outlier: 0, parts: [], first: Infinity });
    return byDate.get(d);
  };
  if (metric === 'exec_minutes') {
    const seen = new Set();
    data.executions
      .slice()
      .sort((a, b) => a.started_at.localeCompare(b.started_at))
      .forEach((e) => {
        const g = get(toKstDate(e.started_at));
        const key = `${e.task_id}|${e.started_at}|${e.ended_at}`;
        if (seen.has(key)) return void g.dup++;
        seen.add(key);
        if (e.actual_minutes > m.limit) return void g.outlier++;
        g.value += e.actual_minutes;
        g.n++;
        g.first = Math.min(g.first, Date.parse(e.started_at));
        g.parts.push(e.actual_minutes);
      });
  } else {
    const seen = new Set();
    const taskById = new Map((data.tasks ?? []).map((t) => [t.id, t]));
    data.completions
      .filter((c) => !c.canceled_at && taskById.has(c.task_id))
      .forEach((c) => {
        const d = toKstDate(c.completed_at);
        const g = get(d);
        const key = `${d}|${c.task_id}`;
        if (seen.has(key)) return void g.dup++;
        seen.add(key);
        g.value += 1;
        g.n++;
        g.first = Math.min(g.first, Date.parse(c.completed_at));
        g.parts.push(1);
        const t = taskById.get(c.task_id);
        (g.names ??= []).push(`T-${t.no} ${t.title}`);
      });
    byDate.forEach((g) => {
      if (g.value > m.limit) {
        g.outlier = g.value;
        g.value = 0;
        g.n = 0;
        g.parts = [];
        g.names = [];
      }
    });
  }
  return byDate;
}

export default function Observe({ data, obs, changes, act }) {
  const today = todayKST();
  const [redo, setRedo] = useState(false);
  // 못 불러왔거나 이미 규칙을 바꾼 뒤라면 시작 화면을 띄우지 않습니다(기존 관찰을 덮어쓰지 않게).
  if (!obs && (obs === undefined || changes.length)) {
    return (
      <section className="card obs">
        <h2 className="h3">관찰 기록을 불러오지 못했어요</h2>
        <p className="small muted">기록은 그대로 있어요. 잠시 뒤 새로고침해 주세요.</p>
      </section>
    );
  }
  if (!obs || (redo && !changes.length)) return <ObserveSetup act={act} initial={obs} onDone={() => setRedo(false)} />;
  const m = METRICS[obs.metric];
  return (
    <>
      {!changes.length && (
        <p className="small muted obs-redo">
          아직 계획 규칙을 바꾸기 전이라 설정을 다시 할 수 있어요.{' '}
          <button className="link small" type="button" onClick={() => setRedo(true)}>
            설정 다시 하기
          </button>
        </p>
      )}
      <ObserveBoard data={data} obs={obs} m={m} changes={changes} act={act} today={today} />
    </>
  );
}

function RuleList({ m }) {
  return (
    <dl className="obs-rules">
      <dt>계산 규칙</dt>
      <dd>{m.calc}</dd>
      <dt>결측값</dt>
      <dd>{COMMON_RULES.missing}</dd>
      <dt>중복값</dt>
      <dd>{m.dup}</dd>
      <dt>이상값</dt>
      <dd>{m.outlier}</dd>
      <dt>반올림</dt>
      <dd>{COMMON_RULES.rounding}</dd>
      <dt>주 시작</dt>
      <dd>
        {COMMON_RULES.week} {COMMON_RULES.day}
      </dd>
    </dl>
  );
}

function ObserveSetup({ act, initial, onDone }) {
  const [f, setF] = useState({
    question: '하루에 계획한 할 일을 실제로 몇 개나 끝내는가?',
    metric: 'done_tasks',
    rule_before: '하루 할 일 개수에 제한 없이 계획한다.',
    start_date: todayKST(),
  });
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const m = METRICS[f.metric];
  return (
    <section className="card obs">
      <h2 className="h3">5일 관찰 시작하기</h2>
      <p className="small muted">
        1일차 전에 한 번만 정해요. 저장한 뒤에는 질문·지표·단위·계산 규칙을 바꿀 수 없어요(전후 비교가 같은 식이어야
        해서요). 계획 규칙은 2일차 뒤·3일차 전에 한 번 바꿔요.
      </p>
      <form
        className="obs-form"
        onSubmit={(e) => {
          e.preventDefault();
          act(() => api.saveObservation(f), initial ? '관찰 설정을 다시 저장했어요.' : '관찰을 시작했어요.').then(onDone);
        }}
      >
        <label className="field">
          답하려는 질문 한 문장
          <input className="input" required maxLength={300} value={f.question} onChange={set('question')} />
        </label>
        <label className="field">
          볼 지표 (단위)
          <select className="input" value={f.metric} onChange={set('metric')}>
            {Object.entries(METRICS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.name} ({v.unit})
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          지금(변경 전) 계획 규칙
          <input className="input" required maxLength={300} value={f.rule_before} onChange={set('rule_before')} />
        </label>
        <label className="field narrow">
          시작 날짜
          <input className="input" type="date" required value={f.start_date} onChange={set('start_date')} />
        </label>
        <RuleList m={m} />
        <div className="row-form">
          <button className="btn btn-primary">{initial ? '이대로 다시 시작' : '이대로 관찰 시작'}</button>
          {initial && (
            <button className="btn" type="button" onClick={onDone}>
              취소
            </button>
          )}
        </div>
      </form>
    </section>
  );
}

function ObserveBoard({ data, obs, m, changes, act, today }) {
  const values = useMemo(() => dailyValues(obs.metric, data), [obs.metric, data]);

  // 시작일부터 오늘까지 모든 날짜를 한 줄씩. 기록 있는 날만 1~5일차 번호를 붙입니다.
  const rows = useMemo(() => {
    const out = [];
    let n = 0;
    for (let d = obs.start_date; d <= today && out.length < 60; d = addDays(d, 1)) {
      const g = values.get(d);
      const has = g && g.n > 0;
      if (has) n++;
      out.push({ date: d, g, day: has && n <= OBS_DAYS ? n : null, extra: has && n > OBS_DAYS });
    }
    return out;
  }, [values, obs.start_date, today]);

  const change = changes[0] ?? null;
  // 규칙 변경 뒤 = 그날 첫 기록 시각이 변경 시각보다 늦은 날 (날짜가 아니라 시각으로 나눔)
  const changeAt = change ? Date.parse(change.changed_at) : null;
  const isAfter = (r) => changeAt !== null && r.g && r.g.first > changeAt;
  const counted = rows.filter((r) => r.day);
  const before = counted.filter((r) => !isAfter(r));
  const after = counted.filter(isAfter);
  const changeIdx = change
    ? (() => {
        const i = rows.findIndex((r) => r.date > toKstDate(change.changed_at) || isAfter(r));
        return i < 0 ? rows.length : i;
      })()
    : -1;
  const sum = (rs) => rs.reduce((a, r) => a + r.g.value, 0);
  const avg = (rs) => (rs.length ? round1(sum(rs) / rs.length) : null);
  const total = sum(counted);
  const daysBeforeChange = before.length;

  return (
    <section className="card obs">
      <div className="split">
        <div>
          <p className="eyebrow">5일 관찰 · {dayLabel(obs.start_date)} 시작</p>
          <h2 className="h3">{obs.question}</h2>
          <p className="small muted">
            지표: <b>{m.name}</b> · 단위: <b>{m.unit}</b> · 정한 시각 {toKstDate(obs.created_at)}{' '}
            {toKstTime(obs.created_at)}
          </p>
        </div>
        <div className="obs-stat">
          <span>
            {counted.length}/{OBS_DAYS}일차
          </span>
        </div>
      </div>

      <table className="obs-table">
        <thead>
          <tr>
            <th>날짜</th>
            <th>일차</th>
            <th>값({m.unit})</th>
            <th>더한 기록</th>
            <th>비고</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <RowWithChange key={r.date} r={r} m={m} change={i === changeIdx ? change : null} />
          ))}
          {change && changeIdx === rows.length && <ChangeRow change={change} />}
        </tbody>
        <tfoot>
          <tr>
            <th colSpan={2}>합계 ({counted.length}일)</th>
            <td>
              <b>{total}</b>
            </td>
            <td className="small muted" colSpan={2}>
              {counted.map((r) => r.g.value).join(' + ') || '-'} = {total}
            </td>
          </tr>
          <tr>
            <th colSpan={2}>평균</th>
            <td>
              <b>{avg(counted) ?? '-'}</b>
            </td>
            <td className="small muted" colSpan={2}>
              {counted.length ? `${total} ÷ ${counted.length} = ${avg(counted)}` : '기록 없음'}
            </td>
          </tr>
          {change && (
            <tr>
              <th colSpan={2}>변경 전 → 후 평균</th>
              <td>
                <b>
                  {avg(before) ?? '-'} → {avg(after) ?? '-'}
                </b>
              </td>
              <td className="small muted" colSpan={2}>
                전 {before.length}일 {sum(before)}
                {m.unit} · 후 {after.length}일 {sum(after)}
                {m.unit} (같은 지표·단위·계산 규칙)
              </td>
            </tr>
          )}
        </tfoot>
      </table>

      <RuleList m={m} />

      {change ? (
        <p className="small">
          계획 규칙은 한 번 바꿨어요. 더 바꾸면 전후 비교가 흐려져서 이 화면에서는 한 번만 받아요.
        </p>
      ) : (
        <RuleChangeForm obs={obs} act={act} daysBeforeChange={daysBeforeChange} />
      )}
    </section>
  );
}

const reasonLines = (text) => {
  const lines = text.trim().split(/(?<=[다요][.!?])\s+|\n+/);
  return lines.length > 2 ? [...lines.slice(0, -2), lines.slice(-2).join(' ')] : lines;
};

function ChangeRow({ change }) {
  return (
    <tr className="obs-change">
      <td colSpan={5}>
        <p className="obs-ch-head">
          ▼ 여기서 계획 규칙 변경
          <span>
            {toKstDate(change.changed_at)} {toKstTime(change.changed_at)}
          </span>
        </p>
        <dl className="obs-ch">
          <dt>바꾸기 전</dt>
          <dd>{change.rule_before}</dd>
          <dt>바꾼 뒤</dt>
          <dd className="on">{change.rule_after}</dd>
          <dt>이유</dt>
          <dd>
            {/* 한 문장씩 줄을 바꾸되 마지막 문장은 앞줄에 붙입니다(저장된 글은 그대로). */}
            {reasonLines(change.reason).map((x, i) => (
              <span key={i}>{x}</span>
            ))}
          </dd>
        </dl>
      </td>
    </tr>
  );
}

function RowWithChange({ r, m, change }) {
  const g = r.g;
  const notes = [];
  if (g?.dup) notes.push(`중복 ${g.dup}건 뺌`);
  if (g?.outlier) notes.push(`이상값 ${g.outlier}${m === METRICS.done_tasks ? '개' : '건'} 뺌`);
  if (r.extra) notes.push('5일 뒤 기록(합계 제외)');
  const isMon = (new Date(`${r.date}T00:00:00Z`).getUTCDay() + 6) % 7 === 0;
  return (
    <>
      {change && <ChangeRow change={change} />}
      <tr className={r.day ? 'on' : 'off'}>
        <td>
          {dayLabel(r.date)}
          {isMon && <span className="obs-week"> · {mondayOf(r.date).slice(5).replace('-', '/')} 주</span>}
        </td>
        <td>{r.day ? `${r.day}일차` : ''}</td>
        <td>{g && g.n > 0 ? g.value : <span className="muted">기록 없음</span>}</td>
        <td className="small muted">
          {g?.names?.length ? g.names.join(' · ') : g?.parts.length ? g.parts.join(' + ') : ''}
        </td>
        <td className="small muted">{notes.join(' · ')}</td>
      </tr>
    </>
  );
}

function RuleChangeForm({ obs, act, daysBeforeChange }) {
  const [f, setF] = useState({
    rule_before: obs.rule_before,
    rule_after: '아침에 가장 중요한 할 일 1개를 정하고, 그것부터 끝낸 뒤 나머지를 한다.',
    reason: '1~2일차에 중요한 일이 뒤로 밀렸다. 중요한 1개를 먼저 끝내면 하루에 끝낸 할 일 수가 달라지는지 보려고 바꾼다.',
  });
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const ready = daysBeforeChange === 2;
  return (
    <form
      className="obs-form account-block"
      onSubmit={(e) => {
        e.preventDefault();
        act(() => api.addRuleChange(f), '계획 규칙 변경을 기록했어요.');
      }}
    >
      <h3 className="h4">계획 규칙 한 번 바꾸기</h3>
      <p className={ready ? 'small' : 'small warn'}>
        {ready
          ? '지금은 2일차 기록 뒤예요. 3일차 기록을 남기기 전에 바꾸세요.'
          : `지금까지 ${daysBeforeChange}일차까지 기록했어요. 규칙은 2일차 뒤·3일차 전에 바꿔야 해요.`}
      </p>
      <label className="field">
        바꾸기 전 규칙
        <input className="input" required maxLength={300} value={f.rule_before} onChange={set('rule_before')} />
      </label>
      <label className="field">
        바꾼 뒤 규칙
        <input className="input" required maxLength={300} value={f.rule_after} onChange={set('rule_after')} />
      </label>
      <label className="field">
        바꾸는 이유
        <input className="input" required maxLength={500} value={f.reason} onChange={set('reason')} />
      </label>
      <div>
        <button className="btn btn-primary">규칙 변경 기록하기 (시각 자동 기록)</button>
      </div>
    </form>
  );
}
