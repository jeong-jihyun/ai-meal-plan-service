import { INGREDIENTS, allergenName } from "./allergens.ts";
import type { Slot } from "./menus.ts";
import type { DayPlan } from "./plan.ts";
import type { Profile } from "./profile.ts";

export type Aisle = "veg" | "fruit" | "meat" | "bean" | "dairy" | "grain";
export const AISLES: { id: Aisle; name: string }[] = [
  { id: "veg", name: "채소·버섯" }, { id: "fruit", name: "과일" }, { id: "meat", name: "고기·생선" },
  { id: "bean", name: "달걀·두부·콩" }, { id: "dairy", name: "우유·유제품" }, { id: "grain", name: "곡류·면·견과" },
];
/** [매대, 한 사람 한 끼 g, 단위, 단위 하나의 g]. 직접 적은 어림값이다. 식약처 자료가 연결되면 바꾼다. */
export const GOODS: Record<string, [Aisle, number, string?, number?]> = {
  오이: ["veg", 60, "개", 200], 대파: ["veg", 15, "대", 80], 애호박: ["veg", 70, "개", 280], 당근: ["veg", 40, "개", 200], 방울토마토: ["veg", 100],
  토마토: ["veg", 100, "개", 200], 단호박: ["veg", 150, "개", 600], 깻잎: ["veg", 20, "묶음", 20], 양상추: ["veg", 60, "통", 400], 가지: ["veg", 100, "개", 150],
  콩나물: ["veg", 80, "봉", 300], 시금치: ["veg", 80, "단", 300], 무순: ["veg", 10, "팩", 40], 양파: ["veg", 60, "개", 200], 파프리카: ["veg", 60, "개", 150],
  브로콜리: ["veg", 70, "송이", 300], 마늘: ["veg", 5, "쪽", 5], 상추: ["veg", 40, "봉", 150], 배추: ["veg", 120], 숙주: ["veg", 100, "봉", 300],
  표고버섯: ["veg", 40, "개", 20], 느타리버섯: ["veg", 70, "팩", 200], 팽이버섯: ["veg", 50, "봉", 150], 양배추: ["veg", 80], 무: ["veg", 120, "개", 1000], 청경채: ["veg", 100, "포기", 50],
  고구마: ["veg", 150, "개", 200], 감자: ["veg", 80, "개", 150], 미역: ["veg", 5], 김: ["veg", 2, "장", 2], 김치: ["veg", 80], 깍두기: ["veg", 50],
  바나나: ["fruit", 100, "개", 100], 사과: ["fruit", 120, "개", 240], 블루베리: ["fruit", 60], 귤: ["fruit", 160, "개", 80], 배: ["fruit", 130, "개", 500], 키위: ["fruit", 100, "개", 90], 딸기: ["fruit", 130],
  닭가슴살: ["meat", 110, "쪽", 110], 닭고기: ["meat", 200], 소고기: ["meat", 80], 돼지고기: ["meat", 110], 연어: ["meat", 110], 고등어: ["meat", 100, "토막", 100], 대구: ["meat", 120], 오징어: ["meat", 110, "마리", 220],
  달걀: ["bean", 60, "개", 60], 두부: ["bean", 100, "모", 300], 연두부: ["bean", 150, "팩", 250], 검은콩: ["bean", 20], 병아리콩: ["bean", 40], 두유: ["bean", 190, "팩", 190], 메밀묵: ["bean", 150, "모", 400],
  그릭요거트: ["dairy", 120], 플레인요거트: ["dairy", 100, "개", 100], 우유: ["dairy", 200, "갑", 200], 치즈: ["dairy", 20, "장", 20],
  쌀: ["grain", 80], 현미: ["grain", 80], 잡곡: ["grain", 80], 보리: ["grain", 70], 오트밀: ["grain", 40], 통밀식빵: ["grain", 80, "장", 40], 토르티야: ["grain", 50, "장", 50],
  메밀면: ["grain", 100], 파스타면: ["grain", 90], 아몬드: ["grain", 15], 호두: ["grain", 15],
};

