"use client";
import { useState } from "react";
import { SLOTS } from "@/lib/menus";
import { WEEKDAYS, addDays, shortLabel, weekStart, weekdayIndex } from "@/lib/date";
import { weekPlan } from "@/lib/plan";
import type { Profile } from "@/lib/profile";
import { AISLES, amount, missing, shareText, shoppingList } from "@/lib/shopping";
import type { Item, Mark, Use } from "@/lib/shopping";
import { useEaten, usePicks, useShop } from "@/lib/store";
import { DemoBar, Gate } from "./Gate";
import { Icon } from "./icons";
import { WordInput } from "./WordInput";

export const Shop = ({ today }: { today: string }) => <Gate>{(p, demo) => <Body today={today} p={p} demo={demo} />}</Gate>;
const when = (u: Use) => `${WEEKDAYS[weekdayIndex(u.date)]} ${SLOTS.find((s) => s.id === u.slot)!.name}`;

/** "목 점심, 토 저녁 외 2끼" */
const uses = (item: Item, left: Use[]) => <span className="uses">{left.slice(0, 3).map(when).join(", ")}{left.length > 3 && ` 외 ${left.length - 3}끼`}{item.check.length > 0 && <span className="tag check">{item.check.join(", ")} 확인</span>}</span>;

function Body({ today, p, demo }: { today: string; p: Profile; demo: boolean }) {
  const [next, setNext] = useState(false);
  const [msg, setMsg] = useState(""), [word, setWord] = useState("");
  const [picks] = usePicks(), [eaten] = useEaten();
  const week = addDays(weekStart(today), next ? 7 : 0), from = next ? week : today;
  const [shop, save] = useShop(week);
  const { items, seasonings, meals } = shoppingList(weekPlan(week, p, picks), p, from, eaten);
  const rows = items.map((item) => ({ item, left: missing(item, shop.marks[item.name]) }));
  const todo = rows.filter((r) => r.left.length), done = rows.filter((r) => !r.left.length);
  const total = rows.length + shop.extra.length, count = done.length + shop.extra.filter((x) => x.done).length;

  const mark = (item: Item, how: Mark["how"]) => save({ ...shop, marks: { ...shop.marks, [item.name]: { how, uses: [...new Set([...(shop.marks[item.name]?.uses ?? []), ...item.uses.map((u) => u.key)])] } } });
  const undo = (name: string) => { const marks = { ...shop.marks }; delete marks[name]; save({ ...shop, marks }); };
  async function share() {
    const text = shareText(`끼니맵 장보기 ${shortLabel(from)}~${shortLabel(addDays(week, 6))}`, todo, shop.extra.filter((x) => !x.done).map((x) => x.name), p.people);
    try {
      if (navigator.share) { await navigator.share({ text }); return; }
      await navigator.clipboard.writeText(text); setMsg("목록을 복사했어요. 메시지에 붙여 넣으세요.");
    } catch (e) { if ((e as Error).name !== "AbortError") setMsg("목록을 보내지 못했어요. 다시 눌러 주세요."); }
  }

  return (
    <div className="narrow">
      <header className="page-head">
        <div><p className="eyebrow">SHOPPING LIST</p><h1>장보기</h1><p>{shortLabel(from)} ~ {shortLabel(addDays(week, 6))} · {p.people}명</p></div>
        <div className="seg" role="group" aria-label="주 고르기">
          <button aria-pressed={!next} onClick={() => setNext(false)}>이번 주</button>
          <button aria-pressed={next} onClick={() => setNext(true)}>다음 주</button>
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
      {items.length > 0 && !todo.length && <section className="panel"><p><b>필요한 재료를 모두 준비했어요.</b></p></section>}

      {AISLES.map((a) => {
        const list = todo.filter((r) => r.item.aisle === a.id);
        return list.length > 0 && (
          <section key={a.id} className="aisle" aria-label={a.name}>
            <h2>{a.name}</h2>
            <ul className="goods">{list.map(({ item, left }) => (
              <li key={item.name}>
                <div className="buy">
                  {demo ? <span className="good-name"><b>{item.name}</b><small>{amount(item.name, left.length * p.people)}</small>{uses(item, left)}</span>
                    : <label><input type="checkbox" checked={false} onChange={() => mark(item, "bought")} aria-label={`${item.name} 샀어요`} />
                      <span className="good-name"><b>{item.name}</b><small>{amount(item.name, left.length * p.people)}{left.length < item.uses.length && " 더"}</small>{uses(item, left)}</span></label>}
                  {!demo && <button className="have" onClick={() => mark(item, "have")} aria-label={`${item.name} 집에 있어요`}>집에 있어요</button>}
                </div>
              </li>
            ))}</ul>
          </section>
        );
      })}

      {!demo && <section className="aisle">
        <WordInput label="더 살 것 적기" hint="예: 키친타월, 물" value={[]} text={word} setText={setWord} onRemove={() => {}}
          onAdd={(w) => { if (!shop.extra.some((x) => x.name === w) && shop.extra.length < 30) save({ ...shop, extra: [...shop.extra, { name: w, done: false }] }); }} />
        {shop.extra.length > 0 && <ul className="goods extra">{shop.extra.map((x) => (
          <li key={x.name}><div className="buy">
            <label><input type="checkbox" checked={x.done} onChange={() => save({ ...shop, extra: shop.extra.map((y) => (y === x ? { ...y, done: !y.done } : y)) })} /><span className="good-name"><b className={x.done ? "off" : undefined}>{x.name}</b></span></label>
            <button className="icon-btn bare" aria-label={`${x.name} 지우기`} onClick={() => save({ ...shop, extra: shop.extra.filter((y) => y !== x) })}><Icon name="close" size={18} /></button>
          </div></li>))}</ul>}
      </section>}

      {done.length > 0 && <section className="aisle ready" aria-label="준비한 재료">
        <h2>준비한 재료 {done.length}</h2>
        <ul className="goods">{done.map(({ item }) => (
          <li key={item.name}><div className="buy"><label><input type="checkbox" checked onChange={() => undo(item.name)} aria-label={`${item.name} 되돌리기`} />
            <span className="good-name"><b className="off">{item.name}</b><small>{shop.marks[item.name]?.how === "have" ? "집에 있음" : "샀음"}</small></span></label></div></li>
        ))}</ul>
      </section>}

      {seasonings.length > 0 && <section className="panel spice"><h2>양념은 집에 있는지 확인하세요</h2><p>{seasonings.join(", ")}</p></section>}
      <p className="source">양은 한 끼 분량을 어림잡은 값이라 매장에서 파는 단위와 다를 수 있어요.{p.care.includes("kidney") && " 먹는 양은 병원에서 정한 기준을 따라 주세요."} 가격은 매장마다 달라 계산하지 않아요.</p>
    </div>
  );
}
