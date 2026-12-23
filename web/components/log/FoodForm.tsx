"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { parseKcal } from "@/lib/foods";
import { MAX_TEXT, parseNut } from "@/lib/log";
import { useMyFoods } from "@/lib/store";
import { Gate } from "../Gate";

export const FoodForm = (props: { name: string; isNew: boolean }) => <Gate>{() => <Body {...props} />}</Gate>;
/** 내 음식 만들기·고치기. 이름과 칼로리만 있으면 된다. */
function Body({ name: start, isNew }: { name: string; isNew: boolean }) {
  const router = useRouter(), [my, setMy] = useMyFoods(), old = isNew ? undefined : my.find((f) => f.name === start);
  const [v, setV] = useState({ name: old?.name ?? start, kcal: old ? String(old.kcal) : "", unit: old?.unit ?? "1인분", c: old?.nut ? String(old.nut.c) : "", f: old?.nut ? String(old.nut.f) : "", p: old?.nut ? String(old.nut.p) : "" });
  const [ask, setAsk] = useState(false);
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value });
  const name = v.name.trim(), kcal = parseKcal(v.kcal), some = [v.c, v.f, v.p].filter((x) => x.trim()), num = (x: string) => (/^\d+(\.\d+)?$/.test(x.trim()) ? Number(x) : NaN);
  const nut = parseNut({ c: num(v.c), f: num(v.f), p: num(v.p) }), taken = my.some((f) => f.name === name && f !== old);
  const error = v.kcal && kcal === null ? "칼로리는 0부터 5000 사이 숫자로 적어 주세요." : some.length > 0 && !nut ? "영양소는 세 가지를 모두 숫자로 적거나 비워 두세요." : taken ? "같은 이름의 음식이 이미 있어요." : "";
  const done = () => router.back();
  return (
    <form className="narrow" onSubmit={(e) => { e.preventDefault(); if (!name || kcal === null || error) return; const next = { name, kcal, unit: v.unit.trim() || "1인분", ...(nut && { nut }) }; setMy(old ? my.map((f) => (f === old ? next : f)) : [next, ...my]); done(); }}>
      <header className="page-head"><div><h1>{old ? "내 음식 고치기" : "새 음식"}</h1></div></header>
      <section className="card form">
        <input className="name-in" value={v.name} maxLength={MAX_TEXT} placeholder="음식 이름" aria-label="음식 이름" autoComplete="off" autoFocus={!v.name} onChange={set("name")} />
        <label>1인분 칼로리<span><input value={v.kcal} inputMode="numeric" maxLength={5} placeholder="0" autoComplete="off" autoFocus={!!v.name && !old} onChange={set("kcal")} />kcal</span></label>
        <label>1인분 양<span><input className="wide" value={v.unit} maxLength={20} placeholder="예: 한 그릇 300g" autoComplete="off" onChange={set("unit")} /></span></label>
        <label>탄수화물<span><input value={v.c} inputMode="decimal" maxLength={5} placeholder="모름" autoComplete="off" onChange={set("c")} />g</span></label>
        <label>지방<span><input value={v.f} inputMode="decimal" maxLength={5} placeholder="모름" autoComplete="off" onChange={set("f")} />g</span></label>
        <label>단백질<span><input value={v.p} inputMode="decimal" maxLength={5} placeholder="모름" autoComplete="off" onChange={set("p")} />g</span></label>
      </section>
      {error ? <p className="error" role="alert">{error}</p> : <p className="hint">칼로리만 적어도 돼요. 포장지의 영양성분표를 보고 적으면 더 정확해요.</p>}
      {old && (ask ? <div className="confirm"><p>내 음식에서 지울까요? 이미 남긴 기록은 그대로 있어요.</p><button type="button" className="btn" onClick={() => setAsk(false)}>취소</button><button type="button" className="btn danger" onClick={() => { setMy(my.filter((f) => f !== old)); done(); }}>지우기</button></div> : <button type="button" className="link" onClick={() => setAsk(true)}>이 음식 지우기</button>)}
      <div className="float two-acts"><button type="button" onClick={done}>취소</button><button disabled={!name || kcal === null || !!error}>저장</button></div>
    </form>
  );
}
