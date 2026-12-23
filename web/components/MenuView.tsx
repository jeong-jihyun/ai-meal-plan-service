"use client";
import { useRouter } from "next/navigation";
import { fit, reasons } from "@/lib/care";
import { menuById, wrapName } from "@/lib/menus";
import { judge } from "@/lib/profile";
import type { Profile } from "@/lib/profile";
import { useKcal, useMyKcal } from "@/lib/store";
import { Gate } from "./Gate";
import { Icon } from "./icons";
import { KcalEdit } from "./KcalEdit";

export function MenuView({ id }: { id: string }) {
  const router = useRouter();
  const back = () => (window.history.length > 1 ? router.back() : router.replace("/"));
  return (
    <Gate>{(p) => <Body id={id} p={p} back={back} />}</Gate>
  );
}
function Body({ id, p, back }: { id: string; p: Profile; back: () => void }) {
      const menu = menuById(id)!, showKcal = useKcal(p), [mine, setMine] = useMyKcal(), my = mine[id];
      const v = judge(menu, p), f = fit(menu, p.care);
      return (
        <div className="narrow">
          <header className="page-head pick-head"><button className="icon-btn" aria-label="뒤로" onClick={back}><Icon name="left" /></button><div><h1>{wrapName(menu.name)}</h1><p>{[`${menu.minutes}분`, reasons(f, [])].filter(Boolean).join(" · ")}</p>{showKcal && <p>약 {my ?? menu.kcal}kcal{my !== undefined && " (직접 고친 값)"}, 단백질 {menu.protein}g (추정)</p>}</div></header>
          {showKcal && <div className="menu-kcal"><KcalEdit value={my ?? menu.kcal} original={menu.kcal} edited={my !== undefined} note="이 메뉴가 나오는 모든 화면에 이 값을 써요." onSave={(v) => setMine(id, v)} /></div>}
          {v.status === "out" && <p className="alert"><Icon name="alert" />내 식단에서는 뺀 메뉴예요: {v.why.join(", ")}</p>}
          {v.status === "check" && <p className="check-note"><Icon name="alert" size={18} /><span><b>성분 확인 필요</b> 포장지에서 살펴보세요: {v.why.join(" · ")}</span></p>}
          {!p.quiet && f.tips.length > 0 && <section className="panel"><h2>이렇게 바꾸면 더 좋아요</h2><ul className="bullets">{f.tips.map((t) => <li key={t}>{t}</li>)}</ul></section>}
          <section className="panel"><h2>재료</h2><p>{menu.ingredients.join(", ")}</p>{menu.seasonings.length > 0 && <p className="muted">양념: {menu.seasonings.join(", ")}</p>}</section>
          <section className="panel"><h2>만드는 법</h2><ol className="steps">{menu.steps.map((s) => <li key={s}>{s}</li>)}</ol>
            <p className="muted">재료 양과 사진은 식약처 레시피를 연결하면서 넣을게요.</p></section>
        </div>
      );
}
