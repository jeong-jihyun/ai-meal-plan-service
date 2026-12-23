import { MENUS, GROUPS } from "./menus.ts";
import type { Menu, Slot, Group } from "./menus.ts";
import { addDays, weekNumber, weekStart, weekdayIndex } from "./date.ts";
import { judge } from "./profile.ts";
import type { Profile, Verdict } from "./profile.ts";

export type Meal = { slot: Slot; menu: Menu; verdict: Verdict } | { slot: Slot; menu: null };
export type DayPlan = { date: string; meals: Meal[] };

/**
 * 같은 주·같은 설정이면 늘 같은 결과. 한 주에 같은 메뉴는 2번까지.
 * 맞는 메뉴가 4개보다 적으면 억지로 채우지 않고 빈 끼니(menu: null)로 둔다.
 */
export function dayPlan(date: string, p: Profile): DayPlan {
  if (!p.autoPlan) return { date, meals: [] };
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
export function weekPlan(date: string, p: Profile): DayPlan[] {
  const start = weekStart(date);
  return Array.from({ length: 7 }, (_, i) => dayPlan(addDays(start, i), p));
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
