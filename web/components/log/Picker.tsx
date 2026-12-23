"use client";
import { useState } from "react";
import Link from "next/link";
import { allFoods, comma, itemKcal, qtyText, similarFoods, sumOf, toEaten } from "@/lib/foods";
import type { Food } from "@/lib/foods";
import { habits, nameWarn } from "@/lib/log";
import type { Eaten, MySet } from "@/lib/log";
import type { Profile } from "@/lib/profile";
import { useFavs, useKcal, useLog, useMyFoods, useMyKcal, useSearches, useSets } from "@/lib/store";
import { Icon } from "../icons";
import { Stepper } from "./parts";

type Tab = "plan" | "recent" | "often" | "fav" | "food" | "set";
const TABS: { id: Tab; name: string; empty: string }[] = [
  { id: "plan", name: "오늘 식단", empty: "이 끼니에는 짜 둔 식단이 없어요." },
  { id: "recent", name: "최근", empty: "아직 남긴 음식이 없어요." },
  { id: "often", name: "자주", empty: "두 번 넘게 먹은 음식이 여기에 모여요." },
  { id: "fav", name: "즐겨찾기", empty: "음식 옆의 별을 누르면 여기에 모여요." },
  { id: "food", name: "내 음식", empty: "찾는 음식이 없을 때 직접 만들어 두세요." },
  { id: "set", name: "내 식사", empty: "자주 먹는 조합을 묶어 두면 한 번에 남길 수 있어요." },
];
/** 고르는 중인 음식. 내 음식을 만들고 돌아와도 남아 있게 화면 밖에 둔다. */
const draft = new Map<string, Eaten[]>();

