"use client";
import { useState } from "react";
import Link from "next/link";
import { reasons } from "@/lib/care";
import { GROUPS, SLOTS, wrapName } from "@/lib/menus";
import { WEEKDAYS, hourKst, label, weekStart, weekdayIndex } from "@/lib/date";
import { currentSlot, dayPlan, groupsOf, weekPlan } from "@/lib/plan";
import type { Menu, Slot } from "@/lib/menus";
import type { Profile } from "@/lib/profile";
import { about, menuKcal } from "@/lib/foods";
import { asPlanned, entryText, fromMenu } from "@/lib/log";
import type { Entry } from "@/lib/log";
import { useKcal, useLog, useMyKcal, usePicks } from "@/lib/store";
import { useToday } from "@/lib/today";
import { CareNote, Guides } from "./Care";
import { DemoBar, Gate } from "./Gate";
import { Icon } from "./icons";
import { NewsBox } from "./News";

const slotName = (id: Slot) => SLOTS.find((s) => s.id === id)!.name;
type Props = { today: string; now: Slot; start: string };

/** 화면의 메뉴와 다른 걸 먹었으면 그 이름을 앞에 붙인다(음식을 더하거나 뺀 경우, 나중에 피할 재료를 바꾼 경우). */
const ate = (e: Entry, shown?: string) => (e.skip ? "건너뛰었어요" : `${e.foods.length && (e.menu !== shown || !asPlanned(e)) ? `${entryText(e)} ` : ""}먹었어요`);

export function Today(props: Props) {
  const today = useToday(props.today), moved = today !== props.today, start = moved && (props.start === props.today || weekStart(props.start) !== weekStart(today)) ? today : props.start;
  return <Gate>{(p, demo) => <Body key={today + start} today={today} start={start} now={moved ? currentSlot(hourKst()) : props.now} profile={p} demo={demo} />}</Gate>;
}

