"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { fit, reasons } from "@/lib/care";
import { dishesOf, menuById, wrapName } from "@/lib/menus";
import { menuKcal, sumOf } from "@/lib/foods";
import { fromMenu } from "@/lib/log";
import { judge } from "@/lib/profile";
import type { Profile } from "@/lib/profile";
import { useKcal, useMyKcal } from "@/lib/store";
import { Gate } from "./Gate";
import { Icon } from "./icons";
import { KcalEdit } from "./KcalEdit";
import { Nutrients } from "./log/parts";

export function MenuView({ id }: { id: string }) {
  const router = useRouter();
  const back = () => (window.history.length > 1 ? router.back() : router.replace("/"));
  return (
    <Gate>{(p) => <Body id={id} p={p} back={back} />}</Gate>
  );
}
function Body({ id, p, back }: { id: string; p: Profile; back: () => void }) {
      const menu = menuById(id)!, showKcal = useKcal(p), [mine, setMine] = useMyKcal(), [edit, setEdit] = useState<string | null>(null);
      const v = judge(menu, p), f = fit(menu, p.care);
      return (
        <div className="narrow">
          <header className="page-head pick-head"><button className="icon-btn" aria-label="뒤로" onClick={back}><Icon name="left" /></button><div><h1>{wrapName(menu.name)}</h1><p>{[`${menu.minutes}분`, reasons(f, [])].filter(Boolean).join(" · ")}</p>{showKcal && <p>합계 약 {menuKcal(menu, mine)}kcal (추정)</p>}</div></header>
          {showKcal && <section className="panel dishes"><h2>음식별 칼로리</h2><ul className="foods">{dishesOf(menu).map((d) => <li key={d.name}>
            <button className="food" aria-expanded={edit === d.name} aria-label={`${d.name} 칼로리 고치기`} onClick={() => setEdit(edit === d.name ? null : d.name)}><b>{d.name}</b><span className="meta">약 {mine[d.name] ?? d.kcal}kcal{mine[d.name] !== undefined && ", 고친 값"}</span><em>고치기</em></button>
            {edit === d.name && <KcalEdit value={mine[d.name] ?? d.kcal} original={d.kcal} edited={mine[d.name] !== undefined} note="이 음식이 든 모든 메뉴에 이 값을 써요." onSave={(v) => setMine(d.name, v)} onClose={() => setEdit(null)} />}
          </li>)}</ul><Nutrients nut={sumOf(fromMenu(menu, mine).foods).nut} noNut={0} /></section>}
          {v.status === "out" && <p className="alert"><Icon name="alert" />내 식단에서는 뺀 메뉴예요: {v.why.join(", ")}</p>}
          {v.status === "check" && <p className="check-note"><Icon name="alert" size={18} /><span><b>성분 확인 필요</b> 포장지에서 살펴보세요: {v.why.join(" · ")}</span></p>}
          {!p.quiet && f.tips.length > 0 && <section className="panel"><h2>이렇게 바꾸면 더 좋아요</h2><ul className="bullets">{f.tips.map((t) => <li key={t}>{t}</li>)}</ul></section>}
          <section className="panel"><h2>재료</h2><p>{menu.ingredients.join(", ")}</p>{menu.seasonings.length > 0 && <p className="muted">양념: {menu.seasonings.join(", ")}</p>}</section>
          <section className="panel"><h2>만드는 법</h2><ol className="steps">{menu.steps.map((s) => <li key={s}>{s}</li>)}</ol>
            <p className="muted">재료 양과 사진은 식약처 레시피를 연결하면서 넣을게요.</p></section>
        </div>
      );
}
