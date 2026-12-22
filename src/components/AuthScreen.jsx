import { useState } from 'react';
import * as api from '../lib/api.js';
import Landing from './Landing.jsx';

// 로그인 · 가입 화면. 로그인하지 않으면 어떤 주소로 들어와도 이 화면만 보입니다.
// 비밀번호는 state에만 잠깐 두고 Supabase Auth로 보낸 뒤 바로 비웁니다(저장·로그 없음).
export default function AuthScreen({ mode, setMode, wanted }) {
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [ok, setOk] = useState('');
  const isSignup = mode === 'signup';
  // 표지에 오늘 날짜(서울)를 크게
  const now = new Date();
  const cover = {
    d: now.toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul', day: 'numeric' }).replace(/\D/g, ''),
    m: now.toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric' }).replace(/\D/g, ''),
    wd: now.toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul', weekday: 'long' }),
  };

  const submit = async (e) => {
    e.preventDefault();
    setMsg('');
    setOk('');
    if (isSignup && pw !== pw2) {
      setMsg('비밀번호 두 칸이 서로 달라요.');
      return;
    }
    setBusy(true);
    try {
      if (isSignup) {
        const r = await api.signUp(email.trim(), pw);
        if (!r.session) {
          setOk('가입했어요. 메일함의 확인 링크를 누른 뒤 로그인해 주세요.');
          setMode('login');
        }
      } else {
        await api.signIn(email.trim(), pw);
      }
    } catch (err) {
      setMsg(err.message);
    } finally {
      setPw('');
      setPw2('');
      setBusy(false);
    }
  };

  return (
    <main className="auth-wrap">
      <div className="auth-shell">
        <aside className="auth-art" aria-hidden="true">
          <svg className="auth-scene" viewBox="0 0 400 520" preserveAspectRatio="xMidYMax slice">
            <circle cx="318" cy="250" r="40" className="as-sun" />
            <path d="M0 360 Q90 300 190 340 T400 320 V520 H0Z" className="as-hill1" />
            <path d="M0 410 Q120 360 230 400 T400 390 V520 H0Z" className="as-hill2" />
            <path d="M0 460 Q140 430 260 455 T400 450 V520 H0Z" className="as-hill3" />
            <path d="M218 236 q8 -7 16 0 q8 -7 16 0 M258 214 q6 -5 12 0 q6 -5 12 0" className="as-bird" />
          </svg>
          <div className="auth-art-text">
            <p className="auth-date">
              <b>{cover.d}</b>
              {cover.m}월 · {cover.wd}
            </p>
            <p className="auth-quote">
              계획하고, 하고, 돌아보는
              <br />
              나만의 작은 일지
            </p>
            <ol className="auth-steps">
              <li>Plan</li>
              <li>Do</li>
              <li>See</li>
            </ol>
          </div>
        </aside>
        <form className="paper auth-card" onSubmit={submit} aria-labelledby="auth-title">
          <div>
            <p className="eyebrow">PLAN · DO · SEE</p>
            <h1 id="auth-title" className="serif auth-title">
              {isSignup ? '새 일지 만들기' : '나의 계획 일지'}
            </h1>
            <p className="muted auth-sub">
              {isSignup
                ? '이메일과 비밀번호로 계정을 만들어요. 기록은 내 계정에서만 보여요.'
                : wanted
                  ? '이 페이지는 로그인한 사람만 볼 수 있어요. 로그인하면 이어서 열어 드릴게요.'
                  : '로그인하면 내 기록이 보여요.'}
            </p>
          </div>

          <div className="auth-tabs" role="tablist" aria-label="로그인 또는 가입">
            {[
              ['login', '로그인'],
              ['signup', '가입'],
            ].map(([k, label]) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={mode === k}
                onClick={() => {
                  setMode(k);
                  setMsg('');
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <label className="field">
            이메일
            <input
              className="input"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="field">
            비밀번호 {isSignup && <span>(8자 이상)</span>}
            <input
              className="input"
              type="password"
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              required
              minLength={isSignup ? 8 : undefined}
              value={pw}
              onChange={(e) => setPw(e.target.value)}
            />
          </label>
          {isSignup && (
            <label className="field">
              비밀번호 다시
              <input
                className="input"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={pw2}
                onChange={(e) => setPw2(e.target.value)}
              />
            </label>
          )}

          {msg && (
            <p className="auth-msg" role="alert">
              {msg}
            </p>
          )}
          {ok && (
            <p className="auth-ok" role="status">
              {ok}
            </p>
          )}

          <button className="btn btn-primary" disabled={busy}>
            {busy ? '잠시만요…' : isSignup ? '가입하기' : '로그인'}
          </button>
        </form>
      </div>
      <Landing />
    </main>
  );
}
