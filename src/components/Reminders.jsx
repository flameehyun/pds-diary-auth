import { useEffect, useRef, useState } from 'react';
import { addDays, todayKST } from '../lib/date.js';
import { tasksOnDay } from '../lib/dayTasks.js';

// 알림: 브라우저 알림으로 아침 할 일 · 저녁 습관 · 밤 마무리를 알려 줍니다.
// 푸시 서버가 없어서, 이 앱(탭)이 열려 있을 때만 울려요. 설정은 이 기기에만 저장돼요.
const KEY = 'pds-notify';
const SENT_KEY = 'pds-notify-sent';
const SLOTS = [
  ['morning', '아침 브리핑', '오늘 할 일·밀린 일·D-day', '09:00'],
  ['habit', '습관 체크', '아직 안 한 습관이 있으면', '20:00'],
  ['close', '하루 마무리', '오늘 한 줄을 안 썼으면', '21:30'],
];
const load = () => {
  try {
    return { on: false, ...Object.fromEntries(SLOTS.map(([k, , , t]) => [k, t])), ...JSON.parse(localStorage.getItem(KEY)) };
  } catch {
    return { on: false, ...Object.fromEntries(SLOTS.map(([k, , , t]) => [k, t])) };
  }
};
const nowHM = () =>
  new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
// 폰(설치한 앱)은 서비스 워커로, 컴퓨터는 바로 띄웁니다.
async function show(title, body, tag) {
  try {
    const reg = await navigator.serviceWorker?.getRegistration?.();
    if (reg) return reg.showNotification(title, { body, tag, icon: "/icon-192.png" });
  } catch {
    /* 서비스 워커가 없으면 아래로 */
  }
  try {
    const n = new Notification(title, { body, tag, icon: "/icon-192.png" });
    n.onclick = () => {
      window.focus();
      n.close();
    };
  } catch {
    /* 이 기기에서는 띄울 수 없음 */
  }
}
const supported = () => typeof window !== 'undefined' && 'Notification' in window;

function message(slot, data, today) {
  if (slot === 'morning') {
    const open = tasksOnDay(data, today).filter((t) => !t.is_done);
    const todayN = open.filter((t) => t.due_date >= today).length;
    const lateN = open.filter((t) => t.due_date < today).length;
    const dd = (data.ddays ?? []).filter((d) => d.target_date === today || d.target_date === addDays(today, 1));
    const parts = [`오늘 할 일 ${todayN}개`];
    if (lateN) parts.push(`밀린 일 ${lateN}개`);
    dd.forEach((d) => parts.push(`${d.title} ${d.target_date === today ? 'D-DAY' : 'D-1'}`));
    return ['좋은 아침이에요 ☀', parts.join(' · ')];
  }
  if (slot === 'habit') {
    const done = new Set((data.habitChecks ?? []).filter((c) => c.check_date === today).map((c) => c.habit_id));
    const left = (data.habits ?? []).filter((h) => !done.has(h.id));
    return left.length ? ['습관 체크할 시간', `아직: ${left.map((h) => h.title).join(', ')}`] : null;
  }
  const e = data.dayEntries.find((x) => x.entry_date === today);
  return e?.one_line?.trim() ? null : ['하루 마무리', '오늘을 한 줄로 남기고 하루를 닫아요 🌙'];
}

// App에서 한 번 부릅니다. 30초마다 시각을 보고, 시간이 지난 지 1시간 안이면 하루 한 번 보냅니다.
export function useReminders(data) {
  const dataRef = useRef(data);
  dataRef.current = data;
  useEffect(() => {
    const tick = () => {
      const st = load();
      if (!st.on || !supported() || Notification.permission !== 'granted') return;
      const today = todayKST();
      const hm = nowHM();
      let sent = {};
      try {
        sent = JSON.parse(localStorage.getItem(SENT_KEY)) ?? {};
      } catch {
        sent = {};
      }
      SLOTS.forEach(([k]) => {
        const at = st[k];
        if (!at || sent[k] === today || hm < at) return;
        const [ah, am] = at.split(':').map(Number);
        const [nh, nm] = hm.split(':').map(Number);
        if (nh * 60 + nm - (ah * 60 + am) > 60) return;
        sent[k] = today;
        localStorage.setItem(SENT_KEY, JSON.stringify(sent));
        const msg = message(k, dataRef.current, today);
        if (!msg) return;
        show(msg[0], msg[1], `pds-${k}`);
      });
    };
    tick();
    const id = window.setInterval(tick, 30000);
    return () => window.clearInterval(id);
  }, []);
}

export function NotifySettings({ data }) {
  const [st, setSt] = useState(load);
  const [perm, setPerm] = useState(supported() ? Notification.permission : 'unsupported');
  const save = (next) => {
    setSt(next);
    localStorage.setItem(KEY, JSON.stringify(next));
  };
  const turnOn = async () => {
    if (!supported()) return;
    const p = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    setPerm(p);
    if (p === 'granted') save({ ...st, on: true });
  };
  const test = () => {
    const msg = message('morning', data, todayKST());
    show('알림 미리보기', msg[1], 'pds-test');
  };

  return (
    <div className="notify">
      <p className="h4 serif">알림</p>
      {perm === 'unsupported' ? (
        <p className="hmuted small">이 브라우저는 알림을 지원하지 않아요.</p>
      ) : perm === 'denied' ? (
        <p className="hmuted small">브라우저에서 알림이 막혀 있어요. 주소창 왼쪽 자물쇠 → 알림 → 허용으로 바꾼 뒤 다시 눌러 주세요.</p>
      ) : (
        <>
          <label className="notify-main">
            <input type="checkbox" checked={st.on && perm === 'granted'} onChange={(e) => (e.target.checked ? turnOn() : save({ ...st, on: false }))} />
            <span>알림 켜기</span>
          </label>
          <ul className="notify-list">
            {SLOTS.map(([k, name, hint]) => (
              <li key={k}>
                <label>
                  <input
                    type="checkbox"
                    checked={!!st[k]}
                    disabled={!st.on}
                    onChange={(e) => save({ ...st, [k]: e.target.checked ? SLOTS.find((s) => s[0] === k)[3] : '' })}
                  />
                  <b>{name}</b>
                  <i>{hint}</i>
                </label>
                <input
                  className="input notify-time"
                  type="time"
                  value={st[k] || ''}
                  disabled={!st.on || !st[k]}
                  onChange={(e) => save({ ...st, [k]: e.target.value })}
                  aria-label={`${name} 시각`}
                />
              </li>
            ))}
          </ul>
          {st.on && perm === 'granted' && (
            <button type="button" className="chip" onClick={test}>
              지금 미리 받아 보기
            </button>
          )}
        </>
      )}
      <p className="hmuted small notify-note">앱이 열려 있을 때만 울려요. 폰에서는 홈 화면에 설치한 앱으로 열어 두면 받을 수 있어요.</p>
    </div>
  );
}
