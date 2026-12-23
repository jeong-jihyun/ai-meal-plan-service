"use client";
import { useState } from "react";
import { GROUPS, SLOTS, menuById, wrapName } from "@/lib/menus";
import type { Menu, Slot } from "@/lib/menus";
import { WEEKDAYS, addDays, label, weekStart } from "@/lib/date";
import { about, baseKcal, entryKcal, exactFood, similarFoods } from "@/lib/foods";
import { FEELS, MAX_TEXT, dayGroups } from "@/lib/log";
import type { Entry } from "@/lib/log";
import { dayPlan } from "@/lib/plan";
import type { Profile } from "@/lib/profile";
import { useKcal, useLog, useMyKcal, usePicks } from "@/lib/store";
import { DemoBar, Gate } from "./Gate";
import { Icon } from "./icons";
import { KcalEdit } from "./KcalEdit";

type Props = { today: string; start: string };
export const LogView = (props: Props) => <Gate>{(p, demo) => <Body {...props} p={p} demo={demo} />}</Gate>;

function Body({ today, start, p, demo }: Props & { p: Profile; demo: boolean }) {
  const [day, setDay] = useState(start), [open, setOpen] = useState<Slot | null>(null);
  const [log, setLog] = useLog(), [picks] = usePicks(), [mine] = useMyKcal(), showKcal = useKcal(p);
  const monday = weekStart(day), plan = dayPlan(day, p, picks);
  const go = (d: string) => { setDay(d > today ? today : d); setOpen(null); };
  const slots = SLOTS.filter((s) => p.slots.includes(s.id) || log[`${day}:${s.id}`]);
  const eaten = slots.map((s) => log[`${day}:${s.id}`]).filter(Boolean);
  const known = eaten.map((e) => entryKcal(e, mine)).filter((k) => k !== null), hidden = eaten.length - known.length;
  const groups = dayGroups(eaten);

  return (
    <div className="narrow">
      <header className="page-head">
        <div><p>{label(day)}{day === today && ", 오늘"}</p><h1>기록</h1></div>
        {!demo && <div className="week-nav">
          <button className="icon-btn" aria-label="지난주" onClick={() => go(addDays(day, -7))}><Icon name="left" /></button>
          <button className="icon-btn" aria-label="다음 주" disabled={monday >= weekStart(today)} onClick={() => go(addDays(day, 7))}><Icon name="right" /></button>
        </div>}
      </header>
      {demo ? <><DemoBar /><p className="hint">내 식단을 만들면 먹은 끼니를 여기에 남기고 돌아볼 수 있어요.</p></> : <>
        <section className="days" aria-label="날짜 고르기">
          {WEEKDAYS.map((w, i) => {
            const d = addDays(monday, i), n = SLOTS.filter((s) => log[`${d}:${s.id}`]).length;
            return <button key={d} disabled={d > today} aria-pressed={d === day} className={d === today ? "is-today" : undefined} onClick={() => go(d)} aria-label={`${label(d)}${d === today ? ", 오늘" : ""}${n ? ", 기록 있음" : ""}`}>{w}<b>{Number(d.slice(8))}</b>{n > 0 && <i className="ate" />}</button>;
          })}
        </section>
        {!p.quiet && <p className="log-sum"><span>먹은 끼니 {eaten.length}{hidden > 0 && showKcal && <small>칼로리 모르는 {hidden}끼 빼고</small>}</span>{showKcal && known.length > 0 && <b>약 {about(known.reduce((a, b) => a + b, 0))}kcal</b>}</p>}
        {slots.map((s) => {
          const key = `${day}:${s.id}`;
          return <Row key={key} name={s.name} entry={log[key]} plan={plan.meals.find((m) => m.slot === s.id)?.menu ?? null} open={open === s.id} showKcal={showKcal}
            past={(text) => Object.entries(log).filter(([k, e]) => k !== key && e.text === text && e.kcal !== undefined).sort(([a], [b]) => b.localeCompare(a))[0]?.[1].kcal}
            setOpen={(v) => setOpen(v ? s.id : null)} save={(e) => setLog(key, e)} />;
        })}
        {groups.length > 0 && <p className="log-groups">먹은 식품군: {GROUPS.filter((g) => groups.includes(g.id)).map((g) => g.name).join(", ")}</p>}
        <p className="source">기록은 이 기기에만 저장돼요.{showKcal && " 메뉴의 칼로리는 추정치이고, 직접 적은 음식은 식약처 외식 영양성분 자료집(2012·2015·2017년)의 1인분 값이에요. 다르면 고칠 수 있어요."}</p>
      </>}
    </div>
  );
}

