"use client";
import { useState } from "react";
import { GROUPS, SLOTS, wrapName } from "@/lib/menus";
import { WEEKDAYS, label } from "@/lib/date";
import { dayPlan, groupsOf, weekPlan } from "@/lib/plan";
import type { Slot } from "@/lib/menus";
import { useEaten, useFlag } from "@/lib/store";
import { Icon } from "./icons";
import { Plate } from "./Plate";

export function Today({ today, now }: { today: string; now: Slot }) {
  const [day, setDay] = useState(today);
  const [eaten, toggle] = useEaten();
  const [hideKcal] = useFlag("hideKcal");
  const plan = dayPlan(day);
  const have = groupsOf(plan);
  const isToday = day === today;

  return (
    <div className="today">
      <header className="page-head">
        <div>
          <h1>{isToday ? "오늘의 끼니" : `${WEEKDAYS[weekPlan(day).findIndex((d) => d.date === day)]}요일의 끼니`}</h1>
          <p>{label(day)}</p>
        </div>
        {!isToday && <button className="btn small" onClick={() => setDay(today)}>오늘로</button>}
      </header>

      <section className="map" aria-label="이번 주 끼니 지도">
        <div className="map-days">
          {weekPlan(today).map((d, i) => (
            <button key={d.date} aria-pressed={d.date === day} onClick={() => setDay(d.date)}
              aria-label={`${label(d.date)}${d.date === today ? ", 오늘" : ""}`}>
              <span className="wd">{WEEKDAYS[i]}</span>
              <span className="dn">{Number(d.date.slice(8))}</span>
              {SLOTS.map((s) => (
                <i key={s.id} className={
                  (eaten.has(`${d.date}:${s.id}`) ? "ate " : "") + (d.date === today && s.id === now ? "now" : "")} />
              ))}
            </button>
          ))}
        </div>
        <p className="legend"><i className="ate" />먹은 끼니<i className="now" />지금 끼니<i />계획</p>
      </section>

      <section className="meals" aria-label="끼니 목록">
        {SLOTS.map((s) => {
          const menu = plan.meals[s.id], key = `${day}:${s.id}`, done = eaten.has(key);
          const current = isToday && s.id === now;
          return (
            <article key={s.id} className={"meal" + (current ? " current" : "") + (done ? " done" : "")}>
              <div className="meal-top">
                <Plate groups={menu.groups} />
                <div className="meal-text">
                  <p className="slot">{s.name}{current && <em>지금 끼니</em>}</p>
                  <h2>{wrapName(menu.name)}</h2>
                  <p className="meta">
                    {menu.minutes}분{!hideKcal && <> · 약 {menu.kcal}kcal · 단백질 {menu.protein}g</>}
                  </p>
                </div>
              </div>
              <div className="meal-foot">
                <details>
                  <summary>재료 {menu.ingredients.length}가지</summary>
                  <p>{menu.ingredients.join(", ")}</p>
                  {menu.seasonings.length > 0 && <p><b>양념</b> {menu.seasonings.join(", ")}</p>}
                </details>
                {day <= today
                  ? <button className="eat" aria-pressed={done} onClick={() => toggle(key)}
                      aria-label={`${s.name} 먹었어요`}><Icon name="check" size={18} />먹었어요</button>
                  : <span className="later">예정</span>}
              </div>
            </article>
          );
        })}
      </section>

      <section className="groups" aria-label="담긴 식품군">
        <h2>{isToday ? "오늘" : "이날"} 담긴 식품군 <b>{have.length}</b>/5</h2>
        <ul>
          {GROUPS.map((g) => (
            <li key={g.id} className={have.includes(g.id) ? "" : "off"}>
              <i className={"dot g-" + g.id} />{g.name}<span>{have.includes(g.id) ? "있음" : "없음"}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