/** 어느 날 어느 끼니의 어떤 메뉴에 쓰는지. people이 바뀌면 필요한 양이 달라지므로 함께 적는다. */
export type Use = { key: string; date: string; slot: Slot; menu: string };
export type Item = { name: string; aisle: Aisle; uses: Use[]; check: string[] };
/** skip은 사지 않기로 하고 목록에서 뺀 것 */
export type Mark = { how: "bought" | "have" | "skip"; uses: string[] };
export type ShopState = { marks: Record<string, Mark>; extra: { name: string; done: boolean }[] };
export const EMPTY_SHOP: ShopState = { marks: {}, extra: [] };

/** 남은 끼니(from부터, 먹은 끼니 제외)의 재료를 하나로 모은다. */
export function shoppingList(days: DayPlan[], p: Profile, from: string, eaten: Set<string>): { items: Item[]; seasonings: string[]; meals: number } {
  const map = new Map<string, Item>(), seasonings = new Set<string>(); let meals = 0;
  for (const d of days) for (const m of d.meals) {
    if (!m.menu || d.date < from || eaten.has(`${d.date}:${m.slot}`)) continue;
    meals++;
    for (const s of m.menu.seasonings) seasonings.add(s);
    for (const name of m.menu.ingredients) {
      if (!map.has(name)) map.set(name, { name, aisle: GOODS[name]?.[0] ?? "veg", uses: [], check: p.allergens.filter((a) => INGREDIENTS[name]?.may?.includes(a)).map(allergenName) });
      map.get(name)!.uses.push({ key: `${d.date}:${m.slot}:${m.menu.id}:${p.people}`, date: d.date, slot: m.slot, menu: m.menu.id });
    }
  }
  return { items: [...map.values()], seasonings: [...seasonings].filter((s) => !map.has(s)), meals };
}
/** 아직 준비하지 않은 쓰임. 식단이나 사람 수를 바꾸면 새로 생긴 만큼만 다시 나타난다. */
export const missing = (item: Item, mark?: Mark) => (mark ? item.uses.filter((u) => !mark.uses.includes(u.key)) : item.uses);

const round = (g: number) => (g < 50 ? Math.ceil(g / 5) * 5 : Math.ceil(g / 50) * 50);
/** 살 양: "2개 반쯤", "약 250g" */
export function amount(name: string, servings: number): string {
  const [, g = 0, unit, per] = GOODS[name] ?? []; const total = g * servings;
  if (!total) return "";
  if (!unit || !per) return `약 ${round(total)}g`;
  const n = Math.ceil((total / per) * 2 - 0.1) / 2, whole = Math.floor(n);
  const count = unit === "장" || unit === "쪽" || unit === "갑" || unit === "팩" || unit === "봉" || unit === "묶음" ? `${Math.ceil(n)}${unit}` : n < 1 ? `반 ${unit}` : `${whole}${unit}${n > whole ? " 반" : ""}`;
  return `${count}쯤`;
}
export function parseShop(raw: string | null): ShopState {
  try {
    const v = JSON.parse(raw ?? "null"), marks: ShopState["marks"] = {};
    for (const [k, m] of Object.entries((v?.marks ?? {}) as Record<string, Mark>)) if (["bought", "have", "skip"].includes(m?.how) && Array.isArray(m.uses)) marks[k] = m;
    const extra = Array.isArray(v?.extra) ? v.extra.filter((x: unknown) => typeof (x as { name?: unknown })?.name === "string").map((x: { name: string; done?: boolean }) => ({ name: x.name.slice(0, 20), done: x.done === true })) : [];
    return { marks, extra };
  } catch { return EMPTY_SHOP; }
}
/** 가족에게 보낼 글. 건강 정보와 알레르기는 넣지 않는다. */
export function shareText(title: string, items: { item: Item; left: Use[] }[], extra: string[], people: number): string {
  const lines = AISLES.flatMap((a) => {
    const rows = items.filter((x) => x.item.aisle === a.id);
    return rows.length ? [`[${a.name}]`, ...rows.map((x) => `- ${x.item.name} ${amount(x.item.name, x.left.length * people)}`)] : [];
  });
  return [title, ...lines, ...(extra.length ? ["[따로 적은 것]", ...extra.map((x) => `- ${x}`)] : [])].join("\n");
}
