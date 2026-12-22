import { useMemo } from 'react';
import { addDays, toKstDate, todayKST } from '../lib/date.js';
import StudyBoard from './StudyBoard.jsx';
import TimeTable from './TimeTable.jsx';
import { prioRank } from './ui.jsx';
import Calendar from './day/Calendar.jsx';
import DayHeader from './day/DayHeader.jsx';
import DoSection from './day/DoSection.jsx';
import NoteSection from './day/NoteSection.jsx';
import PlanSection from './day/PlanSection.jsx';
import SeeSection from './day/SeeSection.jsx';
import DiarySection from './day/DiarySection.jsx';
import StickerLayer from './day/StickerLayer.jsx';

// 하루 한 장. 같은 날 데이터를 두 화면에 나눠 보여 줍니다.
//  mode 'diary' (오늘 페이지): 날짜·D-day·기분 → 오늘 할 일 → 일기. 다이어리 한 장처럼.
//  mode 'log'   (공부 기록):  공부 요약 → 달력 | 타임테이블 → 실행 기록 → 메모 → 회고
// 이 파일은 그날 데이터를 골라서 각 구역에 나눠 주는 일만 합니다.
export default function DayPage({ mode = 'diary', photos = {}, refreshPhotos, plan, plans, data, date, setDate, entryByDate, act, notify, openBook }) {
  const entry = entryByDate[date];
  const taskById = useMemo(() => Object.fromEntries(data.tasks.map((t) => [t.id, t])), [data.tasks]);

  // 달력에 점을 찍을 날: 무엇이든 기록이 있는 날
  const recorded = useMemo(() => {
    const s = new Set();
    data.executions.forEach((e) => s.add(toKstDate(e.started_at)));
    data.reviews.forEach((r) => s.add(r.review_date));
    data.keywords.forEach((k) => s.add(k.entry_date));
    data.dayEntries.forEach((d) => d.diary?.trim() && s.add(d.entry_date));
    return s;
  }, [data]);

  const isToday = date === todayKST();
  const dayTasks = data.tasks
    .filter((t) => t.due_date === date || (isToday && t.is_late))
    // 안 끝낸 일 먼저 → 우선순위(긴급→낮음) → 마감일 → 번호
    .sort(
      (a, b) =>
        Number(a.is_done) - Number(b.is_done) ||
        prioRank(a.priority) - prioRank(b.priority) ||
        a.due_date.localeCompare(b.due_date) ||
        a.no - b.no,
    );
  // 다가오는 할 일: 이날 다음 7일 안에 마감인, 안 끝낸 일
  const weekEnd = addDays(date, 7);
  const upcoming = data.tasks
    .filter((t) => !t.is_done && t.due_date > date && t.due_date <= weekEnd)
    .sort((a, b) => a.due_date.localeCompare(b.due_date) || prioRank(a.priority) - prioRank(b.priority));
  const dayExecs = data.executions
    .filter((e) => toKstDate(e.started_at) === date && taskById[e.task_id])
    .sort((a, b) => a.started_at.localeCompare(b.started_at));
  const openTasks = data.tasks.filter((t) => !t.is_done);

  const stats = {
    minutes: dayExecs.reduce((s, e) => s + e.actual_minutes, 0),
    blocks: dayExecs.filter((e) => e.blocker).length,
    done: data.completions.filter(
      (c) => !c.canceled_at && toKstDate(c.completed_at) === date && data.tasks.some((t) => t.id === c.task_id),
    ).length,
  };
  const review = data.reviews.find((r) => r.plan_id === plan.id && r.review_date === date);

  if (mode === 'diary') {
    return (
      <article className="diary-page">
        <StickerLayer key={date} date={date} entry={entry} notify={notify} />
        <DayHeader date={date} setDate={setDate} entry={entry} act={act}>
          <StudyBoard compact plan={plan} plans={plans} date={date} dayExecs={dayExecs} dayTasks={dayTasks} ddays={data.ddays} act={act} />
        </DayHeader>
        <PlanSection
          date={date}
          plan={plan}
          plans={plans}
          reviews={data.reviews}
          dayTasks={dayTasks}
          upcoming={upcoming}
          act={act}
          notify={notify}
          openBook={openBook}
        />
        <DiarySection
          key={date}
          date={date}
          entry={entry}
          photo={photos[date]}
          onPhoto={refreshPhotos}
          notify={notify}
          onSaved={() => act(async () => {})}
        />
      </article>
    );
  }

  return (
    <div className="stack">
      <StudyBoard plan={plan} plans={plans} date={date} dayExecs={dayExecs} dayTasks={dayTasks} ddays={data.ddays} act={act} />
      <div className="day-top">
        <Calendar
          date={date}
          setDate={setDate}
          recorded={recorded}
          entryByDate={entryByDate}
          goals={data.goals}
          act={act}
        />
        <section className="card tt-card" aria-label="타임테이블">
          <TimeTable
            date={date}
            plan={plan}
            plans={plans}
            openTasks={openTasks}
            dayExecs={dayExecs}
            taskById={taskById}
            blocks={data.timeBlocks}
            act={act}
            notify={notify}
          />
        </section>
      </div>
      <article className="paper">
        <DoSection date={date} plans={plans} dayExecs={dayExecs} openTasks={openTasks} taskById={taskById} act={act} notify={notify} />
        <NoteSection date={date} keywords={data.keywords.filter((k) => k.entry_date === date)} act={act} />
        <SeeSection date={date} plan={plan} plans={plans} stats={stats} review={review} act={act} notify={notify} openBook={openBook} />
      </article>
    </div>
  );
}
