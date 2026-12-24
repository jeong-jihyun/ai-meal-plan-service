"use client";
import { useState } from "react";
import { useToday } from "@/lib/today";
import Link from "next/link";
import { GROUPS, wrapName } from "@/lib/menus";
import { addDays, label } from "@/lib/date";
import { comma, entrySum, sumOf } from "@/lib/foods";
import { LOG_SLOTS, dayEntries, dayGroups, entryText, lastWeek } from "@/lib/log";
import { dayPlan } from "@/lib/plan";
import type { Profile } from "@/lib/profile";
import { useGoal, useKcal, useLog, usePicks } from "@/lib/store";
import { DemoBar, Gate } from "../Gate";
import { Icon } from "../icons";
import { Where } from "../account/Card";
import { Bars } from "./Bars";
import { Goal } from "./Goal";
import { Nutrients, slotIcon } from "./parts";

type Props = { today: string; start: string };
export function LogDay(props: Props) { const today = useToday(props.today), start = props.start === props.today ? today : props.start; return <Gate>{(p, demo) => <Body key={start + today} today={today} start={start} p={p} demo={demo} />}</Gate>; }

function Body({ today, start, p, demo }: Props & { p: Profile; demo: boolean }) {
  const [day, setDay] = useState(start), [log] = useLog(), [picks] = usePicks(), [goal] = useGoal(), showKcal = useKcal(p);
  if (demo) return <div className="narrow"><header className="page-head"><div><h1>기록</h1></div></header><DemoBar /><p className="hint">내 식단을 만들면 먹은 끼니를 여기에 남기고 돌아볼 수 있어요.</p></div>;
  const plan = dayPlan(day, p, picks), entries = dayEntries(log, day), sum = sumOf(entries.flatMap((e) => e.foods)), groups = dayGroups(entries), week = lastWeek(log, today);
  const name = day === today ? "오늘" : day === addDays(today, -1) ? "어제" : label(day);
  return (
    <div className="narrow">
      <header className="page-head"><div><p>{label(day)}</p><h1>기록</h1></div></header>
      <div className="day-move">
        <button className="icon-btn" aria-label="하루 전" onClick={() => setDay(addDays(day, -1))}><Icon name="left" /></button>
        <button className="day-pill" aria-label={day === today ? "오늘" : `${name}, 누르면 오늘로`} onClick={() => setDay(today)}>{name}</button>
        <button className="icon-btn" aria-label="하루 뒤" disabled={day >= today} onClick={() => setDay(addDays(day, 1))}><Icon name="right" /></button>
      </div>
      {showKcal && <section className="card" aria-label="하루 합계">
        <p className="big">{comma(sum.kcal ?? 0)} <small>kcal</small></p>
        {goal !== null && <div className="goal-bar"><progress max={goal} value={Math.min(sum.kcal ?? 0, goal)} aria-label="정한 목표까지" /></div>}
        <Goal />
        <Nutrients nut={sum.nut} noNut={sum.noNut} />
        {sum.unknown > 0 && <p className="small">칼로리를 모르는 음식 {sum.unknown}개는 빠져 있어요.</p>}
      </section>}
      <section className="card slots" aria-labelledby="slots">
        <h2 id="slots">식사 기록</h2>
        <ul>{LOG_SLOTS.map((s) => {
          const e = log[`${day}:${s.id}`], menu = plan.meals.find((m) => m.slot === s.id)?.menu, q = `date=${day}&slot=${s.id}`, k = e && entrySum(e).kcal;
          return (
            <li key={s.id} className={e ? "has" : undefined}>
              <Link className="slot-row" href={`/log/meal?${q}`}>
                <span className="slot-ic"><Icon name={slotIcon(s.id)} /></span>
                <span className="slot-text"><b>{s.name}</b>{e ? <small>{entryText(e)}</small> : menu && <small>오늘 식단: {wrapName(menu.name)}</small>}</span>
                {showKcal && k !== null && k !== undefined && <strong>{comma(k)}</strong>}
              </Link>
              <Link className="slot-add" href={`/log/find?${q}`} aria-label={`${s.name} 음식 추가`}><Icon name="plus" /></Link>
            </li>
          );
        })}</ul>
      </section>
      {groups.length > 0 && <section className="card"><h2>먹은 식품군</h2><p className="muted">{GROUPS.filter((g) => groups.includes(g.id)).map((g) => g.name).join(", ")}</p></section>}
      <Link className="card go-week" href="/log/week"><span className="card-head"><b>지난 7일</b><Icon name="right" size={18} /></span>
        {showKcal ? <Bars days={week.days} today={today} /> : <span className="muted">{week.recorded ? "남긴 기록 돌아보기" : "아직 남긴 기록이 없어요"}</span>}</Link>
      <p className="source"><Where />{showKcal && " 식단 음식의 숫자는 추정치이고, 찾은 음식은 식약처 외식 영양성분 자료집(2012·2015·2017년)의 1인분 값이에요."}</p>
    </div>
  );
}
