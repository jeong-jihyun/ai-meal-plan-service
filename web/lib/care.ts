import type { Menu } from "./menus.ts";

export type CareId = "sugar" | "pressure" | "lipid" | "kidney" | "pregnancy";
type Trait = "whole" | "veg" | "fish" | "bean" | "fruit" | "dairy" | "refined" | "soup" | "salty" | "fatty" | "fried" | "yolk" | "squid" | "raw" | "potassium" | "heavyProtein";
type Rule = { trait: Trait; point: number; good?: string; tip?: string };
export type Care = {
  id: CareId; name: string; short: string; who: string;
  /** 지침에서 뽑은 요점(원문을 옮기지 않고 쉬운 말로 풀어 씀) */
  points: string[]; caution: string[]; rules: Rule[];
  sources: { name: string; url: string }[];
};

const KDCA = { name: "질병관리청 국가건강정보포털, 식이영양 (2026-05-12 갱신)", url: "https://health.kdca.go.kr/healthinfo/biz/health/gnrlzHealthInfo/gnrlzHealthInfo/gnrlzHealthInfoView.do?cntnts_sn=6693" };

export const CARES: Care[] = [
  {
    id: "sugar", name: "혈당 관리", short: "혈당", who: "당뇨병이 있거나 혈당이 높다고 들었어요",
    points: ["정해진 시간에 거르지 않고 먹어요.", "설탕과 꿀처럼 단것을 줄이고, 채소와 통곡물로 식이섬유를 챙겨요.", "버터와 가공육의 기름, 짠 양념도 함께 줄여요."],
    caution: ["약이나 인슐린을 쓰고 있다면 끼니를 거르거나 양을 갑자기 줄이지 마세요.", "식은땀이 나거나 손이 떨리면 저혈당일 수 있어요. 혈당을 재고, 병원에서 배운 대로 바로 대처하세요."],
    rules: [
      { trait: "whole", point: 2, good: "통곡물" }, { trait: "veg", point: 1, good: "채소" }, { trait: "bean", point: 1, good: "콩·두부" }, { trait: "fish", point: 1, good: "생선" },
      { trait: "refined", point: -2, tip: "흰밥이나 면은 잡곡밥으로 바꾸거나 채소부터 드세요" }, { trait: "fatty", point: -1, tip: "기름기 적은 부위로, 소스는 조금만 쓰세요" },
    ],
    sources: [KDCA],
  },
  {
    id: "pressure", name: "혈압 관리", short: "혈압", who: "고혈압이 있거나 싱겁게 먹어야 해요",
    points: ["소금은 하루 6g을 넘기지 않게 해요.", "국과 찌개, 김치, 젓갈, 가공식품을 줄여요.", "채소와 과일, 콩과 두부, 유제품을 충분히 먹어요."],
    caution: ["콩팥이 좋지 않다면 채소와 과일의 칼륨도 조절해야 할 수 있어요. 병원에 먼저 확인하세요.", "술은 혈압을 올리고 혈압약 효과를 떨어뜨릴 수 있어요."],
    rules: [
      { trait: "veg", point: 1, good: "채소" }, { trait: "bean", point: 1, good: "콩·두부" }, { trait: "fruit", point: 1, good: "과일" }, { trait: "dairy", point: 1, good: "유제품" },
      { trait: "soup", point: -3, tip: "국물은 남기고 건더기 위주로 드세요" }, { trait: "salty", point: -3, tip: "김치와 장은 양을 절반으로 줄여 보세요" }, { trait: "fried", point: -1, tip: "부치는 대신 찌거나 삶아 보세요" },
    ],
    sources: [KDCA],
  },
  {
    id: "lipid", name: "콜레스테롤 관리", short: "콜레스테롤", who: "콜레스테롤이나 중성지방이 높다고 들었어요",
    points: ["고기 기름과 버터, 마가린을 줄이고 식물성 기름을 적당히 써요.", "채소를 넉넉히, 현미와 통밀 같은 통곡물을 알맞게 먹어요.", "단 음식과 과자, 술을 줄여요."],
    caution: ["좋은 기름도 많이 먹으면 도움이 되지 않아요.", "밥을 지나치게 줄이는 식사는 권하지 않아요."],
    rules: [
      { trait: "veg", point: 1, good: "채소" }, { trait: "whole", point: 1, good: "통곡물" }, { trait: "bean", point: 1, good: "콩·두부" }, { trait: "fish", point: 1, good: "생선" },
      { trait: "fatty", point: -3, tip: "기름을 떼고, 치즈와 마요네즈는 빼도 좋아요" }, { trait: "yolk", point: -2, tip: "달걀은 노른자를 줄여 보세요" }, { trait: "squid", point: -2, tip: "오징어 대신 흰살생선으로 바꿔 보세요" }, { trait: "fried", point: -2, tip: "부치는 대신 찌거나 삶아 보세요" },
    ],
    sources: [KDCA],
  },
  {
    id: "kidney", name: "콩팥 관리", short: "콩팥", who: "콩팥병이 있거나 투석을 받고 있어요",
    points: ["병원에서 정해 준 단백질과 칼륨 양을 가장 먼저 지켜요.", "싱겁게 먹고, 칼륨이 많은 과일과 채소는 지나치게 먹지 않아요.", "단백질은 권장량을 넘기지 않아요."],
    caution: ["끼니맵은 아직 칼륨과 인, 단백질 양을 계산하지 못해요. 먹는 양은 병원 기준을 따라 주세요.", "상태에 따라 먹어도 되는 음식이 크게 달라요. 처음에는 식단을 병원 영양사에게 보여 주세요."],
    rules: [
      { trait: "soup", point: -3, tip: "국물은 남기고 건더기 위주로 드세요" }, { trait: "salty", point: -3, tip: "김치와 장은 양을 절반으로 줄여 보세요" },
      { trait: "potassium", point: -3, tip: "칼륨이 많은 재료가 있어요. 먹어도 되는지 병원에 확인하세요" }, { trait: "heavyProtein", point: -2, tip: "고기와 생선 양은 병원에서 정한 만큼만 드세요" },
    ],
    sources: [{ name: "질병관리청, 만성콩팥병 예방과 관리 정보", url: "https://www.kdca.go.kr/bbs/kdca/49/307452/download.do" }],
  },
  {
    id: "pregnancy", name: "임신·수유", short: "임신·수유", who: "임신 중이거나 아기에게 젖을 먹이고 있어요",
    points: ["고기와 해산물은 속까지 익혀 먹어요.", "고등어 같은 일반 생선과 참치 통조림은 일주일에 400g까지 먹어요.", "참다랑어와 황새치 같은 큰 생선은 일주일에 한 번, 100g까지만 먹어요."],
    caution: ["임신성 당뇨나 고혈압이 있다면 병원에서 받은 식사 계획을 먼저 따라 주세요.", "술은 마시지 않아요."],
    rules: [{ trait: "veg", point: 1, good: "채소" }, { trait: "dairy", point: 1, good: "유제품" }, { trait: "bean", point: 1, good: "콩·두부" }, { trait: "fruit", point: 1, good: "과일" }],
    sources: [{ name: "식품의약품안전처, 임산부 생선 안전 섭취 권고", url: "https://impfood.mfds.go.kr/CFBBB02F02/getCntntsDetail?cntntsSn=282419" }],
  },
];
export const careById = (id: string) => CARES.find((c) => c.id === id);

