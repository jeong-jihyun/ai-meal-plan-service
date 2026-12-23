"use client";
import { useState } from "react";
import { SLOTS, wrapName } from "@/lib/menus";
import { WEEKDAYS, addDays, shortLabel, weekStart, weekdayIndex } from "@/lib/date";
import { weekPlan } from "@/lib/plan";
import { useFlag } from "@/lib/store";
import { Icon } from "./icons";
import { Plate } from "./Plate";

export function Week({ today }: { today: string }) {
  const [next, setNext] = useState(false);
  const [hideKcal] = useFlag("hideKcal");
  const start = addDays(weekStart(today), next ? 7 : 0);
  const days = weekPlan(start);
  return (
    <>
      <header className="page-head">
        <div>
          <h1>주간 식단</h1>
          <p>{shortLabel(start)} ~ {shortLabel(addDays(start, 6))}</p>
        </div>
        <div className="seg" role="group" aria-label="주 고르기">
          <button aria-pressed={!next} onClick={() => setNext(false)}>이번 주</button>
          <button aria-pressed={next} onClick={() => setNext(true)}>다음 주</button>
        </div>
      </header>
      {!next && weekdayIndex(today) > 0 && <a className="jump" href="#today">오늘 식단으로 이동</a>}
      <div className="week">
        {days.map((d, i) => (
          <section key={d.date} id={d.date === today ? "today" : undefined} className={"day" + (d.date === today ? " is-today" : "")} aria-label={`${WEEKDAYS[i]}요일`}>
            <h2>{WEEKDAYS[i]} <span>{shortLabel(d.date)}</span>{d.date === today && <em>오늘</em>}</h2>
            <ul>
              {SLOTS.map((s) => {
                const menu = d.meals[s.id];
                return (
                  <li key={s.id}>
                    <Plate groups={menu.groups} size={32} />
                    <div>
                      <span className="slot">{s.name}</span>
                      <b>{wrapName(menu.name)}</b>
                      <span className="meta">{menu.minutes}분{!hideKcal && ` · 약 ${menu.kcal}kcal`}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
      <p className="note"><Icon name="check" size={18} />같은 메뉴는 한 주에 2번까지만 넣어요.</p>
    </>
  );
}
