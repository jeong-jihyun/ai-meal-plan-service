import { allergenName, namedAllergens } from "./allergens.ts";
import { DISHES, dishesOf, menuById } from "./menus.ts";
import type { Group, Menu, Slot } from "./menus.ts";
import { allFoods, exactFood, parseKcal, qtyText, QTY, scale, sumOf, entrySum, comma } from "./foods.ts";
import type { MyFood, MyKcal, Nut } from "./foods.ts";
import { addDays, label, shortLabel } from "./date.ts";
import type { Profile } from "./profile.ts";

/** 기록할 끼니 여섯 칸. 식단의 간식(snack)은 오후 간식으로 잇는다. */
export type LogSlot = Slot | "am" | "night";
export const LOG_SLOTS: { id: LogSlot; name: string }[] = [
  { id: "breakfast", name: "아침" }, { id: "lunch", name: "점심" }, { id: "dinner", name: "저녁" },
  { id: "am", name: "오전 간식" }, { id: "snack", name: "오후 간식" }, { id: "night", name: "저녁 간식" },
];
export const slotTitle = (id: LogSlot) => LOG_SLOTS.find((s) => s.id === id)!.name;
export type Feel = "good" | "ok" | "bad";
export const FEELS: { id: Feel; name: string }[] = [{ id: "good", name: "좋았어요" }, { id: "ok", name: "보통" }, { id: "bad", name: "별로예요" }];
/** 먹은 음식 하나. kcal·nut은 1인분 값(모르면 null·없음), was = 직접 고치기 전 1인분 칼로리 */
export type Eaten = { name: string; qty: number; kcal: number | null; was?: number | null; nut?: Nut };
/** 먹은 끼니. menu = 시작한 식단 메뉴, skip = 건너뜀. foods가 비고 skip이 아니면 먹었다는 표시만 있는 예전 기록 */
export type Entry = { menu?: string; foods: Eaten[]; feel?: Feel; skip?: boolean };
/** 키는 "날짜:끼니" */
export type Log = Record<string, Entry>;
export const MAX_TEXT = 30, MAX_FOODS = 20;
const KEY = /^\d{4}-\d{2}-\d{2}:(breakfast|lunch|dinner|snack|am|night)$/;

/** 식단 메뉴를 그대로 먹은 기록 */
export const fromMenu = (menu: Menu, mine: MyKcal = {}, feel?: Feel): Entry => ({
  menu: menu.id, ...(feel && { feel }),
  foods: dishesOf(menu).map((d) => { const kcal = mine[d.name] ?? d.kcal; return { name: d.name, qty: 1, kcal, nut: scale(d.nut, kcal / d.kcal) ?? d.nut }; }),
});
/** 식단 메뉴에서 음식을 더하거나 빼거나 고치지 않았는지 */
export const asPlanned = (e: Entry) => {
  const menu = e.menu && menuById(e.menu);
  return !!menu && e.foods.map((f) => f.name).join("|") === dishesOf(menu).map((d) => d.name).join("|") && e.foods.every((f) => f.was === undefined && f.qty === 1);
};
/** 1인분 칼로리를 직접 고친다. null이면 원래 값으로. 영양소도 같은 비율로 맞춘다. */
export function editKcal(f: Eaten, v: number | null): Eaten {
  const was = f.was === undefined ? f.kcal : f.was, next = v === null ? was : v;
  const nut = f.kcal && next !== null ? scale(f.nut, next / f.kcal) : v === null ? f.nut : undefined;
  return { name: f.name, qty: f.qty, kcal: next, ...(v !== null && { was }), ...(nut && { nut }) };
}
export const setQty = (f: Eaten, qty: number): Eaten => ({ ...f, qty: Math.min(QTY.max, Math.max(QTY.min, qty)) });

