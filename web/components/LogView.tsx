"use client";
import { useState } from "react";
import { GROUPS, SLOTS, wrapName } from "@/lib/menus";
import type { Menu } from "@/lib/menus";
import { WEEKDAYS, addDays, label, weekStart } from "@/lib/date";
import { about, entryKcal, exactFood, menuKcal, similarFoods } from "@/lib/foods";
import type { MyKcal } from "@/lib/foods";
import { FEELS, MAX_FOODS, MAX_TEXT, dayGroups, fromMenu } from "@/lib/log";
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
  const [day, setDay] = useState(start);
  const [log, setLog] = useLog(), [picks] = usePicks(), showKcal = useKcal(p);
  const monday = weekStart(day), plan = dayPlan(day, p, picks);
  const go = (d: string) => { setDay(d > today ? today : d); };
  const slots = SLOTS.filter((s) => p.slots.includes(s.id) || log[`${day}:${s.id}`]);
  const eaten = slots.map((s) => log[`${day}:${s.id}`]).filter(Boolean);
  const sums = eaten.map(entryKcal), known = sums.map((x) => x.kcal).filter((k) => k !== null), hidden = sums.reduce((n, x) => n + x.unknown, 0);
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
        {!p.quiet && <p className="log-sum"><span>먹은 끼니 {eaten.length}{hidden > 0 && showKcal && <small>칼로리 모르는 음식 {hidden}개 빼고</small>}</span>{showKcal && known.length > 0 && <b>약 {about(known.reduce((a, b) => a + b, 0))}kcal</b>}</p>}
        {slots.map((s) => {
          const key = `${day}:${s.id}`;
          return <Row key={key} name={s.name} entry={log[key]} plan={plan.meals.find((m) => m.slot === s.id)?.menu ?? null} showKcal={showKcal} save={(e) => setLog(key, e)}
            past={(name) => Object.entries(log).sort(([a], [b]) => b.localeCompare(a)).flatMap(([, e]) => e.foods).find((f) => f.name === name && f.kcal !== null)?.kcal ?? undefined} />;
        })}
        {groups.length > 0 && <p className="log-groups">먹은 식품군: {GROUPS.filter((g) => groups.includes(g.id)).map((g) => g.name).join(", ")}</p>}
        <p className="source">기록은 이 기기에만 저장돼요.{showKcal && " 메뉴의 칼로리는 추정치이고, 직접 적은 음식은 식약처 외식 영양성분 자료집(2012·2015·2017년)의 1인분 값이에요. 다르면 고칠 수 있어요."}</p>
      </>}
    </div>
  );
}

