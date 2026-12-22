import { useSyncExternalStore } from 'react';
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

// 다이어리 꾸미기 스티커 (손그림 느낌, 장식용이라 스크린리더에서 숨김)
const STICKERS = {
  star: (
    <path
      d="M24 6l4.6 11.4 12.2.9-9.4 7.8 3 11.9L24 31.5 13.6 38l3-11.9-9.4-7.8 12.2-.9z"
      fill="#ffe08a"
      stroke="#e0a93c"
      strokeWidth="2"
      strokeLinejoin="round"
    />
  ),
  heart: (
    <path
      d="M24 39s-14-8.4-14-18.2C10 15.4 14 12 18.3 12c2.8 0 4.6 1.5 5.7 3.3C25.1 13.5 26.9 12 29.7 12 34 12 38 15.4 38 20.8 38 30.6 24 39 24 39z"
      fill="#ffb7c5"
      stroke="#e07f96"
      strokeWidth="2"
      strokeLinejoin="round"
    />
  ),
  cloud: (
    <path
      d="M14 34h21a7 7 0 0 0 .6-14A10 10 0 0 0 16.4 18 8 8 0 0 0 14 34z"
      fill="#dfeaff"
      stroke="#8fa9d8"
      strokeWidth="2"
      strokeLinejoin="round"
    />
  ),
  leaf: (
    <g strokeLinecap="round" strokeLinejoin="round" strokeWidth="2">
      <path d="M12 36C12 20 24 10 38 10c0 16-10 26-26 26z" fill="#c7e6c1" stroke="#76a96d" />
      <path d="M14 34c6-8 12-13 20-18" fill="none" stroke="#76a96d" />
    </g>
  ),
  sparkle: (
    <g fill="#c9b8ff" stroke="#8f78d8" strokeWidth="1.6" strokeLinejoin="round">
      <path d="M22 6l3 11 11 3-11 3-3 11-3-11-11-3 11-3z" />
      <path d="M37 30l1.4 4.6L43 36l-4.6 1.4L37 42l-1.4-4.6L31 36l4.6-1.4z" />
    </g>
  ),
  moon: (
    <path
      d="M30 8a15 15 0 1 0 10 25A12 12 0 0 1 30 8z"
      fill="#fff1b8"
      stroke="#d8b660"
      strokeWidth="2"
      strokeLinejoin="round"
    />
  ),
  flower: (
    <g strokeWidth="1.8" strokeLinejoin="round">
      {[0, 72, 144, 216, 288].map((r) => (
        <ellipse key={r} cx="24" cy="14" rx="6" ry="8" fill="#ffd0dc" stroke="#e08ea4" transform={`rotate(${r} 24 24)`} />
      ))}
      <circle cx="24" cy="24" r="5" fill="#ffe08a" stroke="#e0a93c" />
    </g>
  ),
};

// 스티커 테마: 고른 테마(또는 오늘 기분)에 따라 같은 자리의 스티커 모양을 바꿉니다.
const STICKER_KEY = 'pds-sticker';
export const STICKER_THEMES = [
  ['cute', '기본'],
  ['mood', '기분 따라'],
  ['shine', '반짝반짝'],
  ['night', '별밤'],
  ['sky', '구름'],
  ['soft', '하트'],
  ['none', '없음'],
];
const SETS = {
  shine: { star: 'sparkle', heart: 'heart', cloud: 'star', sparkle: 'sparkle', moon: 'star', leaf: 'sparkle', flower: 'heart' },
  night: { star: 'star', heart: 'star', cloud: 'moon', sparkle: 'sparkle', moon: 'moon', leaf: 'sparkle', flower: 'star' },
  sky: { star: 'cloud', heart: 'cloud', cloud: 'cloud', sparkle: 'moon', moon: 'moon', leaf: 'cloud', flower: 'moon' },
  soft: { star: 'heart', heart: 'heart', cloud: 'cloud', sparkle: 'heart', moon: 'cloud', leaf: 'heart', flower: 'heart' },
};
// 기분 → 스티커 세트 (상쾌 반짝, 차분 구름, 집중 별, 지침 하트)
const MOOD_SET = { clear: 'shine', calm: 'sky', focus: 'night', tired: 'soft' };
let stTheme = localStorage.getItem(STICKER_KEY) ?? 'cute';
if (stTheme === 'flower') stTheme = 'cute'; // 없앤 테마
let stMood = null;
const stSubs = new Set();
const stEmit = () => stSubs.forEach((f) => f());
document.documentElement.dataset.sticker = stTheme;
export function setStickerTheme(id) {
  stTheme = id;
  localStorage.setItem(STICKER_KEY, id);
  document.documentElement.dataset.sticker = id;
  stEmit();
}
export function setStickerMood(mood) {
  if (stMood === (mood ?? null)) return;
  stMood = mood ?? null;
  stEmit();
}
export function useStickerTheme() {
  return useSyncExternalStore(
    (f) => (stSubs.add(f), () => stSubs.delete(f)),
    () => stTheme,
  );
}
function useStickerSet() {
  return useSyncExternalStore(
    (f) => (stSubs.add(f), () => stSubs.delete(f)),
    () => (stTheme === 'mood' ? (MOOD_SET[stMood] ?? 'cute') : stTheme),
  );
}

export function Sticker({ kind: base = 'star', size = 30, className = '', style, set: forced }) {
  const live = useStickerSet();
  const set = forced ?? live;
  if (set === 'none') return null;
  const kind = SETS[set]?.[base] ?? base;
  return (
    <svg
      className={`sticker ${className}`}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      aria-hidden="true"
      focusable="false"
      style={style}
    >
      {STICKERS[kind] ?? STICKERS.star}
    </svg>
  );
}

// 손으로 그은 물결 밑줄
export function Squiggle({ width = 120, className = '' }) {
  const n = Math.max(3, Math.round(width / 16));
  let d = 'M2 6';
  for (let i = 0; i < n; i++) d += ` q ${(width - 4) / n / 2} ${i % 2 ? 6 : -6} ${(width - 4) / n} 0`;
  return (
    <svg className={`squiggle ${className}`} width={width} height="12" viewBox={`0 0 ${width} 12`} aria-hidden="true">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}
