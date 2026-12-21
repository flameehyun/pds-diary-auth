import { moodOf } from '../lib/moods.js';

// 손그림 느낌의 작은 그림들: 기분 얼굴, 날씨 아이콘, 새싹.
// 모두 SVG라서 글꼴·이모지 차이 없이 같은 모양으로 보입니다.
const INK = 'var(--ink)';
const line = { fill: 'none', stroke: INK, strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' };

export function MoodFace({ id, size = 34, dim = false }) {
  const c = id ? moodOf(id).main : 'var(--line)';
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="doodle" opacity={dim ? 0.45 : 1}>
      <circle cx="20" cy="20" r="18" fill={c} opacity="0.22" />
      <circle cx="20" cy="20" r="18" fill="none" stroke={c} strokeWidth="2" />
      {id === 'clear' && (
        <>
          <circle cx="14" cy="16" r="2.2" fill={INK} />
          <circle cx="26" cy="16" r="2.2" fill={INK} />
          <path d="M13 24q7 7 14 0" {...line} />
          <path d="M31 7l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z" fill={c} />
        </>
      )}
      {id === 'calm' && (
        <>
          <path d="M11 17q3 3 6 0M23 17q3 3 6 0" {...line} />
          <path d="M15 25q5 3 10 0" {...line} />
        </>
      )}
      {id === 'focus' && (
        <>
          <path d="M11 13l5 2M29 13l-5 2" {...line} />
          <circle cx="14" cy="18" r="2" fill={INK} />
          <circle cx="26" cy="18" r="2" fill={INK} />
          <path d="M15 26h10" {...line} />
        </>
      )}
      {id === 'tired' && (
        <>
          <path d="M11 18h6M23 18h6" {...line} />
          <path d="M14 27q2-2 4 0t4 0t4 0" {...line} />
          <path d="M29 6h4l-4 4h4" {...line} strokeWidth="1.6" />
        </>
      )}
      {!id && (
        <>
          <circle cx="14" cy="17" r="1.8" fill={INK} opacity="0.4" />
          <circle cx="26" cy="17" r="1.8" fill={INK} opacity="0.4" />
          <path d="M15 25h10" {...line} opacity="0.4" />
        </>
      )}
    </svg>
  );
}

const SUN = '#e5b45e';
const CLOUD = '#aab4bf';
const RAIN = '#7fa6c9';

export function WeatherIcon({ id, size = 30 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="doodle">
      {(id === 'sunny' || id === 'partly') && (
        <g transform={id === 'partly' ? 'translate(-5 -5) scale(.85)' : undefined}>
          <circle cx="20" cy="20" r="7.5" fill={SUN} />
          <path
            d="M20 5v4M20 31v4M5 20h4M31 20h4M9.4 9.4l2.8 2.8M27.8 27.8l2.8 2.8M9.4 30.6l2.8-2.8M27.8 12.2l2.8-2.8"
            stroke={SUN}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </g>
      )}
      {(id === 'partly' || id === 'cloudy' || id === 'rain' || id === 'snow') && (
        <path
          d={id === 'partly' ? 'M14 31h16a6 6 0 0 0 0-12 8 8 0 0 0-15-1 6.5 6.5 0 0 0-1 13z' : 'M11 27h19a6 6 0 0 0 0-12 9 9 0 0 0-17-1 6.5 6.5 0 0 0-2 13z'}
          fill={id === 'partly' ? '#fff' : '#eef1f4'}
          stroke={CLOUD}
          strokeWidth="2"
          strokeLinejoin="round"
        />
      )}
      {id === 'rain' && <path d="M15 31l-2 4M21 31l-2 4M27 31l-2 4" stroke={RAIN} strokeWidth="2.4" strokeLinecap="round" />}
      {id === 'snow' &&
        [
          [14, 33],
          [20, 35],
          [26, 33],
        ].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.8" fill={RAIN} />)}
    </svg>
  );
}

// 새싹: 연속 기록 일수만큼 잎이 자랍니다(최대 3단계).
export function Sprout({ days, size = 40 }) {
  const stage = days >= 7 ? 3 : days >= 3 ? 2 : days >= 1 ? 1 : 0;
  const g = '#86b496';
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="doodle">
      <path d="M8 34h24" stroke="#c7a27a" strokeWidth="3" strokeLinecap="round" />
      {stage > 0 && <path d="M20 34V20" stroke={g} strokeWidth="2.4" strokeLinecap="round" />}
      {stage >= 1 && <path d="M20 24q-8 0-9-7 8 0 9 7z" fill={g} />}
      {stage >= 2 && <path d="M20 21q8 0 9-7-8 0-9 7z" fill={g} />}
      {stage >= 3 && <circle cx="20" cy="13" r="4" fill="#efb0a8" />}
      {stage === 0 && <circle cx="20" cy="31" r="2" fill="#c7a27a" />}
    </svg>
  );
}
