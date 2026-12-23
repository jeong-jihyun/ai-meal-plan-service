import { ALLERGENS, INGREDIENTS, allergenName } from "./allergens.ts";
import type { AllergenId } from "./allergens.ts";
import { careById } from "./care.ts";
import type { CareId } from "./care.ts";
import { SLOTS } from "./menus.ts";
import type { Menu, Slot } from "./menus.ts";
import { wishById } from "./wish.ts";
import type { WishId } from "./wish.ts";

/**
 * 관리 목적(care)은 식단을 맞추는 데 필요해서 저장한다. 이 기기에 두고, 로그인한 사람이 따로 동의했을 때만 서버에 저장한다. AI로는 보내지 않는다.
 * quiet = 열량 숫자와 "줄여 보세요" 같은 말을 보이지 않는다(18세 미만, 식사 문제로 치료·상담 중).
 */
export type Profile = {
  v: 3; care: CareId[]; quiet: boolean;
  /** 병원에서 피하라고 한 음식과 메모 */
  clinicAvoid: string[]; memo: string;
  allergens: AllergenId[]; otherAllergies: string[]; dislikes: string[];
  slots: Slot[]; people: number; maxMinutes: number; budget: number;
  /** 바라는 식사. asked = 이 질문에 답했거나 건너뜀 */
  wish: WishId[]; line: string; asked: boolean;
};
export const EMPTY: Profile = {
  v: 3, care: [], quiet: false, clinicAvoid: [], memo: "", allergens: [], otherAllergies: [], dislikes: [],
  slots: SLOTS.map((s) => s.id), people: 1, maxMinutes: 0, budget: 0, wish: [], line: "", asked: false,
};
export const MAX_WORDS = 20;
export const MAX_LINE = 100;

const words = (x: unknown) => Array.isArray(x)
  ? [...new Set(x.filter((w): w is string => typeof w === "string").map((w) => w.trim().slice(0, 20)).filter(Boolean))].slice(0, MAX_WORDS) : [];
const num = (x: unknown, ok: number[], or: number) => (typeof x === "number" && ok.includes(x) ? x : or);

/** 저장된 값이 깨졌으면 null → 처음 설정부터 다시 받는다(알레르기를 빈 값으로 보지 않기 위해). */
export function parseProfile(raw: string | null): Profile | null {
  try {
    const p = JSON.parse(raw ?? "null");
    // 예전 저장값(v1·v2)은 자동 식단이던 것만 이어 쓰고, 나머지는 설정을 다시 받는다.
    const old = (p?.v === 1 && p.autoPlan === true) || (p?.v === 2 && p.mode === "auto");
    if (!p || (p.v !== 3 && !old) || !Array.isArray(p.allergens)) return null;
    if (p.v === 3 && (!Array.isArray(p.care) || !p.care.every((c: string) => careById(c)))) return null;
    if (!p.allergens.every((a: unknown) => ALLERGENS.some((x) => x.id === a))) return null;
    const slots = SLOTS.map((s) => s.id).filter((s) => Array.isArray(p.slots) && p.slots.includes(s));
    return {
      v: 3, care: old ? [] : p.care, quiet: p.quiet === true, clinicAvoid: words(p.clinicAvoid), memo: typeof p.memo === "string" ? p.memo.slice(0, 300) : "",
      allergens: p.allergens, otherAllergies: words(p.otherAllergies), dislikes: words(p.dislikes),
      slots: slots.length ? slots : EMPTY.slots, people: num(p.people, [1, 2, 3, 4, 5, 6], 1),
      maxMinutes: num(p.maxMinutes, [0, 15, 20], 0), budget: num(p.budget, [0, 50000, 100000, 150000], 0),
      wish: Array.isArray(p.wish) ? p.wish.filter((w: string) => wishById(w)) : [], line: typeof p.line === "string" ? p.line.slice(0, MAX_LINE) : "", asked: p.asked === true,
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
  if (p.care.includes("pregnancy") && menu.marks.includes("raw")) out.push("익히지 않은 재료");
  for (const item of items) {
    const info = INGREDIENTS[item];
    const hit = p.allergens.filter((a) => info?.has?.includes(a)).map(allergenName);
    const own = p.otherAllergies.filter((w) => has(item, w));
    if (hit.length || own.length) { out.push(inside(item, [...hit, ...own])); continue; }
    if (p.clinicAvoid.some((w) => has(item, w))) { out.push(`병원에서 피하라고 한 ${item}`); continue; }
    if (p.dislikes.some((w) => dislikes(item, w))) { out.push(`싫어하는 재료 ${item}`); continue; }
    const may = p.allergens.filter((a) => info?.may?.includes(a)).map(allergenName);
    if (p.otherAllergies.length && info?.mixed) may.push(...p.otherAllergies);
    if (!info && (p.allergens.length || p.otherAllergies.length)) may.push("모르는 성분");
    if (may.length) check.push(inside(item, may));
  }
  for (const w of [...p.otherAllergies, ...p.clinicAvoid, ...p.dislikes.filter((x) => x.length > 1)])
    if (!out.length && has(menu.name, w)) out.push(w);
  if (!out.length && p.maxMinutes && menu.minutes > p.maxMinutes) out.push(`조리 ${menu.minutes}분`);
  if (out.length) return { status: "out", why: out };
  return check.length ? { status: "check", why: check } : { status: "fit", why: [] };
}
