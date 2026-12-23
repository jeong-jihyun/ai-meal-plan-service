import type { CareId } from "./care.ts";
import { traits } from "./care.ts";
import { INGREDIENTS } from "./allergens.ts";
import type { Menu, Slot } from "./menus.ts";

// 바라는 식사: 관리 목적과 알레르기를 지킨 메뉴 안에서만 순서를 바꾼다. 메뉴를 새로 들이거나 되살리지 않는다.
export type WishId = "veg" | "whole" | "mildSalt" | "protein" | "fish" | "meat" | "bean" | "egg" | "noodle" | "bread" | "bowl" | "spicy" | "notSpicy" | "quickMorning" | "lunchbox" | "quickDinner";
export type WishKind = "dir" | "taste" | "life";
type Wish = {
  id: WishId; kind: WishKind; name: string; hint?: string; reason: string; slot?: Slot;
  yes: (m: Menu) => boolean; no?: (m: Menu) => boolean;
  /** 이 관리 목적에서는 묻지도 쓰지도 않는다 */
  not?: CareId[];
};
const any = (m: Menu, list: string[]) => [...m.ingredients, ...m.seasonings].some((i) => list.includes(i));
const VEG = ["오이", "애호박", "당근", "방울토마토", "토마토", "단호박", "깻잎", "양상추", "가지", "콩나물", "시금치", "무순", "양파", "파프리카", "브로콜리", "상추", "배추", "숙주", "표고버섯", "느타리버섯", "팽이버섯", "양배추", "무", "청경채"];
const NOODLE = ["메밀면", "파스타면"], HOT = ["고추장", "고춧가루", "김치", "깍두기"];

export const WISHES: Wish[] = [
  { id: "veg", kind: "dir", name: "채소 넉넉히", reason: "채소 넉넉", yes: (m) => m.ingredients.filter((i) => VEG.includes(i)).length >= 2 },
  { id: "whole", kind: "dir", name: "통곡물로", reason: "통곡물", yes: (m) => traits(m).has("whole"), no: (m) => traits(m).has("refined"), not: ["kidney"] },
  { id: "mildSalt", kind: "dir", name: "싱겁게", reason: "싱겁게", yes: (m) => !any(m, ["김치", "깍두기", "된장", "고추장", "간장", "국간장", "소금"]), no: (m) => traits(m).has("salty") || traits(m).has("soup") },
  { id: "protein", kind: "dir", name: "단백질 든든하게", reason: "단백질 든든", yes: (m) => m.protein >= (m.slot === "snack" ? 7 : m.slot === "breakfast" ? 17 : 28), not: ["kidney"] },
  { id: "fish", kind: "taste", name: "생선", reason: "좋아하는 생선", yes: (m) => traits(m).has("fish") },
  { id: "meat", kind: "taste", name: "고기", reason: "좋아하는 고기", yes: (m) => any(m, ["소고기", "돼지고기", "닭고기", "닭가슴살"]) },
  { id: "bean", kind: "taste", name: "두부·콩", reason: "좋아하는 두부·콩", yes: (m) => any(m, ["두부", "연두부", "두유", "검은콩", "병아리콩"]) },
  { id: "egg", kind: "taste", name: "달걀", reason: "좋아하는 달걀", yes: (m) => any(m, ["달걀"]) },
  { id: "noodle", kind: "taste", name: "면", reason: "좋아하는 면", yes: (m) => any(m, NOODLE) },
  { id: "bread", kind: "taste", name: "빵·샌드위치", reason: "좋아하는 빵", yes: (m) => any(m, ["통밀식빵", "토르티야"]) },
  { id: "bowl", kind: "taste", name: "한 그릇 밥", reason: "한 그릇 밥", yes: (m) => /덮밥|비빔밥|볶음밥/.test(m.name) },
  { id: "spicy", kind: "taste", name: "매콤하게", reason: "매콤한 맛", yes: (m) => any(m, HOT) },
  { id: "notSpicy", kind: "taste", name: "맵지 않게", reason: "맵지 않음", yes: () => false, no: (m) => any(m, HOT) },
  { id: "quickMorning", kind: "life", name: "아침이 바빠요", hint: "아침은 12분 안에 되는 메뉴", reason: "바쁜 아침용", slot: "breakfast", yes: (m) => m.minutes <= 12, no: (m) => m.minutes > 12 },
  { id: "lunchbox", kind: "life", name: "점심은 도시락이에요", hint: "국물, 면, 날생선이 없는 메뉴", reason: "도시락용", slot: "lunch", yes: (m) => !m.marks.length && !any(m, NOODLE), no: (m) => m.marks.includes("soup") || m.marks.includes("raw") || any(m, NOODLE) },
  { id: "quickDinner", kind: "life", name: "퇴근이 늦어요", hint: "저녁은 20분 안에 되는 메뉴", reason: "바쁜 저녁용", slot: "dinner", yes: (m) => m.minutes <= 20, no: (m) => m.minutes > 20 },
];
export const wishById = (id: string) => WISHES.find((w) => w.id === id);
export const wishesFor = (cares: CareId[], kind?: WishKind) => WISHES.filter((w) => (!kind || w.kind === kind) && !w.not?.some((c) => cares.includes(c)));
/** 매콤하게와 맵지 않게는 함께 고를 수 없다. 나중에 고른 쪽을 남긴다. */
export function addWishes(now: WishId[], more: WishId[]): WishId[] {
  let list = [...now];
  for (const id of more) {
    const foe = id === "spicy" ? "notSpicy" : id === "notSpicy" ? "spicy" : null;
    list = [...list.filter((x) => x !== foe && x !== id), id];
  }
  return WISHES.map((w) => w.id).filter((id) => list.includes(id));
}

