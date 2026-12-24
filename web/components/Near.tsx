"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { EAT_SLOTS, wants } from "@/lib/eatout";
import type { EatSlot } from "@/lib/eatout";
import type { NearError, NearOk, Spot } from "@/lib/near";
import type { Profile } from "@/lib/profile";
import { usePicks, useText } from "@/lib/store";
import { useToday } from "@/lib/today";
import { DemoBar, Gate } from "./Gate";
import { Icon } from "./icons";

const SAY: Record<NearError | "offline" | "denied" | "nogps", string> = {
  ask: "찾지 못했어요. 새로고침한 뒤 다시 해 주세요.", where: "이 위치를 찾지 못했어요. 도로명 주소나 건물 이름으로 다시 적어 주세요.",
  key: "음식점 찾기를 준비하고 있어요. 조금 뒤에 다시 와 주세요.", full: "지금 찾는 사람이 많아요. 잠시 뒤 다시 눌러 주세요.", fail: "음식점을 불러오지 못했어요. 잠시 뒤 다시 눌러 주세요.",
  offline: "인터넷에 연결되면 찾을 수 있어요.", denied: "위치를 쓸 수 없게 되어 있어요. 브라우저 설정에서 위치를 허용하거나, 회사 위치를 적어 주세요.", nogps: "지금 위치를 알아내지 못했어요. 다시 누르거나 회사 위치를 적어 주세요.",
};
const FAR = [[500, "500m"], [1000, "1km"], [2000, "2km"]] as const;
const far = (m: number) => (m < 1000 ? `약 ${Math.max(10, Math.round(m / 10) * 10)}m` : `약 ${(m / 1000).toFixed(1)}km`);
type Here = { x: number; y: number };

export function Near(props: { today: string; first: EatSlot }) { const today = useToday(props.today); return <Gate>{(p, demo) => <Body today={today} first={props.first} p={p} demo={demo} />}</Gate>; }

