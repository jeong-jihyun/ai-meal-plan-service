"use client";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import type { Provider } from "@supabase/supabase-js";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { agree, check, choose, sb, signOut, startAccount, useAccount } from "@/lib/account";
import { Icon } from "../icons";

const WAIT = 60;
/** 공용 Supabase의 Redirect URLs에 이 앱 주소가 있어야 한다(2026-12-24 등록). 빠지면 로그인한 사람이 다른 앱으로 돌아간다. */
const SOCIAL = true;
export function Login() {
  const a = useAccount(), router = useRouter(), [ready, setReady] = useState(false);
  useEffect(() => { void startAccount(true).finally(() => setReady(true)); }, []);
  useEffect(() => { if (a.step === "in" && (a.at > 0 || a.state === "offline")) router.replace("/my"); }, [a.step, a.at, a.state, router]);
  return (
    <div className="narrow login">
      <header className="page-head pick-head"><Link className="icon-btn" href="/my" aria-label="마이로"><Icon name="left" /></Link><div><h1>{a.step === "consent" ? "저장해도 될까요?" : a.step === "choose" ? "이 기기에 있던 기록" : "로그인"}</h1></div></header>
      {a.step === "consent" ? <Consent /> : a.step === "choose" ? <Choose /> : a.step === "in" || !ready || a.step === "wait"
        ? <section className="card"><p className="empty" role="status">{a.state === "offline" ? "인터넷 연결을 확인하고 있어요." : "확인하는 중이에요."}</p>{a.state === "offline" && <button className="btn wide" onClick={() => void check()}>다시 확인</button>}</section>
        : <Form />}
    </div>
  );
}

function Form() {
  const [email, setEmail] = useState(""), [sent, setSent] = useState(""), [code, setCode] = useState(""), [busy, setBusy] = useState(""), [err, setErr] = useState(""), [left, setLeft] = useState(0);
  useEffect(() => { // 취소하거나 실패하면 주소에 까닭이 붙어 돌아온다
    const why = new URLSearchParams(location.search).get("error") ?? new URLSearchParams(location.hash.slice(1)).get("error");
    if (why) { setErr(why === "access_denied" ? "로그인을 취소했어요. 다시 하려면 아래에서 골라 주세요." : "로그인을 마치지 못했어요. 다시 시도하거나 다른 방법을 골라 주세요."); history.replaceState(null, "", "/login"); }
    const back = (e: PageTransitionEvent) => { if (e.persisted) setBusy(""); };
    addEventListener("pageshow", back); return () => removeEventListener("pageshow", back);
  }, []);
  useEffect(() => { if (left <= 0) return; const t = setTimeout(() => setLeft(left - 1), 1000); return () => clearTimeout(t); }, [left]);

  const social = async (provider: string) => {
    setBusy(provider); setErr("");
    const { error } = await (await sb()).auth.signInWithOAuth({ provider: provider as Provider, options: { redirectTo: `${location.origin}/login` } });
    if (error) { setBusy(""); setErr("로그인 화면을 열지 못했어요. 다시 눌러 주세요."); }
  };
  const send = async (to: string) => {
    setBusy("mail"); setErr("");
    const { error } = await (await sb()).auth.signInWithOtp({ email: to, options: { shouldCreateUser: true } });
    setBusy("");
    if (error) return setErr(error.status === 429 ? "메일을 너무 자주 보냈어요. 잠시 뒤 다시 눌러 주세요." : error.code === "email_address_invalid" || error.code === "validation_failed" ? "이메일 주소를 확인해 주세요." : "메일을 보내지 못했어요. 잠시 뒤 다시 눌러 주세요.");
    setSent(to); setCode(""); setLeft(WAIT);
  };
  const verify = async (token: string) => {
    setBusy("code"); setErr("");
    const { error } = await (await sb()).auth.verifyOtp({ email: sent, token, type: "email" });
    setBusy("");
    if (error) setErr(error.status === 429 ? "너무 여러 번 시도했어요. 잠시 뒤 다시 해 주세요." : !error.status ? "인터넷 연결을 확인해 주세요." : "번호가 맞지 않거나 시간이 지났어요. 가장 최근 메일의 번호인지 확인해 주세요.");
  };
  const submit = (e: FormEvent) => { e.preventDefault(); if (busy) return; if (sent) { if (code.length === 6) void verify(code); } else void send(email.trim()); };
  return (
    <>
      <p className="lead">휴대폰과 PC에서 같은 기록을 이어 볼 수 있어요.</p>
      {err && <p className="error" role="alert">{err}</p>}
      <section className="card social">
        {SOCIAL && !sent && <><button className="btn kakao" disabled={!!busy} onClick={() => void social("kakao")}>카카오로 로그인</button>
          <button className="btn naver" disabled={!!busy} onClick={() => void social("custom:naver")}>네이버로 로그인</button>
          <button className="btn google" disabled={!!busy} onClick={() => void social("google")}>Google로 로그인</button></>}
        <form onSubmit={submit}>
          {!sent ? <><label htmlFor="email">이메일로 로그인</label><div className="word-row"><input id="email" type="email" required autoComplete="email" inputMode="email" placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} /><button className="btn" disabled={!!busy || !email.trim()}>{busy === "mail" ? "보내는 중" : "번호 받기"}</button></div></>
            : <><p><b>{sent}</b>로 6자리 번호를 보냈어요. 안 보이면 스팸함도 확인해 주세요.</p><label htmlFor="code">인증번호</label>
              <div className="word-row"><input id="code" autoFocus autoComplete="one-time-code" inputMode="numeric" maxLength={6} value={code} onChange={(e) => { const v = e.target.value.replace(/\D/g, "").slice(0, 6); setCode(v); if (v.length === 6 && !busy) void verify(v); }} /><button className="btn main" disabled={!!busy || code.length < 6}>{busy === "code" ? "확인 중" : "로그인"}</button></div>
              <div className="log-acts"><button type="button" className="link" onClick={() => { setSent(""); setErr(""); }}>이메일 바꾸기</button><button type="button" className="link" disabled={left > 0 || !!busy} onClick={() => void send(sent)}>{left > 0 ? `${left}초 뒤 다시 보내기` : "번호 다시 보내기"}</button></div></>}
        </form>
      </section>
      <p className="hint">로그인하지 않아도 모든 기능을 쓸 수 있어요. <Link className="inline" href="/privacy">저장하는 정보 보기</Link></p>
    </>
  );
}

