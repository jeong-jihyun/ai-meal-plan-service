"use client";
import { useRouter } from "next/navigation";
import { QTY, comma, ratio } from "@/lib/foods";
import type { Nut } from "@/lib/foods";
import { setQty } from "@/lib/log";
import type { Eaten, LogSlot } from "@/lib/log";
import { Icon } from "../icons";
import type { IconName } from "../icons";

/** 끼니 그림: 간식 셋은 같은 그림 */
export const slotIcon = (s: LogSlot): IconName => (s === "breakfast" || s === "lunch" || s === "dinner" ? s : "snack");

export function Head({ title, sub, back, right }: { title: string; sub?: string; back: string; right?: React.ReactNode }) {
  const router = useRouter();
  return (
    <header className="bar-head">
      <button className="icon-btn" aria-label="뒤로" onClick={() => router.push(back)}><Icon name="left" /></button>
      <div>{sub && <p>{sub}</p>}<h1>{title}</h1></div>{right}
    </header>
  );
}
export function Stepper({ food, onChange }: { food: Eaten; onChange: (f: Eaten) => void }) {
  return (
    <span className="step" role="group" aria-label={`${food.name} 양`}>
      <button aria-label={`${food.name} 줄이기`} disabled={food.qty <= QTY.min} onClick={() => onChange(setQty(food, food.qty - QTY.step))}><Icon name="minus" size={16} /></button>
      <b aria-live="polite">{food.qty}</b>
      <button aria-label={`${food.name} 늘리기`} disabled={food.qty >= QTY.max} onClick={() => onChange(setQty(food, food.qty + QTY.step))}><Icon name="plus" size={16} /></button>
    </span>
  );
}
/** 탄수화물·지방·단백질 세 칸과 비율 막대. 추천 비율과 견주지 않는다. */
export function Nutrients({ nut, noNut }: { nut: Nut | null; noNut: number }) {
  const r = nut && ratio(nut), rows = [["탄수화물", "c"], ["지방", "f"], ["단백질", "p"]] as const;
  return (
    <>
      <dl className="nuts">{rows.map(([n, k]) => <div key={k}><dt>{n}</dt><dd>{nut ? `${comma(Math.round(nut[k]))}g` : "-"}</dd></div>)}</dl>
      {r && <><div className="ratio" aria-hidden="true">{rows.map(([, k]) => <i key={k} className={k} style={{ flexGrow: r[k] }} />)}</div>
        <p className="ratio-text">{rows.map(([n, k]) => <span key={k}><i className={k} />{n} {r[k]}%</span>)}</p></>}
      {nut && noNut > 0 && <p className="small">영양소를 모르는 음식 {noNut}개는 빠져 있어요.</p>}
    </>
  );
}
