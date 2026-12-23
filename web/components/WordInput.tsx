"use client";
import { useId, useState } from "react";
import { MAX_WORDS } from "@/lib/profile";
import { Icon } from "./icons";

export function WordInput({ label, hint, value, onAdd, onRemove, text, setText }: {
  label: string; hint: string; value: string[]; onAdd: (w: string) => void; onRemove: (w: string) => void;
  text: string; setText: (t: string) => void;
}) {
  const id = useId();
  const [msg, setMsg] = useState("");
  const add = () => {
    const w = text.trim();
    if (!w) return;
    if (value.length >= MAX_WORDS) return setMsg(`${MAX_WORDS}개까지 넣을 수 있어요`);
    setMsg(""); onAdd(w); setText("");
  };
  return (
    <div className="words">
      <label htmlFor={id}>{label}</label>
      <div className="word-row">
        <input id={id} value={text} maxLength={20} placeholder={hint} enterKeyHint="done" autoComplete="off"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); add(); } }} />
        <button type="button" className="btn" onClick={add}>넣기</button>
      </div>
      {msg && <p className="error" role="alert">{msg}</p>}
      {value.length > 0 && <div className="chips">{value.map((w) => (
        <button key={w} type="button" className="chip on" onClick={() => onRemove(w)} aria-label={`${w} 지우기`}>{w}<Icon name="close" size={14} /></button>
      ))}</div>}
    </div>
  );
}
