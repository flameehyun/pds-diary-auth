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
  sun: (
    <g strokeLinecap="round" strokeLinejoin="round">
      {[0, 45, 90, 135, 180, 225, 270, 315].map((r) => (
        <path key={r} d="M24 5v5" stroke="#e0a93c" strokeWidth="2.6" transform={`rotate(${r} 24 24)`} />
      ))}
      <circle cx="24" cy="24" r="10" fill="#ffe08a" stroke="#e0a93c" strokeWidth="2" />
      <circle cx="20.5" cy="23" r="1.3" fill="#a06a2a" />
      <circle cx="27.5" cy="23" r="1.3" fill="#a06a2a" />
      <path d="M21 27c1.8 1.6 4.2 1.6 6 0" fill="none" stroke="#a06a2a" strokeWidth="1.5" />
    </g>
  ),
  rainbow: (
    <g fill="none" strokeLinecap="round">
      <path d="M8 34a16 16 0 0 1 32 0" stroke="#ffb7c5" strokeWidth="4.5" />
      <path d="M13 34a11 11 0 0 1 22 0" stroke="#ffe08a" strokeWidth="4.5" />
      <path d="M18 34a6 6 0 0 1 12 0" stroke="#a8d4ff" strokeWidth="4.5" />
      <ellipse cx="9" cy="36" rx="6" ry="4" fill="#fff" stroke="#8fa9d8" strokeWidth="1.8" />
      <ellipse cx="39" cy="36" rx="6" ry="4" fill="#fff" stroke="#8fa9d8" strokeWidth="1.8" />
    </g>
  ),
  clover: (
    <g stroke="#76a96d" strokeWidth="1.8" strokeLinejoin="round">
      <path d="M25 30c3 5 7 9 12 10" fill="none" strokeLinecap="round" strokeWidth="2.2" />
      {[0, 90, 180, 270].map((r) => (
        <path
          key={r}
          d="M24 23c-2-5-9-6-9-1 0 3 3 5 9 1z"
          fill="#c7e6c1"
          transform={`rotate(${r} 24 23) translate(0 -1)`}
        />
      ))}
      <circle cx="24" cy="23" r="2" fill="#a9d6a0" />
    </g>
  ),
  cherry: (
    <g strokeLinejoin="round">
      <path d="M17 30C19 20 24 12 31 8M32 29c-1-8-1-15-1-21" fill="none" stroke="#76a96d" strokeWidth="2" strokeLinecap="round" />
      <path d="M31 8c4-2 9 0 10 4-4 2-8 1-10-4z" fill="#c7e6c1" stroke="#76a96d" strokeWidth="1.6" />
      <circle cx="16" cy="34" r="7.5" fill="#ff9aa8" stroke="#d9606f" strokeWidth="2" />
      <circle cx="32" cy="33" r="7.5" fill="#ff9aa8" stroke="#d9606f" strokeWidth="2" />
      <circle cx="13.5" cy="31.5" r="1.8" fill="#fff" opacity=".8" />
      <circle cx="29.5" cy="30.5" r="1.8" fill="#fff" opacity=".8" />
    </g>
  ),
  strawberry: (
    <g strokeLinejoin="round">
      <path d="M24 43C14 37 9 27 11.5 20.5 14 15 34 15 36.5 20.5 39 27 34 37 24 43z" fill="#ff9aa8" stroke="#d9606f" strokeWidth="2" />
      <path d="M14 18l4-6 3 4 3-6 3 6 3-4 4 6c-6 3-14 3-20 0z" fill="#c7e6c1" stroke="#76a96d" strokeWidth="1.7" />
      {[
        [18, 24],
        [24, 26],
        [30, 24],
        [20, 31],
        [28, 31],
        [24, 36],
      ].map(([x, y]) => (
        <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="1.1" ry="1.6" fill="#fff4b8" />
      ))}
    </g>
  ),
  bunny: (
    <g strokeWidth="1.8" strokeLinejoin="round">
      <ellipse cx="18" cy="13" rx="4.5" ry="10" fill="#fff" stroke="#b6a3c8" transform="rotate(-10 18 13)" />
      <ellipse cx="30" cy="13" rx="4.5" ry="10" fill="#fff" stroke="#b6a3c8" transform="rotate(10 30 13)" />
      <ellipse cx="18" cy="13" rx="2" ry="6.5" fill="#ffd0dc" transform="rotate(-10 18 13)" />
      <ellipse cx="30" cy="13" rx="2" ry="6.5" fill="#ffd0dc" transform="rotate(10 30 13)" />
      <circle cx="24" cy="30" r="12" fill="#fff" stroke="#b6a3c8" />
      <circle cx="19.5" cy="29" r="1.6" fill="#5a4f6e" />
      <circle cx="28.5" cy="29" r="1.6" fill="#5a4f6e" />
      <path d="M22.5 32.5h3l-1.5 1.6z" fill="#e07f96" />
      <ellipse cx="16.5" cy="33.5" rx="2.4" ry="1.5" fill="#ffd0dc" />
      <ellipse cx="31.5" cy="33.5" rx="2.4" ry="1.5" fill="#ffd0dc" />
    </g>
  ),
  cat: (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d="M9 37V14l8 7h14l8-7v23c0 4-6 6-15 6S9 41 9 37z" fill="#ffe1c2" stroke="#d29a6a" strokeWidth="2" />
      <circle cx="18.5" cy="29" r="1.7" fill="#5a4636" />
      <circle cx="29.5" cy="29" r="1.7" fill="#5a4636" />
      <path d="M22.5 33h3l-1.5 1.5z" fill="#e07f96" />
      <path d="M24 34.5c-1 1.6-3 1.6-4 .4M24 34.5c1 1.6 3 1.6 4 .4" fill="none" stroke="#5a4636" strokeWidth="1.3" />
      <path d="M6 30h7M6 34l7-1M42 30h-7M42 34l-7-1" stroke="#d29a6a" strokeWidth="1.3" />
    </g>
  ),
  bear: (
    <g strokeWidth="1.8" strokeLinejoin="round">
      <circle cx="13.5" cy="14.5" r="6" fill="#e8c9a8" stroke="#b68a5e" />
      <circle cx="34.5" cy="14.5" r="6" fill="#e8c9a8" stroke="#b68a5e" />
      <circle cx="13.5" cy="14.5" r="2.6" fill="#ffd8c6" />
      <circle cx="34.5" cy="14.5" r="2.6" fill="#ffd8c6" />
      <circle cx="24" cy="27" r="14" fill="#e8c9a8" stroke="#b68a5e" />
      <ellipse cx="24" cy="32" rx="6.5" ry="5" fill="#fff3e4" stroke="#b68a5e" strokeWidth="1.4" />
      <ellipse cx="24" cy="30.3" rx="2.2" ry="1.6" fill="#5a4636" />
      <circle cx="18.5" cy="25" r="1.7" fill="#5a4636" />
      <circle cx="29.5" cy="25" r="1.7" fill="#5a4636" />
    </g>
  ),
  bow: (
    <g fill="#ffb7c5" stroke="#e07f96" strokeWidth="1.9" strokeLinejoin="round">
      <path d="M22 27l-5 13 4-2 3 3 1-13zM26 27l5 13-4-2-3 3-1-13z" />
      <path d="M24 24C16 13 7 15 8 24c-1 9 8 11 16 0z" />
      <path d="M24 24c8-11 17-9 16 0 1 9-8 11-16 0z" />
      <circle cx="24" cy="24" r="4" />
    </g>
  ),
  note: (
    <g strokeLinejoin="round">
      <path d="M19 34V13l17-5v21" fill="none" stroke="#8f78d8" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M19 13l17-5v5l-17 5z" fill="#8f78d8" />
      <ellipse cx="15" cy="35" rx="5.5" ry="4.2" fill="#c9b8ff" stroke="#8f78d8" strokeWidth="2" transform="rotate(-18 15 35)" />
      <ellipse cx="32" cy="30" rx="5.5" ry="4.2" fill="#c9b8ff" stroke="#8f78d8" strokeWidth="2" transform="rotate(-18 32 30)" />
    </g>
  ),
  coffee: (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d="M17 13c-2-2 2-4 0-7M23 13c-2-2 2-4 0-7" fill="none" stroke="#c9b8ff" strokeWidth="2" />
      <path d="M32 22c6 0 6 9 0 9" fill="none" stroke="#b68a5e" strokeWidth="2.2" />
      <path d="M10 18h23v12c0 6-5 11-11.5 11S10 36 10 30z" fill="#fff" stroke="#b68a5e" strokeWidth="2" />
      <ellipse cx="21.5" cy="18" rx="11.5" ry="2.8" fill="#c8a07a" stroke="#b68a5e" strokeWidth="1.6" />
      <path d="M17 30c1.5 1.5 7.5 1.5 9 0" fill="none" stroke="#ffb7c5" strokeWidth="2" />
    </g>
  ),
  cookie: (
    <g>
      <path d="M38 17a15 15 0 1 1-8-7 4 4 0 0 0 5 4 4 4 0 0 0 3 3z" fill="#f3cf9b" stroke="#c4925a" strokeWidth="2" strokeLinejoin="round" />
      {[
        [18, 18],
        [27, 23],
        [16, 29],
        [25, 33],
        [32, 29],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="2.2" fill="#8a5a3c" />
      ))}
    </g>
  ),
  planet: (
    <g strokeLinejoin="round">
      <circle cx="24" cy="24" r="11" fill="#c9b8ff" stroke="#8f78d8" strokeWidth="2" />
      <path d="M17 20c3-2 8-2 12 1" fill="none" stroke="#fff" strokeWidth="1.6" opacity=".7" strokeLinecap="round" />
      <ellipse cx="24" cy="25" rx="20" ry="6" fill="none" stroke="#e0a93c" strokeWidth="2.4" transform="rotate(-18 24 25)" />
      <path d="M13 22a11 11 0 0 0 22 4" fill="#c9b8ff" stroke="#8f78d8" strokeWidth="2" />
      <circle cx="40" cy="10" r="1.8" fill="#ffe08a" />
    </g>
  ),
  butterfly: (
    <g strokeWidth="1.7" strokeLinejoin="round">
      <ellipse cx="15" cy="18" rx="8" ry="9" fill="#c9e4ff" stroke="#7da3d6" transform="rotate(-25 15 18)" />
      <ellipse cx="33" cy="18" rx="8" ry="9" fill="#c9e4ff" stroke="#7da3d6" transform="rotate(25 33 18)" />
      <ellipse cx="17" cy="31" rx="6" ry="7" fill="#ffd0dc" stroke="#e08ea4" transform="rotate(20 17 31)" />
      <ellipse cx="31" cy="31" rx="6" ry="7" fill="#ffd0dc" stroke="#e08ea4" transform="rotate(-20 31 31)" />
      <ellipse cx="24" cy="25" rx="2.4" ry="10" fill="#6b5a7e" />
      <path d="M23 15c-2-4-4-6-6-7M25 15c2-4 4-6 6-7" fill="none" stroke="#6b5a7e" strokeLinecap="round" />
    </g>
  ),
};

