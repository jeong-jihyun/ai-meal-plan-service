// 알레르기 유발물질: 식품 등의 표시·광고에 관한 법률 시행규칙 [별표 2].
// 현행 22종(조개류에 굴·전복·홍합 포함) + 2026-11-26 공포된 4종(참깨·들깨·아몬드·캐슈너트, 2028-01-01 시행) = 26종.
export const ALLERGENS = [
  { id: "egg", name: "달걀" }, { id: "milk", name: "우유" }, { id: "wheat", name: "밀" },
  { id: "soy", name: "대두(콩)" }, { id: "buckwheat", name: "메밀" }, { id: "peanut", name: "땅콩" },
  { id: "walnut", name: "호두" }, { id: "pinenut", name: "잣" }, { id: "almond", name: "아몬드", late: true },
  { id: "cashew", name: "캐슈너트", late: true }, { id: "sesame", name: "참깨", late: true }, { id: "perilla", name: "들깨", late: true },
  { id: "shrimp", name: "새우" }, { id: "crab", name: "게" }, { id: "squid", name: "오징어" },
  { id: "shellfish", name: "조개류(굴·전복·홍합)" }, { id: "mackerel", name: "고등어" },
  { id: "pork", name: "돼지고기" }, { id: "beef", name: "소고기" }, { id: "chicken", name: "닭고기" },
  { id: "peach", name: "복숭아" }, { id: "tomato", name: "토마토" }, { id: "sulfite", name: "아황산류" },
] as const satisfies readonly { id: string; name: string; late?: boolean }[];
export type AllergenId = (typeof ALLERGENS)[number]["id"];
export const allergenName = (id: AllergenId): string => ALLERGENS.find((a) => a.id === id)!.name;

/** 직접 적은 말이 26종 가운데 하나면 그 항목으로 바꿔 준다. */
const ALIAS: Record<string, AllergenId> = {
  계란: "egg", 달걀: "egg", 난류: "egg", 우유: "milk", 유제품: "milk", 밀: "wheat", 밀가루: "wheat", 글루텐: "wheat",
  대두: "soy", 콩: "soy", 메밀: "buckwheat", 땅콩: "peanut", 호두: "walnut", 잣: "pinenut", 아몬드: "almond",
  캐슈너트: "cashew", 캐슈넛: "cashew", 참깨: "sesame", 깨: "sesame", 들깨: "perilla", 새우: "shrimp", 게: "crab", 꽃게: "crab",
  오징어: "squid", 조개: "shellfish", 조개류: "shellfish", 굴: "shellfish", 전복: "shellfish", 홍합: "shellfish",
  고등어: "mackerel", 돼지고기: "pork", 소고기: "beef", 쇠고기: "beef", 닭: "chicken", 닭고기: "chicken",
  복숭아: "peach", 토마토: "tomato", 아황산: "sulfite", 아황산류: "sulfite",
};
/** 음식 이름만 보고 떠올릴 수 있는 성분. 없는 말은 알 수 없다는 뜻이지 안전하다는 뜻이 아니다. */
const DISH_HINT: Partial<Record<AllergenId, string[]>> = {
  egg: ["오므라이스", "카스텔라", "마요"], milk: ["치즈", "요거트", "피자", "라떼", "버터", "크림"], soy: ["두부", "된장", "청국장", "두유", "유부", "간장", "쌈장", "마파"],
  wheat: ["빵", "국수", "라면", "우동", "짬뽕", "자장", "짜장", "만두", "파스타", "스파게티", "피자", "버거", "튀김", "전골", "떡볶이", "샌드위치", "고로케", "토스트", "김말이", "어묵", "도넛", "꽈배기", "부침", "탕수육", "깐풍", "치킨"],
  buckwheat: ["막국수", "냉면"], shrimp: ["해물"], squid: ["해물"], crab: ["게살"], shellfish: ["해물", "바지락"],
  pork: ["삼겹살", "족발", "순대", "탕수육", "제육", "돈가스", "돈까스", "보쌈", "수육", "햄", "만두", "감자탕", "뼈다귀", "페퍼로니"], beef: ["불고기", "갈비", "곰탕", "육회", "설렁탕", "소머리", "육개장", "선지", "도가니", "버거"],
  chicken: ["치킨", "삼계탕"],
};
/** 음식 이름에서 짐작되는 알레르기 성분 */
export function namedAllergens(name: string): AllergenId[] {
  const n = name.replaceAll(" ", "");
  return ALLERGENS.map((a) => a.id).filter((id) => DISH_HINT[id]?.some((w) => n.includes(w)) || Object.entries(ALIAS).some(([w, a]) => a === id && n.includes(w)));
}
export const toAllergen = (word: string): AllergenId | undefined => ALIAS[word.replaceAll(" ", "")];

