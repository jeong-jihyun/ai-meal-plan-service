"use client";
import { useRouter } from "next/navigation";
import { SLOTS, wrapName } from "@/lib/menus";
import type { Slot } from "@/lib/menus";
import { label } from "@/lib/date";
import { choices } from "@/lib/plan";
import type { Profile } from "@/lib/profile";
import { useFlag, usePicks } from "@/lib/store";
import { Blocked, PickNote } from "./Blocked";
import { DemoBar, Gate } from "./Gate";
import { Icon } from "./icons";
import { Plate } from "./Plate";

type Props = { date: string; slot: Slot; back: string };

export function Pick(props: Props) {
  return <Gate>{(p, demo) => (demo ? <DemoBar /> : p.mode === "stop" ? <Blocked title="메뉴 고르기" /> : <Body {...props} p={p} />)}</Gate>;
}

function Body({ date, slot, back, p }: Props & { p: Profile }) {
  const router = useRouter();
  const [picks, pick] = usePicks();
  const [hideKcal] = useFlag("hideKcal");
  const key = `${date}:${slot}`, list = choices(slot, p);
  return (
    <div className="narrow">
      <header className="page-head pick-head">
        <button className="icon-btn" aria-label="뒤로" onClick={() => router.replace(back)}><Icon name="left" /></button>
        <div><h1>{SLOTS.find((s) => s.id === slot)!.name} 고르기</h1><p>{label(date)}</p></div>
      </header>
      <PickNote />
      <p className="lead">여러 식품군이 든 메뉴부터 보여 드려요.</p>
      {list.length === 0 && <section className="panel"><p>알레르기와 취향에 맞는 메뉴가 없어요. 마이에서 취향을 바꿔 보세요.</p></section>}
      <ul className="picks">
        {list.map(({ menu, verdict, good }) => (
          <li key={menu.id}>
            <button aria-pressed={picks[key] === menu.id} onClick={() => { pick(key, menu.id); router.replace(back); }}>
              <Plate groups={menu.groups} size={48} />
              <span className="pick-text">
                <b>{wrapName(menu.name)}</b>
                <span className="meta">{menu.minutes}분{!hideKcal && ` · 약 ${menu.kcal}kcal`}</span>
                <span className="tags">{good.map((g) => <span key={g} className="tag good">{g}</span>)}
                  {verdict.status === "check" && <span className="tag check">성분 확인 필요</span>}</span>
                {verdict.status === "check" && <span className="meta">포장지에서 살펴보세요: {verdict.why.join(" · ")}</span>}
              </span>
              {picks[key] === menu.id && <Icon name="check" />}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
