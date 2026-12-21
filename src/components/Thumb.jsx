import { moodOf } from '../lib/moods.js';

// 기록 썸네일. 그날 사진이 있으면 사진, 없으면 기분 색 + 날씨 모양 + 날짜로 그린 그림.
// 외부 이미지 없이 SVG로만 그려서 바로 보입니다.
const WEATHER_SHAPE = {
  sunny: <circle cx="118" cy="34" r="16" fill="currentColor" opacity="0.55" />,
  partly: (
    <g fill="currentColor">
      <circle cx="124" cy="30" r="13" opacity="0.4" />
      <rect x="92" y="36" width="44" height="16" rx="8" opacity="0.6" />
    </g>
  ),
  cloudy: (
    <g fill="currentColor" opacity="0.5">
      <rect x="86" y="28" width="54" height="18" rx="9" />
      <rect x="100" y="18" width="28" height="18" rx="9" />
    </g>
  ),
  rain: (
    <g stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" opacity="0.5">
      <path d="M100 20l-5 12M114 18l-5 12M128 20l-5 12M107 36l-5 12M121 36l-5 12" />
    </g>
  ),
  snow: (
    <g fill="currentColor" opacity="0.5">
      {[
        [98, 22],
        [116, 16],
        [132, 26],
        [106, 38],
        [124, 42],
      ].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="3" />
      ))}
    </g>
  ),
};

export default function Thumb({ date, entry, photo, className = '' }) {
  const label = `${Number(date.slice(5, 7))}월 ${Number(date.slice(8, 10))}일 기록`;
  if (photo) {
    return <img className={`thumb ${className}`} src={photo} alt={label} loading="lazy" />;
  }
  const mood = moodOf(entry?.mood);
  return (
    <svg
      className={`thumb thumb-gen ${className}`}
      viewBox="0 0 160 100"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={label}
      style={{ '--th': mood.main, '--th-bg': mood.tint }}
    >
      <rect width="160" height="100" className="thumb-bg" />
      <g className="thumb-ink">{WEATHER_SHAPE[entry?.weather] ?? null}</g>
      <text x="14" y="84" className="thumb-num">
        {Number(date.slice(8, 10))}
      </text>
      <text x="16" y="24" className="thumb-mon">
        {Number(date.slice(5, 7))}월
      </text>
    </svg>
  );
}