type RowProps = { name: string; entry?: Entry; plan: Menu | null; open: boolean; showKcal: boolean; past: (text: string) => number | undefined; setOpen: (v: boolean) => void; save: (e: Entry | null) => void };
function Row({ name, entry: e, plan, open, showKcal, past, setOpen, save }: RowProps) {
  const [writing, setWriting] = useState(false), [text, setText] = useState(""), [mine] = useMyKcal();
  const kcal = e ? entryKcal(e, mine) : null, write = open && (writing || (!e && !plan));
  const add = (words: string, food = exactFood(words)?.name) => { save({ feel: e?.feel, text: words, food, kcal: food ? undefined : past(words) }); setWriting(false); setText(""); };
  const start = () => { setWriting(true); setOpen(true); setText(e?.text ?? ""); };
  const title = e ? (e.menu ? wrapName(menuById(e.menu)!.name) : e.text ?? "먹었어요") : plan ? wrapName(plan.name) : "직접 적어 주세요";
  const shown = e ? (kcal === null ? "칼로리 모름" : `약 ${kcal}kcal`) : plan ? `약 ${mine[plan.id] ?? plan.kcal}kcal` : "";
  const head = <><span className="slot">{name}{e ? e.feel && ` · ${FEELS.find((f) => f.id === e.feel)!.name}` : plan && ", 식단 메뉴"}{e && <em>{open ? "접기" : "고치기"}</em>}</span><span className="log-title"><b>{title}</b>{showKcal && <span className="meta">{shown}</span>}</span></>;
  return (
    <article className={"log-item" + (e ? " has" : "")} aria-label={name}>
      {e ? <button className="log-head" aria-expanded={open} onClick={() => { setWriting(false); setOpen(!open); }}>{head}</button> : <div className="log-head">{head}</div>}
      {!e && !write && <div className="two">
        {plan && <button className="btn main" onClick={() => { save({ menu: plan.id }); setOpen(true); }}>먹었어요</button>}
        <button className="btn" onClick={start}>{plan ? "다른 음식" : "먹은 음식 적기"}</button>
      </div>}
      {e && open && !write && <div className="log-more">
        <div className="chips" role="group" aria-label="어땠나요?">{FEELS.map((f) => <button key={f.id} className={"chip" + (e.feel === f.id ? " on" : "")} aria-pressed={e.feel === f.id} onClick={() => save({ ...e, feel: e.feel === f.id ? undefined : f.id })}>{f.name}</button>)}</div>
        <div className="log-links">
          {showKcal && <KcalEdit value={kcal} original={baseKcal(e, mine)} edited={e.kcal !== undefined} note="이 끼니만 바뀌어요. 반만 먹었다면 반으로 적어 주세요." onSave={(v) => save({ ...e, kcal: v ?? undefined })} />}
          <button className="link" onClick={start}>다른 음식으로</button>
          <button className="link" onClick={() => { save(null); setOpen(false); }}>기록 지우기</button>
        </div>
      </div>}
      {write && <div className="log-more">
        <label htmlFor="other">먹은 음식</label>
        <form className="word-row" onSubmit={(ev) => { ev.preventDefault(); if (text.trim()) add(text.trim()); }}>
          <input id="other" value={text} maxLength={MAX_TEXT} placeholder="예: 김치찌개" autoFocus autoComplete="off" enterKeyHint="done" onChange={(ev) => setText(ev.target.value)} />
          <button className="btn main" disabled={!text.trim()}>남기기</button>
        </form>
        <Similar text={text} showKcal={showKcal} onPick={(n) => add(n, n)} />
        <button className="link" onClick={() => { setWriting(false); setOpen(false); }}>닫기</button>
      </div>}
    </article>
  );
}

function Similar({ text, showKcal, onPick }: { text: string; showKcal: boolean; onPick: (name: string) => void }) {
  const list = similarFoods(text);
  if (!text.trim()) return null;
  if (!list.length) return showKcal ? <p className="hint">비슷한 음식을 찾지 못했어요. 남긴 뒤에 칼로리를 직접 넣을 수 있어요.</p> : null;
  return <div className="similar" role="group" aria-label="비슷한 음식">{list.map((f) => <button key={f.name} type="button" onClick={() => onPick(f.name)}><b>{f.name}</b>{showKcal && <span className="meta">1인분 {f.grams}g · 약 {f.kcal}kcal</span>}</button>)}</div>;
}