function Body({ today, first, p, demo }: { today: string; first: EatSlot; p: Profile; demo: boolean }) {
  const [slot, setSlot] = useState(first), [work, setWork] = useText("work"), [here, setHere] = useState<Here | null>(null), [radius, setRadius] = useState(1000);
  const [edit, setEdit] = useState(false), [text, setText] = useState(""), [locating, setLocating] = useState(false), [warn, setWarn] = useState("");
  const [got, setGot] = useState<{ key: string; r: NearOk | { error: NearError | "offline" } } | null>(null), [turn, setTurn] = useState(0);
  const [picks] = usePicks(), list = useMemo(() => wants(p, slot, today, picks), [p, slot, today, picks]);
  const ask = useMemo(() => ((here || work) && list.length ? JSON.stringify({ eats: list.map((w) => w.eat.id), radius, ...(here ?? { text: work }) }) : ""), [here, work, list, radius]), key = ask + turn;

  useEffect(() => {
    if (!ask) return;
    const stop = new AbortController();
    fetch("/api/near", { method: "POST", headers: { "Content-Type": "application/json" }, body: ask, signal: stop.signal }).then((r) => r.json())
      .then((r) => setGot({ key, r }), () => { if (!stop.signal.aborted) setGot({ key, r: { error: navigator.onLine ? "fail" : "offline" } }); });
    return () => stop.abort();
  }, [ask, key]);

  const locate = useCallback(() => {
    if (!navigator.geolocation) return setWarn(SAY.nogps);
    setLocating(true); setWarn("");
    // 정확한 자리는 필요 없어서 100m쯤으로 뭉뚱그려 쓴다
    navigator.geolocation.getCurrentPosition((g) => { setLocating(false); setEdit(false); setHere({ x: Math.round(g.coords.longitude * 1000) / 1000, y: Math.round(g.coords.latitude * 1000) / 1000 }); },
      (e) => { setLocating(false); setWarn(e.code === 1 ? SAY.denied : SAY.nogps); }, { timeout: 10000, maximumAge: 120000 });
  }, []);
  const save = () => { const t = text.trim(); if (t.length < 2) return setWarn("회사 주소나 건물 이름을 적어 주세요."); setWork(t); setHere(null); setEdit(false); setWarn(""); setTurn(turn + 1); };

  const name = EAT_SLOTS.find((s) => s.id === slot)!.name, form = edit || (!work && !here), r = got?.key === key ? got.r : null, error = r && "error" in r ? r.error : null, ok = r && "found" in r ? r : null;
  const rows = ok ? list.flatMap((w) => { const spots = ok.found.find((f) => f.eat === w.eat.id)?.spots ?? []; return spots.length ? [{ ...w, spots }] : []; }).sort((a, b) => Number(b.spots[0].sure) - Number(a.spots[0].sure)) : [];
  return (
    <div className="narrow near">
      <header className="page-head"><div><p><Link href="/">오늘</Link></p><h1>근처에서 먹기</h1></div>
        <div className="seg" role="group" aria-label="끼니">{EAT_SLOTS.map((s) => <button key={s.id} aria-pressed={slot === s.id} onClick={() => setSlot(s.id)}>{s.name}</button>)}</div></header>
      {demo && <DemoBar />}
      {form ? (
        <form className="card where" onSubmit={(e) => { e.preventDefault(); save(); }}>
          <label htmlFor="work">회사 주소나 건물 이름</label>
          <div className="word-row"><input id="work" value={text} maxLength={60} placeholder="예: 분당구 불정로 6" autoComplete="off" enterKeyHint="search" onChange={(e) => setText(e.target.value)} /><button className="btn main">찾기</button></div>
          <button type="button" className="btn wide" disabled={locating} onClick={locate}>{locating ? "위치를 확인하는 중" : "지금 있는 곳에서 찾기"}</button>
          <p className="small">적은 회사 위치는 이 기기에만 저장해요. 찾을 때만 카카오 장소 검색에 보내고, 서버에는 남기지 않아요.</p>
          {edit && <div className="log-links"><button type="button" className="link" onClick={() => { setEdit(false); setWarn(""); }}>그대로 두기</button>{work && <button type="button" className="link" onClick={() => { setWork(""); setText(""); setHere(null); setWarn(""); }}>회사 지우기</button>}</div>}
        </form>
      ) : (
        <section className="card spot-from">
          <div><p className="muted">{here ? "지금 있는 곳" : "회사"}</p><p><b>{here ? "내 위치 근처" : ok?.place?.name || work}</b></p>{!here && ok?.place && ok.place.address !== ok.place.name && <p className="muted">{ok.place.address}</p>}</div>
          <div className="log-links">{here ? work && <button className="link" onClick={() => setHere(null)}>회사에서 찾기</button> : <button className="link" disabled={locating} onClick={locate}>{locating ? "확인하는 중" : "지금 있는 곳에서"}</button>}<button className="link" onClick={() => { setText(work); setEdit(true); }}>{work ? "회사 바꾸기" : "회사 적기"}</button></div>
        </section>
      )}
      {warn && <p className="error" role="alert">{warn}</p>}
      {!form && list.length > 0 && <div className="chips" role="group" aria-label="거리">{FAR.map(([m, n]) => <button key={m} className={"chip" + (radius === m ? " on" : "")} aria-pressed={radius === m} onClick={() => setRadius(m)}>{n} 안</button>)}</div>}
      {!list.length && <section className="panel"><p>내 설정에 맞는 {name} 메뉴가 없어요.</p><Link className="btn wide" href="/setup?step=3&edit=1">취향 바꾸기</Link></section>}
      {ask && !form && !r && <p className="loading" role="status">내 {name}에 맞는 음식점을 찾고 있어요</p>}
      {!form && error && <section className="panel"><p role="alert">{SAY[error] ?? SAY.fail}</p>{error === "where" ? <button className="btn wide" onClick={() => { setText(work); setEdit(true); }}>회사 바꾸기</button> : <button className="btn wide" onClick={() => setTurn(turn + 1)}>다시 찾기</button>}</section>}
      {!form && ok && !rows.length && <section className="panel"><p>이 거리 안에는 맞는 음식점이 없어요.</p>{radius < 2000 && <button className="btn wide" onClick={() => setRadius(2000)}>2km 안에서 찾기</button>}</section>}
      {!form && rows.length > 0 && p.care.includes("pregnancy") && <p className="check-note raw-note"><b>임신 중이면</b> 회, 초밥, 포케처럼 날것이 들어간 음식은 피하고 익힌 것으로 고르세요</p>}
      {!form && rows.map((w) => (
        <section key={w.eat.id} className="panel eat-out">
          <h2>{w.eat.name}</h2>
          <p className="muted">{w.today ? `오늘 ${name} 식단 ‘${w.from[0]}’ 대신` : `‘${w.from[0]}’ 대신`}</p>
          {w.ask.length > 0 && <p className="check-note"><b>주문할 때 물어보세요</b> 들어갈 수 있는 재료: {w.ask.join(", ")}</p>}
          {!p.quiet && w.tip && <p className="small">{w.tip}</p>}
          <ul>{w.spots.map((s) => <Row key={s.id} s={s} />)}</ul>
        </section>
      ))}
      {!form && rows.length > 0 && <><Link className="btn wide" href={`/log/meal?slot=${slot}`}>먹은 {name} 기록하기</Link>
        <p className="hint">가게가 무엇을 넣는지는 앱이 알 수 없어요. 알레르기가 있거나 피해야 하는 음식이 있으면 주문할 때 꼭 확인하세요. 거리는 직선으로 잰 값이고, 여는 시간은 카카오맵에서 볼 수 있어요.</p><p className="hint">장소 검색: 카카오맵 오픈 API</p></>}
    </div>
  );
}
function Row({ s }: { s: Spot }) {
  const inside = <><span><b>{s.name}</b><small>{[s.kind, s.address].filter(Boolean).join(", ")}</small>{!s.sure && <small>이 메뉴를 파는지 확인해 보세요</small>}</span><em>{far(s.far)}</em>{s.url && <Icon name="right" size={18} />}</>;
  return <li>{s.url ? <a href={s.url} target="_blank" rel="noreferrer" aria-label={`${s.name}, ${far(s.far)}, 카카오맵에서 위치 보기`}>{inside}</a> : <div>{inside}</div>}</li>;
}