const g = (x: unknown) => (typeof x === "number" && Number.isFinite(x) && x >= 0 && x <= 1000 ? x : null);
export function parseNut(v: unknown): Nut | undefined {
  const n = v as Nut | undefined, c = g(n?.c), p = g(n?.p), f = g(n?.f);
  return c === null || p === null || f === null ? undefined : { c, p, f };
}
export function parseEaten(v: unknown): Eaten[] {
  if (!Array.isArray(v)) return [];
  return v.filter((f) => f && typeof f.name === "string" && f.name.trim()).slice(0, MAX_FOODS).map((f) => {
    const nut = parseNut(f.nut), kcal = parseKcal(f.kcal), known = DISHES.get(f.name);
    const qty = typeof f.qty === "number" && f.qty >= QTY.min && f.qty <= QTY.max ? f.qty : 1;
    // 영양소를 남기지 않던 때의 기록은 식단 음식이면 채워 준다
    const fill = nut ?? (f.nut === undefined && f.qty === undefined && known && kcal !== null ? scale(known.nut, kcal / known.kcal) : undefined);
    return { name: f.name.trim().slice(0, MAX_TEXT), qty, kcal, ...((f.was === null || parseKcal(f.was) !== null) && { was: f.was }), ...(fill && { nut: fill }) };
  });
}
type Old = { text?: unknown; food?: unknown; kcal?: unknown };
/** 음식 하나로만 남기던 예전 기록 */
function parseOld(v: Old, menu?: Menu): Eaten[] {
  const kcal = parseKcal(v.kcal);
  if (menu) return kcal === null ? fromMenu(menu).foods : [{ name: menu.name.replaceAll("·", ", "), qty: 1, kcal, was: menu.kcal }];
  if (typeof v.text !== "string" || !v.text.trim()) return [];
  const base = typeof v.food === "string" ? exactFood(allFoods([], {}), v.food) : undefined, name = v.text.trim().slice(0, MAX_TEXT);
  return [{ name, qty: 1, kcal: kcal ?? base?.kcal ?? null, ...(kcal !== null ? { was: base?.kcal ?? null } : base?.nut && { nut: base.nut }) }];
}
/** 저장값 읽기. 예전에 "먹었어요"만 남긴 목록(old)도 이어서 쓴다. */
export function parseLog(raw: string | null, old: string | null): Log {
  const log: Log = {};
  try { for (const k of JSON.parse(old ?? "[]")) if (KEY.test(k)) log[k] = { foods: [] }; } catch { /* 깨진 값은 건너뛴다 */ }
  try {
    for (const [k, v] of Object.entries((JSON.parse(raw ?? "{}") ?? {}) as Record<string, Partial<Entry> & Old>)) {
      if (!KEY.test(k) || !v || typeof v !== "object") continue;
      if (v.skip === true) { log[k] = { foods: [], skip: true }; continue; }
      const menu = typeof v.menu === "string" ? menuById(v.menu) : undefined;
      log[k] = { ...(menu && { menu: menu.id }), foods: Array.isArray(v.foods) ? parseEaten(v.foods) : parseOld(v, menu), ...(FEELS.some((f) => f.id === v.feel) && { feel: v.feel }) };
    }
  } catch { /* 깨진 값은 건너뛴다 */ }
  return log;
}
/** 먹은 식품군. 식단에 없는 음식은 무엇이 들었는지 몰라 세지 않는다. */
export const dayGroups = (entries: Entry[]): Group[] => [...new Set(entries.flatMap((e) => e.foods.flatMap((f) => DISHES.get(f.name)?.groups ?? [])))];
export const dayEntries = (log: Log, date: string) => LOG_SLOTS.map((s) => log[`${date}:${s.id}`]).filter((e) => e && !e.skip);

/** 내 식사: 자주 먹는 조합 */
export type MySet = { name: string; foods: Eaten[] };
const list = <T,>(raw: string | null, one: (v: Record<string, unknown>) => T | null, max: number): T[] => {
  try { const v = JSON.parse(raw ?? "[]"); return Array.isArray(v) ? v.map((x) => (x && typeof x === "object" ? one(x) : null)).filter((x) => x !== null).slice(0, max) : []; } catch { return []; }
};
const text = (v: unknown, max = MAX_TEXT) => (typeof v === "string" ? v.trim().slice(0, max) : "");
export const parseMyFoods = (raw: string | null): MyFood[] => list(raw, (v) => {
  const name = text(v.name), kcal = parseKcal(v.kcal), nut = parseNut(v.nut);
  return name && kcal !== null ? { name, kcal, unit: text(v.unit, 20) || "1인분", ...(nut && { nut }) } : null;
}, 200);
export const parseSets = (raw: string | null): MySet[] => list(raw, (v) => { const name = text(v.name), foods = parseEaten(v.foods); return name && foods.length ? { name, foods } : null; }, 100);
export const parseNames = (raw: string | null): string[] => { try { const v = JSON.parse(raw ?? "[]"); return Array.isArray(v) ? [...new Set(v.map((x) => text(x)).filter(Boolean))].slice(0, 100) : []; } catch { return []; } };

