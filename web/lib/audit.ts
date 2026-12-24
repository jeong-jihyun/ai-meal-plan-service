// 메뉴 점검표: 앱이 식단을 짤 때 쓰는 자료를 그대로 펼쳐 보여 준다. 영양사에게 확인받을 때 쓴다.
import { ALLERGENS, INGREDIENTS, allergenName } from "./allergens.ts";
import type { AllergenId } from "./allergens.ts";
import { MENUS, SLOTS, dishesOf, wrapName } from "./menus.ts";
import type { Dish, Menu } from "./menus.ts";

export type Row = { menu: Menu; name: string; slot: string; kcal: number; dishes: Dish[]; has: { id: AllergenId; from: string[] }[]; may: { id: AllergenId; from: string[] }[]; unknown: string[] };
export function auditRow(menu: Menu): Row {
  const items = [...menu.ingredients, ...menu.seasonings], dishes = dishesOf(menu);
  const from = (k: "has" | "may") => ALLERGENS.map(({ id }) => ({ id: id as AllergenId, from: items.filter((i) => INGREDIENTS[i]?.[k]?.includes(id)) })).filter((x) => x.from.length);
  const has = from("has");
  return { menu, name: wrapName(menu.name), slot: SLOTS.find((s) => s.id === menu.slot)!.name, kcal: dishes.reduce((n, d) => n + d.kcal, 0), dishes, has, may: from("may").filter((m) => !has.some((h) => h.id === m.id)), unknown: items.filter((i) => !INGREDIENTS[i]) };
}
export const auditRows = () => MENUS.map(auditRow);
export const findRows = (rows: Row[], text: string, slot: string, allergen: string) => {
  const t = text.replaceAll(" ", "");
  return rows.filter((r) => (!slot || r.menu.slot === slot) && (!allergen || [...r.has, ...r.may].some((x) => x.id === allergen)) && (!t || [r.name, ...r.menu.ingredients, ...r.menu.seasonings, ...r.dishes.map((d) => d.name)].some((x) => x.replaceAll(" ", "").includes(t))));
};
/** 엑셀에서 수식으로 읽힐 수 있는 글자로 시작하면 앞에 작은따옴표를 둔다 */
const cell = (v: string | number) => { const s = String(v), t = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s; return /[",\n]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t; };
export function auditCsv(rows: Row[]): string {
  const list = (x: Row["has"]) => x.map((a) => `${allergenName(a.id)}(${a.from.join(" ")})`).join(", ");
  const head = ["끼니", "메뉴", "조리(분)", "칼로리 합계(kcal)", "음식별 칼로리", "탄수화물(g)", "단백질(g)", "지방(g)", "재료", "양념", "들어 있는 알레르기 성분", "들어 있을 수 있는 성분", "만드는 법", "확인 의견"];
  const sum = (r: Row, k: "c" | "p" | "f") => Math.round(r.dishes.reduce((n, d) => n + d.nut[k], 0));
  const body = rows.map((r) => [r.slot, r.name, r.menu.minutes, r.kcal, r.dishes.map((d) => `${d.name} ${d.kcal}`).join(", "), sum(r, "c"), sum(r, "p"), sum(r, "f"), r.menu.ingredients.join(", "), r.menu.seasonings.join(", "), list(r.has), list(r.may), r.menu.steps.map((s, i) => `${i + 1}. ${s}`).join(" "), ""]);
  return "\uFEFF" + [head, ...body].map((l) => l.map(cell).join(",")).join("\r\n");
}
