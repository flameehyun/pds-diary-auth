import { MoodFace, Sticker } from './Doodles.jsx';

// 로그인 화면 아래 소개: 이 일지만의 차별점을 실제 화면처럼 보여 줍니다(예시 문장은 고정 예시).
const FEATURES = [
  ['star', '나의 패턴', '쓰다 보면 "화요일엔 계획의 33%만 끝내요" 같은 내 패턴을 숫자로 찾아 줘요.'],
  ['sparkle', '5일 실험', '규칙 하나를 바꾸고 전후를 비교해요. 감이 아니라 기록으로 나에게 맞는 방법을 찾아요.'],
  ['heart', '습관 · 반복', '매일 습관은 한 칸씩 채우고, 반복 할 일은 요일마다 알아서 생겨요.'],
  ['flower', '나만의 꾸미기', '스티커 11가지 테마, 밝은·밤하늘 배색, 보고 싶은 카드만 꺼내는 홈.'],
];

export default function Landing() {
  const goTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });
  return (
    <section className="landing" aria-label="일지 소개">
      <p className="landing-eyebrow">WHY THIS DIARY</p>
      <h2 className="landing-title serif">
        기록만 하는 다이어리 말고,
        <br />
        <span>나를 알게 되는 다이어리</span>
      </h2>
      <p className="landing-sub">계획한 나와 실제의 나 사이, 그 차이를 귀엽게 보여 줘요.</p>

      <div className="landing-demo" aria-hidden="true">
        <div className="ld-card ld-insight">
          <p className="ld-k">나의 패턴</p>
          <div className="ld-row">
            <Sticker kind="star" size={26} set="cute" />
            <div>
              <b>할 일 3개 이하인 날, 92% 끝내요</b>
              <i>4개 이상 잡은 날은 48%예요</i>
            </div>
          </div>
          <div className="ld-row">
            <Sticker kind="cloud" size={26} set="cute" />
            <div>
              <b>할 일은 예상보다 1.4배 걸려요</b>
              <i>40% 넉넉히 잡아 보세요</i>
            </div>
          </div>
        </div>
        <div className="ld-card ld-habit">
          <p className="ld-k">습관 트래커</p>
          {[
            ['물 2L', '#9fd8c0', 0.8],
            ['스트레칭', '#ffb7c5', 0.55],
            ['책 10쪽', '#c9b8ff', 0.4],
          ].map(([t, c, r]) => (
            <div key={t} className="ld-hab">
              <span>{t}</span>
              <span className="ld-cells">
                {Array.from({ length: 14 }, (_, i) => (
                  <i key={i} style={{ background: (i * 7) % 10 < r * 10 ? c : undefined }} />
                ))}
              </span>
            </div>
          ))}
        </div>
        <div className="ld-card ld-mood">
          <p className="ld-k">이번 주 기분</p>
          <div className="ld-faces">
            {['clear', 'calm', 'focus', 'clear', 'tired', 'calm', 'clear'].map((m, i) => (
              <MoodFace key={i} id={m} size={28} />
            ))}
          </div>
          <Sticker kind="heart" size={30} set="animal" className="ld-st" />
        </div>
      </div>

      <ul className="landing-feats">
        {FEATURES.map(([st, t, d]) => (
          <li key={t}>
            <Sticker kind={st} size={30} set="cute" />
            <b>{t}</b>
            <p>{d}</p>
          </li>
        ))}
      </ul>

      <button type="button" className="btn btn-primary landing-cta" onClick={goTop}>
        내 일지 시작하기
      </button>
      <p className="landing-foot">내 기록은 내 계정에서만 보여요. 비밀번호는 되돌릴 수 없는 해시로만 저장되고, 언제든 내보내기·계정 삭제를 할 수 있어요.</p>
    </section>
  );
}
