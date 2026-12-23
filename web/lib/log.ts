import { GROUPS, menuById } from "./menus.ts";
import type { Group } from "./menus.ts";
import { addDays } from "./date.ts";
import { foodByName } from "./foods.ts";

export type Feel = "good" | "ok" | "bad";
export const FEELS: { id: Feel; name: string }[] = [{ id: "good", name: "좋았어요" }, { id: "ok", name: "보통" }, { id: "bad", name: "별로예요" }];
/** 먹은 끼니 하나. menu = 식단의 메뉴, text = 직접 적은 다른 음식, food = 칼로리를 찾은 자료집 음식 이름. 둘 다 없으면 예전 기록(먹었다는 표시만). */
export type Entry = { menu?: string; text?: string; food?: string; feel?: Feel };
/** 키는 "날짜:끼니" */
export type Log = Record<string, Entry>;
export const MAX_TEXT = 30;
const KEY = /^\d{4}-\d{2}-\d{2}:(breakfast|lunch|dinner|snack)$/;

/** 저장값 읽기. 예전에 "먹었어요"만 남긴 목록(old)도 이어서 쓴다. */
export function parseLog(raw: string | null, old: string | null): Log {
  const log: Log = {};
  try { for (const k of JSON.parse(old ?? "[]")) if (KEY.test(k)) log[k] = {}; } catch { /* 깨진 값은 건너뛴다 */ }
  try {
    for (const [k, v] of Object.entries((JSON.parse(raw ?? "{}") ?? {}) as Record<string, Entry>)) {
      if (!KEY.test(k) || !v || typeof v !== "object") continue;
      const e: Entry = {};
      if (typeof v.menu === "string" && menuById(v.menu)) e.menu = v.menu;
      else if (typeof v.text === "string" && v.text.trim()) { e.text = v.text.trim().slice(0, MAX_TEXT); if (typeof v.food === "string" && foodByName(v.food)) e.food = v.food; }
      if (FEELS.some((f) => f.id === v.feel)) e.feel = v.feel;
      log[k] = e;
    }
  } catch { /* 깨진 값은 건너뛴다 */ }
  return log;
}
/** 한 주 동안 식품군마다 먹은 요일(월=0). 직접 적은 음식은 무엇이 들었는지 몰라 세지 않는다. */
export function weekGroups(log: Log, start: string): { id: Group; name: string; days: boolean[] }[] {
  const byDay = Array.from({ length: 7 }, (_, i) => new Set(Object.entries(log).filter(([k]) => k.startsWith(addDays(start, i) + ":")).flatMap(([, e]) => (e.menu ? menuById(e.menu)!.groups : []))));
  return GROUPS.map((g) => ({ ...g, days: byDay.map((s) => s.has(g.id)) }));
}