export const STICKER_KINDS = Object.keys(STICKERS);

// 스티커 테마: 고른 테마(또는 오늘 기분)에 따라 같은 자리의 스티커 모양을 바꿉니다.
const STICKER_KEY = 'pds-sticker';
export const STICKER_THEMES = [
  ['cute', '기본'],
  ['mood', '기분 따라'],
  ['spring', '봄날'],
  ['fruit', '과일'],
  ['animal', '동물 친구'],
  ['cafe', '카페'],
  ['space', '우주'],
  ['ribbon', '리본'],
  ['night', '별밤'],
  ['sky', '구름'],
  ['shine', '반짝반짝'],
  ['none', '없음'],
];
// 자리(별·하트·구름·잎·반짝이·달·꽃)마다 바꿔 낄 그림
const SETS = {
  cute: { star: 'star', heart: 'heart', cloud: 'cloud', leaf: 'clover', sparkle: 'sparkle', moon: 'moon', flower: 'flower' },
  spring: { star: 'sun', heart: 'butterfly', cloud: 'rainbow', leaf: 'clover', sparkle: 'butterfly', moon: 'sun', flower: 'flower' },
  fruit: { star: 'strawberry', heart: 'cherry', cloud: 'strawberry', leaf: 'cherry', sparkle: 'strawberry', moon: 'cherry', flower: 'strawberry' },
  animal: { star: 'bunny', heart: 'cat', cloud: 'bear', leaf: 'bunny', sparkle: 'cat', moon: 'bear', flower: 'bunny' },
  cafe: { star: 'coffee', heart: 'cookie', cloud: 'coffee', leaf: 'cookie', sparkle: 'note', moon: 'cookie', flower: 'coffee' },
  space: { star: 'planet', heart: 'star', cloud: 'planet', leaf: 'sparkle', sparkle: 'sparkle', moon: 'moon', flower: 'planet' },
  ribbon: { star: 'bow', heart: 'heart', cloud: 'bow', leaf: 'heart', sparkle: 'bow', moon: 'heart', flower: 'bow' },
  night: { star: 'star', heart: 'star', cloud: 'moon', sparkle: 'sparkle', moon: 'moon', leaf: 'sparkle', flower: 'star' },
  sky: { star: 'cloud', heart: 'rainbow', cloud: 'cloud', sparkle: 'moon', moon: 'moon', leaf: 'cloud', flower: 'rainbow' },
  shine: { star: 'sparkle', heart: 'heart', cloud: 'star', sparkle: 'sparkle', moon: 'star', leaf: 'sparkle', flower: 'heart' },
};
// 기분 → 스티커 세트 (상쾌 봄날, 차분 구름, 집중 우주, 지침 카페)
const MOOD_SET = { clear: 'spring', calm: 'sky', focus: 'space', tired: 'cafe' };
let stTheme = localStorage.getItem(STICKER_KEY) ?? 'cute';
if (['flower', 'soft'].includes(stTheme)) stTheme = 'cute'; // 없앤 테마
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
