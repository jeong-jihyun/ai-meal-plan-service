"use client";
import { useRouter } from "next/navigation";
import { label } from "@/lib/date";
import { dayPlan } from "@/lib/plan";
import { MAX_FOODS, fromMenu, slotTitle } from "@/lib/log";
import type { At } from "@/lib/at";
import type { Profile } from "@/lib/profile";
import { useLog, useMyKcal, usePicks } from "@/lib/store";
import { DemoBar, Gate } from "../Gate";
import { Picker } from "./Picker";
import { Head } from "./parts";

export const Find = (at: At) => <Gate>{(p, demo) => (demo ? <DemoBar /> : <Body {...at} p={p} />)}</Gate>;
function Body({ date, slot, p }: At & { p: Profile }) {
  const router = useRouter(), [log, setLog] = useLog(), [picks] = usePicks(), [mine] = useMyKcal();
  const key = `${date}:${slot}`, menu = dayPlan(date, p, picks).meals.find((m) => m.slot === slot)?.menu, back = `/log/meal?date=${date}&slot=${slot}`;
  return (
    <div className="narrow">
      <Head title={`${slotTitle(slot)}에 먹은 음식`} sub={label(date)} back={back} />
      <Picker p={p} id={key} search plan={menu ? fromMenu(menu, mine).foods : []} action="남기기" onSave={(foods) => {
        const e = log[key];
        setLog(key, { ...(e?.menu && { menu: e.menu }), ...(e?.feel && { feel: e.feel }), foods: [...(e?.foods ?? []), ...foods].slice(0, MAX_FOODS) });
        router.push(back);
      }} />
    </div>
  );
}