/** 바라는 식사에 얼마나 맞는지와 그 이유 */
export function wishFit(m: Menu, wish: WishId[], cares: CareId[]): { score: number; why: string[] } {
  let score = 0; const why: string[] = [];
  for (const w of wishesFor(cares)) {
    if (!wish.includes(w.id) || (w.slot && w.slot !== m.slot)) continue;
    if (w.yes(m)) { score += 2; why.push(w.reason); }
    if (w.no?.(m)) score -= 3;
  }
  return { score, why };
}

export type Understood = { wish: WishId[]; dislikes: string[]; notes: ("allergy" | "care" | "weight")[]; unknown: string[] };
const NEG = /못\s?먹|싫|안\s?먹|안\s?좋아|별로|말고|꺼려|피하|피해|없이|없는|빼|않|안\s?맵|안\s?매|제외/;
const FOODS: { re: RegExp; wish?: WishId; out: string[] }[] = [
  { re: /생선|물고기/, wish: "fish", out: ["고등어", "연어", "대구"] },
  { re: /고기|육류/, wish: "meat", out: ["소고기", "돼지고기", "닭고기", "닭가슴살"] },
  { re: /두부|콩(?!나물|팥)/, wish: "bean", out: ["두부"] },
  { re: /달걀|계란/, wish: "egg", out: ["달걀"] },
  { re: /국수|파스타|면\s?요리|면류|(^|\s)면(을|이|은|도)?(\s|$)/, wish: "noodle", out: NOODLE },
  { re: /빵|샌드위치|토스트/, wish: "bread", out: ["통밀식빵", "토르티야"] },
  { re: /덮밥|비빔밥|볶음밥|한\s?그릇/, wish: "bowl", out: [] },
];
/** 한 줄 말을 정해진 고르기로 바꾼다. 모르는 말은 짐작하지 않고 unknown에 남긴다. 알레르기·질환은 여기서 처리하지 않고 해당 질문으로 보낸다. */
export function understand(text: string): Understood {
  const r: Understood = { wish: [], dislikes: [], notes: [], unknown: [] };
  const note = (n: Understood["notes"][number]) => { if (!r.notes.includes(n)) r.notes.push(n); };
  const parts = text.replace(/(하고|먹고|좋고|싫고|바쁘고|늦고|지만|는데|은데|니까|아서|어서|해서|라서)(?=\s)/g, "$1\n").split(/[\n,.!?;]+/).map((s) => s.trim()).filter(Boolean);
  for (const s of parts) {
    if (/알레르기|알러지/.test(s)) { note("allergy"); continue; }
    if (/당뇨|혈당|혈압|콜레스테롤|콩팥|신장병|투석|임신|수유|질환|환자/.test(s)) { note("care"); continue; }
    if (/살\s?(을\s?)?(빼|뺄|빠|찌)|다이어트|체중|감량|칼로리/.test(s)) { note("weight"); continue; }
    const neg = NEG.test(s), wish: WishId[] = [], out: string[] = [];
    if (/매운|매콤|맵|얼큰/.test(s)) wish.push(neg ? "notSpicy" : "spicy");
    if (/싱겁|저염|덜\s?짜|(짠|짜).*(싫|못|않|안|빼|말고|별로)|안\s?짜/.test(s)) wish.push("mildSalt");
    for (const f of FOODS) if (f.re.test(s)) { if (neg) out.push(...f.out); else if (f.wish) wish.push(f.wish); }
    if (!neg) {
      if (/채소|야채|나물|샐러드/.test(s)) wish.push("veg");
      if (/통곡물|현미|잡곡|보리밥|귀리/.test(s)) wish.push("whole");
      if (/단백질/.test(s)) wish.push("protein");
    } else for (const i of Object.keys(INGREDIENTS)) if (s.includes(i) && !out.some((x) => x.includes(i))) out.push(i);
    const busy = /바쁘|바빠|시간이?\s?없|빨리|급하|간단|늦/.test(s);
    if (/아침|출근/.test(s) && busy) wish.push("quickMorning");
    if (/도시락/.test(s)) wish.push("lunchbox");
    if (/야근|퇴근.*늦|저녁.*(바쁘|바빠|시간이?\s?없|빨리|간단|늦)/.test(s)) wish.push("quickDinner");
    if (!wish.length && !out.length) r.unknown.push(s);
    r.wish = addWishes(r.wish, wish); r.dislikes = [...new Set([...r.dislikes, ...out])];
  }
  return r;
}
