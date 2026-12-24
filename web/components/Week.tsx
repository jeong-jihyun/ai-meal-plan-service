"use client";
import { useToday } from "@/lib/today";
import { useState } from "react";
import { SLOTS, wrapName } from "@/lib/menus";
import { WEEKDAYS, addDays, shortLabel, weekStart, weekdayIndex } from "@/lib/date";
import { weekPlan } from "@/lib/plan";
import type { Profile } from "@/lib/profile";
import Link from "next/link";
import { about, menuKcal } from "@/lib/foods";
import { useKcal, useMyKcal, usePicks } from "@/lib/store";
import { DemoBar, Gate } from "./Gate";

export function Week(props: { today: string }) {
  const today = useToday(props.today);
  return <Gate>{(p, demo) => <Body today={today} profile={p} demo={demo} />}</Gate>;
}

function Body({ today, profile, demo }: { today: string; profile: Profile; demo: boolean }) {
  const [picks] = usePicks();
  const showKcal = useKcal(profile), [mine] = useMyKcal();
  const [next, setNext] = useState(false);
  const start = addDays(weekStart(today), next ? 7 : 0);
  const days = weekPlan(start, profile, picks);
  return (
    <>
      <header className="page-head">
        <div>
          <p>{shortLabel(start)} ~ {shortLabel(addDays(start, 6))}</p>
          <h1>주간 식단</h1>
        </div>
        <div className="seg" role="group" aria-label="주 고르기">
          <button aria-pressed={!next} onClick={() => setNext(false)}>이번 주</button>
          <button aria-pressed={next} onClick={() => setNext(true)}>다음 주</button>
        </div>
      </header>
      {demo && <div className="top-note"><DemoBar /></div>}
      {!next && weekdayIndex(today) > 0 && <a className="jump" href="#today">오늘 식단으로 이동</a>}
      <div className="week" style={{ "--n": profile.slots.length } as React.CSSProperties}>
        {days.map((d, i) => (
          <section key={d.date} id={d.date === today ? "today" : undefined} className={"day" + (d.date === today ? " is-today" : "")} aria-label={`${WEEKDAYS[i]}요일`}>
            <h2>{WEEKDAYS[i]} <span>{shortLabel(d.date)}</span>{d.date === today && <em className="sr">오늘</em>}</h2>
            <ul>
              {d.meals.map((meal) => {
                const { menu } = meal, name = SLOTS.find((s) => s.id === meal.slot)!.name;
                if (!menu) return <li key={meal.slot} className="none"><div><span className="slot">{name}</span><b>맞는 메뉴 부족</b></div></li>;
                return (
                  <li key={meal.slot}>
                    <div>
                      <span className="slot">{name}</span>
                      <Link href={`/menu/${menu.id}`}><b>{wrapName(menu.name)}</b></Link>
                      {showKcal && <span className="kcal">약 {menuKcal(menu, mine)}kcal</span>}
                      {meal.verdict.status === "check" && <span className="tag check">성분 확인 필요</span>}
                    </div>
                    {!demo && <Link className="mini-link" href={`/pick?date=${d.date}&slot=${meal.slot}&from=week`} aria-label={`${WEEKDAYS[i]}요일 ${name} 바꾸기`}>바꾸기</Link>}
                  </li>
                );
              })}
            </ul>
            {showKcal && <p className="kcal day-sum">합계 약 {about(d.meals.reduce((n, m) => n + (m.menu ? menuKcal(m.menu, mine) : 0), 0))}kcal</p>}
          </section>
        ))}
      </div>
      <p className="note">같은 메뉴는 한 주에 2번까지만 넣어요. 성분 확인이 필요한 까닭은 오늘 화면에서 메뉴를 누르면 나와요.</p>
    </>
  );
}
