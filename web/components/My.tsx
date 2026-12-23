"use client";
import Link from "next/link";
import { useState } from "react";
import { allergenName } from "@/lib/allergens";
import { SLOTS } from "@/lib/menus";
import type { Profile } from "@/lib/profile";
import { clearAll } from "@/lib/store";
import { Gate } from "./Gate";
import { KcalSwitch } from "./KcalSwitch";
import { Review } from "./Review";

export const My = () => <Gate>{(p) => <Body p={p} />}</Gate>;

function Body({ p }: { p: Profile }) {
  const [ask, setAsk] = useState(false);
  const allergy = [...p.allergens.map(allergenName), ...p.otherAllergies];
  const taste: [string, string][] = [
    ["싫어하는 재료", p.dislikes.join(", ") || "없음"],
    ["계획할 끼니", SLOTS.filter((s) => p.slots.includes(s.id)).map((s) => s.name).join(", ")],
    ["조리 시간", p.maxMinutes ? `${p.maxMinutes}분까지` : "상관없음"],
    ["함께 먹는 사람", `${p.people}명`],
    ["일주일 식비", p.budget ? `${p.budget / 10000}만 원` : "정하지 않음"],
  ];
  return (
    <div className="narrow">
      <header className="page-head"><h1>마이</h1></header>
      <section className="panel">
        <div className="panel-head"><h2>건강 확인</h2><Link className="link" href="/setup?step=1&edit=1">다시 답하기</Link></div>
        <p>{p.autoPlan ? "자동 식단을 쓰고 있어요" : "자동 식단을 멈췄어요. 의사·영양사와 먼저 상의해 주세요."}</p>
      </section>
      {p.autoPlan && <>
        <section className="panel">
          <div className="panel-head"><h2>알레르기</h2><Link className="link" href="/setup?step=2&edit=1">바꾸기</Link></div>
          <p>{allergy.join(", ") || "없음"}</p>
        </section>
        <section className="panel">
          <div className="panel-head"><h2>취향과 여건</h2><Link className="link" href="/setup?step=3&edit=1">바꾸기</Link></div>
          <dl className="kv">{taste.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        </section>
        <section className="panel"><h2>내 식단에 쓰는 메뉴</h2><Review profile={p} /></section>
      </>}
      <section className="panel"><h2>화면 설정</h2><KcalSwitch /></section>
      <section className="panel">
        <h2>내 기록 지우기</h2>
        <p className="muted">설정과 먹은 끼니 기록은 이 기기에만 있어요.</p>
        {ask
          ? <div className="confirm"><p>모두 지우고 처음 설정부터 다시 할까요? 되돌릴 수 없어요.</p>
              <button className="btn" onClick={() => setAsk(false)}>취소</button>
              <button className="btn danger" onClick={clearAll}>모두 지우기</button></div>
          : <button className="btn wide" onClick={() => setAsk(true)}>기록 지우기</button>}
      </section>
    </div>
  );
}
