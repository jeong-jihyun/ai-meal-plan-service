"use client";
import { useEffect, useRef, useState } from "react";
import { SLOTS } from "@/lib/menus";
import { WEEKDAYS, addDays, shortLabel, weekStart, weekdayIndex } from "@/lib/date";
import { weekPlan } from "@/lib/plan";
import type { Profile } from "@/lib/profile";
import { AISLES, amount, missing, shareText, shoppingList } from "@/lib/shopping";
import type { Item, Mark, ShopState, Use } from "@/lib/shopping";
import { useLog, usePicks, useShop } from "@/lib/store";
import { DemoBar, Gate } from "./Gate";
import { Icon } from "./icons";
import { Swipe } from "./Swipe";
import { WordInput } from "./WordInput";

export const Shop = ({ today }: { today: string }) => <Gate>{(p, demo) => <Body today={today} p={p} demo={demo} />}</Gate>;
const when = (u: Use) => `${WEEKDAYS[weekdayIndex(u.date)]} ${SLOTS.find((s) => s.id === u.slot)!.name}`;

/** "목 점심, 토 저녁 외 2끼" */
const uses = (item: Item, left: Use[]) => <span className="uses">{left.slice(0, 3).map(when).join(", ")}{left.length > 3 && ` 외 ${left.length - 3}끼`}{item.check.length > 0 && <span className="tag check">{item.check.join(", ")} 확인</span>}</span>;

