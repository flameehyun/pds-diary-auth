// 오늘의 추천 음악: 그날 기분에 맞는 곡을 날짜마다 하나씩 고릅니다.
// 곡 정보(제목·가수)만 두고, 듣기는 유튜브 검색으로 엽니다(가사·음원은 담지 않음).
export const MUSIC = {
  clear: [
    ['좋은 날', '아이유'],
    ['우주를 줄게', '볼빨간사춘기'],
    ['한 페이지가 될 수 있게', 'DAY6'],
    ['Happy', 'Pharrell Williams'],
    ['Dynamite', 'BTS'],
    ['Walking on Sunshine', 'Katrina and the Waves'],
  ],
  calm: [
    ['밤편지', '아이유'],
    ['모든 날, 모든 순간', '폴킴'],
    ['거리에서', '성시경'],
    ["Don't Know Why", 'Norah Jones'],
    ['나의 사춘기에게', '볼빨간사춘기'],
    ['River Flows in You', 'Yiruma'],
  ],
  focus: [
    ['Experience', 'Ludovico Einaudi'],
    ['Summer', 'Joe Hisaishi'],
    ['Clair de Lune', 'Claude Debussy'],
    ['Goldberg Variations: Aria', 'J.S. Bach'],
    ['On the Nature of Daylight', 'Max Richter'],
    ['Comptine d’un autre été', 'Yann Tiersen'],
  ],
  tired: [
    ['걱정말아요 그대', '전인권'],
    ['Fix You', 'Coldplay'],
    ['이름에게', '아이유'],
    ['감사', '김동률'],
    ['Let It Be', 'The Beatles'],
    ['Lean on Me', 'Bill Withers'],
  ],
};

// 날짜 문자열로 늘 같은 순서를 만들어, 같은 날엔 같은 곡이 나옵니다.
const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

export function pickMusic(date, moodId, shift = 0) {
  const list = MUSIC[moodId] ?? MUSIC.clear;
  const [title, artist] = list[(hash(date) + shift) % list.length];
  return {
    title,
    artist,
    url: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${artist} ${title}`)}`,
  };
}
