// 홈의 "오늘 날씨" (서울). Open-Meteo 공개 API — 열쇠가 필요 없고, 서울 좌표만 보냅니다(내 정보는 보내지 않음).
// 30분 동안은 sessionStorage에 둔 값을 다시 씁니다.
const URL_SEOUL =
  'https://api.open-meteo.com/v1/forecast?latitude=37.5665&longitude=126.978' +
  '&current=temperature_2m,apparent_temperature,weather_code' +
  '&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max' +
  '&timezone=Asia%2FSeoul&forecast_days=1';
const KEY = 'pds-weather';
const TTL = 30 * 60 * 1000;

// WMO 날씨 코드 → 앱의 날씨 id (맑음·구름 조금·흐림·비·눈)
export function weatherIdOf(code) {
  if (code === 0) return 'sunny';
  if (code <= 2) return 'partly';
  if (code === 3 || code === 45 || code === 48) return 'cloudy';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  return 'rain';
}

export async function fetchSeoulWeather() {
  try {
    const hit = JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
    if (hit && Date.now() - hit.at < TTL) return hit.w;
  } catch {
    /* 캐시가 깨졌으면 새로 받기 */
  }
  const r = await fetch(URL_SEOUL);
  if (!r.ok) throw new Error('날씨를 불러오지 못했어요.');
  const j = await r.json();
  const w = {
    id: weatherIdOf(j.current.weather_code),
    temp: Math.round(j.current.temperature_2m),
    feels: Math.round(j.current.apparent_temperature),
    max: Math.round(j.daily.temperature_2m_max[0]),
    min: Math.round(j.daily.temperature_2m_min[0]),
    rain: j.daily.precipitation_probability_max[0] ?? 0,
  };
  sessionStorage.setItem(KEY, JSON.stringify({ at: Date.now(), w }));
  return w;
}
