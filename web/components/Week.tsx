"use client";
import { useState } from "react";
import { SLOTS, wrapName } from "@/lib/menus";
import { WEEKDAYS, addDays, shortLabel, weekStart, weekdayIndex } from "@/lib/date";
import { weekPlan } from "@/lib/plan";
import type { Profile } from "@/lib/profile";
import Link from "next/link";
import { useFlag, usePicks } from "@/lib/store";
import { CareNote } from "./Care";
import { DemoBar, Gate } from "./Gate";
import { Icon } from "./icons";
import { Plate } from "./Plate";

export function Week({ today }: { today: string }) {
  return <Gate>{(p, demo) => <Body today={today} profile={p} demo={demo} />}</Gate>;
}

function Body({ today, profile, demo }: { today: string; profile: Profile; demo: boolean }) {
  const [picks] = usePicks();
  const [next, setNext] = useState(false);
  const [flag] = useFlag("hideKcal");
  const hideKcal = flag || profile.quiet;
  const start = addDays(weekStart(today), next ? 7 : 0);
  const days = weekPlan(start, profile, picks);
  return (
    <>
      <header className="page-head">
        <div>
          <p className="eyebrow">WEEK PLAN</p>
          <h1>주간 식단</h1>
          <p>{shortLabel(start)} ~ {shortLabel(addDays(start, 6))}</p>
        </div>
        <div className="seg" role="group" aria-label="주 고르기">
          <button aria-pressed={!next} onClick={() => setNext(false)}>이번 주</button>
          <button aria-pressed={next} onClick={() => setNext(true)}>다음 주</button>
        </div>
      </header>
      <div className="top-note">{demo ? <DemoBar /> : <CareNote p={profile} />}</div>
      {!next && weekdayIndex(today) > 0 && <a className="jump" href="#today">오늘 식단으로 이동</a>}
      <div className="week" style={{ "--n": profile.slots.length } as React.CSSProperties}>
        {days.map((d, i) => (
          <section key={d.date} id={d.date === today ? "today" : undefined} className={"day" + (d.date === today ? " is-today" : "")} aria-label={`${WEEKDAYS[i]}요일`}>
            <h2>{WEEKDAYS[i]} <span>{shortLabel(d.date)}</span>{d.date === today && <em>오늘</em>}</h2>
            <ul>
              {d.meals.map((meal) => {
                const { menu } = meal, name = SLOTS.find((s) => s.id === meal.slot)!.name;
                if (!menu) return <li key={meal.slot} className="none"><div><span className="slot">{name}</span><b>맞는 메뉴 부족</b></div></li>;
                return (
                  <li key={meal.slot}>
                    <Plate groups={menu.groups} size={32} />
                    <div>
                      <span className="slot">{name}</span>
                      <Link href={`/menu/${menu.id}`}><b>{wrapName(menu.name)}</b></Link>
                      <span className="meta">{menu.minutes}분{!hideKcal && ` · 약 ${menu.kcal}kcal`}</span>
                      {!demo && <Link className="mini-link" href={`/pick?date=${d.date}&slot=${meal.slot}&from=week`} aria-label={`${WEEKDAYS[i]}요일 ${name} 바꾸기`}>바꾸기</Link>}
                      {meal.verdict.status === "check" && <span className="tag check">성분 확인 필요</span>}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
      <p className="note"><Icon name="check" size={18} />같은 메뉴는 한 주에 2번까지만 넣어요. 성분 확인이 필요한 까닭은 오늘 화면의 카드에 나와요.</p>
    </>
  );
}
