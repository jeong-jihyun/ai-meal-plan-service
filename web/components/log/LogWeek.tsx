"use client";
import { useState } from "react";
import { addDays, shortLabel } from "@/lib/date";
import { comma } from "@/lib/foods";
import { lastWeek, reportText } from "@/lib/log";
import type { Profile } from "@/lib/profile";
import { useKcal, useLog } from "@/lib/store";
import { useToday } from "@/lib/today";
import { DemoBar, Gate } from "../Gate";
import { Bars } from "./Bars";
import { Head } from "./parts";

export function LogWeek(props: { today: string }) { const today = useToday(props.today); return <Gate>{(p, demo) => (demo ? <DemoBar /> : <Body key={today} today={today} p={p} />)}</Gate>; }
function Body({ today, p }: { today: string; p: Profile }) {
  const [log] = useLog(), showKcal = useKcal(p), [msg, setMsg] = useState(""), [show, setShow] = useState(false), w = lastWeek(log, today), text = reportText(log, today, showKcal);
  async function share() {
    try {
      if (navigator.share) { await navigator.share({ text }); return; }
      await navigator.clipboard.writeText(text); setMsg("기록을 복사했어요. 메시지에 붙여 넣으세요.");
    } catch (e) { if ((e as Error).name !== "AbortError") setMsg("보내지 못했어요. 다시 눌러 주세요."); }
  }
  return (
    <div className="narrow">
      <Head title="지난 7일" sub={`${shortLabel(addDays(today, -6))} ~ ${shortLabel(today)}`} back="/log" />
      {!w.recorded ? <section className="card"><p className="empty">아직 남긴 기록이 없어요. 끼니를 남기면 여기서 돌아볼 수 있어요.</p></section> : <>
        {showKcal && <section className="card"><p className="muted">기록한 날 하루 평균</p><p className="big">{w.avg === null ? "-" : comma(w.avg)} <small>kcal</small></p><Bars days={w.days} today={today} tall />
          {w.unknown > 0 && <p className="small">칼로리를 모르는 음식 {w.unknown}개는 빠져 있어요.</p>}</section>}
        {showKcal && w.nut && <section className="card"><h2>영양소 하루 평균</h2><dl className="lines">{([["탄수화물", w.nut.c], ["지방", w.nut.f], ["단백질", w.nut.p]] as const).map(([n, v]) => <div key={n}><dt>{n}</dt><dd>{Math.round(v)}g</dd></div>)}</dl></section>}
        {w.top.length > 0 && <section className="card"><h2>자주 먹은 음식</h2><dl className="lines">{w.top.map((t) => <div key={t.name}><dt>{t.name}</dt><dd>{t.n}번</dd></div>)}</dl></section>}
        <section className="card"><h2>병원·영양사에게 보여 주기</h2><p className="muted">7일 동안 먹은 것을 글로 정리했어요. 관리 목적과 알레르기는 들어 있지 않아요.</p>
          {show && <pre className="report">{text}</pre>}
          <div className="two"><button className="btn" aria-expanded={show} onClick={() => setShow(!show)}>{show ? "접기" : "미리 보기"}</button><button className="btn main" onClick={share}>보내기</button></div>
          {msg && <p className="small" role="status">{msg}</p>}</section>
      </>}
    </div>
  );
}
