"use client";
import { useEffect, useState } from "react";
import { REST, sb, useAccount } from "./account";
import type { Feedback, Kind, Stats } from "./feedback";

/** 의견 보내기. 로그인 정보를 함께 보내지 않는다. */
export async function sendFeedback(kind: Kind, body: string): Promise<"ok" | "full" | "fail"> {
  try {
    const r = await fetch(`${REST.url}/rest/v1/rpc/meal_feedback_send`, { method: "POST", headers: { apikey: REST.key, "Content-Type": "application/json" }, body: JSON.stringify({ p_kind: kind, p_body: body }), signal: AbortSignal.timeout(15000) });
    if (r.ok) return "ok"; return (await r.text()).includes("MEAL_FEEDBACK_FULL") ? "full" : "fail";
  } catch { return "fail"; }
}
/** 운영자인지. null = 확인 중. 화면을 감추는 데만 쓰고, 실제로 막는 일은 DB 규칙이 한다. */
export function useAdmin(): boolean | null {
  const { step, me } = useAccount(), id = me?.id, [admin, set] = useState<{ id: string; ok: boolean } | null>(null);
  useEffect(() => {
    if (!id || step === "out") return;
    let on = true; void sb().then((c) => c.rpc("meal_is_admin")).then(({ data, error }) => { if (on && !error) set({ id, ok: data === true }); }, () => {});
    return () => { on = false; };
  }, [id, step]);
  return step === "out" ? false : admin && admin.id === id ? admin.ok : null;
}
export const loadStats = async (): Promise<Stats | null> => { const { data, error } = await (await sb()).rpc("meal_admin_stats"); return error ? null : (data as Stats); };
export const loadFeedback = async (): Promise<Feedback[] | null> => { const { data, error } = await (await sb()).from("meal_feedback").select("id,kind,body,done,created_at").order("created_at", { ascending: false }).limit(200); return error ? null : (data as Feedback[]); };
export const setDone = async (id: number, done: boolean) => !(await (await sb()).from("meal_feedback").update({ done }).eq("id", id)).error;
export const removeFeedback = async (id: number) => !(await (await sb()).from("meal_feedback").delete().eq("id", id)).error;
