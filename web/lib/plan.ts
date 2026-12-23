import { MENUS, SLOTS, GROUPS } from "./menus.ts";
import type { Menu, Slot, Group } from "./menus.ts";
import { addDays, weekNumber, weekStart, weekdayIndex } from "./date.ts";

export type DayPlan = { date: string; meals: Record<Slot, Menu> };

/** 예시 식단: 같은 주면 늘 같은 결과. 한 끼니의 메뉴가 4개 이상이라 한 주에 같은 메뉴는 2번까지만 나온다. */
export function dayPlan(date: string): DayPlan {
  const week = weekNumber(date), day = weekdayIndex(date);
  const meals = {} as Record<Slot, Menu>;
  for (const { id } of SLOTS) {
    const pool = MENUS.filter((x) => x.slot === id);
    meals[id] = pool[(week * 2 + day) % pool.length];
  }
  return { date, meals };
}
export function weekPlan(date: string): DayPlan[] {
  const start = weekStart(date);
  return Array.from({ length: 7 }, (_, i) => dayPlan(addDays(start, i)));
}
export function groupsOf(plan: DayPlan): Group[] {
  const have = new Set(SLOTS.flatMap((s) => plan.meals[s.id].groups));
  return GROUPS.map((g) => g.id).filter((g) => have.has(g));
}
/** 지금 시각에 가장 가까운 끼니 */
export function currentSlot(hour: number): Slot {
  if (hour < 10) return "breakfast";
  if (hour < 15) return "lunch";
  if (hour < 17) return "snack";
  return "dinner";
}
