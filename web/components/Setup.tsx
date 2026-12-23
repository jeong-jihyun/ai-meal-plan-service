"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ALLERGENS, toAllergen } from "@/lib/allergens";
import { SLOTS } from "@/lib/menus";
import { EMPTY } from "@/lib/profile";
import type { Mode, Profile } from "@/lib/profile";
import { saveProfile, useProfile } from "@/lib/store";
import { BlockedText, PickNote } from "./Blocked";
import { Icon, Logo } from "./icons";
import { Review } from "./Review";
import { WordInput } from "./WordInput";

const HEALTH = [
  "질환 때문에 식사를 조절하고 있어요",
  "꾸준히 먹는 약이 있어요",
  "임신 중이거나 수유 중이에요",
  "식사 문제로 치료나 상담을 받고 있어요",
];
const STOP = [2, 3]; // 임신·수유, 식사 문제: 메뉴도 고르게 하지 않고 상담을 먼저 안내
const DISLIKES = ["오이", "버섯", "당근", "브로콜리", "시금치", "콩나물", "연어", "고등어", "오징어", "김치"];
const toggle = <T,>(list: T[], x: T) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);

export function Setup() {
  const saved = useProfile();
  if (saved === undefined) return <div className="loading" role="status">불러오는 중이에요</div>;
  return <Steps saved={saved} />;
}

