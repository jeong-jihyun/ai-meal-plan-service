"use client";
import { useRouter } from "next/navigation";
import { SLOTS, wrapName } from "@/lib/menus";
import type { Slot } from "@/lib/menus";
import { label } from "@/lib/date";
import { choices, dayPlan } from "@/lib/plan";
import type { Profile } from "@/lib/profile";
import { useFlag, usePicks } from "@/lib/store";
import { CareNote, Why } from "./Care";
import { DemoBar, Gate } from "./Gate";
import { Icon } from "./icons";
import { Plate } from "./Plate";

type Props = { date: string; slot: Slot; back: string };
export function Pick(props: Props) {
  return <Gate>{(p, demo) => (demo ? <DemoBar /> : <Body {...props} p={p} />)}</Gate>;
}
function Body({ date, slot, back, p }: Props & { p: Profile }) {
  const router = useRouter();
  const [picks, pick] = usePicks();
  const [hide] = useFlag("hideKcal");
  const list = choices(slot, p), now = dayPlan(date, p, picks).meals.find((m) => m.slot === slot)?.menu?.id;
  return (
    <div className="narrow">
      <header className="page-head pick-head">
        <button className="icon-btn" aria-label="뒤로" onClick={() => router.replace(back)}><Icon name="left" /></button>
        <div><p className="eyebrow">CHANGE MENU</p><h1>{SLOTS.find((s) => s.id === slot)!.name} 바꾸기</h1><p>{label(date)}</p></div>
      </header>
      <CareNote p={p} />
      {p.care.length + p.wish.length > 0 && !p.quiet && <p className="lead">{[p.care.length && "관리 목적", p.wish.length && "바라는 식사"].filter(Boolean).join("과 ")}에 잘 맞는 메뉴부터 보여 드려요.</p>}
      {list.length === 0 && <section className="panel"><p>조건에 맞는 메뉴가 없어요. 마이에서 취향을 바꿔 보세요.</p></section>}
      <ul className="picks">
        {list.map(({ menu, verdict, fit, wish }) => (
          <li key={menu.id}>
            <button aria-pressed={now === menu.id} onClick={() => { pick(`${date}:${slot}`, menu.id); router.replace(back); }}>
              <Plate groups={menu.groups} size={48} />
              <span className="pick-text">
                <b>{wrapName(menu.name)}</b>
                <span className="meta">{menu.minutes}분{!hide && !p.quiet && ` · 약 ${menu.kcal}kcal`}</span>
                <Why fit={fit} quiet={p.quiet} wish={wish.why} />
                {verdict.status === "check" && <span className="meta"><span className="tag check">성분 확인 필요</span> {verdict.why.join(" · ")}</span>}
              </span>
              {now === menu.id && <Icon name="check" />}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
