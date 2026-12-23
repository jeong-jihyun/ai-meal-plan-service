"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { allFoods, comma, itemKcal, similarFoods, sumOf, toEaten } from "@/lib/foods";
import { MAX_FOODS, MAX_TEXT, slotTitle } from "@/lib/log";
import type { Eaten, LogSlot } from "@/lib/log";
import type { Profile } from "@/lib/profile";
import { useKcal, useLog, useMyFoods, useMyKcal, useSets } from "@/lib/store";
import { Gate } from "../Gate";
import { Icon } from "../icons";
import { Stepper } from "./parts";

type Props = { name: string; at: { date: string; slot: LogSlot } | null };
export const SetForm = (props: Props) => <Gate>{(p) => <Body {...props} p={p} />}</Gate>;
/** 내 식사 만들기·고치기: 자주 먹는 조합 */
function Body({ name: start, at, p }: Props & { p: Profile }) {
  const router = useRouter(), [sets, setSets] = useSets(), [log] = useLog(), [my] = useMyFoods(), [mine] = useMyKcal(), showKcal = useKcal(p), old = sets.find((s) => s.name === start);
  const [name, setName] = useState(old?.name ?? (at ? `내 ${slotTitle(at.slot)}` : "")), [foods, setFoods] = useState<Eaten[]>(old?.foods ?? (at ? log[`${at.date}:${at.slot}`]?.foods ?? [] : [])), [text, setText] = useState(""), [ask, setAsk] = useState(false);
  const sum = sumOf(foods), title = name.trim(), taken = sets.some((s) => s.name === title && s !== old), found = text.trim() ? similarFoods(allFoods(my, mine), text, 6) : [];
  const done = () => router.back();
  return (
    <div className="narrow">
      <header className="page-head"><div><h1>{old ? "내 식사 고치기" : "새 식사"}</h1></div></header>
      <section className="card form">
        <input className="name-in" value={name} maxLength={MAX_TEXT} placeholder="식사 이름, 예: 평일 아침" aria-label="식사 이름" autoComplete="off" onChange={(e) => setName(e.target.value)} />
        {showKcal && <div className="set-sum"><b>합계 {comma(sum.kcal ?? 0)}kcal</b>{sum.nut && <small>탄수화물 {Math.round(sum.nut.c)}g, 지방 {Math.round(sum.nut.f)}g, 단백질 {Math.round(sum.nut.p)}g</small>}</div>}
        <ul>{foods.map((f, i) => { const k = itemKcal(f); return <li key={i + f.name} className="ate-row"><div><p className="ate-main"><b>{f.name}</b>{showKcal && <small>{k === null ? "칼로리 모름" : `${comma(k)}kcal`}</small>}</p>
          <Stepper food={f} onChange={(x) => setFoods(foods.map((y, n) => (n === i ? x : y)))} /><button className="icon-btn" aria-label={`${f.name} 빼기`} onClick={() => setFoods(foods.filter((_, n) => n !== i))}><Icon name="close" size={18} /></button></div></li>; })}</ul>
        {foods.length < MAX_FOODS && <div className="find in-card"><Icon name="search" size={20} /><input type="search" value={text} maxLength={30} placeholder="음식 추가" aria-label="음식 추가" autoComplete="off" onChange={(e) => setText(e.target.value)} /></div>}
        {found.length > 0 ? <ul>{found.map((f) => <li key={f.name}><button className="add-row" onClick={() => { setFoods([...foods, toEaten(f)]); setText(""); }}><span>{f.name}<small>{f.unit}{showKcal && `, ${comma(f.kcal)}kcal`}</small></span><Icon name="plus" size={20} /></button></li>)}</ul> : text.trim() && <p className="empty">비슷한 음식을 찾지 못했어요. 내 음식으로 먼저 만들어 주세요.</p>}
      </section>
      {taken ? <p className="error" role="alert">같은 이름의 식사가 이미 있어요.</p> : <p className="hint">자주 먹는 조합을 묶어 두면 한 번에 남길 수 있어요.</p>}
      {old && (ask ? <div className="confirm"><p>내 식사에서 지울까요? 이미 남긴 기록은 그대로 있어요.</p><button className="btn" onClick={() => setAsk(false)}>취소</button><button className="btn danger" onClick={() => { setSets(sets.filter((s) => s !== old)); done(); }}>지우기</button></div> : <button className="link" onClick={() => setAsk(true)}>이 식사 지우기</button>)}
      <div className="float two-acts"><button onClick={done}>취소</button><button disabled={!title || !foods.length || taken} onClick={() => { const next = { name: title, foods }; setSets(old ? sets.map((s) => (s === old ? next : s)) : [next, ...sets]); done(); }}>저장</button></div>
    </div>
  );
}