/** 최근 먹은 음식(새것부터)과 자주 먹은 음식(많은 것부터, 2번 이상). 이름마다 하나 */
export function habits(log: Log): { recent: Eaten[]; often: { food: Eaten; n: number }[] } {
  const all = Object.entries(log).sort(([a], [b]) => b.slice(0, 10).localeCompare(a.slice(0, 10))).flatMap(([, e]) => e.foods).filter((f) => f.name !== QUICK);
  const seen = new Map<string, { food: Eaten; n: number }>();
  for (const f of all) { const x = seen.get(f.name); if (x) x.n++; else seen.set(f.name, { food: f, n: 1 }); }
  const rows = [...seen.values()];
  return { recent: rows.slice(0, 20).map((x) => x.food), often: rows.filter((x) => x.n > 1).sort((a, b) => b.n - a.n).slice(0, 20) };
}
export const QUICK = "칼로리만 적음";

/** 이름에서 보이는 알레르기·피할 재료. 이름에 안 보이는 재료는 알 수 없다. */
export function nameWarn(name: string, p: Profile): string[] {
  const n = name.replaceAll(" ", ""), seen = namedAllergens(name);
  return [...new Set([...p.allergens.filter((a) => seen.includes(a)).map((a) => allergenName(a).replace(/\(.*/, "")), ...[...p.otherAllergies, ...p.clinicAvoid].filter((w) => n.includes(w.replaceAll(" ", "")))])];
}

export type Week = { days: { date: string; kcal: number | null; count: number }[]; recorded: number; avg: number | null; nut: Nut | null; top: { name: string; n: number }[]; unknown: number };
/** 끝나는 날까지 7일. 평균은 칼로리를 아는 날만으로 낸다. */
export function lastWeek(log: Log, end: string): Week {
  const days = Array.from({ length: 7 }, (_, i) => addDays(end, i - 6));
  const rows = days.map((date) => { const es = dayEntries(log, date); return { date, es, sum: sumOf(es.flatMap((e) => e.foods)) }; });
  const ks = rows.map((r) => r.sum.kcal).filter((k) => k !== null), ns = rows.map((r) => r.sum.nut).filter((n) => n !== null);
  const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length, count = new Map<string, number>();
  for (const r of rows) for (const e of r.es) for (const f of e.foods) if (f.name !== QUICK) count.set(f.name, (count.get(f.name) ?? 0) + 1);
  return {
    days: rows.map((r) => ({ date: r.date, kcal: r.sum.kcal, count: r.es.length })), recorded: rows.filter((r) => r.es.length).length,
    avg: ks.length ? Math.round(avg(ks)) : null, nut: ns.length ? { c: avg(ns.map((n) => n.c)), p: avg(ns.map((n) => n.p)), f: avg(ns.map((n) => n.f)) } : null,
    top: [...count].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n).slice(0, 5), unknown: rows.reduce((n, r) => n + r.sum.unknown, 0),
  };
}
/** 병원이나 영양사에게 보낼 글. 먹은 것만 적고 관리 목적·알레르기는 넣지 않는다. */
export function reportText(log: Log, end: string, numbers: boolean): string {
  const lines = [`식사 기록 ${shortLabel(addDays(end, -6))}~${shortLabel(end)}`];
  for (let i = 6; i >= 0; i--) {
    const date = addDays(end, -i), rows = LOG_SLOTS.flatMap((s) => { const e = log[`${date}:${s.id}`]; return e ? [{ s, e }] : []; });
    if (!rows.length) continue;
    const sum = sumOf(rows.flatMap((r) => r.e.foods));
    lines.push("", label(date) + (numbers && sum.kcal !== null ? ` (약 ${comma(sum.kcal)}kcal${sum.unknown ? `, 모르는 음식 ${sum.unknown}개 빼고` : ""})` : ""));
    for (const { s, e } of rows) {
      const k = entrySum(e).kcal;
      lines.push(`- ${s.name}: ${e.skip ? "건너뜀" : e.foods.map((f) => f.name + (f.qty === 1 ? "" : ` ${qtyText(f.qty)}`)).join(", ") || "먹음"}${numbers && k !== null ? ` 약 ${comma(k)}kcal` : ""}`);
    }
  }
  if (lines.length === 1) return "";
  if (numbers) lines.push("", "칼로리는 어림값이에요.");
  return lines.join("\n");
}
/** 한 줄로 줄인 끼니 */
export const entryText = (e: Entry) => (e.skip ? "건너뛰었어요" : e.foods.map((f) => f.name + (f.qty === 1 ? "" : ` ${qtyText(f.qty)}`)).join(", ") || "먹었어요");
