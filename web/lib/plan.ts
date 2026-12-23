import { MENUS, GROUPS } from "./menus.ts";
import type { Menu, Slot, Group } from "./menus.ts";
import { addDays, weekNumber, weekStart, weekdayIndex } from "./date.ts";
import { fit } from "./care.ts";
import type { Fit } from "./care.ts";
import { judge } from "./profile.ts";
import type { Profile, Verdict } from "./profile.ts";
import { wishFit } from "./wish.ts";

export type Meal = { slot: Slot; menu: Menu; verdict: Verdict; fit: Fit; wish: { score: number; why: string[] } } | { slot: Slot; menu: null };
/** 직접 바꾼 메뉴. 키는 "날짜:끼니", 값은 메뉴 번호 */
export type Picks = Record<string, string>;
export type DayPlan = { date: string; meals: Meal[] };

/** 고를 수 있는 메뉴를 관리 목적과 바라는 식사에 잘 맞는 순서로. 뺄 메뉴는 없앤다. */
export function choices(slot: Slot, p: Profile) {
  return MENUS.filter((m) => m.slot === slot).map((menu) => ({ menu, verdict: judge(menu, p), fit: fit(menu, p.care), wish: wishFit(menu, p.wish, p.care) }))
    .filter((x) => x.verdict.status !== "out")
    .sort((a, b) => b.fit.score + b.wish.score - a.fit.score - a.wish.score);
}
/** 초안에 쓸 메뉴: 점수가 0 이상인 것. 4개보다 적으면 다음으로 나은 것을 더한다. */
function pool(slot: Slot, p: Profile) {
  const all = choices(slot, p), good = all.filter((x) => x.fit.score >= 0);
  let list = good.length >= 4 ? good : [...all].sort((a, b) => b.fit.score - a.fit.score).slice(0, 4);
  // 바라는 식사를 골랐으면 그 안에서 더 잘 맞는 5개로 좁힌다(한 주에 2번까지 지키려면 4개 이상 필요).
  if (p.wish.length) list = [...list].sort((a, b) => b.wish.score - a.wish.score || b.fit.score - a.fit.score).slice(0, 5);
  return list.sort((a, b) => MENUS.indexOf(a.menu) - MENUS.indexOf(b.menu));
}
/**
 * 누구에게나 초안을 만든다. 같은 주·같은 설정이면 늘 같은 결과, 한 주에 같은 메뉴는 2번까지.
 * 맞는 메뉴가 4개보다 적으면 억지로 채우지 않고 빈 끼니(menu: null)로 둔다. 직접 바꾼 메뉴가 먼저다.
 */
export function dayPlan(date: string, p: Profile, picks: Picks = {}): DayPlan {
  const week = weekNumber(date), day = weekdayIndex(date);
  return {
    date,
    meals: p.slots.map((slot, i) => {
      const mine = choices(slot, p).find((x) => x.menu.id === picks[`${date}:${slot}`]);
      if (mine) return { slot, ...mine };
      const list = pool(slot, p), pick = list[(week * 2 + day + i) % Math.max(list.length, 4)];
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
