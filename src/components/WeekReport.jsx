import { useMemo, useState } from 'react';
import { addDays, dowOf, fmtMinutes, shortDate, toKstDate, todayKST } from '../lib/date.js';
import { moodOf } from '../lib/moods.js';
import { MoodFace, Sticker } from './Doodles.jsx';

// 주간 리포트: 월~일 한 주를 카드 한 장으로. 이미지(PNG)로 저장할 수 있어요.
const mondayOf = (d) => addDays(d, -((new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7));

function summarize(data, start) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const inWeek = (d) => d >= days[0] && d <= days[6];
  const taskIds = new Set(data.tasks.map((t) => t.id));
  const done = new Set(
    data.completions.filter((c) => !c.canceled_at && taskIds.has(c.task_id) && inWeek(toKstDate(c.completed_at))).map((c) => c.task_id),
  ).size;
  const perDay = Object.fromEntries(days.map((d) => [d, 0]));
  data.executions.forEach((e) => {
    const d = toKstDate(e.started_at);
    if (d in perDay) perDay[d] += e.actual_minutes;
  });
  const minutes = days.reduce((s, d) => s + perDay[d], 0);
  const bestDay = days.reduce((a, d) => (perDay[d] > perDay[a] ? d : a), days[0]);
  const entries = data.dayEntries.filter((e) => inWeek(e.entry_date));
  const moods = days.map((d) => entries.find((e) => e.entry_date === d)?.mood ?? null);
  const goals = (data.goals ?? []).filter((g) => g.scope === 'week' && g.period_start === start);
  const habits = data.habits ?? [];
  const checks = (data.habitChecks ?? []).filter((c) => inWeek(c.check_date) && habits.some((h) => h.id === c.habit_id));
  const habitRate = habits.length ? Math.round((checks.length / (habits.length * 7)) * 100) : null;
  const line = [...entries].sort((a, b) => b.entry_date.localeCompare(a.entry_date)).find((e) => e.one_line?.trim());
  const wrote = entries.filter((e) => e.one_line?.trim() || e.diary?.trim()).length;
  return { days, done, minutes, perDay, bestDay, moods, goals, habitRate, line, wrote };
}

// PNG 그리기 (1080×1350, 인스타 세로 비율)
function drawPng(r, label) {
  const W = 1080;
  const H = 1350;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d');
  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#eef3ff');
  bg.addColorStop(0.55, '#fdf1f5');
  bg.addColorStop(1, '#fff8e6');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  const blob = (x, y, rad, c) => {
    const rg = g.createRadialGradient(x, y, 0, x, y, rad);
    rg.addColorStop(0, c);
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, W, H);
  };
  blob(140, 160, 360, 'rgba(201,184,255,.55)');
  blob(960, 1180, 420, 'rgba(255,183,197,.5)');
  const round = (x, y, w, h, rr, fill) => {
    g.beginPath();
    g.roundRect(x, y, w, h, rr);
    g.fillStyle = fill;
    g.fill();
  };
  const font = (s, w = 500, serif = false) =>
    `${w} ${s}px ${serif ? '"Noto Serif KR", "Nanum Myeongjo", serif' : '"Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'}`;
  g.fillStyle = '#7a7f99';
  g.font = font(30, 700);
  g.fillText('WEEKLY REPORT', 90, 140);
  g.fillStyle = '#2b2f45';
  g.font = font(70, 600, true);
  g.fillText(label, 90, 230);
  const stats = [
    ['끝낸 할 일', `${r.done}개`],
    ['공부한 시간', fmtMinutes(r.minutes)],
    ['습관 달성', r.habitRate === null ? '–' : `${r.habitRate}%`],
    ['일기 쓴 날', `${r.wrote}일`],
  ];
  stats.forEach(([k, v], i) => {
    const x = 90 + (i % 2) * 460;
    const y = 300 + Math.floor(i / 2) * 210;
    round(x, y, 440, 180, 36, 'rgba(255,255,255,.72)');
    g.fillStyle = '#7a7f99';
    g.font = font(28, 600);
    g.fillText(k, x + 36, y + 62);
    g.fillStyle = '#2b2f45';
    g.font = font(62, 600, true);
    g.fillText(v, x + 36, y + 140);
  });
  // 요일별 공부 막대 + 기분 점
  round(90, 740, 900, 300, 36, 'rgba(255,255,255,.72)');
  const max = Math.max(60, ...r.days.map((d) => r.perDay[d]));
  r.days.forEach((d, i) => {
    const x = 150 + i * 122;
    const h = Math.round((r.perDay[d] / max) * 150);
    round(x, 920 - h, 60, Math.max(h, 6), 16, r.perDay[d] ? '#a9b6ff' : '#e6e9f5');
    const m = r.moods[i];
    g.beginPath();
    g.arc(x + 30, 970, 16, 0, Math.PI * 2);
    g.fillStyle = m ? moodOf(m).glow : '#eef0f6';
    g.fill();
    g.fillStyle = '#7a7f99';
    g.font = font(26, 600);
    g.textAlign = 'center';
    g.fillText(dowOf(d), x + 30, 1020);
    g.textAlign = 'left';
  });
  // 한 줄
  if (r.line) {
    g.fillStyle = '#2b2f45';
    g.font = font(40, 500, true);
    const t = `“${r.line.one_line.trim()}”`;
    const cut = t.length > 26 ? `${t.slice(0, 25)}…”` : t;
    g.fillText(cut, 90, 1140);
    g.fillStyle = '#7a7f99';
    g.font = font(26, 500);
    g.fillText(`${shortDate(r.line.entry_date)} (${dowOf(r.line.entry_date)})의 한 줄`, 90, 1190);
  }
  g.fillStyle = '#9aa0b8';
  g.font = font(26, 600);
  g.fillText('PLAN · DO · SEE  나의 계획 일지', 90, 1280);
  return cv.toDataURL('image/png');
}

