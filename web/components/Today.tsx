"use client";
import { useState } from "react";
import Link from "next/link";
import { GROUPS, SLOTS, wrapName } from "@/lib/menus";
import { WEEKDAYS, label, weekdayIndex } from "@/lib/date";
import { dayPlan, groupsOf, weekPlan } from "@/lib/plan";
import type { Slot } from "@/lib/menus";
import type { Profile } from "@/lib/profile";
import { useEaten, useFlag, usePicks } from "@/lib/store";
import { CareNote, Guides, Why } from "./Care";
import { DemoBar, Gate } from "./Gate";
import { Icon } from "./icons";
import { NewsBox } from "./News";
import { Plate } from "./Plate";

const slotName = (id: Slot) => SLOTS.find((s) => s.id === id)!.name;

type Props = { today: string; now: Slot; start: string };

export function Today(props: Props) {
  return <Gate>{(p, demo) => <Body {...props} profile={p} demo={demo} />}</Gate>;
}

function Body({ today, now, start, profile, demo }: Props & { profile: Profile; demo: boolean }) {
  const [day, setDay] = useState(start);
  const [picks] = usePicks();
  const pickHref = (slot: Slot) => `/pick?date=${day}&slot=${slot}`;
  const [eaten, toggle] = useEaten();
  const [flag] = useFlag("hideKcal");
  const hideKcal = flag || profile.quiet;
  const plan = dayPlan(day, profile, picks);
  const have = groupsOf(plan);
  const isToday = day === today;
  const ateOn = (date: string) => profile.slots.filter((s) => eaten.has(`${date}:${s}`)).length;

  return (
    <>
    <div className="today">
      <header className="page-head">
        <div>
          <p className="eyebrow">TODAY</p>
          <h1>{isToday ? "오늘의 끼니" : `${WEEKDAYS[weekdayIndex(day)]}요일의 끼니`}</h1>
          <p>{label(day)}{!demo && day <= today && ` · ${profile.slots.length}끼 중 ${ateOn(day)}끼 먹었어요`}</p>
        </div>
        {!isToday && <button className="btn small" onClick={() => setDay(today)}>오늘로</button>}
      </header>

      <div className="top-note">{demo ? <DemoBar /> : <CareNote p={profile} />}
      {!demo && !profile.asked && (
        <section className="demo ask" aria-label="더 맞춰 드리기">
          <p><b>더 잘 맞춰 드릴까요?</b>바라는 식사를 한 줄로 적어 주세요.</p>
          <Link className="btn" href="/setup?step=4&edit=1&from=home">답하기</Link>
        </section>
      )}
      </div>

      <section className="days" aria-label="이번 주 날짜 고르기">
        {weekPlan(today, profile).map((d, i) => {
          const n = ateOn(d.date);
          return (
            <button key={d.date} aria-pressed={d.date === day} className={d.date === today ? "is-today" : undefined} onClick={() => setDay(d.date)}
              aria-label={`${label(d.date)}${d.date === today ? ", 오늘" : ""}, ${profile.slots.length}끼 중 ${n}끼 먹음`}>
              {WEEKDAYS[i]}<b>{Number(d.date.slice(8))}</b>
              <span aria-hidden="true">{profile.slots.map((s) => <i key={s} className={eaten.has(`${d.date}:${s}`) ? "ate" : undefined} />)}</span>
            </button>
          );
        })}
      </section>

      <section className="meals" aria-label="끼니 목록">
        {plan.meals.map((meal) => {
          const name = slotName(meal.slot), key = `${day}:${meal.slot}`, done = eaten.has(key);
          const current = isToday && meal.slot === now;
          if (!meal.menu) return (
            <article key={meal.slot} className="meal empty">
              <p className="slot">{name}</p>
              <h2>맞는 메뉴가 부족해요</h2>
              <p className="meta">고른 조건에 맞는 메뉴를 한 주에 2번씩 넣고도 모자라 비워 뒀어요.</p>
              <Link className="link" href="/setup?step=3&edit=1">취향 바꾸기</Link>
            </article>
          );
          const { menu, verdict, fit, wish } = meal;
          return (
            <article key={meal.slot} className={"meal" + (current ? " current" : "") + (done ? " done" : "")}>
              <div className="meal-top">
                <Plate groups={menu.groups} />
                <div className="meal-text">
                  <p className="slot">{name}{current && <em>지금 끼니</em>}</p>
                  <h2>{wrapName(menu.name)}</h2>
                  <p className="meta">
                    {menu.minutes}분{!hideKcal && <> · 약 {menu.kcal}kcal · 단백질 {menu.protein}g</>}
                  </p>
                </div>
              </div>
              <Why fit={fit} quiet={profile.quiet} wish={wish.why} />
              {verdict.status === "check" && (
                <p className="check-note"><Icon name="alert" size={18} /><span><b>성분 확인 필요</b> 포장지에서 살펴보세요: {verdict.why.join(" · ")}</span></p>
              )}
              <div className="meal-foot">
                <Link className="link" href={`/menu/${menu.id}`}>만드는 법</Link>
                {!demo && <Link className="link" href={pickHref(meal.slot)}>바꾸기</Link>}
                {demo ? null : day <= today
                  ? <button className="eat" aria-pressed={done} onClick={() => toggle(key)}
                      aria-label={`${name} 먹었어요`}><Icon name="check" size={18} />먹었어요</button>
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
    <NewsBox p={profile} />
    <Guides p={profile} />
    </>
  );
}
