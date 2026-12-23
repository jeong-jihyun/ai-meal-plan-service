import { ALLERGENS, INGREDIENTS, allergenName } from "./allergens.ts";
import type { AllergenId } from "./allergens.ts";
import { SLOTS } from "./menus.ts";
import type { Menu, Slot } from "./menus.ts";

/**
 * 건강 답변은 항목별로 남기지 않고 방식(mode)만 저장한다.
 * auto = 식단 자동 구성, pick = 메뉴를 보고 직접 고르기(질환·약), stop = 상담 안내만(18세 미만·임신/수유·식사 문제 치료)
 */
export type Mode = "auto" | "pick" | "stop";
export type Profile = {
  v: 2; mode: Mode;
  allergens: AllergenId[]; otherAllergies: string[]; dislikes: string[];
  slots: Slot[]; people: number; maxMinutes: number; budget: number;
};
export const EMPTY: Profile = {
  v: 2, mode: "stop", allergens: [], otherAllergies: [], dislikes: [],
  slots: SLOTS.map((s) => s.id), people: 1, maxMinutes: 0, budget: 0,
};
/** 설정 전에 보여 주는 예시 식단용 */
export const DEMO: Profile = { ...EMPTY, mode: "auto" };
export const MAX_WORDS = 20;

const words = (x: unknown) => Array.isArray(x)
  ? [...new Set(x.filter((w): w is string => typeof w === "string").map((w) => w.trim().slice(0, 20)).filter(Boolean))].slice(0, MAX_WORDS) : [];
const num = (x: unknown, ok: number[], or: number) => (typeof x === "number" && ok.includes(x) ? x : or);

/** 저장된 값이 깨졌으면 null → 처음 설정부터 다시 받는다(알레르기를 빈 값으로 보지 않기 위해). */
export function parseProfile(raw: string | null): Profile | null {
  try {
    const p = JSON.parse(raw ?? "null");
    // 예전 저장값(v1): 자동 식단이던 사람만 이어 쓰고, 멈춤이던 사람은 설정을 다시 받는다.
    const mode: Mode | undefined = p?.v === 1 ? (p.autoPlan === true ? "auto" : undefined) : ["auto", "pick", "stop"].includes(p?.mode) ? p.mode : undefined;
    if (!mode || !Array.isArray(p.allergens)) return null;
    if (!p.allergens.every((a: unknown) => ALLERGENS.some((x) => x.id === a))) return null;
    const slots = SLOTS.map((s) => s.id).filter((s) => Array.isArray(p.slots) && p.slots.includes(s));
    return {
      v: 2, mode, allergens: p.allergens, otherAllergies: words(p.otherAllergies), dislikes: words(p.dislikes),
      slots: slots.length ? slots : EMPTY.slots, people: num(p.people, [1, 2, 3, 4, 5, 6], 1),
      maxMinutes: num(p.maxMinutes, [0, 15, 20], 0), budget: num(p.budget, [0, 50000, 100000, 150000], 0),
    };
  } catch { return null; }
}

export type Verdict = { status: "out" | "check" | "fit"; why: string[] };
const norm = (s: string) => s.replaceAll(" ", "").replaceAll("계란", "달걀").replaceAll("쇠고기", "소고기").replaceAll("요구르트", "요거트");
const has = (text: string, word: string) => norm(text).includes(norm(word));
/** 싫어하는 재료는 한 글자면 똑같을 때만 뺀다("배" 때문에 "배추"가 빠지지 않게). 알레르기는 넓게 뺀다. */
const dislikes = (item: string, word: string) => (norm(word).length === 1 ? norm(item) === norm(word) : has(item, word));

/** "마요네즈 속 달걀", 재료 이름과 같으면 "달걀" */
const inside = (item: string, names: string[]) => {
  const other = names.filter((n) => !has(item, n));
  return other.length ? `${item} 속 ${other.join(", ")}` : item;
};

export function judge(menu: Menu, p: Profile): Verdict {
  const items = [...menu.ingredients, ...menu.seasonings];
  const out: string[] = [], check: string[] = [];
  for (const item of items) {
    const info = INGREDIENTS[item];
    const hit = p.allergens.filter((a) => info?.has?.includes(a)).map(allergenName);
    const own = p.otherAllergies.filter((w) => has(item, w));
    if (hit.length || own.length) { out.push(inside(item, [...hit, ...own])); continue; }
    if (p.dislikes.some((w) => dislikes(item, w))) { out.push(`싫어하는 재료 ${item}`); continue; }
    const may = p.allergens.filter((a) => info?.may?.includes(a)).map(allergenName);
    if (p.otherAllergies.length && info?.mixed) may.push(...p.otherAllergies);
    if (!info && (p.allergens.length || p.otherAllergies.length)) may.push("모르는 성분");
    if (may.length) check.push(inside(item, may));
  }
  for (const w of [...p.otherAllergies, ...p.dislikes.filter((x) => x.length > 1)])
    if (!out.length && has(menu.name, w)) out.push(w);
  if (!out.length && p.maxMinutes && menu.minutes > p.maxMinutes) out.push(`조리 ${menu.minutes}분`);
  if (out.length) return { status: "out", why: out };
  return check.length ? { status: "check", why: check } : { status: "fit", why: [] };
}