export default function WeekReport({ data }) {
  const today = todayKST();
  const [start, setStart] = useState(mondayOf(today));
  const r = useMemo(() => summarize(data, start), [data, start]);
  const end = addDays(start, 6);
  const label = `${Number(start.slice(5, 7))}.${Number(start.slice(8))} – ${Number(end.slice(5, 7))}.${Number(end.slice(8))}`;
  const save = () => {
    const a = document.createElement('a');
    a.href = drawPng(r, label);
    a.download = `주간리포트_${start}.png`;
    a.click();
  };
  const goalDone = r.goals.filter((g) => g.done).length;

  return (
    <section className="hcard hreport tape tape-e">
      <Sticker kind="sparkle" size={30} className="corner-st" />
      <div className="split">
        <div>
          <p className="hcard-label">주간 리포트</p>
          <p className="hreport-title serif">{label}</p>
        </div>
        <div className="hhabit-nav">
          <button type="button" onClick={() => setStart(addDays(start, -7))} aria-label="지난주">
            ‹
          </button>
          <button type="button" onClick={() => setStart(addDays(start, 7))} aria-label="다음 주" disabled={start >= mondayOf(today)}>
            ›
          </button>
          <button type="button" className="chip" onClick={save}>
            이미지로 저장
          </button>
        </div>
      </div>
      <div className="hreport-grid">
        <div>
          <span>끝낸 할 일</span>
          <b className="serif">{r.done}개</b>
        </div>
        <div>
          <span>공부한 시간</span>
          <b className="serif">{fmtMinutes(r.minutes)}</b>
          {r.minutes > 0 && <i>최고 {dowOf(r.bestDay)}요일</i>}
        </div>
        <div>
          <span>주 목표</span>
          <b className="serif">{r.goals.length ? `${goalDone}/${r.goals.length}` : '–'}</b>
        </div>
        <div>
          <span>습관 달성</span>
          <b className="serif">{r.habitRate === null ? '–' : `${r.habitRate}%`}</b>
        </div>
      </div>
      <div className="hreport-week">
        {r.days.map((d, i) => (
          <div key={d} className={d === today ? 'now' : ''}>
            <span className="hreport-bar" style={{ '--h': `${Math.min(100, (r.perDay[d] / Math.max(60, ...r.days.map((x) => r.perDay[x]))) * 100)}%` }} />
            {r.moods[i] ? <MoodFace id={r.moods[i]} size={22} /> : <span className="hreport-nomood" />}
            <i>{dowOf(d)}</i>
          </div>
        ))}
      </div>
      {r.line && (
        <p className="hretro-quote serif">
          “{r.line.one_line.trim()}” <span className="hmuted small">— {shortDate(r.line.entry_date)}</span>
        </p>
      )}
    </section>
  );
}
