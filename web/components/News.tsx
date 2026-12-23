"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { shortLabel, todayKst } from "@/lib/date";
import { NEWS_TAGS, ORGS, forMe } from "@/lib/news";
import type { News, NewsResult, NewsTag } from "@/lib/news";
import type { Profile } from "@/lib/profile";
import { Gate } from "./Gate";
import { Icon } from "./icons";

/** undefined = 읽는 중, null = 못 읽음 */
function useNews() {
  const [data, setData] = useState<NewsResult | null>();
  const [n, setN] = useState(0);
  useEffect(() => {
    let on = true;
    fetch("/api/news").then((r) => (r.ok ? r.json() : null)).then((d) => on && setData(d), () => on && setData(null));
    return () => { on = false; };
  }, [n]);
  return [data, () => { setData(undefined); setN(n + 1); }] as const;
}
const hasAllergy = (p: Profile) => p.allergens.length + p.otherAllergies.length > 0;
const mine = (items: News[], p: Profile, allergyFirst: boolean) => forMe(items, { quiet: p.quiet, allergy: allergyFirst && hasAllergy(p) }, todayKst());

function Row({ n }: { n: News }) {
  return (
    <li><a href={n.url} target="_blank" rel="noreferrer">
      <span className="news-meta"><em className={n.tag}>{NEWS_TAGS.find((t) => t.id === n.tag)!.name}</em>{n.org} · {shortLabel(n.date)}</span>
      <b>{n.title}</b><span className="sr-only">새 창에서 원문 열기</span>
    </a></li>
  );
}
function Fail({ retry }: { retry: () => void }) {
  return (
    <div className="news-empty" role="status">
      <p>지금은 소식을 불러오지 못했어요.</p>
      <p>{ORGS.map((o) => <a key={o.name} className="link" href={o.url} target="_blank" rel="noreferrer">{o.name}에서 보기</a>)}
        <button className="link" onClick={retry}>다시 불러오기</button></p>
    </div>
  );
}

/** 첫 페이지: 최신 3개 */
export function NewsBox({ p }: { p: Profile }) {
  const [data, retry] = useNews();
  const list = data ? mine(data.items, p, true).slice(0, 3) : [];
  const pinned = hasAllergy(p) && list[0]?.tag === "recall" && list[0].title.includes("알레르기");
  return (
    <section className="news" aria-labelledby="news-title">
      <div className="panel-head"><h2 id="news-title">건강 식단 뉴스</h2>{list.length > 0 && <Link className="link" href="/news">전체 보기</Link>}</div>
      {pinned && <p className="news-why">알레르기를 등록하셔서 알레르기 회수 소식을 먼저 보여 드려요.</p>}
      {data === undefined ? <ul className="news-list wait" aria-label="소식을 불러오는 중">{[1, 2, 3].map((i) => <li key={i} />)}</ul>
        : list.length ? <ul className="news-list">{list.map((n) => <Row key={n.id} n={n} />)}</ul> : <Fail retry={retry} />}
    </section>
  );
}

/** 전체 목록 */
export function NewsPage() {
  return <Gate>{(p) => <All p={p} />}</Gate>;
}
function All({ p }: { p: Profile }) {
  const [data, retry] = useNews();
  const [tag, setTag] = useState<NewsTag | "all">("all");
  const list = data ? mine(data.items, p, false) : [];
  const tags = NEWS_TAGS.filter((t) => list.some((n) => n.tag === t.id));
  return (
    <div className="narrow">
      <header className="page-head pick-head"><Link className="icon-btn" href="/" aria-label="오늘 화면으로"><Icon name="left" /></Link>
        <div><p className="eyebrow">NEWS</p><h1>건강 식단 뉴스</h1><p>식약처·질병관리청의 최근 90일 소식</p></div></header>
      {data === undefined ? <div className="loading" role="status">불러오는 중이에요</div> : !list.length ? <Fail retry={retry} /> : <>
        {tags.length > 1 && <div className="chips news-tags" role="group" aria-label="소식 종류">
          {[{ id: "all" as const, name: "전체" }, ...tags].map((t) => <button key={t.id} className={"chip" + (tag === t.id ? " on" : "")} aria-pressed={tag === t.id} onClick={() => setTag(t.id)}>{t.name}</button>)}
        </div>}
        <ul className="news-list">{list.filter((n) => tag === "all" || n.tag === tag).map((n) => <Row key={n.id} n={n} />)}</ul>
      </>}
      {data && list.length > 0 && data.failed.length > 0 && <p className="source">{data.failed.join("·")} 소식은 지금 불러오지 못했어요.</p>}
      <p className="source">두 기관의 보도자료 제목에서 식생활과 관련된 것을 자동으로 골랐어요. 빠진 소식이 있을 수 있어요. 누르면 원문이 새 창에서 열려요.</p>
    </div>
  );
}
