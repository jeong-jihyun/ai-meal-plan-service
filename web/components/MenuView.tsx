"use client";
import { useRouter } from "next/navigation";
import { fit, reasons } from "@/lib/care";
import { menuById, wrapName } from "@/lib/menus";
import { judge } from "@/lib/profile";
import { useFlag } from "@/lib/store";
import { Gate } from "./Gate";
import { Icon } from "./icons";

export function MenuView({ id }: { id: string }) {
  const menu = menuById(id)!, router = useRouter();
  const [hide] = useFlag("hideKcal");
  const back = () => (window.history.length > 1 ? router.back() : router.replace("/"));
  return (
    <Gate>{(p) => {
      const v = judge(menu, p), f = fit(menu, p.care);
      return (
        <div className="narrow">
          <header className="page-head pick-head"><button className="icon-btn" aria-label="뒤로" onClick={back}><Icon name="left" /></button><div><h1>{wrapName(menu.name)}</h1><p>{[`${menu.minutes}분`, reasons(f, [])].filter(Boolean).join(" · ")}</p>{!hide && !p.quiet && <p>약 {menu.kcal}kcal, 단백질 {menu.protein}g (추정)</p>}</div></header>
          {v.status === "out" && <p className="alert"><Icon name="alert" />내 식단에서는 뺀 메뉴예요: {v.why.join(", ")}</p>}
          {v.status === "check" && <p className="check-note"><Icon name="alert" size={18} /><span><b>성분 확인 필요</b> 포장지에서 살펴보세요: {v.why.join(" · ")}</span></p>}
          {!p.quiet && f.tips.length > 0 && <section className="panel"><h2>이렇게 바꾸면 더 좋아요</h2><ul className="bullets">{f.tips.map((t) => <li key={t}>{t}</li>)}</ul></section>}
          <section className="panel"><h2>재료</h2><p>{menu.ingredients.join(", ")}</p>{menu.seasonings.length > 0 && <p className="muted">양념: {menu.seasonings.join(", ")}</p>}</section>
          <section className="panel"><h2>만드는 법</h2><ol className="steps">{menu.steps.map((s) => <li key={s}>{s}</li>)}</ol>
            <p className="muted">재료 양과 사진은 식약처 레시피를 연결하면서 넣을게요.</p></section>
        </div>
      );
    }}</Gate>
  );
}
