"use client";
import Link from "next/link";
import { useState } from "react";
import type { FormEvent } from "react";
import { sendFeedback } from "@/lib/admin";
import { KINDS, MAX_BODY } from "@/lib/feedback";
import type { Kind } from "@/lib/feedback";
import { Icon } from "./icons";

export function FeedbackForm() {
  const [kind, setKind] = useState<Kind>("trouble"), [body, setBody] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState(""), [sent, setSent] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault(); if (busy) return;
    if (body.trim().length < 2) return setErr("내용을 두 글자 넘게 적어 주세요.");
    setBusy(true); setErr(""); const r = await sendFeedback(kind, body.trim()); setBusy(false);
    if (r === "ok") { setSent(true); setBody(""); } else setErr(r === "full" ? "오늘은 의견이 너무 많이 들어왔어요. 내일 다시 보내 주세요." : "보내지 못했어요. 적은 내용은 그대로 있으니 인터넷 연결을 확인하고 다시 눌러 주세요.");
  };
  return (
    <div className="narrow">
      <header className="page-head pick-head"><Link className="icon-btn" href="/my" aria-label="마이로"><Icon name="left" /></Link><div><h1>의견 보내기</h1></div></header>
      {sent ? <section className="panel" role="status"><h2>잘 받았어요</h2><p className="muted">보내 주신 의견은 운영자가 읽고 고치는 데 써요. 이름을 받지 않아서 답장은 드리지 못해요.</p><button className="btn wide" onClick={() => setSent(false)}>하나 더 보내기</button></section>
        : <form className="card feedback" onSubmit={submit}>
          <div className="chips" role="group" aria-label="종류">{KINDS.map((k) => <button key={k.id} type="button" className={"chip" + (kind === k.id ? " on" : "")} aria-pressed={kind === k.id} onClick={() => setKind(k.id)}>{k.name}</button>)}</div>
          <label htmlFor="body">내용</label>
          <textarea id="body" rows={6} maxLength={MAX_BODY} placeholder={KINDS.find((k) => k.id === kind)!.hint} value={body} onChange={(e) => setBody(e.target.value)} />
          <p className="small">{body.length}/{MAX_BODY}자. 이름, 연락처, 건강 상태는 적지 말아 주세요.</p>
          {err && <p className="error" role="alert">{err}</p>}
          <button className="btn main wide" disabled={busy}>{busy ? "보내는 중" : "보내기"}</button>
        </form>}
      <p className="hint">누가 보냈는지는 저장하지 않아요. 답장이 필요하면 <a className="inline" href="mailto:mujuk73@gmail.com">메일</a>로 보내 주세요.</p>
    </div>
  );
}