/**
 * 재료별 성분.
 * has = 들어 있음, may = 제품·만드는 법에 따라 들어 있을 수 있음, mixed = 여러 원료를 섞은 가공식품.
 * 여기에 없는 재료는 "모르는 재료"로 보고 확인 필요로 처리한다. 안전하다고 판단하지 않는다.
 */
type Info = { has?: AllergenId[]; may?: AllergenId[]; mixed?: boolean };
const plain: Info = {};
export const INGREDIENTS: Record<string, Info> = {
  ...Object.fromEntries(("바나나,쌀,오이,대파,사과,애호박,당근,고구마,시금치,연어,양파,무순,현미,파프리카,브로콜리,마늘,양상추,잡곡," +
    "숙주,배추,느타리버섯,팽이버섯,양배추,상추,귤,블루베리,배,소금,올리브유,고춧가루," +
    "단호박,깻잎,보리,가지,표고버섯,대구,무,청경채,감자,키위,딸기,병아리콩").split(",").map((x) => [x, plain])),
  달걀: { has: ["egg"] }, 우유: { has: ["milk"] }, 버터: { has: ["milk"] }, 치즈: { has: ["milk"], mixed: true },
  그릭요거트: { has: ["milk"], mixed: true }, 플레인요거트: { has: ["milk"], mixed: true },
  두부: { has: ["soy"] }, 콩나물: { has: ["soy"] }, 두유: { has: ["soy"], mixed: true },
  연두부: { has: ["soy"] }, 검은콩: { has: ["soy"] }, 메밀묵: { has: ["buckwheat"], may: ["wheat"], mixed: true },
  오트밀: { may: ["wheat"] }, 아몬드: { has: ["almond"], may: ["peanut", "walnut", "cashew", "pinenut"] },
  호두: { has: ["walnut"], may: ["peanut", "almond", "cashew", "pinenut"] },
  통밀식빵: { has: ["wheat"], may: ["milk", "egg", "soy", "sesame", "peanut", "walnut"], mixed: true },
  토르티야: { has: ["wheat"], may: ["soy", "milk"], mixed: true }, 파스타면: { has: ["wheat"], may: ["egg"], mixed: true },
  메밀면: { has: ["buckwheat"], may: ["wheat"], mixed: true },
  토마토: { has: ["tomato"] }, 방울토마토: { has: ["tomato"] },
  고등어: { has: ["mackerel"] }, 오징어: { has: ["squid"] }, 돼지고기: { has: ["pork"] }, 소고기: { has: ["beef"] },
  닭가슴살: { has: ["chicken"], may: ["soy", "wheat"] }, 닭고기: { has: ["chicken"] },
  김: { may: ["shrimp", "crab", "sesame", "perilla"], mixed: true }, 미역: { may: ["shrimp", "crab", "shellfish"] },
  김치: { may: ["shrimp", "crab", "squid", "shellfish", "wheat", "soy", "sesame"], mixed: true },
  깍두기: { may: ["shrimp", "crab", "squid", "shellfish", "wheat", "soy", "sesame"], mixed: true },
  간장: { has: ["soy", "wheat"], mixed: true }, 국간장: { has: ["soy"], may: ["wheat"], mixed: true },
  된장: { has: ["soy"], may: ["wheat"], mixed: true }, 고추장: { has: ["soy"], may: ["wheat", "sesame"], mixed: true },
  참기름: { has: ["sesame"], may: ["perilla"] }, 들기름: { has: ["perilla"], may: ["sesame"] },
  식초: { may: ["wheat", "sulfite"], mixed: true }, 고추냉이: { may: ["soy", "wheat", "milk"], mixed: true },
  마요네즈: { has: ["egg", "soy"], may: ["milk", "wheat"], mixed: true },
  머스터드: { may: ["egg", "soy", "wheat", "milk", "sulfite"], mixed: true },
  멸치육수: { may: ["shrimp", "crab", "shellfish", "soy", "wheat"], mixed: true },
  다시마육수: { may: ["shrimp", "crab", "shellfish", "soy", "wheat"], mixed: true },
};