type RowProps = { name: string; entry?: Entry; plan: Menu | null; showKcal: boolean; past: (name: string) => number | undefined; save: (e: Entry | null) => void };
function Row({ name, entry: e, plan, showKcal, past, save }: RowProps) {
  const [mode, setMode] = useState<"add" | "feel" | number | null>(null), [text, setText] = useState(""), [undo, setUndo] = useState<Entry | null>(null), [mine] = useMyKcal();
  const sum = e && entryKcal(e), full = !!e && e.foods.length >= MAX_FOODS;
  const change = (next: Entry | null) => { setUndo(null); save(next); };
  const add = (words: string) => {
    const kcal = exactFood(words) ? mine[words] ?? exactFood(words)!.kcal : past(words) ?? null;
    change({ ...e, foods: [...(e?.foods ?? []), { name: words, kcal }] }); setText(""); setMode(null);
  };
  const remove = (i: number) => {
    const foods = e!.foods.filter((_, n) => n !== i);
    save(foods.length ? { ...e!, foods } : null); setUndo(e!); setMode(null);
  };
  const edit = (i: number, v: number | null) => change({ ...e!, foods: e!.foods.map((f, n) => { if (n !== i) return f; const was = f.was === undefined ? f.kcal : f.was; return v === null ? { name: f.name, kcal: was } : { name: f.name, kcal: v, was }; }) });

  return (
    <article className={"log-item" + (e ? " has" : "")} aria-label={name}>
      <div className="log-head"><span>{name}{e ? e.feel && ` · ${FEELS.find((f) => f.id === e.feel)!.name}` : plan && ", 식단 메뉴"}</span>
        {showKcal && (sum ? <b>{sum.kcal === null ? "칼로리 모름" : `합계 약 ${sum.kcal}kcal`}</b> : plan && <span>합계 약 {menuKcal(plan, mine)}kcal</span>)}</div>
      {e ? <ul className="foods">{e.foods.map((f, i) => <li key={i}>
        <div className="food-row">
          {showKcal ? <button className="food" aria-expanded={mode === i} aria-label={`${f.name} 칼로리 고치기`} onClick={() => setMode(mode === i ? null : i)}><b>{f.name}</b><span className="meta">{f.kcal === null ? "칼로리 넣기" : `약 ${f.kcal}kcal`}</span></button> : <p className="food"><b>{f.name}</b></p>}
          <button className="icon-btn" aria-label={`${f.name} 빼기`} onClick={() => remove(i)}><Icon name="close" size={18} /></button>
        </div>
        {mode === i && <KcalEdit value={f.kcal} original={f.was === undefined ? f.kcal : f.was} edited={f.was !== undefined} note="이 끼니만 바뀌어요. 반만 먹었다면 반으로 적어 주세요." onSave={(v) => edit(i, v)} onClose={() => setMode(null)} />}
      </li>)}{e.foods.length === 0 && <li className="hint">먹었다는 표시만 있어요. 음식을 추가해 보세요.</li>}</ul>
        : <p className="plan">{plan ? wrapName(plan.name) : "먹은 음식을 적어 주세요."}</p>}
      {undo && <p className="undo" role="status">뺐어요. <button className="link" onClick={() => change(undo)}>되돌리기</button></p>}
      {!e && mode !== "add" && <div className="two">
        {plan && <button className="btn main" onClick={() => change(fromMenu(plan, mine))}>먹었어요</button>}
        <button className="btn" onClick={() => setMode("add")}>{plan ? "다른 음식" : "음식 추가"}</button>
      </div>}
      {e && mode !== "add" && <div className="log-links">
        {!full && <button className="link" onClick={() => setMode("add")}>+ 음식 추가</button>}
        <button className="link" aria-expanded={mode === "feel"} onClick={() => setMode(mode === "feel" ? null : "feel")}>어땠나요?</button>
        <button className="link" onClick={() => { save(null); setUndo(e); setMode(null); }}>끼니 지우기</button>
      </div>}
      {e && mode === "feel" && <div className="chips" role="group" aria-label="어땠나요?">{FEELS.map((f) => <button key={f.id} className={"chip" + (e.feel === f.id ? " on" : "")} aria-pressed={e.feel === f.id} onClick={() => { change({ ...e, feel: e.feel === f.id ? undefined : f.id }); setMode(null); }}>{f.name}</button>)}</div>}
      {mode === "add" && <div className="log-more">
        <label htmlFor="other">먹은 음식</label>
        <form className="word-row" onSubmit={(ev) => { ev.preventDefault(); if (text.trim()) add(text.trim()); }}>
          <input id="other" value={text} maxLength={MAX_TEXT} placeholder="예: 김치찌개" autoFocus autoComplete="off" enterKeyHint="done" onChange={(ev) => setText(ev.target.value)} />
          <button className="btn main" disabled={!text.trim()}>추가</button>
        </form>
        <Similar text={text} mine={mine} showKcal={showKcal} onPick={add} />
        <button className="link" onClick={() => { setMode(null); setText(""); }}>닫기</button>
      </div>}
    </article>
  );
}

function Similar({ text, mine, showKcal, onPick }: { text: string; mine: MyKcal; showKcal: boolean; onPick: (name: string) => void }) {
  const list = similarFoods(text);
  if (!text.trim()) return null;
  if (!list.length) return showKcal ? <p className="hint">비슷한 음식을 찾지 못했어요. 추가한 뒤에 칼로리를 직접 넣을 수 있어요.</p> : null;
  return <div className="similar" role="group" aria-label="비슷한 음식">{list.map((f) => <button key={f.name} type="button" onClick={() => onPick(f.name)}><b>{f.name}</b>{showKcal && <span className="meta">{f.grams && `1인분 ${f.grams}g · `}약 {mine[f.name] ?? f.kcal}kcal</span>}</button>)}</div>;
}
