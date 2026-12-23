"use client";
import { WhereHealth } from "./account/Card";
import Link from "next/link";
import { MAX_LINE } from "@/lib/profile";
import type { Profile } from "@/lib/profile";
import { addWishes, understand, wishById, wishesFor } from "@/lib/wish";
import type { WishId, WishKind } from "@/lib/wish";

const NOTES = {
  allergy: "알레르기는 안전을 위해 여기서 다루지 않아요. 알레르기 질문에서 골라 주세요.",
  care: "질환이나 임신은 식사 관리 질문에서 골라 주세요. 거기서 골라야 식단에 반영돼요.",
  weight: "체중을 줄이는 계획은 만들지 않아요. 골고루 먹는 식단으로 맞춰 드려요.",
};

export function Wishes({ p, set, read, readLine }: { p: Profile; set: (x: Partial<Profile>) => void; read: () => void; readLine: string }) {
  const toggle = (id: WishId) => set({ wish: p.wish.includes(id) ? p.wish.filter((x) => x !== id) : addWishes(p.wish, [id]) });
  const chips = (kind: WishKind) => <div className="chips">{wishesFor(p.care, kind).map((w) => (
    <button key={w.id} className={"chip" + (p.wish.includes(w.id) ? " on" : "")} aria-pressed={p.wish.includes(w.id)} onClick={() => toggle(w.id)}>{w.name}</button>
  ))}</div>;
  const got = readLine && readLine === p.line ? understand(readLine) : null;
  const names = got?.wish.filter((id) => p.wish.includes(id)).map((id) => wishById(id)!.name) ?? [];
  const outs = got?.dislikes.filter((x) => p.dislikes.includes(x)) ?? [];
  return <>
    <p className="lead">편하게 적거나 아래에서 골라 주세요. 알레르기와 식사 관리는 그대로 지키고, 남은 메뉴 안에서 맞춰 드려요.</p>
    <div className="words">
      <label htmlFor="line">한 줄로 적기</label>
      <div className="line-row">
        <textarea id="line" rows={2} maxLength={MAX_LINE} value={p.line} placeholder="예: 매운 건 못 먹고 생선을 좋아해요, 아침이 바빠요" onChange={(e) => set({ line: e.target.value })} />
        <button className="btn small" disabled={!p.line.trim() || p.line === readLine} onClick={read}>맞춰 보기</button>
      </div>
      {got && <div className="understood" role="status">
        {names.length > 0 && <p><b>이렇게 이해했어요</b> {names.join(", ")}</p>}
        {outs.length > 0 && <p><b>빼는 재료</b> {outs.join(", ")}</p>}
        {got.notes.map((n) => <p key={n}>{NOTES[n]}</p>)}
        {got.unknown.length > 0 && <p><b>아직 못 알아들은 말</b> {got.unknown.join(" / ")}</p>}
        <p>다르면 아래에서 바로 고쳐 주세요.{outs.length > 0 && <> 빼는 재료는 <Link href="/setup?step=3" className="mini-link">취향</Link>에서 고칠 수 있어요.</>}</p>
      </div>}
    </div>
    <fieldset><legend>건강식 방향</legend>{chips("dir")}</fieldset>
    <fieldset><legend>입맛</legend>{chips("taste")}</fieldset>
    <fieldset><legend>생활 패턴</legend>
      <div className="rows">{wishesFor(p.care, "life").map((w) => (
        <label key={w.id}><input type="checkbox" checked={p.wish.includes(w.id)} onChange={() => toggle(w.id)} /><span><b>{w.name}</b><small>{w.hint}</small></span></label>
      ))}</div>
    </fieldset>
    <p className="hint"><WhereHealth /></p>
  </>;
}
