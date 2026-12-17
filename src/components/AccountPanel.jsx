import { useState } from 'react';
import * as api from '../lib/api.js';
import ExportPanel from './ExportPanel.jsx';

// 내 계정: 비밀번호 바꾸기 · 내 자료 내보내기 · 계정 지우기
export default function AccountPanel({ user, notify, onBack }) {
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [pwMsg, setPwMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [confirm, setConfirm] = useState('');
  const [delMsg, setDelMsg] = useState('');

  const changePw = async (e) => {
    e.preventDefault();
    setPwMsg('');
    if (pw !== pw2) {
      setPwMsg('새 비밀번호 두 칸이 서로 달라요.');
      return;
    }
    setBusy(true);
    try {
      await api.changePassword(pw);
      notify('비밀번호를 바꿨어요. 다른 기기의 로그인은 모두 끊겼어요.');
    } catch (err) {
      setPwMsg(err.message);
    } finally {
      setPw('');
      setPw2('');
      setBusy(false);
    }
  };

  const remove = async () => {
    setDelMsg('');
    setBusy(true);
    try {
      await api.deleteMyAccount();
    } catch (err) {
      setDelMsg(err.message);
      setBusy(false);
    }
  };

  return (
    <section className="card account">
      <div className="split">
        <h2 className="h3">내 계정 · {user.email}</h2>
        <button className="btn" onClick={onBack}>
          오늘 페이지로
        </button>
      </div>

      <form className="account-block" onSubmit={changePw}>
        <h3 className="h4">비밀번호 바꾸기</h3>
        <p className="small muted">바꾸면 이 기기를 뺀 다른 기기·브라우저의 로그인이 모두 끊겨요.</p>
        <div className="row-form">
          <label className="field">
            새 비밀번호 (8자 이상)
            <input
              className="input"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={pw}
              onChange={(e) => setPw(e.target.value)}
            />
          </label>
          <label className="field">
            새 비밀번호 다시
            <input
              className="input"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={pw2}
              onChange={(e) => setPw2(e.target.value)}
            />
          </label>
          <button className="btn" disabled={busy}>
            바꾸기
          </button>
        </div>
        {pwMsg && (
          <p className="warn" role="alert">
            {pwMsg}
          </p>
        )}
      </form>

      <div className="account-block">
        <h3 className="h4">내 자료 내보내기</h3>
        <p className="small muted">이 계정의 계획·할 일·실행 기록·회고·하루 기록을 JSON 파일 하나로 받아요.</p>
        <div>
          <button className="btn" onClick={() => setShowExport((x) => !x)} aria-expanded={showExport}>
            {showExport ? '내보내기 닫기' : 'JSON으로 내보내기'}
          </button>
        </div>
        {showExport && <ExportPanel onClose={() => setShowExport(false)} />}
      </div>

      <div className="account-block danger-zone">
        <h3 className="h4">계정 지우기</h3>
        <p className="small">
          계정을 지우면{' '}
          <strong>
            이 계정의 모든 기록(계획·할 일·실행·완료·회고·하루 기록·키워드·D-day·타임테이블)이 함께 지워지고 되돌릴 수
            없어요.
          </strong>{' '}
          필요하면 먼저 위에서 내보내기를 하세요.
        </p>
        <div className="row-form">
          <label className="field">
            확인을 위해 이메일을 그대로 적어 주세요
            <input className="input" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </label>
          <button className="btn danger" disabled={busy || confirm.trim() !== user.email} onClick={remove}>
            계정과 기록 모두 지우기
          </button>
        </div>
        {delMsg && (
          <p className="warn" role="alert">
            {delMsg}
          </p>
        )}
      </div>
    </section>
  );
}