function Body({ today, p, demo }: { today: string; p: Profile; demo: boolean }) {
  const [next, setNext] = useState(false);
  const [msg, setMsg] = useState(""), [word, setWord] = useState("");
  const [out, setOut] = useState<{ name: string; back: (s: ShopState) => ShopState } | null>(null), undoBtn = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (!out) return; const t = setTimeout(() => setOut(null), 7000); return () => clearTimeout(t); }, [out]);
  const [picks] = usePicks(), [log] = useLog(), eaten = new Set(Object.keys(log));
  const week = addDays(weekStart(today), next ? 7 : 0), from = next ? week : today;
  const [shop, save] = useShop(week);
  const { items, seasonings, meals } = shoppingList(weekPlan(week, p, picks), p, from, eaten);
  const rows = items.map((item) => ({ item, left: missing(item, shop.marks[item.name]) }));
  const todo = rows.filter((r) => r.left.length), ready = rows.filter((r) => !r.left.length);
  const cut = ready.filter((r) => shop.marks[r.item.name]?.how === "skip"), done = ready.filter((r) => !cut.includes(r));
  const total = todo.length + done.length + shop.extra.length, count = done.length + shop.extra.filter((x) => x.done).length;

  const mark = (item: Item, how: Mark["how"]) => save({ ...shop, marks: { ...shop.marks, [item.name]: { how, uses: [...new Set([...(shop.marks[item.name]?.uses ?? []), ...item.uses.map((u) => u.key)])] } } });
  const undo = (name: string) => { const marks = { ...shop.marks }; delete marks[name]; save({ ...shop, marks }); };
  /** 목록에서 뺀다. 밀다가 실수해도 바로 되돌릴 수 있게 전 상태를 기억한다. */
  const skip = (item: Item, byKey = false) => {
    const old = shop.marks[item.name]; mark(item, "skip"); setMsg("");
    setOut({ name: item.name, back: (s) => { const marks = { ...s.marks }; if (old) marks[item.name] = old; else delete marks[item.name]; return { ...s, marks }; } });
    if (byKey) setTimeout(() => undoBtn.current?.focus(), 0);
  };
  const cutExtra = (x: ShopState["extra"][number], byKey = false) => {
    const at = shop.extra.indexOf(x); save({ ...shop, extra: shop.extra.filter((y) => y !== x) }); setMsg("");
    setOut({ name: x.name, back: (s) => (s.extra.some((y) => y.name === x.name) ? s : { ...s, extra: [...s.extra.slice(0, at), x, ...s.extra.slice(at)] }) });
    if (byKey) setTimeout(() => undoBtn.current?.focus(), 0);
  };
  const dropBtn = (item: Item) => <button className="icon-btn bare drop" aria-label={`${item.name} 목록에서 빼기`} onClick={() => skip(item, true)}><Icon name="close" size={18} /></button>;
  async function share() {
    const text = shareText(`끼니맵 장보기 ${shortLabel(from)}~${shortLabel(addDays(week, 6))}`, todo, shop.extra.filter((x) => !x.done).map((x) => x.name), p.people);
    try {
      if (navigator.share) { await navigator.share({ text }); return; }
      await navigator.clipboard.writeText(text); setMsg("목록을 복사했어요. 메시지에 붙여 넣으세요.");
    } catch (e) { if ((e as Error).name !== "AbortError") setMsg("목록을 보내지 못했어요. 다시 눌러 주세요."); }
  }

  return (
    <>
    <div className="narrow">
      <header className="page-head">
        <div><p>{shortLabel(from)} ~ {shortLabel(addDays(week, 6))} · {p.people}명</p><h1>장보기</h1></div>
        <div className="seg" role="group" aria-label="주 고르기">
          <button aria-pressed={!next} onClick={() => { setNext(false); setOut(null); }}>이번 주</button>
          <button aria-pressed={next} onClick={() => { setNext(true); setOut(null); }}>다음 주</button>
        </div>
      </header>
      {demo && <DemoBar />}
      {!demo && total > 0 && (
        <section className="shop-sum">
          <p><b>{total}개 중 {count}개 준비했어요</b><span>{next ? "다음 주" : "오늘부터 남은"} {meals}끼 재료예요{p.budget > 0 && ` · 정한 식비 ${p.budget / 10000}만 원`}</span></p>
          <progress max={total} value={count} aria-label="준비한 재료" />
          <button className="btn small" disabled={count === total} onClick={share}>목록 보내기</button>
        </section>
      )}
      {msg && <p className="hint" role="status">{msg}</p>}
      {!items.length && <section className="panel"><p>{next ? "다음 주 식단이 비어 있어요." : "이번 주에 남은 끼니가 없어요. 다음 주 목록을 확인해 보세요."}</p></section>}
      {items.length > 0 && !todo.length && <section className="panel"><p><b>{done.length ? "필요한 재료를 모두 준비했어요." : "살 재료가 없어요."}</b></p></section>}

      {!demo && todo.length > 0 && !cut.length && <p className="hint swipe-tip">안 살 재료는 옆으로 밀면 목록에서 빠져요.</p>}

      {AISLES.map((a) => {
        const list = todo.filter((r) => r.item.aisle === a.id);
        return list.length > 0 && (
          <section key={a.id} className="aisle" aria-label={a.name}>
            <h2>{a.name}</h2>
            <ul className={demo ? "goods" : "goods swipe"}>{list.map(({ item, left }) => demo
              ? <li key={item.name}><div className="buy"><span className="good-name"><b>{item.name}</b><small>{amount(item.name, left.length * p.people)}</small>{uses(item, left)}</span></div></li>
              : <Swipe key={item.name} onDrop={() => skip(item)}>
                  <label><input type="checkbox" checked={false} onChange={() => mark(item, "bought")} aria-label={`${item.name} 샀어요`} />
                      <span className="good-name"><b>{item.name}</b><small>{amount(item.name, left.length * p.people)}{left.length < item.uses.length && " 더"}</small>{uses(item, left)}</span></label>
                  <button className="have" onClick={() => mark(item, "have")} aria-label={`${item.name} 집에 있어요`}>집에 있어요</button>{dropBtn(item)}
                </Swipe>
            )}</ul>
          </section>
        );
      })}

      {!demo && <section className="aisle">
        <WordInput label="더 살 것 적기" hint="예: 키친타월, 물" value={[]} text={word} setText={setWord} onRemove={() => {}}
          onAdd={(w) => { if (!shop.extra.some((x) => x.name === w) && shop.extra.length < 30) save({ ...shop, extra: [...shop.extra, { name: w, done: false }] }); }} />
        {shop.extra.length > 0 && <ul className="goods swipe extra">{shop.extra.map((x) => (
          <Swipe key={x.name} onDrop={() => cutExtra(x)}>
            <label><input type="checkbox" checked={x.done} onChange={() => save({ ...shop, extra: shop.extra.map((y) => (y === x ? { ...y, done: !y.done } : y)) })} /><span className="good-name"><b className={x.done ? "off" : undefined}>{x.name}</b></span></label>
            <button className="icon-btn bare" aria-label={`${x.name} 지우기`} onClick={() => cutExtra(x, true)}><Icon name="close" size={18} /></button>
          </Swipe>))}</ul>}
      </section>}

      {done.length > 0 && <section className="aisle ready" aria-label="준비한 재료">
        <h2>준비한 재료 {done.length}</h2>
        <ul className="goods swipe">{done.map(({ item }) => (
          <Swipe key={item.name} onDrop={() => skip(item)}><label><input type="checkbox" checked onChange={() => undo(item.name)} aria-label={`${item.name} 되돌리기`} />
            <span className="good-name"><b className="off">{item.name}</b><small>{shop.marks[item.name]?.how === "have" ? "집에 있음" : "샀음"}</small></span></label>{dropBtn(item)}</Swipe>
        ))}</ul>
      </section>}

      {!demo && cut.length > 0 && <details className="aisle cut"><summary>뺀 재료 {cut.length}</summary>
        <ul className="goods">{cut.map(({ item }) => (
          <li key={item.name}><div className="buy"><span className="good-name"><b className="off">{item.name}</b></span><button className="link" aria-label={`${item.name} 다시 넣기`} onClick={() => { undo(item.name); setOut(null); }}>다시 넣기</button></div></li>
        ))}</ul>
      </details>}

      {seasonings.length > 0 && <section className="panel spice"><h2>양념은 집에 있는지 확인하세요</h2><p>{seasonings.join(", ")}</p></section>}
      <p className="source">양은 한 끼 분량을 어림잡은 값이라 매장에서 파는 단위와 다를 수 있어요.{p.care.includes("kidney") && " 먹는 양은 병원에서 정한 기준을 따라 주세요."} 가격은 매장마다 달라 계산하지 않아요.</p>
    </div>
    <div className="snackbar" role="status">{out && <p><span><b>{out.name}</b> 뺐어요</span><button ref={undoBtn} onClick={() => { save(out.back(shop)); setOut(null); }}>되돌리기</button></p>}</div>
    </>
  );
}
