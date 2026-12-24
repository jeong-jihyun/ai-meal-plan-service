"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { startAccount, useAccount } from "@/lib/account";
import { loadFeedback, loadStats, removeFeedback, setDone, useAdmin } from "@/lib/admin";
import { shortLabel, todayKst } from "@/lib/date";
import { kindName } from "@/lib/feedback";
import type { Feedback, Stats } from "@/lib/feedback";
import { Icon } from "../icons";
import { MenuTable } from "./MenuTable";

const TABS = [["now", "현황"], ["inbox", "의견"], ["menu", "메뉴"]] as const;
export function Admin() {
  const [ready, setReady] = useState(false), [tab, setTab] = useState<(typeof TABS)[number][0]>("now"), admin = useAdmin(), { step, state } = useAccount();
  useEffect(() => { void startAccount(true).finally(() => setReady(true)); }, []);
  return (
    <div className="narrow admin">
      <header className="page-head"><div><p><Link href="/my">마이</Link></p><h1>운영</h1></div>
        {admin && <div className="seg" role="group" aria-label="운영 화면">{TABS.map(([id, name]) => <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>{name}</button>)}</div>}</header>
      {admin === null || !ready ? <section className="panel"><p className="muted" role="status">{state === "offline" ? "인터넷에 연결되면 볼 수 있어요." : "확인하는 중이에요."}</p></section>
        : !admin ? <section className="panel"><p>운영자만 볼 수 있는 화면이에요.</p>{step === "out" ? <Link className="btn main wide" href="/login">로그인</Link> : <Link className="btn wide" href="/">오늘 화면으로</Link>}</section>
        : tab === "now" ? <Now open={() => setTab("inbox")} /> : tab === "inbox" ? <Inbox /> : <MenuTable />}
    </div>
  );
}
const Fail = ({ again }: { again: () => void }) => <section className="panel"><p role="alert">불러오지 못했어요.</p><button className="btn wide" onClick={again}>다시 불러오기</button></section>;
const Wait = () => <section className="panel"><p className="muted" role="status">불러오는 중이에요.</p></section>;
/** undefined = 불러오는 중, null = 실패 */
function useLoad<T>(f: () => Promise<T | null>) {
  const [v, set] = useState<T | null | undefined>(undefined);
  const load = useCallback(() => { set(undefined); f().then(set, () => set(null)); }, [f]);
  useEffect(() => { let on = true; f().then((x) => { if (on) set(x); }, () => { if (on) set(null); }); return () => { on = false; }; }, [f]);
  return [v, load, set] as const;
}
function Now({ open }: { open: () => void }) {
  const [s, again] = useLoad<Stats>(loadStats);
  if (s === undefined) return <Wait />; if (s === null) return <Fail again={again} />;
  const fresh = s.days.filter((d) => d.n > 0).reverse();
  return (
    <>
      <section className="panel"><h2>쓰는 사람</h2><dl className="kv">
        <div><dt>저장하는 사람</dt><dd><b>{s.people}명</b></dd></div><div><dt>오늘 쓴 사람</dt><dd>{s.today}명</dd></div><div><dt>최근 7일</dt><dd>{s.week}명</dd></div><div><dt>최근 30일</dt><dd>{s.month}명</dd></div><div><dt>건강 정보 동의</dt><dd>{s.health}명</dd></div></dl>
        <p className="small">로그인하고 저장에 동의한 사람만 셀 수 있어요. 로그인하지 않고 쓰는 사람은 나오지 않아요.</p></section>
      <section className="panel"><h2>최근 14일에 새로 시작한 사람</h2>{fresh.length ? <dl className="kv">{fresh.map((d) => <div key={d.day}><dt>{shortLabel(d.day)}{d.day === todayKst() && " 오늘"}</dt><dd>{d.n}명</dd></div>)}</dl> : <p className="muted">아직 없어요.</p>}</section>
      <section className="panel"><div className="panel-head"><h2>읽을 의견 {s.unread}개</h2><button className="link" onClick={open}>의견 보기</button></div></section>
    </>
  );
}
function Inbox() {
  const [list, again, set] = useLoad<Feedback[]>(loadFeedback), [all, setAll] = useState(false), [ask, setAsk] = useState(0), [err, setErr] = useState("");
  if (list === undefined) return <Wait />; if (list === null) return <Fail again={again} />;
  const rows = list.filter((f) => all || !f.done);
  const act = async (ok: Promise<boolean>, next: Feedback[]) => { setErr(""); if (await ok.catch(() => false)) { set(next); setAsk(0); } else setErr("바꾸지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요."); };
  return (
    <>
      <div className="chips"><button className={"chip" + (all ? "" : " on")} aria-pressed={!all} onClick={() => setAll(false)}>읽을 것</button><button className={"chip" + (all ? " on" : "")} aria-pressed={all} onClick={() => setAll(true)}>모두 {list.length}</button></div>
      {err && <p className="error" role="alert">{err}</p>}
      {!rows.length && <section className="panel"><p className="muted">{all ? "아직 받은 의견이 없어요." : "읽을 의견이 없어요."}</p></section>}
      {rows.map((f) => (
        <article key={f.id} className="panel voice">
          <p className="muted">{kindName(f.kind)}, {shortLabel(todayKst(new Date(f.created_at)))}{f.done && ", 처리함"}</p><p className="memo">{f.body}</p>
          {ask === f.id ? <div className="confirm"><p>이 의견을 지울까요? 되돌릴 수 없어요.</p><button className="btn" onClick={() => setAsk(0)}>취소</button><button className="btn danger" onClick={() => void act(removeFeedback(f.id), list.filter((x) => x.id !== f.id))}>지우기</button></div>
            : <div className="log-links"><button className="link" onClick={() => void act(setDone(f.id, !f.done), list.map((x) => (x.id === f.id ? { ...x, done: !f.done } : x)))}>{f.done ? "다시 읽을 것으로" : "처리함"}</button><button className="link" onClick={() => setAsk(f.id)}><Icon name="close" size={16} />지우기</button></div>}
        </article>
      ))}
    </>
  );
}
