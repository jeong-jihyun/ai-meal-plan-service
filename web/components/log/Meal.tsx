"use client";
import { useState } from "react";
import Link from "next/link";
import { addDays, label } from "@/lib/date";
import { comma, entrySum, itemKcal, menuKcal } from "@/lib/foods";
import { wrapName } from "@/lib/menus";
import { FEELS, MAX_FOODS, QUICK, editKcal, fromMenu, slotTitle } from "@/lib/log";
import type { Eaten, Entry } from "@/lib/log";
import { dayPlan } from "@/lib/plan";
import type { At } from "@/lib/at";
import type { Profile } from "@/lib/profile";
import { useKcal, useLog, useMyKcal, usePicks } from "@/lib/store";
import { DemoBar, Gate } from "../Gate";
import { Icon } from "../icons";
import { KcalEdit } from "../KcalEdit";
import { Picker } from "./Picker";
import { Head, Stepper } from "./parts";

export const Meal = (at: At) => <Gate>{(p, demo) => (demo ? <DemoBar /> : <Body {...at} p={p} />)}</Gate>;
function Body({ today, date, slot, p }: At & { p: Profile }) {
  const [log, setLog] = useLog(), [picks] = usePicks(), [mine] = useMyKcal(), showKcal = useKcal(p);
  const [edit, setEdit] = useState<number | "quick" | null>(null), [undo, setUndo] = useState<{ was: Entry | null; text: string } | null>(null);
  const key = `${date}:${slot}`, e = log[key], q = `date=${date}&slot=${slot}`, sum = e && entrySum(e);
  const menu = dayPlan(date, p, picks).meals.find((m) => m.slot === slot)?.menu, before = log[`${addDays(date, -1)}:${slot}`];
  const save = (next: Entry | null, text?: string) => { setUndo(text ? { was: e ?? null, text } : null); setLog(key, next); setEdit(null); };
  const add = (foods: Eaten[]) => save({ ...(e?.menu && { menu: e.menu }), ...(e?.feel && { feel: e.feel }), foods: [...(e?.foods ?? []), ...foods].slice(0, MAX_FOODS) });
  const put = (i: number, f: Eaten) => { setUndo(null); setLog(key, { ...e!, foods: e!.foods.map((x, n) => (n === i ? f : x)) }); };
  const remove = (i: number) => { const foods = e!.foods.filter((_, n) => n !== i); save(foods.length ? { ...e!, foods } : null, `${e!.foods[i].name} 뺐어요.`); };

  return (
    <div className="narrow">
      <Head title={slotTitle(slot)} sub={label(date) + (date === today ? ", 오늘" : "")} back={`/log?date=${date}`}
        right={!e && <button className="link" onClick={() => save({ foods: [], skip: true }, "건너뛴 끼니로 남겼어요.")}>건너뛰기</button>} />
      {undo && <p className="undo" role="status">{undo.text}<button className="link" onClick={() => { setLog(key, undo.was); setUndo(null); }}>되돌리기</button></p>}
      {e && <section className="card">
        <div className="card-head"><h2>먹은 음식</h2>{showKcal && !e.skip && <b>{sum!.kcal === null ? "칼로리 모름" : `합계 ${comma(sum!.kcal)}kcal`}</b>}</div>
        {e.skip ? <p className="muted">건너뛰었어요. 먹었다면 아래에서 음식을 골라 주세요.</p> : e.foods.length === 0 ? <p className="muted">먹었다는 표시만 있어요. 아래에서 음식을 골라 주세요.</p>
          : <ul>{e.foods.map((f, i) => { const k = itemKcal(f); return (
            <li key={i + f.name} className="ate-row">
              <div>{showKcal ? <button className="ate-main" aria-expanded={edit === i} aria-label={`${f.name} 칼로리 고치기`} onClick={() => setEdit(edit === i ? null : i)}><b>{f.name}</b><small>{k === null ? "칼로리 넣기" : `${comma(k)}kcal`}{f.was !== undefined && ", 고친 값"}</small></button> : <p className="ate-main"><b>{f.name}</b></p>}
                {f.name !== QUICK && <Stepper food={f} onChange={(x) => put(i, x)} />}
                <button className="icon-btn" aria-label={`${f.name} 빼기`} onClick={() => remove(i)}><Icon name="close" size={18} /></button></div>
              {edit === i && <KcalEdit value={f.kcal} original={f.was === undefined ? f.kcal : f.was} edited={f.was !== undefined} note={f.qty === 1 ? "이 끼니만 바뀌어요." : "1인분 칼로리예요. 이 끼니만 바뀌어요."} onSave={(v) => put(i, editKcal(f, v))} onClose={() => setEdit(null)} />}
            </li>); })}</ul>}
        {!e.skip && <div className="chips feel" role="group" aria-label="어땠나요?">{FEELS.map((f) => <button key={f.id} className={"chip" + (e.feel === f.id ? " on" : "")} aria-pressed={e.feel === f.id} onClick={() => { setUndo(null); setLog(key, { ...e, feel: e.feel === f.id ? undefined : f.id }); }}>{f.name}</button>)}</div>}
        <div className="log-links">
          {e.foods.length > 0 && <Link className="link" href={`/log/set?from=meal&${q}`}>내 식사로 저장</Link>}
          <button className="link" onClick={() => save(null, "기록을 지웠어요.")}>{e.skip ? "건너뛰기 취소" : "끼니 지우기"}</button>
        </div>
      </section>}
      {!e && menu && <section className="card plan-card">
        <p className="muted">오늘 식단{showKcal && `, 약 ${menuKcal(menu, mine)}kcal`}</p><h2>{wrapName(menu.name)}</h2>
        <button className="btn main wide" onClick={() => save(fromMenu(menu, mine))}>식단대로 먹었어요</button>
      </section>}
      <section className="card ways" aria-label="남기는 방법">
        <Link href={`/log/find?${q}`}><span><Icon name="search" /></span>음식 찾기</Link>
        {showKcal && <button aria-expanded={edit === "quick"} onClick={() => setEdit(edit === "quick" ? null : "quick")}><span><Icon name="fire" /></span>칼로리만 적기</button>}
        <button disabled={!before?.foods.length} onClick={() => add(before.foods)}><span><Icon name="week" /></span>어제와 같게</button>
        {edit === "quick" && <KcalEdit value={null} original={null} edited={false} note="무엇을 먹었는지 적지 않고 숫자만 남겨요." onSave={(v) => v !== null && add([{ name: QUICK, qty: 1, kcal: v }])} onClose={() => setEdit(null)} />}
      </section>
      <Picker p={p} id={key} plan={[]} tabs={["fav", "food", "set"]} action="남기기" onSave={add} key={e ? e.foods.length : "none"} />
    </div>
  );
}
