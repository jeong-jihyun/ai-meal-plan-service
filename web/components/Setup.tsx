"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAccount } from "@/lib/account";
import { ALLERGENS, toAllergen } from "@/lib/allergens";
import { CARES } from "@/lib/care";
import { SLOTS } from "@/lib/menus";
import { EMPTY, MAX_WORDS } from "@/lib/profile";
import type { Profile } from "@/lib/profile";
import { readTaste, saveProfile, useProfile } from "@/lib/store";
import { WhereHealth } from "./account/Card";
import { CareNote } from "./Care";
import { Icon, Logo } from "./icons";
import { Review } from "./Review";
import { WordInput } from "./WordInput";
import { Wishes } from "./Wishes";
import { addWishes, understand, wishesFor } from "@/lib/wish";

const DISLIKES = ["오이", "버섯", "당근", "브로콜리", "시금치", "콩나물", "연어", "고등어", "오징어", "김치"];
const toggle = <T,>(list: T[], x: T) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);

export function Setup() {
  const saved = useProfile();
  if (saved === undefined) return <div className="loading" role="status">불러오는 중이에요</div>;
  return <Steps saved={saved} />;
}

function Steps({ saved }: { saved: Profile | null }) {
  const router = useRouter(), params = useSearchParams(), signedIn = useAccount().step === "in";
  const edit = params.get("edit") === "1" && saved !== null;
  const [p, setP] = useState<Profile>(() => saved ?? { ...EMPTY, ...readTaste() });
  const [balanced, setBalanced] = useState(!!saved && !saved.care.length);
  const [avoid, setAvoid] = useState("");
  const [noAllergy, setNoAllergy] = useState(!!saved && !saved.allergens.length && !saved.otherAllergies.length);
  const [careDone, setCareDone] = useState(saved !== null);
  const [allergyDone, setAllergyDone] = useState(saved !== null);
  const [other, setOther] = useState(""), [dislike, setDislike] = useState("");
  const [readLine, setReadLine] = useState(saved?.line ?? "");
  const [error, setError] = useState("");
  const top = useRef<HTMLHeadingElement>(null);

  // 앞 단계를 답하지 않고 뒤 단계 주소로 바로 오면 답하지 않은 단계부터 보여 준다.
  const want = Math.min(5, Math.max(1, Number(params.get("step")) || 1));
  const step = !careDone ? 1 : !allergyDone ? Math.min(want, 2) : want;

  useEffect(() => { setError(""); window.scrollTo(0, 0); top.current?.focus({ preventScroll: true }); }, [step]);

  const set = (x: Partial<Profile>) => { setP((o) => ({ ...o, ...x })); setError(""); };
  const go = (n: number) => router.push(`/setup?step=${n}`);
  const done = (x: Profile) => { saveProfile(x); router.replace(edit && params.get("from") !== "home" ? "/my" : "/"); };

  const addOther = (w: string) => {
    const known = toAllergen(w);
    setNoAllergy(false);
    if (known) set({ allergens: [...new Set([...p.allergens, known])] });
    else set({ otherAllergies: [...new Set([...p.otherAllergies, w])] });
  };

  function next() {
    if (step === 1) {
      if (avoid.trim()) return setError("적던 음식이 있어요. '넣기'를 누르거나 지워 주세요");
      if (!p.care.length && !balanced) return setError("하나 이상 골라 주세요. 없으면 '골고루 먹고 싶어요'를 눌러 주세요");
      if (edit) return done(p);
      setCareDone(true);
      return go(2);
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
    if (step === 4) {
      // 적기만 하고 아직 읽지 않은 말은 먼저 읽어서, 어떻게 이해했는지 보여 준다.
      if (p.line.trim() && p.line !== readLine) { read(); return; }
      if (edit) return done({ ...p, asked: true });
      return go(5);
    }
    done({ ...p, asked: true });
  }
  function read() {
    const r = understand(p.line);
    set({ wish: addWishes(p.wish, r.wish.filter((id) => wishesFor(p.care).some((w) => w.id === id))), dislikes: [...new Set([...p.dislikes, ...r.dislikes])].slice(0, MAX_WORDS) });
    setReadLine(p.line);
  }

  const titles = ["어떤 식사 관리가 필요하세요?", "알레르기가 있나요?", "취향을 알려 주세요", "어떤 식사를 바라세요?", "준비됐어요"];
  return (
    <div className="setup narrow">
      <div className="setup-top">
        <Logo />
        {edit ? <button className="link" onClick={() => router.replace(params.get("from") === "home" ? "/" : "/my")}>취소</button> : <span className="setup-right">{!saved && <button className="link" onClick={() => router.replace("/")}>나중에</button>}<span className="count">{step} / 5</span></span>}
      </div>
      {!edit && <div className="bar" aria-hidden="true">{[1, 2, 3, 4, 5].map((n) => <i key={n} className={n <= step ? "on" : ""} />)}</div>}
      <h1 ref={top} tabIndex={-1}>{titles[step - 1]}</h1>

      {step === 1 && <>
        <p className="lead">여러 개 골라도 돼요. 고른 목적에 맞춰 일주일 식단을 짜 드려요.</p>
        {!saved && (signedIn ? <p className="hint">건강 정보는 서버에 저장하지 않아서 다시 여쭤봐요. 취향은 계정에 있던 대로 채워 뒀어요.</p> : <p className="hint">다른 기기에서 쓰고 있었다면 <Link className="inline" href="/login">로그인해서 이어 쓰기</Link></p>)}
        <fieldset>
          <legend className="sr">식사 관리 목적</legend>
          <div className="rows">
            {CARES.map((c) => (
              <label key={c.id}><input type="checkbox" checked={p.care.includes(c.id)}
                onChange={() => { set({ care: CARES.map((x) => x.id).filter((x) => toggle(p.care, c.id).includes(x)) }); setBalanced(false); }} />
                <span><b>{c.name}</b><small>{c.who}</small></span></label>
            ))}
            <label><input type="checkbox" checked={balanced} onChange={(e) => { setBalanced(e.target.checked); if (e.target.checked) set({ care: [] }); }} />
              <span><b>골고루 먹고 싶어요</b><small>특별히 관리하는 것이 없어요</small></span></label>
          </div>
        </fieldset>
        {p.care.length > 0 && <>
          <WordInput label="병원에서 피하라고 한 음식" hint="예: 바나나, 된장" value={p.clinicAvoid} text={avoid} setText={(t) => { setAvoid(t); setError(""); }}
            onAdd={(w) => set({ clinicAvoid: [...new Set([...p.clinicAvoid, w])] })} onRemove={(w) => set({ clinicAvoid: p.clinicAvoid.filter((x) => x !== w) })} />
          <div className="words"><label htmlFor="memo">병원에서 들은 말 적어 두기 (선택)</label>
            <textarea id="memo" rows={2} maxLength={300} value={p.memo} placeholder="예: 나트륨 하루 2,000mg, 다음 진료 1월 12일" onChange={(e) => set({ memo: e.target.value })} /></div>
        </>}
        <fieldset>
          <legend>숫자 없이 편하게 보고 싶다면</legend>
          <div className="rows"><label><input type="checkbox" checked={p.quiet} onChange={(e) => set({ quiet: e.target.checked })} />
            <span><b>열량 숫자와 줄이라는 말을 숨겨요</b><small>18세 미만이거나 식사·체중 문제로 치료나 상담을 받고 있다면 켜 주세요</small></span></label></div>
        </fieldset>
        <p className="hint"><WhereHealth /> 마이에서 언제든 지울 수 있어요. 끼니맵은 진단이나 치료를 대신하지 않아요.</p>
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
        <p className="hint">{p.care.includes("sugar") && p.slots.filter((x) => x !== "snack").length < 3 && <><b>혈당을 관리한다면 아침, 점심, 저녁을 거르지 않는 것이 좋아요.</b><br /></>}사람 수는 장보기 목록의 양에 쓰이고, 식비는 장보기 화면에 함께 보여 드려요.</p>
      </>}

      {step === 4 && <Wishes p={p} set={set} read={read} readLine={readLine} />}

      {step === 5 && <>
        <p className="lead">고른 내용으로 이번 주 식단을 짰어요. 마음에 안 드는 끼니는 바로 바꿀 수 있어요.</p>
        <CareNote p={p} />
        <section className="panel"><Review profile={p} /></section>
      </>}

      {error && <p className="error" role="alert">{error}</p>}
      <div className="setup-foot">
        {!edit && step > 1 && <button className="btn" onClick={() => go(step - 1)}>이전</button>}
        {!edit && step === 4 && <button className="btn" onClick={() => { set({ wish: [], line: "" }); setReadLine(""); go(5); }}>건너뛰기</button>}
        {!edit && step === 3 && <button className="btn" onClick={() => {
          setDislike(""); setP((o) => ({ ...o, dislikes: [], slots: EMPTY.slots, people: 1, maxMinutes: 0, budget: 0 })); go(4);
        }}>건너뛰기</button>}
        <button className="btn main" onClick={next}>{edit ? "저장" : step === 5 ? "식단 보기" : "다음"}</button>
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