function Body({ today, now, start, profile, demo }: Props & { profile: Profile; demo: boolean }) {
  const [day, setDay] = useState(start);
  const [picked, setPicked] = useState<Slot | null>(null);
  const [picks] = usePicks();
  const [log, setLog] = useLog(), eaten = new Set(Object.keys(log));
  const plan = dayPlan(day, profile, picks), have = groupsOf(plan);
  const lack = GROUPS.filter((g) => !have.includes(g.id)).map((g) => g.name);
  const [mine] = useMyKcal(), kcalOf = (m: Menu | null) => (m ? menuKcal(m, mine) : 0);
  const showKcal = useKcal(profile), sum = plan.meals.reduce((n, m) => n + kcalOf(m.menu), 0);
  const isToday = day === today;
  // 펼쳐 둘 끼니 하나: 누른 것, 아니면 지금 끼니, 아니면 첫 끼니
  const open = picked ?? (isToday && profile.slots.includes(now) ? now : profile.slots[0]);
  const go = (d: string) => { setDay(d); setPicked(null); };
  const ateOn = (date: string) => profile.slots.filter((s) => log[`${date}:${s}`] && !log[`${date}:${s}`].skip).length;

  return (
    <div className="home">
      <div className="today">
        <header className="page-head">
          <div><p>{label(day)}</p><h1>{isToday ? "오늘의 끼니" : `${WEEKDAYS[weekdayIndex(day)]}요일의 끼니`}</h1></div>
          {!isToday && <button className="link" onClick={() => go(today)}>오늘로</button>}
        </header>

        <section className="days" aria-label="이번 주 날짜 고르기">
          {weekPlan(today, profile).map((d, i) => {
            const n = ateOn(d.date);
            return (
              <button key={d.date} aria-pressed={d.date === day} className={d.date === today ? "is-today" : undefined} onClick={() => go(d.date)}
                aria-label={`${label(d.date)}${d.date === today ? ", 오늘" : ""}, ${profile.slots.length}끼 중 ${n}끼 먹음`}>
                {WEEKDAYS[i]}<b>{Number(d.date.slice(8))}</b>{n > 0 && <i className="ate" />}
              </button>
            );
          })}
        </section>

        <div className="top-note">
          {demo ? <DemoBar /> : <CareNote p={profile} />}
          {!demo && !profile.asked && (
            <section className="demo ask" aria-label="더 맞춰 드리기">
              <p><b>더 잘 맞춰 드릴까요?</b>바라는 식사를 한 줄로 적어 주세요.</p>
              <Link className="btn small" href="/setup?step=4&edit=1&from=home">답하기</Link>
            </section>
          )}
        </div>

        <section className="meals" aria-label="끼니 목록">
          {plan.meals.map((meal) => {
            const key = `${day}:${meal.slot}`, done = eaten.has(key), current = isToday && meal.slot === now, isOpen = meal.slot === open;
            const slot = <p className="slot">{slotName(meal.slot)}{current && " · 지금"}{done && ` · ${ate(log[key], meal.menu?.id)}`}</p>;
            const cls = "meal" + (current ? " current" : "") + (done ? " done" : "");
            if (!meal.menu) return (
              <article key={meal.slot} className={cls + " empty"}>{slot}
                <p className="muted">조건에 맞는 메뉴가 부족해 비워 뒀어요.</p>
                <Link className="link" href="/setup?step=3&edit=1">취향 바꾸기</Link>
              </article>
            );
            const { menu, verdict, fit, wish } = meal, check = verdict.status === "check";
            if (!isOpen) return (
              <article key={meal.slot} className={cls}>{slot}
                <button className="more" aria-expanded={false} onClick={() => setPicked(meal.slot)}>
                  <b>{wrapName(menu.name)}</b><span className="meta">{menu.minutes}분{showKcal && ` · 약 ${kcalOf(menu)}kcal`}{check && <span className="warn"> · 성분 확인 필요</span>}</span>
                </button>
              </article>
            );
            return (
              <article key={meal.slot} className={cls + " open"}>{slot}
                <div className="box">
                  <h2>{wrapName(menu.name)}</h2>
                  <p className="meta">{[`${menu.minutes}분`, showKcal && `약 ${kcalOf(menu)}kcal`, reasons(fit, wish.why)].filter(Boolean).join(" · ")}</p>
                  {check && <p className="check-note"><b>성분 확인 필요</b> 포장지에서 살펴보세요: {verdict.why.join(", ")}</p>}
                  <div className="acts">
                    {demo ? null : day <= today
                      ? done && (log[key].skip || log[key].feel || (log[key].foods.length > 0 && !asPlanned(log[key])))
                        ? <Link className="eat" href={`/log/meal?date=${day}&slot=${meal.slot}`} aria-label={`${slotName(meal.slot)} 기록 보기`}><Icon name="check" size={18} />{log[key].skip ? "건너뜀" : "먹었어요"}</Link>
                        : <button className="eat" aria-pressed={done} onClick={() => { setPicked(meal.slot); setLog(key, done ? null : fromMenu(menu, mine)); }} aria-label={`${slotName(meal.slot)} 먹었어요`}>{done && <Icon name="check" size={18} />}먹었어요</button>
                      : <span className="later">예정</span>}
                    <Link href={`/menu/${menu.id}`}>만드는 법</Link>
                    {!demo && <Link href={`/pick?date=${day}&slot=${meal.slot}`}>바꾸기</Link>}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
        <Link className="card near-link" href={`/near?slot=${open}`}><span><b>근처에서 먹기</b><small>내 식단에 맞는 음식점을 회사 근처에서 찾아요</small></span><Icon name="right" size={18} /></Link>
        <div className="card day-foot">{showKcal && sum > 0 && <p className="groups sum">이날 식단 합계 약 {about(sum)}kcal</p>}
        <p className="groups">{lack.length ? `비어 있는 식품군: ${lack.join(", ")}` : "다섯 가지 식품군이 모두 들어 있어요."}</p></div>
      </div>
      <aside><NewsBox p={profile} /><Guides p={profile} /></aside>
    </div>
  );
}
