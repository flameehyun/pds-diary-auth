import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { STICKER_THEMES, Sticker, setStickerTheme } from './Doodles.jsx';

// 테마 설정 창: 밝기 · 배색 · 스티커를 한곳에서 고릅니다. 고르면 바로 적용돼요.
const SAMPLE = ['heart', 'cloud', 'leaf'];
const MOOD_HINT = '오늘 고른 기분에 맞춰 바뀌어요';

export default function DecoPanel({ theme, setThemeTo, swatches, current, pick, sticker, onClose }) {
  const boxRef = useRef(null);
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    boxRef.current?.focus();
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return createPortal(
    <div className="deco-back" onClick={onClose}>
      <div
        className="deco-box"
        role="dialog"
        aria-modal="true"
        aria-label="테마 설정"
        tabIndex={-1}
        ref={boxRef}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="deco-head">
          <p className="deco-title serif">
            <Sticker kind="sparkle" size={22} /> 테마 설정
          </p>
          <button type="button" className="deco-x" onClick={onClose} aria-label="닫기">
            ×
          </button>
        </div>

        <p className="deco-k">밝기</p>
        <div className="deco-modes" role="radiogroup" aria-label="화면 밝기">
          {[
            ['day', 'Light', '낮'],
            ['night', 'Dark', '밤하늘'],
          ].map(([k, label, sub]) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={theme === k}
              className={`deco-mode deco-mode-${k}`}
              onClick={() => setThemeTo(k)}
            >
              <span className="deco-mode-pic" aria-hidden="true">
                <Sticker kind={k === 'day' ? 'sparkle' : 'moon'} size={22} set="cute" />
              </span>
              <b>{label}</b>
              <i>{sub}</i>
            </button>
          ))}
        </div>

        <p className="deco-k">{theme === 'night' ? '밤 배색' : '배색'}</p>
        <div className="deco-sws" role="radiogroup" aria-label="배색 고르기">
          {swatches.map(([id, name, c]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={current === id}
              className="deco-swb"
              style={{ '--sw': c }}
              onClick={() => pick(id)}
            >
              <span className="deco-dot" aria-hidden="true" />
              {name}
            </button>
          ))}
        </div>

        <p className="deco-k">스티커</p>
        <div className="deco-sts" role="radiogroup" aria-label="스티커 테마 고르기">
          {STICKER_THEMES.map(([id, name]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={sticker === id}
              className="deco-st"
              onClick={() => setStickerTheme(id)}
              title={id === 'mood' ? MOOD_HINT : name}
            >
              <span className="deco-st-pic" aria-hidden="true">
                {id === 'none' ? (
                  <span className="deco-none">없음</span>
                ) : id === 'mood' ? (
                  <>
                    <Sticker kind="star" size={20} set="spring" />
                    <Sticker kind="cloud" size={20} set="sky" />
                    <Sticker kind="star" size={20} set="cafe" />
                  </>
                ) : (
                  SAMPLE.map((k) => <Sticker key={k} kind={k} size={20} set={id} />)
                )}
              </span>
              {name}
            </button>
          ))}
        </div>
        {sticker === 'mood' && <p className="deco-hint">{MOOD_HINT}. 상쾌 봄날 · 차분 구름 · 집중 우주 · 지침 카페</p>}
      </div>
    </div>,
    document.body,
  );
}