const any = (m: Menu, list: string[]) => [...m.ingredients, ...m.seasonings].some((i) => list.includes(i));
const WHOLE = ["현미", "잡곡", "보리", "통밀식빵", "오트밀", "메밀면", "메밀묵"];
export function traits(m: Menu): Set<Trait> {
  const t = new Set<Trait>();
  const add = (k: Trait, on: boolean) => { if (on) t.add(k); };
  add("whole", any(m, WHOLE));
  add("refined", any(m, ["쌀", "파스타면", "토르티야"]) && !any(m, [...WHOLE, "검은콩"]));
  add("veg", m.groups.includes("veg")); add("fruit", m.groups.includes("fruit")); add("dairy", m.groups.includes("dairy"));
  add("fish", any(m, ["고등어", "연어", "대구"])); add("bean", any(m, ["두부", "연두부", "콩나물", "두유", "검은콩", "병아리콩"]));
  add("salty", any(m, ["김치", "깍두기", "된장", "고추장"])); add("fatty", any(m, ["돼지고기", "치즈", "버터", "마요네즈"]));
  add("yolk", any(m, ["달걀"])); add("squid", any(m, ["오징어"]));
  add("potassium", any(m, ["바나나", "토마토", "방울토마토", "고구마", "감자", "단호박", "시금치", "키위", "검은콩", "병아리콩", "현미", "잡곡", "보리", "오트밀", "호두", "아몬드"]));
  add("heavyProtein", m.protein >= 28);
  for (const k of m.marks) t.add(k);
  return t;
}

/** 메뉴를 고른 까닭 2개까지. 바라는 식사가 먼저다. */
export const reasons = (f: Fit, wish: string[]) => [...wish, ...f.good.filter((g) => !wish.some((w) => w.includes(g)))].slice(0, 2).join(", ");

export type Fit = { score: number; good: string[]; tips: string[] };
/** 고른 관리 목적에 메뉴가 얼마나 맞는지. 콩팥 관리는 칼륨이 많은 재료의 장점을 점수로 치지 않는다. */
export function fit(m: Menu, cares: CareId[]): Fit {
  const t = traits(m), good = new Set<string>(), tips = new Set<string>();
  let score = 0;
  for (const id of cares) for (const r of careById(id)!.rules) {
    if (!t.has(r.trait)) continue;
    if (r.point > 0 && cares.includes("kidney") && t.has("potassium")) continue;
    score += r.point;
    if (r.good) good.add(r.good);
    if (r.tip) tips.add(r.tip);
  }
  if (!cares.length) for (const [k, n] of [["veg", "채소"], ["whole", "통곡물"], ["fish", "생선"], ["bean", "콩·두부"], ["fruit", "과일"], ["dairy", "유제품"]] as const) if (t.has(k)) good.add(n);
  return { score, good: [...good], tips: [...tips] };
}
