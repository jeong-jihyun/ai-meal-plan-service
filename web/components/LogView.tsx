"use client";
import { useState } from "react";
import { SLOTS, menuById, wrapName } from "@/lib/menus";
import { WEEKDAYS, addDays, label, shortLabel, weekStart } from "@/lib/date";
import { FEELS, MAX_TEXT, weekGroups } from "@/lib/log";
import type { Entry } from "@/lib/log";
import { weekPlan } from "@/lib/plan";
import type { Profile } from "@/lib/profile";
import { about, entryKcal, exactFood, similarFoods } from "@/lib/foods";
import { useKcal, useLog, usePicks } from "@/lib/store";
import { DemoBar, Gate } from "./Gate";
import { Icon } from "./icons";

export const LogView = ({ today }: { today: string }) => <Gate>{(p, demo) => <Body today={today} p={p} demo={demo} />}</Gate>;

function Body({ today, p, demo }: { today: string; p: Profile; demo: boolean }) {
  const now = weekStart(today);
  const [start, setStart] = useState(now);
  const [open, setOpen] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [log, setLog] = useLog(), [picks] = usePicks();
  const showKcal = useKcal(p);
  const add = (key: string, words: string, food = exactFood(words)?.name) => setLog(key, { feel: log[key]?.feel, text: words, food });
  const go = (n: number) => { setStart(addDays(start, n)); setOpen(null); };
  const toggle = (key: string) => { setOpen(open === key ? null : key); setText(log[key]?.text ?? ""); };
  const days = weekPlan(start, p, picks).filter((d) => d.date <= today).reverse();
  const count = Object.keys(log).filter((k) => k.slice(0, 10) >= start && k.slice(0, 10) <= addDays(start, 6)).length;
  const shown = (e: Entry) => (e.menu ? wrapName(menuById(e.menu)!.name) : e.text ?? "먹었어요");

  return (
    <div className="narrow">
      <header className="page-head">
        <div><p>{shortLabel(start)} ~ {shortLabel(addDays(start, 6))}</p><h1>기록</h1></div>
        {!demo && <div className="week-nav">
          <button className="icon-btn" aria-label="지난주" onClick={() => go(-7)}><Icon name="left" /></button>
          <button className="icon-btn" aria-label="다음 주" disabled={start >= now} onClick={() => go(7)}><Icon name="right" /></button>
        </div>}
      </header>
      {demo ? <><DemoBar /><p className="hint">내 식단을 만들면 먹은 끼니를 여기서 돌아볼 수 있어요.</p></> : <>
        <p className="lead">{!count ? "끼니를 눌러 먹은 걸 남겨 보세요." : p.quiet ? "남겨 둔 끼니예요. 비어 있어도 괜찮아요." : `${count}끼를 남겼어요.`}</p>
        {count > 0 && !p.quiet && (
          <table className="grid-week">
            <caption className="sr">요일마다 먹은 식품군</caption>
            <thead><tr><td />{WEEKDAYS.map((w) => <th key={w} scope="col">{w}</th>)}</tr></thead>
            <tbody>{weekGroups(log, start).map((g) => (
              <tr key={g.id}><th scope="row">{g.name}</th>{g.days.map((on, i) => <td key={i}><i className={on ? "on" : undefined} /><span className="sr">{on ? "먹음" : "없음"}</span></td>)}</tr>
            ))}</tbody>
          </table>
        )}
        {days.map((d) => (
          <section key={d.date} className="log-day" aria-label={label(d.date)}>
            <h2>{label(d.date)}{d.date === today && ", 오늘"}{showKcal && <DaySum entries={Object.entries(log).filter(([k]) => k.startsWith(d.date)).map(([, e]) => e)} />}</h2>
            {SLOTS.filter((s) => p.slots.includes(s.id) || log[`${d.date}:${s.id}`]).map((s) => {
              const key = `${d.date}:${s.id}`, e = log[key], plan = d.meals.find((m) => m.slot === s.id)?.menu;
              return (
                <div key={s.id}>
                  <button className="log-row" aria-expanded={open === key} aria-label={`${label(d.date)} ${s.name}, ${e ? shown(e) : "기록 없음"}`} onClick={() => toggle(key)}>
                    <span className="slot">{s.name}</span>{e ? <b>{shown(e)}</b> : <b className="none">남기기</b>}
                    <span className="meta">{e && [showKcal && kcalText(e), FEELS.find((f) => f.id === e.feel)?.name].filter(Boolean).join(" · ")}</span>
                  </button>
                  {open === key && <div className="log-edit">
                    {!e && plan && <><p>{wrapName(plan.name)}{showKcal && <span className="meta"> 약 {plan.kcal}kcal</span>}</p><button className="btn main" onClick={() => setLog(key, { menu: plan.id })}>이 메뉴를 먹었어요</button></>}
                    {e && <div className="chips" role="group" aria-label="어땠나요?">{FEELS.map((f) => (
                      <button key={f.id} className={"chip" + (e.feel === f.id ? " on" : "")} aria-pressed={e.feel === f.id} onClick={() => setLog(key, { ...e, feel: e.feel === f.id ? undefined : f.id })}>{f.name}</button>
                    ))}</div>}
                    <label htmlFor="other">다른 걸 먹었다면</label>
                    <form className="word-row" onSubmit={(ev) => { ev.preventDefault(); if (text.trim()) add(key, text.trim()); }}>
                      <input id="other" value={text} maxLength={MAX_TEXT} placeholder="예: 친구와 국밥" autoComplete="off" enterKeyHint="done" onChange={(ev) => setText(ev.target.value)} />
                      <button className="btn" disabled={!text.trim() || text.trim() === e?.text}>남기기</button>
                    </form>
                    {text.trim() !== e?.text || !e.food ? <Similar text={text} showKcal={showKcal} onPick={(name) => { setText(name); add(key, name, name); }} /> : null}
                    <div className="log-acts">{e ? <button className="link" onClick={() => { setLog(key, null); setText(""); setOpen(null); }}>기록 지우기</button> : <span />}<button className="link" onClick={() => setOpen(null)}>닫기</button></div>
                  </div>}
                </div>
              );
            })}
          </section>
        ))}
        <p className="source">기록은 이 기기에만 저장돼요. 직접 적은 음식은 어떤 식품군인지 알 수 없어 표에 넣지 않아요.{showKcal && " 메뉴의 칼로리는 추정치이고, 직접 적은 음식은 식약처 외식 영양성분 자료집(2012·2015·2017년)의 1인분 값이에요."}</p>
      </>}
    </div>
  );
}

const kcalText = (e: Entry) => { const k = entryKcal(e); return k === null ? "칼로리 모름" : `약 ${k}kcal`; };
/** 남긴 끼니의 합계만. 많다, 적다는 말은 하지 않는다. */
function DaySum({ entries }: { entries: Entry[] }) {
  const known = entries.map(entryKcal).filter((k) => k !== null), hidden = entries.length - known.length;
  if (!known.length) return null;
  return <span>약 {about(known.reduce((a, b) => a + b, 0))}kcal{hidden > 0 && ` (모르는 ${hidden}끼 빼고)`}</span>;
}
function Similar({ text, showKcal, onPick }: { text: string; showKcal: boolean; onPick: (name: string) => void }) {
  const list = similarFoods(text);
  if (!text.trim()) return null;
  if (!list.length) return showKcal ? <p className="hint">비슷한 음식을 찾지 못했어요. 그대로 남기면 칼로리는 비워 둬요.</p> : null;
  return <div className="similar" role="group" aria-label="비슷한 음식">{list.map((f) => <button key={f.name} type="button" onClick={() => onPick(f.name)}><b>{f.name}</b>{showKcal && <span className="meta">1인분 {f.grams}g · 약 {f.kcal}kcal</span>}</button>)}</div>;
}
