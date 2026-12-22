// 나의 패턴: 쌓인 기록에서 숫자로 확인되는 것만 문장으로 만듭니다.
// 표본이 적으면 말하지 않습니다(각 항목의 최소 개수 참고). 모든 날짜는 서울 기준.
import { toKstDate } from './date.js';
import { moodOf } from './moods.js';

const DOW = ['일', '월', '화', '수', '목', '금', '토'];
const dowOf = (d) => new Date(`${d}T00:00:00Z`).getUTCDay();
// 받침 있으면 a, 없으면 b (예: 이에요/예요, 을/를)
const josa = (word, a, b) => {
  const c = word.charCodeAt(word.length - 1);
  const has = c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 > 0 : false;
  return word + (has ? a : b);
};
const pct = (a, b) => Math.round((a / b) * 100);
const kstHour = (iso) =>
  Number(new Date(iso).toLocaleString('en-US', { timeZone: 'Asia/Seoul', hour: 'numeric', hourCycle: 'h23' }));

export function findInsights(data, today) {
  const out = [];
  const tasks = data.tasks.filter((t) => t.due_date <= today);
  const doneIds = new Set(data.completions.filter((c) => !c.canceled_at).map((c) => c.task_id));
  const isDone = (t) => t.is_done || doneIds.has(t.id);

  // 1. 요일별 완료율 (요일마다 할 일 3개 이상, 두 요일 이상일 때)
  const byDow = Array.from({ length: 7 }, () => ({ n: 0, d: 0 }));
  tasks.forEach((t) => {
    const w = byDow[dowOf(t.due_date)];
    w.n++;
    if (isDone(t)) w.d++;
  });
  const enough = byDow.map((w, i) => ({ ...w, i, r: w.n ? w.d / w.n : 0 })).filter((w) => w.n >= 3);
  if (enough.length >= 2) {
    const best = enough.reduce((a, b) => (b.r > a.r ? b : a));
    const worst = enough.reduce((a, b) => (b.r < a.r ? b : a));
    if (best.r - worst.r >= 0.2)
      out.push({
        id: 'dow',
        sticker: 'star',
        head: `${DOW[best.i]}요일엔 ${pct(best.d, best.n)}%를 끝내요`,
        body: `${DOW[worst.i]}요일은 ${pct(worst.d, worst.n)}%로 가장 낮아요. ${DOW[worst.i]}요일엔 할 일을 조금 덜 잡아 보세요.`,
        n: best.n + worst.n,
      });
  }

  // 2. 하루 계획량과 완료율 (적게 잡은 날·많이 잡은 날 각 2일 이상)
  const perDay = {};
  tasks.forEach((t) => {
    const p = (perDay[t.due_date] ??= { n: 0, d: 0 });
    p.n++;
    if (isDone(t)) p.d++;
  });
  const days = Object.values(perDay);
  if (days.length >= 4) {
    const sorted = days.map((d) => d.n).sort((a, b) => a - b);
    const cut = sorted[Math.floor(sorted.length / 2)];
    const light = days.filter((d) => d.n <= cut);
    const heavy = days.filter((d) => d.n > cut);
    if (light.length >= 2 && heavy.length >= 2) {
      const lr = pct(light.reduce((s, d) => s + d.d, 0), light.reduce((s, d) => s + d.n, 0));
      const hr = pct(heavy.reduce((s, d) => s + d.d, 0), heavy.reduce((s, d) => s + d.n, 0));
      if (Math.abs(lr - hr) >= 15)
        out.push({
          id: 'load',
          sticker: 'heart',
          head: lr > hr ? `할 일 ${cut}개 이하인 날, ${lr}% 끝내요` : `많이 잡은 날 오히려 ${hr}% 끝내요`,
          body:
            lr > hr
              ? `${cut + 1}개 이상 잡은 날은 ${hr}%예요. 나에게 맞는 하루 양은 ${cut}개쯤이에요.`
              : `적게 잡은 날은 ${lr}%예요. 할 일이 많을 때 더 달리는 편이에요.`,
          n: days.length,
        });
    }
  }

  // 3. 예상 시간 대비 실제 (실행 기록이 있는 할 일 3개 이상)
  const actual = {};
  data.executions.forEach((e) => (actual[e.task_id] = (actual[e.task_id] ?? 0) + e.actual_minutes));
  const measured = data.tasks.filter((t) => actual[t.id] > 0 && t.estimated_minutes > 0);
  if (measured.length >= 3) {
    const est = measured.reduce((s, t) => s + t.estimated_minutes, 0);
    const act = measured.reduce((s, t) => s + actual[t.id], 0);
    const ratio = act / est;
    if (ratio >= 1.15 || ratio <= 0.85)
      out.push({
        id: 'est',
        sticker: 'cloud',
        head: ratio > 1 ? `할 일은 예상보다 ${ratio.toFixed(1)}배 걸려요` : `예상보다 ${pct(est - act, est)}% 빨리 끝내요`,
        body:
          ratio > 1
            ? `예상 시간을 ${Math.round((ratio - 1) * 100)}% 넉넉히 잡으면 계획이 덜 밀려요. (할 일 ${measured.length}개 기준)`
            : `예상을 조금 줄여도 괜찮아요. 남는 시간에 하나 더 할 수 있어요. (할 일 ${measured.length}개 기준)`,
        n: measured.length,
      });
  }

  // 4. 집중이 잘 되는 시간대 (실행 기록 5개 이상)
  if (data.executions.length >= 5) {
    const slots = [
      ['아침', 5, 12],
      ['오후', 12, 18],
      ['저녁', 18, 22],
      ['밤', 22, 29],
    ];
    const mins = slots.map(() => 0);
    data.executions.forEach((e) => {
      let h = kstHour(e.started_at);
      if (h < 5) h += 24;
      const i = slots.findIndex(([, a, b]) => h >= a && h < b);
      if (i >= 0) mins[i] += e.actual_minutes;
    });
    const total = mins.reduce((a, b) => a + b, 0);
    const top = mins.indexOf(Math.max(...mins));
    if (total > 0 && mins[top] / total >= 0.4)
      out.push({
        id: 'time',
        sticker: 'sparkle',
        head: `${slots[top][0]}에 가장 오래 집중해요`,
        body: `실행 시간의 ${pct(mins[top], total)}%가 ${josa(slots[top][0], "이에요", "예요")}. 중요한 일은 이 시간에 두세요.`,
        n: data.executions.length,
      });
  }

  // 5. 기분과 공부 시간 (기분 기록이 있는 날 4일 이상, 두 기분 이상)
  const minOn = {};
  data.executions.forEach((e) => {
    const d = toKstDate(e.started_at);
    minOn[d] = (minOn[d] ?? 0) + e.actual_minutes;
  });
  const byMood = {};
  data.dayEntries
    .filter((e) => e.mood && e.entry_date <= today)
    .forEach((e) => {
      const m = (byMood[e.mood] ??= { days: 0, min: 0 });
      m.days++;
      m.min += minOn[e.entry_date] ?? 0;
    });
  const moods = Object.entries(byMood).filter(([, m]) => m.days >= 2);
  if (moods.length >= 2 && moods.reduce((s, [, m]) => s + m.days, 0) >= 4) {
    const avg = moods.map(([id, m]) => ({ id, a: Math.round(m.min / m.days) }));
    const hi = avg.reduce((a, b) => (b.a > a.a ? b : a));
    const lo = avg.reduce((a, b) => (b.a < a.a ? b : a));
    if (hi.a - lo.a >= 20)
      out.push({
        id: 'mood',
        sticker: 'moon',
        head: `'${moodOf(hi.id).name}'인 날 평균 ${hi.a}분 공부해요`,
        body: `'${moodOf(lo.id).name}'인 날은 ${lo.a}분이에요. 기분이 하루 실행을 꽤 좌우해요.`,
        n: moods.reduce((s, [, m]) => s + m.days, 0),
      });
  }

  // 6. 자주 미루는 일 (같은 할 일을 2번 이상 미룸)
  const pp = {};
  (data.postpones ?? []).forEach((p) => (pp[p.task_id] = (pp[p.task_id] ?? 0) + 1));
  const worstId = Object.keys(pp).sort((a, b) => pp[b] - pp[a])[0];
  const worstTask = worstId && pp[worstId] >= 2 ? data.tasks.find((t) => String(t.id) === worstId) : null;
  if (worstTask)
    out.push({
      id: 'postpone',
      sticker: 'leaf',
      head: `'${worstTask.title}'${/[가-힣]$/.test(worstTask.title) ? josa(worstTask.title, '을', '를').slice(worstTask.title.length) : '을(를)'} ${pp[worstId]}번 미뤘어요`,
      body: '작게 쪼개서 15분짜리 첫 단계만 오늘 해 보면 어때요?',
      n: pp[worstId],
    });

  return out;
}

// 아직 패턴을 말하기엔 기록이 적을 때 보여 줄 진행도
export function insightProgress(data) {
  return [
    ['끝낸 할 일', data.completions.filter((c) => !c.canceled_at).length, 10],
    ['실행 기록', data.executions.length, 5],
    ['기분 남긴 날', data.dayEntries.filter((e) => e.mood).length, 4],
  ];
}
