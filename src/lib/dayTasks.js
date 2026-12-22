import { toKstDate, todayKST } from './date.js';

// 반복 규칙이 앞으로 7일치를 미리 만들어 둔 할 일인지. (뷰에 rule_id가 없으면 태그로 판단)
const fromRule = (t) => ('rule_id' in t ? Boolean(t.rule_id) : Boolean(t.tags?.includes('반복')));

// 그날 페이지에 보여 줄 할 일.
// - 마감이 그날인 일, 그날 끝낸 일
// - 오늘이면 안 끝낸 일 모두(밀린 일, 마감이 뒤인 일). 자동으로 만든 반복 일은 자기 날짜에만 보입니다.
export function tasksOnDay(data, date) {
  const isToday = date === todayKST();
  const doneThatDay = new Set(
    data.completions.filter((c) => !c.canceled_at && toKstDate(c.completed_at) === date).map((c) => c.task_id),
  );
  return data.tasks.filter(
    (t) =>
      t.due_date === date ||
      (t.is_done ? doneThatDay.has(t.id) : isToday && (t.due_date < date || !fromRule(t))),
  );
}
