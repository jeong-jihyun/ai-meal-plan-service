"use client";
import Link from "next/link";
import { useState } from "react";
import { careById } from "@/lib/care";
import { allergenName } from "@/lib/allergens";
import { SLOTS } from "@/lib/menus";
import { wishesFor } from "@/lib/wish";
import type { Profile } from "@/lib/profile";
import { clearAll } from "@/lib/store";
import { AccountCard } from "./account/Card";
import { DemoBar, Gate } from "./Gate";
import { useAccount } from "@/lib/account";
import { useAdmin } from "@/lib/admin";
import { Icon } from "./icons";
import { KcalSwitch } from "./KcalSwitch";
import { Review } from "./Review";

export const My = () => <Gate>{(p, demo) => <Body p={p} demo={demo} />}</Gate>;

const More = () => <section className="panel links"><Link href="/feedback">의견 보내기<Icon name="right" size={18} /></Link>{useAdmin() && <Link href="/admin">운영<Icon name="right" size={18} /></Link>}</section>;

function Body({ p, demo }: { p: Profile; demo: boolean }) {
  const [ask, setAsk] = useState(false), signedIn = useAccount().step === "in";
  const allergy = [...p.allergens.map(allergenName), ...p.otherAllergies];
  const taste: [string, string][] = [
    ["싫어하는 재료", p.dislikes.join(", ") || "없음"],
    ["계획할 끼니", SLOTS.filter((s) => p.slots.includes(s.id)).map((s) => s.name).join(", ")],
    ["조리 시간", p.maxMinutes ? `${p.maxMinutes}분까지` : "상관없음"],
    ["함께 먹는 사람", `${p.people}명`],
    ["일주일 식비", p.budget ? `${p.budget / 10000}만 원` : "정하지 않음"],
  ];
  if (demo) return (
    <div className="narrow">
      <header className="page-head"><div><h1>마이</h1></div></header>
      <DemoBar />
      <AccountCard />
      <section className="panel"><h2>화면 설정</h2><KcalSwitch /></section>
      <More />
    </div>
  );
  return (
    <div className="narrow">
      <header className="page-head"><div><h1>마이</h1></div></header>
      <AccountCard />
      <section className="panel">
        <div className="panel-head"><h2>식사 관리</h2><Link className="link" href="/setup?step=1&edit=1">바꾸기</Link></div>
        <p>{p.care.map((c) => careById(c)!.name).join(", ") || "골고루 먹기"}</p>
        {p.quiet && <p className="muted">숫자와 줄이라는 말은 보이지 않게 했어요.</p>}
        {p.clinicAvoid.length > 0 && <p className="muted">병원에서 피하라고 한 음식: {p.clinicAvoid.join(", ")}</p>}
        {p.memo && <p className="memo">{p.memo}</p>}
      </section>
        <section className="panel">
          <div className="panel-head"><h2>알레르기</h2><Link className="link" href="/setup?step=2&edit=1">바꾸기</Link></div>
          <p>{allergy.join(", ") || "없음"}</p>
        </section>
        <section className="panel">
          <div className="panel-head"><h2>취향과 여건</h2><Link className="link" href="/setup?step=3&edit=1">바꾸기</Link></div>
          <dl className="kv">{taste.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        </section>
        <section className="panel">
          <div className="panel-head"><h2>바라는 식사</h2><Link className="link" href="/setup?step=4&edit=1">바꾸기</Link></div>
          <p>{wishesFor(p.care).filter((w) => p.wish.includes(w.id)).map((w) => w.name).join(", ") || "정하지 않음"}</p>
          {p.line && <p className="memo">{p.line}</p>}
        </section>
        <section className="panel"><h2>내가 볼 수 있는 메뉴</h2><Review profile={p} /></section>
      {!p.quiet && <section className="panel"><h2>화면 설정</h2><KcalSwitch /></section>}
      <More />
      {!signedIn && <section className="panel">
        <h2>내 기록 지우기</h2>
        <p className="muted">설정과 먹은 끼니 기록은 이 기기에만 있어요.</p>
        {ask
          ? <div className="confirm"><p>설정과 기록을 모두 지울까요? 되돌릴 수 없어요.</p>
              <button className="btn" onClick={() => setAsk(false)}>취소</button>
              <button className="btn danger" onClick={clearAll}>모두 지우기</button></div>
          : <button className="btn wide" onClick={() => setAsk(true)}>기록 지우기</button>}
      </section>}
    </div>
  );
}
