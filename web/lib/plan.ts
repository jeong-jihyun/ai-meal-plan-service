import { MENUS, GROUPS } from "./menus.ts";
import type { Menu, Slot, Group } from "./menus.ts";
import { addDays, weekNumber, weekStart, weekdayIndex } from "./date.ts";
import { judge } from "./profile.ts";
import type { Profile, Verdict } from "./profile.ts";

export type Meal = { slot: Slot; menu: Menu; verdict: Verdict } | { slot: Slot; menu: null };
/** 직접 고른 메뉴. 키는 "날짜:끼니", 값은 메뉴 번호 */
export type Picks = Record<string, string>;
export type DayPlan = { date: string; meals: Meal[] };

/**
 * 같은 주·같은 설정이면 늘 같은 결과. 한 주에 같은 메뉴는 2번까지.
 * 맞는 메뉴가 4개보다 적으면 억지로 채우지 않고 빈 끼니(menu: null)로 둔다.
 */
export function dayPlan(date: string, p: Profile, picks: Picks = {}): DayPlan {
  if (p.mode === "stop") return { date, meals: [] };
  if (p.mode === "pick") return {
    date,
    meals: p.slots.map((slot) => {
      const menu = MENUS.find((m) => m.slot === slot && m.id === picks[`${date}:${slot}`]);
      const verdict = menu && judge(menu, p); // 고른 뒤 알레르기를 바꿨을 수 있어 다시 살핀다
      return menu && verdict && verdict.status !== "out" ? { slot, menu, verdict } : { slot, menu: null };
    }),
  };
  const week = weekNumber(date), day = weekdayIndex(date);
  return {
    date,
    meals: p.slots.map((slot, i) => {
      const pool = MENUS.filter((x) => x.slot === slot).map((menu) => ({ menu, verdict: judge(menu, p) }))
        .filter((x) => x.verdict.status !== "out");
      const pick = pool[(week * 2 + day + i) % Math.max(pool.length, 4)];
      return pick ? { slot, ...pick } : { slot, menu: null };
    }),
  };
}
export function weekPlan(date: string, p: Profile, picks: Picks = {}): DayPlan[] {
  const start = weekStart(date);
  return Array.from({ length: 7 }, (_, i) => dayPlan(addDays(start, i), p, picks));
}
export function groupsOf(plan: DayPlan): Group[] {
  const have = new Set(plan.meals.flatMap((m) => m.menu?.groups ?? []));
  return GROUPS.map((g) => g.id).filter((g) => have.has(g));
}
/** 설정에 따라 빠진 메뉴와 확인이 필요한 메뉴 */
export function review(p: Profile) {
  const all = MENUS.filter((m) => p.slots.includes(m.slot)).map((menu) => ({ menu, verdict: judge(menu, p) }));
  return { total: all.length, out: all.filter((x) => x.verdict.status === "out"), check: all.filter((x) => x.verdict.status === "check") };
}
/** 지금 시각에 가장 가까운 끼니 */
export function currentSlot(hour: number): Slot {
  if (hour < 10) return "breakfast";
  if (hour < 15) return "lunch";
  if (hour < 17) return "snack";
  return "dinner";
}

const WHOLE = ["현미", "잡곡", "통밀식빵", "오트밀", "메밀면"];
const FISH_BEAN = ["고등어", "연어", "오징어", "두부", "콩나물", "두유"];
/** 메뉴의 좋은 점. 병이나 약에 맞춘 판단이 아니라 재료만 보고 붙인다. */
export function goodPoints(menu: Menu): string[] {
  const has = (list: string[]) => menu.ingredients.some((i) => list.includes(i));
  return [
    menu.groups.includes("veg") && "채소", has(WHOLE) && "통곡물", has(FISH_BEAN) && "생선·콩",
    menu.groups.includes("fruit") && "과일", menu.groups.includes("dairy") && "유제품",
  ].filter((x): x is string => !!x);
}
/** 고를 수 있는 메뉴: 뺄 메뉴는 숨기고, 성분이 맞는 것 → 좋은 점이 많은 것 순서 */
export function choices(slot: Slot, p: Profile) {
  return MENUS.filter((m) => m.slot === slot).map((menu) => ({ menu, verdict: judge(menu, p), good: goodPoints(menu) }))
    .filter((x) => x.verdict.status !== "out")
    .sort((a, b) => Number(a.verdict.status === "check") - Number(b.verdict.status === "check") || b.good.length - a.good.length);
}
