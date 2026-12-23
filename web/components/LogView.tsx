"use client";
import { useState } from "react";
import { SLOTS, menuById, wrapName } from "@/lib/menus";
import { WEEKDAYS, addDays, label, shortLabel, weekStart } from "@/lib/date";
import { FEELS, MAX_TEXT, weekGroups } from "@/lib/log";
import type { Entry } from "@/lib/log";
import { weekPlan } from "@/lib/plan";
import type { Profile } from "@/lib/profile";
import { useLog, usePicks } from "@/lib/store";
import { DemoBar, Gate } from "./Gate";
import { Icon } from "./icons";

export const LogView = ({ today }: { today: string }) => <Gate>{(p, demo) => <Body today={today} p={p} demo={demo} />}</Gate>;

function Body({ today, p, demo }: { today: string; p: Profile; demo: boolean }) {
  const now = weekStart(today);
  const [start, setStart] = useState(now);
  const [open, setOpen] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [log, setLog] = useLog(), [picks] = usePicks();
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
            <h2>{label(d.date)}{d.date === today && ", 오늘"}</h2>
            {SLOTS.filter((s) => p.slots.includes(s.id) || log[`${d.date}:${s.id}`]).map((s) => {
              const key = `${d.date}:${s.id}`, e = log[key], plan = d.meals.find((m) => m.slot === s.id)?.menu;
              return (
                <div key={s.id}>
                  <button className="log-row" aria-expanded={open === key} aria-label={`${label(d.date)} ${s.name}, ${e ? shown(e) : "기록 없음"}`} onClick={() => toggle(key)}>
                    <span className="slot">{s.name}</span>{e ? <b>{shown(e)}</b> : <b className="none">남기기</b>}
                    {e?.feel && <span className="meta">{FEELS.find((f) => f.id === e.feel)!.name}</span>}
                  </button>
                  {open === key && <div className="log-edit">
                    {!e && plan && <><p>{wrapName(plan.name)}</p><button className="btn main" onClick={() => setLog(key, { menu: plan.id })}>이 메뉴를 먹었어요</button></>}
                    {e && <div className="chips" role="group" aria-label="어땠나요?">{FEELS.map((f) => (
                      <button key={f.id} className={"chip" + (e.feel === f.id ? " on" : "")} aria-pressed={e.feel === f.id} onClick={() => setLog(key, { ...e, feel: e.feel === f.id ? undefined : f.id })}>{f.name}</button>
                    ))}</div>}
                    <label htmlFor="other">다른 걸 먹었다면</label>
                    <form className="word-row" onSubmit={(ev) => { ev.preventDefault(); if (text.trim()) setLog(key, { feel: e?.feel, text: text.trim() }); }}>
                      <input id="other" value={text} maxLength={MAX_TEXT} placeholder="예: 친구와 국밥" autoComplete="off" enterKeyHint="done" onChange={(ev) => setText(ev.target.value)} />
                      <button className="btn" disabled={!text.trim() || text.trim() === e?.text}>남기기</button>
                    </form>
                    <div className="log-acts">{e ? <button className="link" onClick={() => { setLog(key, null); setText(""); setOpen(null); }}>기록 지우기</button> : <span />}<button className="link" onClick={() => setOpen(null)}>닫기</button></div>
                  </div>}
                </div>
              );
            })}
          </section>
        ))}
        <p className="source">기록은 이 기기에만 저장돼요. 직접 적은 음식은 어떤 식품군인지 알 수 없어 위 표에 넣지 않아요.</p>
      </>}
    </div>
  );
}
