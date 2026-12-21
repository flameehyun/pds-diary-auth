import { moodOf } from '../lib/moods.js';
import { MoodFace, WeatherIcon } from './Doodles.jsx';

// 기록 썸네일. 그날 사진이 있으면 사진, 없으면 기분 색 종이에 날씨 그림·기분 얼굴·날짜를 얹은 카드.
export default function Thumb({ date, entry, photo, className = '' }) {
  const label = `${Number(date.slice(5, 7))}월 ${Number(date.slice(8, 10))}일 기록`;
  if (photo) {
    return <img className={`thumb ${className}`} src={photo} alt={label} loading="lazy" />;
  }
  const mood = moodOf(entry?.mood);
  return (
    <div
      className={`thumb thumb-gen ${className}`}
      role="img"
      aria-label={label}
      style={{ '--th': mood.main, '--th-bg': mood.tint }}
    >
      <span className="thumb-mon">{Number(date.slice(5, 7))}월</span>
      <span className="thumb-num">{Number(date.slice(8, 10))}</span>
      {entry?.weather && (
        <span className="thumb-wx">
          <WeatherIcon id={entry.weather} size={44} />
        </span>
      )}
      {entry?.mood && (
        <span className="thumb-face">
          <MoodFace id={entry.mood} size={26} />
        </span>
      )}
    </div>
  );
}
