import { DISHES, dishesOf, menuById } from "./menus.ts";
import type { Group, Menu } from "./menus.ts";
import { foodByName, parseKcal } from "./foods.ts";
import type { MyKcal } from "./foods.ts";

export type Feel = "good" | "ok" | "bad";
export const FEELS: { id: Feel; name: string }[] = [{ id: "good", name: "좋았어요" }, { id: "ok", name: "보통" }, { id: "bad", name: "별로예요" }];
/** 먹은 음식 하나. kcal = 이 끼니에서 먹은 칼로리(모르면 null), was = 직접 고치기 전 값(고치지 않았으면 없음) */
export type Eaten = { name: string; kcal: number | null; was?: number | null };
/** 먹은 끼니 하나. menu = 시작한 식단 메뉴, foods = 실제로 먹은 음식들. foods가 비어 있으면 먹었다는 표시만 있는 예전 기록이다. */
export type Entry = { menu?: string; foods: Eaten[]; feel?: Feel };
/** 키는 "날짜:끼니" */
export type Log = Record<string, Entry>;
export const MAX_TEXT = 30, MAX_FOODS = 12;
const KEY = /^\d{4}-\d{2}-\d{2}:(breakfast|lunch|dinner|snack)$/;

/** 식단 메뉴를 그대로 먹은 기록 */
export const fromMenu = (menu: Menu, mine: MyKcal = {}, feel?: Feel): Entry => ({ menu: menu.id, foods: dishesOf(menu).map((d) => ({ name: d.name, kcal: mine[d.name] ?? d.kcal })), ...(feel && { feel }) });
/** 식단 메뉴에서 음식을 더하거나 빼거나 고치지 않았는지 */
export const asPlanned = (e: Entry) => {
  const menu = e.menu && menuById(e.menu);
  return !!menu && e.foods.map((f) => f.name).join("|") === dishesOf(menu).map((d) => d.name).join("|") && e.foods.every((f) => f.was === undefined);
};

type Old = { text?: unknown; food?: unknown; kcal?: unknown };
function parseFoods(v: Partial<Entry> & Old, menu?: Menu): Eaten[] {
  if (Array.isArray(v.foods)) return v.foods.filter((f) => f && typeof f.name === "string" && f.name.trim()).slice(0, MAX_FOODS)
    .map((f) => ({ name: f.name.trim().slice(0, MAX_TEXT), kcal: parseKcal(f.kcal), ...((f.was === null || parseKcal(f.was) !== null) && { was: f.was }) }));
  // 음식 하나로만 남기던 예전 기록
  const kcal = parseKcal(v.kcal);
  if (menu) return kcal === null ? fromMenu(menu).foods : [{ name: menu.name.replaceAll("·", ", "), kcal, was: menu.kcal }];
  if (typeof v.text !== "string" || !v.text.trim()) return [];
  const base = typeof v.food === "string" ? foodByName(v.food)?.kcal ?? null : null;
  return [{ name: v.text.trim().slice(0, MAX_TEXT), kcal: kcal ?? base, ...(kcal !== null && { was: base }) }];
}
/** 저장값 읽기. 예전에 "먹었어요"만 남긴 목록(old)도 이어서 쓴다. */
export function parseLog(raw: string | null, old: string | null): Log {
  const log: Log = {};
  try { for (const k of JSON.parse(old ?? "[]")) if (KEY.test(k)) log[k] = { foods: [] }; } catch { /* 깨진 값은 건너뛴다 */ }
  try {
    for (const [k, v] of Object.entries((JSON.parse(raw ?? "{}") ?? {}) as Record<string, Partial<Entry> & Old>)) {
      if (!KEY.test(k) || !v || typeof v !== "object") continue;
      const menu = typeof v.menu === "string" ? menuById(v.menu) : undefined;
      log[k] = { ...(menu && { menu: menu.id }), foods: parseFoods(v, menu), ...(FEELS.some((f) => f.id === v.feel) && { feel: v.feel }) };
    }
  } catch { /* 깨진 값은 건너뛴다 */ }
  return log;
}
/** 먹은 식품군. 직접 적은 음식은 무엇이 들었는지 몰라 세지 않는다. */
export const dayGroups = (entries: Entry[]): Group[] => [...new Set(entries.flatMap((e) => e.foods.flatMap((f) => DISHES.get(f.name)?.groups ?? [])))];