type Props = { p: Profile; id: string; plan: Eaten[]; search?: boolean; tabs?: Tab[]; action: string; onSave: (foods: Eaten[]) => void };
/** 음식 고르기: 찾기와 거르기, 여러 개 고르기, 양 조절 */
export function Picker({ p, id, plan, search, tabs = ["plan", "recent", "often", "fav", "food", "set"], action, onSave }: Props) {
  const [log] = useLog(), [my] = useMyFoods(), [sets] = useSets(), [favs, setFavs] = useFavs(), [mine] = useMyKcal(), [words, setWords] = useSearches(), showKcal = useKcal(p);
  const [picked, setPicked] = useState<Eaten[]>(() => draft.get(id) ?? []), [text, setText] = useState("");
  const { recent, often } = habits(log), shown = TABS.filter((t) => tabs.includes(t.id));
  const [tab, setTab] = useState<Tab>(() => (!search ? "fav" : plan.length ? "plan" : recent.length ? "recent" : "fav"));
  const list = allFoods(my, mine), byName = new Map(list.map((f) => [f.name, f])), query = text.trim();

  const change = (next: Eaten[]) => { draft.set(id, next); setPicked(next); };
  const at = (name: string) => picked.findIndex((x) => x.name === name);
  const toggle = (f: Eaten) => change(at(f.name) >= 0 ? picked.filter((x) => x.name !== f.name) : [...picked, f]);
  const keep = (w: string) => setWords([w, ...words.filter((x) => x !== w)].slice(0, 10));
  const star = (name: string) => setFavs(favs.includes(name) ? favs.filter((x) => x !== name) : [name, ...favs]);
  const save = () => { if (query) keep(query); draft.delete(id); onSave(picked); };

  const row = (f: Eaten, unit: string, edit?: string) => {
    const i = at(f.name), on = i >= 0, now = on ? picked[i] : f, warn = nameWarn(f.name, p), k = itemKcal(now);
    return (
      <li key={f.name} className="pick-row">
        <button className="pick-main" role="checkbox" aria-checked={on} onClick={() => { if (query && !on) keep(query); toggle(f); }}>
          <span className={"tick" + (on ? " on" : "")}>{on && <Icon name="check" size={15} />}</span>
          <span className="pick-name"><b>{f.name}</b><small>{[now.qty === 1 ? unit : qtyText(now.qty), showKcal && (k === null ? "칼로리 모름" : `${comma(k)}kcal`)].filter(Boolean).join(", ")}{warn.length > 0 && <em> {warn.join("·")} 확인</em>}</small></span>
        </button>
        {on ? <Stepper food={now} onChange={(x) => change(picked.map((y, n) => (n === i ? x : y)))} />
          : edit ? <Link className="link" href={edit}>고치기</Link>
          : <button className={"icon-btn star" + (favs.includes(f.name) ? " on" : "")} aria-label={`${f.name} 즐겨찾기`} aria-pressed={favs.includes(f.name)} onClick={() => star(f.name)}><Icon name="star" size={20} /></button>}
      </li>
    );
  };
  const foodRow = (f: Food, edit = false) => row(toEaten(f), f.unit, edit ? `/log/food?name=${encodeURIComponent(f.name)}` : undefined);
  /** 예전에 먹은 음식: 지금 자료에 있으면 지금 값, 없으면 그때 값 */
  const again = (f: Eaten) => { const b = byName.get(f.name); return b ? foodRow(b) : row({ ...f, qty: 1 }, "1인분"); };
  const setRow = (s: MySet) => {
    const on = s.foods.every((f) => at(f.name) >= 0), k = sumOf(s.foods).kcal;
    return (
      <li key={s.name} className="pick-row">
        <button className="pick-main" role="checkbox" aria-checked={on} onClick={() => change(on ? picked.filter((x) => !s.foods.some((f) => f.name === x.name)) : [...picked.filter((x) => !s.foods.some((f) => f.name === x.name)), ...s.foods])}>
          <span className={"tick" + (on ? " on" : "")}>{on && <Icon name="check" size={15} />}</span>
          <span className="pick-name"><b>{s.name}</b><small>{s.foods.map((f) => f.name).join(", ")}{showKcal && k !== null && `, ${comma(k)}kcal`}</small></span>
        </button>
        <Link className="link" href={`/log/set?name=${encodeURIComponent(s.name)}`}>고치기</Link>
      </li>
    );
  };
  const found = query ? similarFoods(list, query) : [], foundSets = query ? sets.filter((s) => s.name.replaceAll(" ", "").includes(query.replaceAll(" ", ""))) : [];
  const rows: Record<Tab, () => React.ReactNode[]> = {
    plan: () => plan.map((f) => row(f, "1인분")), recent: () => recent.map(again), often: () => often.map((x) => again(x.food)),
    fav: () => favs.flatMap((n) => { const f = byName.get(n), old = recent.find((x) => x.name === n); return f ? [foodRow(f)] : old ? [again(old)] : []; }),
    food: () => my.map((f) => foodRow({ ...f, kind: "mine" }, true)), set: () => sets.map(setRow),
  };
  const body = query ? [] : rows[tab](), total = sumOf(picked).kcal;

  return (
    <>
      {search && <div className="find"><Icon name="search" size={20} /><input type="search" value={text} maxLength={30} placeholder="음식 이름 찾기" aria-label="음식 이름 찾기" autoComplete="off" enterKeyHint="search" onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { if (query) keep(query); e.currentTarget.blur(); } }} />
        {text && <button className="icon-btn" aria-label="지우기" onClick={() => setText("")}><Icon name="close" size={18} /></button>}</div>}
      <section className="card pick-card">
        {!query && <div className="chips" role="group" aria-label="거르기">{shown.map((t) => <button key={t.id} className={"chip" + (tab === t.id ? " sel" : "")} aria-pressed={tab === t.id} onClick={() => setTab(t.id)}>{t.name}</button>)}</div>}
        {query ? <>
          {found.length + foundSets.length > 0 ? <ul>{foundSets.map(setRow)}{found.map((f) => foodRow(f))}</ul> : <p className="empty">‘{query}’와 비슷한 음식을 찾지 못했어요.</p>}
          <Link className="add-row" href={`/log/food?from=new&name=${encodeURIComponent(query)}`}>‘{query}’ 내 음식으로 만들기<Icon name="plus" size={20} /></Link>
        </> : body.length ? <ul>{body}</ul> : <p className="empty">{shown.find((t) => t.id === tab)!.empty}</p>}
        {!query && tab === "food" && <Link className="add-row" href="/log/food?from=new">새 음식 만들기<Icon name="plus" size={20} /></Link>}
        {!query && tab === "set" && <Link className="add-row" href="/log/set">새 식사 만들기<Icon name="plus" size={20} /></Link>}
      </section>
      {search && !query && words.length > 0 && <section className="card"><div className="card-head"><h2>최근 검색</h2><button className="link" onClick={() => setWords([])}>모두 삭제</button></div>
        <div className="chips">{words.map((w) => <span key={w} className="chip word"><button onClick={() => setText(w)}>{w}</button><button aria-label={`${w} 삭제`} onClick={() => setWords(words.filter((x) => x !== w))}><Icon name="close" size={14} /></button></span>)}</div></section>}
      {p.allergens.length + p.otherAllergies.length + p.clinicAvoid.length > 0 && <p className="source">‘확인’ 표시는 음식 이름만 보고 알려 드려요. 표시가 없어도 들어 있을 수 있으니 재료를 살펴봐 주세요.</p>}
      {picked.length > 0 && <div className="float"><button className="btn main" onClick={save}>{picked.length}가지 {action}{showKcal && total !== null && `, ${comma(total)}kcal`}</button></div>}
    </>
  );
}
