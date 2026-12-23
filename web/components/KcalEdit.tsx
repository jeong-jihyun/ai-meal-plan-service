"use client";
import { useState } from "react";
import { parseKcal } from "@/lib/foods";

/** 칼로리 직접 고치기. original = 고치기 전 값(없으면 null), onSave(null) = 원래 값으로 */
export function KcalEdit({ value, original, edited, note, onSave }: { value: number | null; original: number | null; edited: boolean; note: string; onSave: (v: number | null) => void }) {
  const [open, setOpen] = useState(false), [text, setText] = useState("");
  const next = parseKcal(text);
  if (!open) return <button className="link" onClick={() => { setText(value === null ? "" : String(value)); setOpen(true); }}>{value === null ? "칼로리 넣기" : "칼로리 고치기"}</button>;
  return (
    <form className="kcal-edit" onSubmit={(e) => { e.preventDefault(); if (next === null) return; onSave(next === original ? null : next); setOpen(false); }}>
      <label htmlFor="kcal">칼로리</label>
      <div className="word-row"><span className="unit"><input id="kcal" inputMode="numeric" value={text} maxLength={5} autoFocus autoComplete="off" enterKeyHint="done" onChange={(e) => setText(e.target.value)} /></span><button className="btn" disabled={next === null}>저장</button></div>
      {text && next === null ? <p className="error" role="alert">0부터 5000 사이 숫자로 적어 주세요.</p> : <p className="hint">{note}</p>}
      <div className="log-acts">{edited ? <button type="button" className="link" onClick={() => { onSave(null); setOpen(false); }}>{original === null ? "값 지우기" : `원래 값 ${original}kcal로`}</button> : <span />}<button type="button" className="link" onClick={() => setOpen(false)}>닫기</button></div>
    </form>
  );
}
