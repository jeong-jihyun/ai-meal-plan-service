// 근처에서 먹기: 식단의 메뉴를 "밖에서 사 먹을 수 있는 비슷한 음식"으로 바꾼다. 짝과 재료 짐작은 직접 정한 것이다.
import { allergenName } from "./allergens.ts";
import type { AllergenId } from "./allergens.ts";
import { MENUS, wrapName } from "./menus.ts";
import type { Menu, Slot } from "./menus.ts";
import { choices, dayPlan } from "./plan.ts";
import type { Picks } from "./plan.ts";
import type { Profile } from "./profile.ts";

export type Eat = {
  id: string; name: string;
  /** 가게 이름이나 분류에 이 말이 있으면 그 음식을 파는 곳으로 본다 */
  match: string[]; cafe?: true;
  /** core 이 음식의 주재료(알레르기가 있으면 아예 뺀다), usual 식당에서 흔히 들어가는 것(있으면 알린다) */
  core: AllergenId[]; usual: AllergenId[]; menus: string[];
};
const e = (id: string, name: string, match: string, core: string, usual: string, menus: string, cafe?: true): Eat =>
  ({ id, name, match: match.split(","), core: (core ? core.split(",") : []) as AllergenId[], usual: (usual ? usual.split(",") : []) as AllergenId[], menus: menus.split(","), ...(cafe && { cafe }) });
export const EATS: Eat[] = [
  e("yogurt", "요거트", "요거트,요거,요구르트", "milk", "wheat,almond,walnut,peanut", "b1", true),
  e("porridge", "죽", "죽", "", "sesame,soy,wheat,milk,shellfish,chicken", "b4,b6,b8"),
  e("toast", "토스트", "토스트", "wheat", "egg,milk,soy,pork", "b3"),
  e("sandwich", "샌드위치", "샌드위치,샌드,서브웨이,써브웨이", "wheat", "egg,milk,soy,pork,chicken,tomato", "b10,l4"),
  e("salad", "샐러드", "샐러드,샐러디", "", "egg,milk,soy,wheat,chicken,tomato,almond,walnut", "b5,l3,l4,l11,l13"),
  e("barley", "보리밥", "보리밥", "", "soy,wheat,sesame,egg", "b11,l8,l10"),
  e("homemeal", "백반", "백반,가정식,한정식,쌈밥", "", "soy,wheat,sesame,egg,shrimp,mackerel,pork", "b2,b9,l3,d1,d8,d11"),
  e("bibimbap", "비빔밥", "비빔밥", "", "egg,soy,wheat,sesame,beef", "l1,l8"),
  e("tofu", "순두부·두부 요리", "두부", "soy", "egg,shellfish,shrimp,pork,wheat,sesame", "b7,l9,d1,d10"),
  e("salmon", "연어덮밥", "연어,덮밥,돈부리", "", "soy,wheat,egg", "l2"),
  e("makguksu", "막국수", "막국수,메밀,소바", "buckwheat", "wheat,egg,soy,sesame,pork", "l5,l10"),
  e("friedrice", "김치볶음밥", "볶음밥,분식,김밥", "", "egg,soy,wheat,pork,shrimp,sesame", "l6"),
  e("pasta", "파스타", "파스타,이탈리안,스파게티", "wheat", "milk,egg,tomato,shellfish,shrimp", "l7"),
  e("grilledfish", "생선구이", "생선구이,고등어,코다리,갈치,화덕", "", "mackerel,soy,wheat,squid", "l12,d2,d12"),
  e("stew", "된장찌개", "된장,찌개,청국장", "soy", "wheat,shellfish,beef,pork", "d2"),
  e("seaweed", "미역국", "미역", "", "beef,soy,wheat,shellfish,sesame", "d3"),
  e("bossam", "보쌈", "보쌈,수육,족발", "pork", "shrimp,soy,wheat,sesame", "l5,d4"),
  e("hotpot", "버섯전골", "버섯,전골,샤브", "", "beef,soy,wheat,egg", "d5"),
  e("chickensoup", "닭곰탕", "닭곰탕,삼계탕,닭한마리,닭요리", "chicken", "wheat,soy", "d6"),
  e("squid", "오징어볶음", "오징어,낙지,쭈꾸미,주꾸미", "squid", "soy,wheat,sesame,shellfish", "d7"),
  e("codsoup", "대구탕", "대구탕,매운탕,생선탕,생태,동태", "", "soy,wheat,shrimp,shellfish", "d9"),
  e("jjimdak", "찜닭", "찜닭,닭갈비,닭요리", "chicken", "soy,wheat,sesame", "d8,d13"),
];
export const eatById = (id: unknown) => EATS.find((x) => x.id === id);
export const eatsOf = (m: Menu) => EATS.filter((x) => x.menus.includes(m.id));

export type EatSlot = Exclude<Slot, "snack">;
export const EAT_SLOTS: { id: EatSlot; name: string }[] = [{ id: "breakfast", name: "아침" }, { id: "lunch", name: "점심" }, { id: "dinner", name: "저녁" }];
export const toEatSlot = (s: string): EatSlot => EAT_SLOTS.find((x) => x.id === s)?.id ?? "dinner";
export type Want = { eat: Eat; from: string[]; today: boolean; ask: string[]; tip?: string };
const norm = (s: string) => s.replaceAll(" ", "");

/** 내 설정에 맞는 음식. 그날 식단의 메뉴가 먼저, 그다음은 더 잘 맞는 차례. 밖에서 먹는 것이라 조리 시간은 보지 않는다. */
export function wants(p: Profile, slot: EatSlot, date: string, picks: Picks, max = 6): Want[] {
  const q = { ...p, maxMinutes: 0 }, planned = p.slots.includes(slot) ? dayPlan(date, p, picks).meals.find((m) => m.slot === slot)?.menu : null;
  const list = [...choices(slot, q)].sort((a, b) => Number(b.menu.id === planned?.id) - Number(a.menu.id === planned?.id) || b.wish.score + b.fit.score - a.wish.score - a.fit.score || MENUS.indexOf(a.menu) - MENUS.indexOf(b.menu));
  const no = [...p.dislikes, ...p.otherAllergies, ...p.clinicAvoid].map(norm).filter((w) => w.length > 1), out = new Map<string, Want>();
  for (const { menu, fit } of list) for (const eat of eatsOf(menu)) {
    if (eat.core.some((a) => p.allergens.includes(a)) || no.some((w) => norm(eat.name).includes(w))) continue;
    const had = out.get(eat.id);
    if (had) had.from.push(wrapName(menu.name));
    else out.set(eat.id, { eat, from: [wrapName(menu.name)], today: menu.id === planned?.id, ask: eat.usual.filter((a) => p.allergens.includes(a)).map(allergenName), ...(fit.tips[0] && { tip: fit.tips[0] }) });
  }
  return [...out.values()].slice(0, max);
}
