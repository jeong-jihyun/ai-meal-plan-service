"use client";
import { useState } from "react";
import { parseKcal } from "@/lib/foods";

/** 칼로리 직접 고치기. original = 고치기 전 값(모르면 null), onSave(null) = 원래 값으로 */
export function KcalEdit({ value, original, edited, note, onSave, onClose }: { value: number | null; original: number | null; edited: boolean; note: string; onSave: (v: number | null) => void; onClose: () => void }) {
  const [text, setText] = useState(value === null ? "" : String(value)), next = parseKcal(text);
  const done = (v: number | null) => { onSave(v); onClose(); };
  return (
    <form className="kcal-edit" onSubmit={(e) => { e.preventDefault(); if (next !== null) done(next === original ? null : next); }}>
      <label htmlFor="kcal">칼로리</label>
      <div className="word-row"><span className="unit"><input id="kcal" inputMode="numeric" value={text} maxLength={5} autoFocus autoComplete="off" enterKeyHint="done" onFocus={(e) => e.target.select()} onChange={(e) => setText(e.target.value)} /></span><button className="btn" disabled={next === null}>저장</button></div>
      {text && next === null ? <p className="error" role="alert">0부터 5000 사이 숫자로 적어 주세요.</p> : <p className="hint">{note}</p>}
      <div className="log-acts">{edited ? <button type="button" className="link" onClick={() => done(null)}>{original === null ? "값 지우기" : `원래 값 ${original}kcal로`}</button> : <span />}<button type="button" className="link" onClick={onClose}>닫기</button></div>
    </form>
  );
}