function Steps({ saved }: { saved: Profile | null }) {
  const router = useRouter(), params = useSearchParams();
  const edit = params.get("edit") === "1" && saved !== null;
  const [p, setP] = useState<Profile>(saved ?? EMPTY);
  const [adult, setAdult] = useState<boolean | null>(null);
  const [health, setHealth] = useState<number[]>([]);
  const [noHealth, setNoHealth] = useState(false);
  const [noAllergy, setNoAllergy] = useState(!!saved && saved.mode !== "stop" && !saved.allergens.length && !saved.otherAllergies.length);
  const [healthDone, setHealthDone] = useState(saved !== null);
  const [allergyDone, setAllergyDone] = useState(!!saved && saved.mode !== "stop");
  const [other, setOther] = useState(""), [dislike, setDislike] = useState("");
  const [error, setError] = useState("");
  const top = useRef<HTMLHeadingElement>(null);

  // 앞 단계를 답하지 않고 뒤 단계 주소로 바로 오면 답하지 않은 단계부터 보여 준다.
  const want = Math.min(4, Math.max(1, Number(params.get("step")) || 1));
  const step = !healthDone ? 1 : !allergyDone ? Math.min(want, 2) : want;
  const blocked = params.get("blocked") === "1" && healthDone && p.mode !== "auto";

  useEffect(() => { setError(""); window.scrollTo(0, 0); top.current?.focus({ preventScroll: true }); }, [step, blocked]);

  const set = (x: Partial<Profile>) => { setP((o) => ({ ...o, ...x })); setError(""); };
  const go = (n: number) => router.push(`/setup?step=${n}`);
  const done = (x: Profile) => { saveProfile(x); router.replace(edit ? "/my" : "/"); };

  const addOther = (w: string) => {
    const known = toAllergen(w);
    setNoAllergy(false);
    if (known) set({ allergens: [...new Set([...p.allergens, known])] });
    else set({ otherAllergies: [...new Set([...p.otherAllergies, w])] });
  };

  // 전에 상담 안내만 받아 알레르기를 답하지 않은 사람은 알레르기부터 이어서 받는다.
  function afterHealth(now: Profile) {
    if (edit && allergyDone) return done(now);
    go(2);
  }

  function next() {
    if (step === 1) {
      if (adult === null) return setError("만 18세 이상인지 골라 주세요");
      if (adult && !health.length && !noHealth) return setError("해당하는 것을 고르거나 '해당하는 것이 없어요'를 눌러 주세요");
      const mode: Mode = !adult || health.some((h) => STOP.includes(h)) ? "stop" : health.length ? "pick" : "auto";
      const now = { ...p, mode };
      setP(now); setHealthDone(true);
      if (mode === "stop") saveProfile(now);
      if (mode !== "auto") return router.push(`/setup?step=1&blocked=1${edit ? "&edit=1" : ""}`);
      return afterHealth(now);
    }
    if (step === 2) {
      if (other.trim()) return setError("적던 재료가 있어요. '넣기'를 누르거나 지워 주세요");
      if (!noAllergy && !p.allergens.length && !p.otherAllergies.length) return setError("알레르기를 고르거나 '알레르기가 없어요'를 눌러 주세요");
      if (edit) return done(p);
      setAllergyDone(true);
      return go(3);
    }
    if (step === 3) {
      if (dislike.trim()) return setError("적던 재료가 있어요. '넣기'를 누르거나 지워 주세요");
      if (!p.slots.length) return setError("끼니를 하나 이상 골라 주세요");
      if (edit) return done(p);
      return go(4);
    }
    done(p);
  }

  if (blocked) return (
    <div className="setup narrow">
      <div className="setup-top"><Logo /></div>
      <h1 ref={top} tabIndex={-1}>{p.mode === "pick" ? "메뉴를 직접 골라 담게 도와드릴게요" : "자동 식단은 만들지 않을게요"}</h1>
      <section className="panel blocked">
        <BlockedText />
        {p.mode === "pick" && <p>대신 알레르기와 취향에 맞는 메뉴를 보여 드려요. 여러 식품군이 든 메뉴부터 보고 끼니마다 직접 고르면 돼요.</p>}
      </section>
      <div className="setup-foot">
        <button className="btn" onClick={() => router.push(`/setup?step=1${edit ? "&edit=1" : ""}`)}>답 고치기</button>
        {p.mode === "pick"
          ? <button className="btn main" onClick={() => afterHealth(p)}>계속하기</button>
          : <button className="btn main" onClick={() => router.replace("/")}>확인했어요</button>}
      </div>
    </div>
  );

  const titles = ["먼저 건강을 확인할게요", "알레르기가 있나요?", "취향을 알려 주세요", "준비됐어요"];
  return (
    <div className="setup narrow">
      <div className="setup-top">
        <Logo />
        {edit ? <button className="link" onClick={() => router.replace("/my")}>취소</button> : <span className="setup-right">{!saved && <button className="link" onClick={() => router.replace("/")}>나중에</button>}<span className="count">{step} / 4</span></span>}
      </div>
      {!edit && <div className="bar" aria-hidden="true">{[1, 2, 3, 4].map((n) => <i key={n} className={n <= step ? "on" : ""} />)}</div>}
      <h1 ref={top} tabIndex={-1}>{titles[step - 1]}</h1>

      {step === 1 && <>
        <p className="lead">끼니맵은 건강한 성인의 식사 계획을 돕는 서비스예요. 진단이나 치료를 대신하지 않아요.</p>
        <fieldset>
          <legend>만 18세 이상인가요?</legend>
          <div className="chips">
            <button className={"chip" + (adult === true ? " on" : "")} aria-pressed={adult === true} onClick={() => { setAdult(true); setError(""); }}>네</button>
            <button className={"chip" + (adult === false ? " on" : "")} aria-pressed={adult === false} onClick={() => { setAdult(false); setError(""); }}>아니요</button>
          </div>
        </fieldset>
        <fieldset>
          <legend>해당하는 것을 모두 골라 주세요</legend>
          <div className="rows">
            {HEALTH.map((t, i) => (
              <label key={t}><input type="checkbox" checked={health.includes(i)}
                onChange={() => { setHealth(toggle(health, i)); setNoHealth(false); setError(""); }} />{t}</label>
            ))}
            <label><input type="checkbox" checked={noHealth}
              onChange={(e) => { setNoHealth(e.target.checked); if (e.target.checked) setHealth([]); setError(""); }} />해당하는 것이 없어요</label>
          </div>
        </fieldset>
        <p className="hint">무엇을 골랐는지는 저장하지 않아요. 어떤 방식으로 도울지만 이 기기에 남겨요.</p>
      </>}

      {step === 2 && <>
        <p className="lead">주재료뿐 아니라 양념과 소스까지 살펴 그 메뉴를 빼요.</p>
        <fieldset>
          <legend>해당하는 재료를 모두 골라 주세요</legend>
          <div className="chips">
            <button className={"chip" + (noAllergy ? " on" : "")} aria-pressed={noAllergy}
              onClick={() => { setNoAllergy(!noAllergy); if (!noAllergy) set({ allergens: [], otherAllergies: [] }); setError(""); }}>알레르기가 없어요</button>
            {ALLERGENS.map((a) => (
              <button key={a.id} className={"chip" + (p.allergens.includes(a.id) ? " on" : "")} aria-pressed={p.allergens.includes(a.id)}
                onClick={() => { set({ allergens: toggle(p.allergens, a.id) }); setNoAllergy(false); }}>{a.name}</button>
            ))}
          </div>
        </fieldset>
        <WordInput label="목록에 없는 재료" hint="예: 연어, 키위" value={p.otherAllergies} text={other} setText={(t) => { setOther(t); setError(""); }}
          onAdd={addOther} onRemove={(w) => set({ otherAllergies: p.otherAllergies.filter((x) => x !== w) })} />
        <div className="caution">
          <p><Icon name="alert" size={18} /><b>꼭 직접 확인해 주세요</b></p>
          <ul className="bullets">
            <li>성분이 제품마다 다른 메뉴는 빼지 않고 <b>성분 확인 필요</b>로 표시해요. 먹기 전에 포장지를 확인하세요.</li>
            <li>참깨·들깨·아몬드·캐슈너트는 2028년부터 표시 의무라서, 지금은 포장지에 없을 수 있어요.</li>
            <li>목록에 없는 재료는 이름으로만 찾아요. 양념 속까지는 알 수 없어요.</li>
          </ul>
        </div>
      </>}

      {step === 3 && <>
        <p className="lead">나중에 마이에서 언제든 바꿀 수 있어요.</p>
        <fieldset>
          <legend>싫어하는 재료</legend>
          <div className="chips">
            {DISLIKES.map((w) => (
              <button key={w} className={"chip" + (p.dislikes.includes(w) ? " on" : "")} aria-pressed={p.dislikes.includes(w)}
                onClick={() => set({ dislikes: toggle(p.dislikes, w) })}>{w}</button>
            ))}
          </div>
        </fieldset>
        <WordInput label="더 적기" hint="예: 가지, 미역" value={p.dislikes.filter((w) => !DISLIKES.includes(w))} text={dislike} setText={(t) => { setDislike(t); setError(""); }}
          onAdd={(w) => set({ dislikes: [...new Set([...p.dislikes, w])] })} onRemove={(w) => set({ dislikes: p.dislikes.filter((x) => x !== w) })} />
        <fieldset>
          <legend>계획할 끼니</legend>
          <div className="chips">{SLOTS.map((s) => (
            <button key={s.id} className={"chip" + (p.slots.includes(s.id) ? " on" : "")} aria-pressed={p.slots.includes(s.id)}
              onClick={() => { const on = toggle(p.slots, s.id); set({ slots: SLOTS.map((x) => x.id).filter((x) => on.includes(x)) }); }}>{s.name}</button>
          ))}</div>
        </fieldset>
        <Pick legend="한 끼 조리 시간" value={p.maxMinutes} onPick={(maxMinutes) => set({ maxMinutes })}
          options={[[0, "상관없음"], [15, "15분까지"], [20, "20분까지"]]} />
        <Pick legend="함께 먹는 사람" value={p.people} onPick={(people) => set({ people })}
          options={[1, 2, 3, 4, 5, 6].map((n) => [n, `${n}명`])} />
        <Pick legend="일주일 식비" value={p.budget} onPick={(budget) => set({ budget })}
          options={[[0, "정하지 않음"], [50000, "5만 원"], [100000, "10만 원"], [150000, "15만 원"]]} />
        <p className="hint">사람 수와 식비는 5단계 장보기 목록부터 쓰여요.</p>
      </>}

      {step === 4 && <>
        <p className="lead">{p.mode === "pick" ? "이제 끼니마다 메뉴를 골라 담아 보세요." : "고른 내용으로 이번 주 식단을 만들었어요."}</p>
        {p.mode === "pick" && <PickNote />}
        <section className="panel"><Review profile={p} /></section>
      </>}

      {error && <p className="error" role="alert">{error}</p>}
      <div className="setup-foot">
        {!edit && step > 1 && <button className="btn" onClick={() => go(step - 1)}>이전</button>}
        {!edit && step === 3 && <button className="btn" onClick={() => {
          setDislike(""); setP((o) => ({ ...o, dislikes: [], slots: EMPTY.slots, people: 1, maxMinutes: 0, budget: 0 })); go(4);
        }}>건너뛰기</button>}
        <button className="btn main" onClick={next}>{edit ? "저장" : step === 4 ? (p.mode === "pick" ? "메뉴 고르러 가기" : "식단 보기") : "다음"}</button>
      </div>
    </div>
  );
}

function Pick({ legend, value, options, onPick }: { legend: string; value: number; options: [number, string][]; onPick: (n: number) => void }) {
  return (
    <fieldset>
      <legend>{legend}</legend>
      <div className="chips">{options.map(([n, t]) => (
        <button key={n} className={"chip" + (value === n ? " on" : "")} aria-pressed={value === n} onClick={() => onPick(n)}>{t}</button>
      ))}</div>
    </fieldset>
  );
}
