import { CONDITIONS } from '../lib/moods.js';

// 컨디션 게이지: 5칸 배터리 + 칸 수에 따라 표정이 바뀌는 작은 얼굴.
// 저장 값은 그대로 CONDITIONS의 id(sick·tired·okay·good·great)라서 예전 기록도 그대로 보입니다.
const LEVELS = ['sick', 'tired', 'okay', 'good', 'great']; // 1칸 → 5칸
const COLORS = ['#d9907f', '#e2ad7c', '#dcc57e', '#a9c38c', '#86b496'];
const levelOf = (id) => LEVELS.indexOf(id) + 1; // 없으면 0

// 표정: 입꼬리(위·아래), 볼 빨개짐, 눈 모양
function Face({ level, size = 34 }) {
  const curve = [0, -5, -3, 0, 3, 6][level]; // 음수면 처진 입
  const color = level ? COLORS[level - 1] : 'var(--line)';
  return (
    <svg className="cg-face" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="18" fill={color} opacity="0.35" />
      <circle cx="20" cy="20" r="18" fill="none" stroke={color} strokeWidth="2" />
      {level === 1 ? (
        <>
          <path d="M11 15l5 3M11 18l5-3M24 15l5 3M24 18l5-3" stroke="var(--ink)" strokeWidth="1.8" strokeLinecap="round" />
        </>
      ) : level === 2 ? (
        <>
          <path d="M11 17h5M24 17h5" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" />
        </>
      ) : level === 5 ? (
        <>
          <path d="M11 17q2.5-4 5 0M24 17q2.5-4 5 0" fill="none" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="14" cy="16.5" r="2" fill="var(--ink)" />
          <circle cx="26" cy="16.5" r="2" fill="var(--ink)" />
        </>
      )}
      {level >= 4 && (
        <>
          <ellipse cx="10" cy="23" rx="3" ry="1.8" fill="#e58f8f" opacity="0.55" />
          <ellipse cx="30" cy="23" rx="3" ry="1.8" fill="#e58f8f" opacity="0.55" />
        </>
      )}
      <path
        d={`M14 ${26 - curve / 2} Q20 ${26 + curve} 26 ${26 - curve / 2}`}
        fill="none"
        stroke="var(--ink)"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

// value: 컨디션 id 또는 null. onPick이 없으면 읽기 전용(작게).
export default function ConditionGauge({ value, onPick, small = false }) {
  const level = levelOf(value);
  const name = CONDITIONS.find((c) => c.id === value)?.name;
  const cells = LEVELS.map((id, i) => {
    const on = i < level;
    const style = { '--cg': COLORS[Math.max(level, 1) - 1] };
    if (!onPick) return <span key={id} className={on ? 'cg-cell on' : 'cg-cell'} style={style} />;
    const c = CONDITIONS.find((x) => x.id === id);
    return (
      <button
        key={id}
        type="button"
        role="radio"
        aria-checked={value === id}
        aria-label={`컨디션 ${i + 1}칸 (${c.name})`}
        title={c.name}
        className={on ? 'cg-cell on' : 'cg-cell'}
        style={style}
        onClick={() => onPick(id)}
      />
    );
  });

  return (
    <div className={small ? 'cg small' : 'cg'}>
      <Face level={level} size={small ? 22 : 34} />
      <div
        className="cg-battery"
        role={onPick ? 'radiogroup' : 'img'}
        aria-label={onPick ? '이날 컨디션' : `컨디션 ${name ?? '기록 없음'}`}
      >
        {cells}
      </div>
      <span className="cg-name">{name ?? (onPick ? '눌러서 채워요' : '—')}</span>
    </div>
  );
}
