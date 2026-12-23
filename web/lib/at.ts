import { LOG_SLOTS } from "./log";
import type { LogSlot } from "./log";
import { todayKst } from "./date";

export type Query = Promise<Record<string, string | string[] | undefined>>;
export type At = { today: string; date: string; slot: LogSlot };
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");
/** 주소에서 날짜와 끼니 읽기. 이상하거나 앞날이면 오늘·아침으로 */
export async function readAt(query: Query): Promise<At & { name: string; from: string }> {
  const q = await query, today = todayKst(), d = one(q.date), slot = one(q.slot);
  const ok = /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d) && d <= today;
  return { today, date: ok ? d : today, slot: LOG_SLOTS.find((s) => s.id === slot)?.id ?? "breakfast", name: one(q.name).slice(0, 30), from: one(q.from) };
}
