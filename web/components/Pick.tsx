"use client";
import { useRouter } from "next/navigation";
import { SLOTS, wrapName } from "@/lib/menus";
import type { Slot } from "@/lib/menus";
import { label } from "@/lib/date";
import { reasons } from "@/lib/care";
import { choices, dayPlan } from "@/lib/plan";
import type { Profile } from "@/lib/profile";
import { menuKcal } from "@/lib/foods";
import { useKcal, useMyKcal, usePicks } from "@/lib/store";
import { DemoBar, Gate } from "./Gate";
import { Icon } from "./icons";

type Props = { date: string; slot: Slot; back: string };
export function Pick(props: Props) {
  return <Gate>{(p, demo) => (demo ? <DemoBar /> : <Body {...props} p={p} />)}</Gate>;
}
function Body({ date, slot, back, p }: Props & { p: Profile }) {
  const router = useRouter();
  const [picks, pick] = usePicks();
  const showKcal = useKcal(p), [mine] = useMyKcal();
  const list = choices(slot, p), now = dayPlan(date, p, picks).meals.find((m) => m.slot === slot)?.menu?.id;
  return (
    <div className="narrow">
      <header className="page-head pick-head">
        <button className="icon-btn" aria-label="뒤로" onClick={() => router.replace(back)}><Icon name="left" /></button>
        <div><p>{label(date)}</p><h1>{SLOTS.find((s) => s.id === slot)!.name} 바꾸기</h1></div>
      </header>
      {p.care.length + p.wish.length > 0 && !p.quiet && <p className="lead">{[p.care.length && "관리 목적", p.wish.length && "바라는 식사"].filter(Boolean).join("과 ")}에 잘 맞는 메뉴부터 보여 드려요.</p>}
      {list.length === 0 && <section className="panel"><p>조건에 맞는 메뉴가 없어요. 마이에서 취향을 바꿔 보세요.</p></section>}
      <ul className="picks">
        {list.map(({ menu, verdict, fit, wish }) => (
          <li key={menu.id}>
            <button aria-pressed={now === menu.id} onClick={() => { pick(`${date}:${slot}`, menu.id); router.replace(back); }}>
              <span className="pick-text">
                <b>{wrapName(menu.name)}</b>
                <span className="meta">{[`${menu.minutes}분`, showKcal && `약 ${menuKcal(menu, mine)}kcal`, reasons(fit, wish.why)].filter(Boolean).join(" · ")}</span>
                {verdict.status === "check" && <span className="meta"><span className="tag check">성분 확인 필요</span> {verdict.why.join(", ")}</span>}
              </span>
              {now === menu.id && <Icon name="check" />}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
