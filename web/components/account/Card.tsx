"use client";
import { useState } from "react";
import Link from "next/link";
import { eraseServer, setHealth, signOut, sync, useAccount } from "@/lib/account";

const time = (at: number) => new Date(at).toLocaleTimeString("ko-KR", { hour: "numeric", minute: "2-digit" });
/** 마이의 계정 칸 */
export function AccountCard() {
  const a = useAccount(), [ask, setAsk] = useState<"" | "out" | "erase" | "health">(""), [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  const run = async (f: () => Promise<boolean | void>, ok = "") => { setBusy(true); setMsg(""); const r = await f(); setBusy(false); if (r === false) setMsg("하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요."); else { setAsk(""); setMsg(ok); } };
  if (a.step === "out") return (
    <section className="panel"><h2>계정</h2><p className="muted">로그인하면 다른 기기에서도 이어 볼 수 있어요. 지금은 이 기기에만 저장돼요.</p>{msg && <p className="small" role="status">{msg}</p>}<Link className="btn main wide" href="/login">로그인</Link></section>
  );
  if (a.step !== "in" || !a.me) return (
    <section className="panel"><h2>계정</h2>{a.step === "wait" ? <p className="muted" role="status">{a.state === "offline" ? "인터넷에 연결되면 로그인 상태를 확인할게요." : "로그인을 확인하는 중이에요."}</p> : <><p className="muted">저장을 시작하려면 한 가지가 남았어요.</p><Link className="btn main wide" href="/login">이어서 하기</Link></>}</section>
  );
  return (
    <section className="panel account">
      <h2>계정</h2>
      <p><b>{a.me.name}</b></p><p className="muted">{[a.me.via && `${a.me.via} 로그인`, a.me.email].filter(Boolean).join(", ")}</p>
      <p className="small" role="status">{a.state === "busy" ? "저장하는 중이에요." : a.state === "offline" ? "아직 서버에 저장하지 못했어요. 연결되면 다시 저장할게요." : a.state === "full" ? "저장 공간이 가득 차서 일부를 올리지 못했어요. 기기에는 그대로 있어요." : a.at ? `${time(a.at)}에 저장했어요.` : ""}{a.state === "offline" && <button className="link" onClick={() => void sync(true)}>다시 저장</button>}</p>
      <label className="switch"><span><b>건강 정보도 저장</b><small>{a.health ? "식사 관리 목적과 알레르기를 다른 기기에서도 써요" : "식사 관리 목적과 알레르기는 이 기기에만 있어요"}</small></span>
        <input type="checkbox" role="switch" checked={a.health} disabled={busy} onChange={() => setAsk("health")} /></label>
      {ask === "health" && <div className="confirm"><p>{a.health ? "서버에 저장한 건강 정보를 바로 지울까요? 이 기기에는 그대로 있어요." : "식사 관리 목적, 알레르기, 병원에서 들은 말, 목표 칼로리를 여러 기기에서 이어 쓰려고 저장하는 데 동의하시나요? 언제든 거둘 수 있어요."}</p><button className="btn" disabled={busy} onClick={() => setAsk("")}>취소</button><button className={"btn " + (a.health ? "danger" : "main")} disabled={busy} onClick={() => void run(() => setHealth(!a.health))}>{a.health ? "지우기" : "동의"}</button></div>}
      {ask === "out" && <div className="confirm"><p>이 기기에 있는 기록은 어떻게 할까요? 여러 사람이 쓰는 기기라면 지우세요.{!a.health && " 건강 정보는 서버에 없어서 지우면 다시 적어야 해요."}</p><button className="btn" disabled={busy} onClick={() => void run(() => signOut(false))}>남겨 두기</button><button className="btn danger" disabled={busy || a.state === "offline"} onClick={() => void run(() => signOut(true))}>지우고 로그아웃</button></div>}
      {ask === "erase" && <div className="confirm"><p>서버에 저장한 끼니맵 기록과 동의를 모두 지우고 로그아웃할까요? 되돌릴 수 없어요. 이 기기의 기록은 남아요.</p><button className="btn" disabled={busy} onClick={() => setAsk("")}>취소</button><button className="btn danger" disabled={busy} onClick={() => void run(() => eraseServer(false), "서버 기록을 지웠어요.")}>모두 지우기</button></div>}
      {msg && <p className="error" role="alert">{msg}</p>}
      <div className="log-links"><button className="link" onClick={() => setAsk(ask === "out" ? "" : "out")}>로그아웃</button><button className="link" onClick={() => setAsk(ask === "erase" ? "" : "erase")}>서버 기록 지우기</button><Link className="link" href="/privacy">저장하는 정보</Link></div>
    </section>
  );
}
/** "어디에 저장되는지" 한 문장 */
export function Where({ what = "기록은" }: { what?: string }) {
  const a = useAccount();
  return <>{a.step === "in" ? `${what} 내 계정에 저장돼요.` : `${what} 이 기기에만 저장돼요.`}</>;
}
export function WhereHealth() {
  const a = useAccount();
  return <>{a.step === "in" && a.health ? "적은 내용은 동의하신 대로 내 계정에 저장돼요." : "적은 내용은 이 기기에만 저장돼요."}</>;
}
