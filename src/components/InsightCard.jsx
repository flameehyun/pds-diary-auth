import { useMemo } from 'react';
import { findInsights, insightProgress } from '../lib/insights.js';
import { todayKST } from '../lib/date.js';
import { Sticker } from './Doodles.jsx';

// 나의 패턴: 기록이 쌓이면 "계획한 나 vs 실제의 나"를 숫자 문장으로 보여 줍니다.
export default function InsightCard({ data }) {
  const list = useMemo(() => findInsights(data, todayKST()), [data]);
  const prog = insightProgress(data);

  return (
    <section className="hcard hinsight tape tape-a">
      <div className="split">
        <div>
          <p className="hcard-label">나의 패턴</p>
          <p className="hinsight-title serif">계획한 나 vs 실제의 나</p>
        </div>
        <span className="hinsight-badge">기록 {list.length ? `${list.length}개 발견` : '모으는 중'}</span>
      </div>
      {list.length ? (
        <ul className="hinsight-list">
          {list.map((x) => (
            <li key={x.id}>
              <span className="hinsight-st" aria-hidden="true">
                <Sticker kind={x.sticker} size={26} />
              </span>
              <div>
                <b className="serif">{x.head}</b>
                <p>{x.body}</p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="hinsight-wait">
          <p className="hmuted small">기록이 조금 더 쌓이면 내 패턴을 찾아 알려 줄게요.</p>
          {prog.map(([k, n, goal]) => (
            <div key={k} className="hinsight-prog">
              <span>{k}</span>
              <span className="hinsight-bar">
                <i style={{ width: `${Math.min(100, (n / goal) * 100)}%` }} />
              </span>
              <b>
                {Math.min(n, goal)}/{goal}
              </b>
            </div>
          ))}
        </div>
      )}
      <p className="hinsight-foot">숫자로 확인되는 것만 말해요. 표본이 적은 패턴은 보여 주지 않아요.</p>
    </section>
  );
}
