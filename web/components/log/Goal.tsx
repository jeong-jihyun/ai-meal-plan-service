"use client";
import { useState } from "react";
import { comma, parseKcal } from "@/lib/foods";
import { MIN_GOAL, useGoal } from "@/lib/store";

/** 하루 목표: 직접 적은 사람에게만 보인다. 앱이 계산하거나 권하지 않는다. */
export function Goal() {
  const [goal, setGoal] = useGoal(), [open, setOpen] = useState(false), [text, setText] = useState("");
  const n = parseKcal(text), low = n !== null && n < MIN_GOAL;
  if (!open) return <button className="link goal" onClick={() => { setText(goal === null ? "" : String(goal)); setOpen(true); }}>{goal === null ? "하루 목표 적기" : `목표 ${comma(goal)}kcal, 바꾸기`}</button>;
  return (
    <form className="kcal-edit" onSubmit={(e) => { e.preventDefault(); if (n !== null && !low) { setGoal(n); setOpen(false); } }}>
      <label htmlFor="goal">하루 목표</label>
      <div className="word-row"><span className="unit"><input id="goal" inputMode="numeric" value={text} maxLength={5} autoFocus autoComplete="off" enterKeyHint="done" onChange={(e) => setText(e.target.value)} /></span><button className="btn" disabled={n === null || low}>저장</button></div>
      {low && text.length > 3 || (low && n < 100 && text.length > 2) ? <p className="error" role="alert">{comma(MIN_GOAL)}kcal보다 낮은 목표는 여기서 정하지 않아요. 필요하다면 의료진과 함께 정해 주세요.</p>
        : <p className="hint">병원이나 영양사와 정한 값이 있을 때 적어 주세요. 앱이 계산해 드리지는 않아요. {comma(MIN_GOAL)}~5,000 사이로 적을 수 있어요.</p>}
      <div className="log-acts">{goal !== null ? <button type="button" className="link" onClick={() => { setGoal(null); setOpen(false); }}>목표 없애기</button> : <span />}<button type="button" className="link" onClick={() => setOpen(false)}>닫기</button></div>
    </form>
  );
}