/** 꼭 필요한 동의와 건강 정보 동의를 나눠 받는다. 건강 정보는 미리 골라 두지 않는다. */
function Consent() {
  const { me } = useAccount(), [age, setAge] = useState(false), [basic, setBasic] = useState(false), [health, setHealth] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const go = async () => { setBusy(true); setErr(""); if (!(await agree(health))) { setErr("저장하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요."); setBusy(false); } };
  return (
    <>
      <p className="lead">{me?.name}님, 무엇을 저장할지 골라 주세요.</p>
      <section className="card rows consent">
        <label><input type="checkbox" checked={age} onChange={(e) => setAge(e.target.checked)} /><span><b>만 14세 이상이에요 (필수)</b></span></label>
        <label><input type="checkbox" checked={basic} onChange={(e) => setBasic(e.target.checked)} /><span><b>식사 기록과 취향 저장 (필수)</b><small>이메일과 이름, 먹은 기록, 장보기, 내 음식, 취향을 여러 기기에서 이어 쓰려고 저장해요. 지울 때까지 보관해요.</small></span></label>
        <label><input type="checkbox" checked={health} onChange={(e) => setHealth(e.target.checked)} /><span><b>건강 정보 저장 (선택)</b><small>식사 관리 목적, 알레르기, 병원에서 들은 말, 목표 칼로리를 여러 기기에서 이어 쓰려고 저장해요. 고르지 않으면 이 기기에만 남고, 다른 기기에서는 다시 여쭤봐요.</small></span></label>
      </section>
      {err && <p className="error" role="alert">{err}</p>}
      <button className="btn main wide" disabled={!age || !basic || busy} onClick={() => void go()}>{busy ? "저장하는 중" : "동의하고 시작하기"}</button>
      <button className="btn wide" disabled={busy} onClick={() => void signOut(false)}>동의하지 않고 로그아웃</button>
      <p className="hint">동의하지 않아도 로그인 없이 그대로 쓸 수 있어요. 마이에서 언제든 거둘 수 있어요. <Link className="inline" href="/privacy">자세히 보기</Link></p>
    </>
  );
}
function Choose() {
  const { me } = useAccount(), [sure, setSure] = useState(false);
  return (
    <>
      <p className="lead">이 기기에 남아 있는 설정과 기록이 {me?.name}님의 것인가요?</p>
      <section className="card">
        <p>내 기록이면 계정에 합쳐 드려요. 여러 사람이 쓰는 기기라면 합치지 않는 것이 좋아요.</p>
        <button className="btn main wide" onClick={() => void choose(true)}>내 것이에요, 합치기</button>
        {sure ? <div className="confirm"><p>이 기기에 있던 설정과 기록을 지울까요? 되돌릴 수 없어요.</p><button className="btn" onClick={() => setSure(false)}>취소</button><button className="btn danger" onClick={() => void choose(false)}>지우고 계속</button></div>
          : <button className="btn wide" onClick={() => setSure(true)}>합치지 않고 계정 기록만 쓰기</button>}
      </section>
    </>
  );
}
