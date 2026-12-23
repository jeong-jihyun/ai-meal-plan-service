// 1단계용 예시 메뉴. 열량·단백질은 화면 확인용 추정치이며, 3단계에서 식약처 레시피 DB로 바꾼다.
export type Slot = "breakfast" | "lunch" | "dinner" | "snack";
export type Group = "grain" | "protein" | "veg" | "fruit" | "dairy";

export const SLOTS: { id: Slot; name: string }[] = [
  { id: "breakfast", name: "아침" },
  { id: "lunch", name: "점심" },
  { id: "dinner", name: "저녁" },
  { id: "snack", name: "간식" },
];
export const GROUPS: { id: Group; name: string }[] = [
  { id: "grain", name: "곡류" },
  { id: "protein", name: "고기·생선·달걀·콩" },
  { id: "veg", name: "채소" },
  { id: "fruit", name: "과일" },
  { id: "dairy", name: "우유·유제품" },
];

export type Menu = {
  id: string; slot: Slot; name: string; minutes: number;
  kcal: number; protein: number; groups: Group[];
  ingredients: string[]; seasonings: string[];
};

const m = (
  id: string, slot: Slot, name: string, minutes: number, kcal: number, protein: number,
  groups: Group[], ingredients: string, seasonings = "",
): Menu => ({
  id, slot, name, minutes, kcal, protein, groups,
  ingredients: ingredients.split(","), seasonings: seasonings ? seasonings.split(",") : [],
});

export const MENUS: Menu[] = [
  m("b1", "breakfast", "그릭요거트·바나나·오트밀", 5, 400, 22, ["grain", "fruit", "dairy"], "그릭요거트,바나나,오트밀,아몬드"),
  m("b2", "breakfast", "달걀말이·쌀밥·오이무침", 20, 430, 18, ["grain", "protein", "veg"], "달걀,쌀,오이,대파", "소금,참기름,식초"),
  m("b3", "breakfast", "통밀 토스트·삶은 달걀·사과", 12, 410, 19, ["grain", "protein", "fruit"], "통밀식빵,달걀,사과", "버터"),
  m("b4", "breakfast", "두부 채소죽", 20, 360, 16, ["grain", "protein", "veg"], "쌀,두부,애호박,당근", "국간장,참기름"),
  m("b5", "breakfast", "고구마·우유·방울토마토", 10, 380, 12, ["grain", "veg", "dairy"], "고구마,우유,방울토마토"),

  m("l1", "lunch", "비빔밥(고추장 적게)", 20, 610, 21, ["grain", "protein", "veg"], "쌀,소고기,콩나물,시금치,당근,달걀", "고추장,참기름,간장"),
  m("l2", "lunch", "연어 덮밥", 15, 590, 31, ["grain", "protein", "veg"], "쌀,연어,양파,무순", "간장,식초,고추냉이"),
  m("l3", "lunch", "현미밥·닭가슴살 채소볶음", 15, 600, 32, ["grain", "protein", "veg"], "현미,닭가슴살,파프리카,양파,브로콜리,마늘", "간장,올리브유"),
  m("l4", "lunch", "닭가슴살 랩", 12, 580, 33, ["grain", "protein", "veg", "dairy"], "토르티야,닭가슴살,양상추,토마토,치즈", "마요네즈,머스터드"),
  m("l5", "lunch", "들기름 막국수·수육", 25, 620, 29, ["grain", "protein", "veg"], "메밀면,돼지고기,김,오이", "들기름,간장"),
  m("l6", "lunch", "김치볶음밥·달걀프라이", 15, 610, 19, ["grain", "protein", "veg"], "쌀,김치,달걀,대파", "간장,참기름,새우젓(김치)"),
  m("l7", "lunch", "토마토 파스타·샐러드", 20, 600, 20, ["grain", "veg", "dairy"], "파스타면,토마토,양파,양상추,치즈", "올리브유,소금"),

  m("d1", "dinner", "두부조림·나물·잡곡밥", 25, 550, 24, ["grain", "protein", "veg"], "두부,시금치,잡곡,대파", "간장,고춧가루,참기름"),
  m("d2", "dinner", "된장찌개·고등어구이·밥", 30, 580, 33, ["grain", "protein", "veg"], "고등어,두부,애호박,양파,쌀", "된장,멸치육수"),
  m("d3", "dinner", "소고기 미역국·밥·콩나물무침", 30, 540, 26, ["grain", "protein", "veg"], "소고기,미역,콩나물,쌀", "국간장,참기름,마늘"),
  m("d4", "dinner", "돼지고기 채소찜·밥", 20, 560, 28, ["grain", "protein", "veg"], "돼지고기,배추,숙주,쌀", "간장,식초"),
  m("d5", "dinner", "버섯전골·밥", 25, 520, 23, ["grain", "protein", "veg"], "느타리버섯,팽이버섯,두부,배추,소고기,쌀", "간장,다시마육수"),
  m("d6", "dinner", "닭곰탕·깍두기·밥", 30, 560, 34, ["grain", "protein", "veg"], "닭고기,대파,깍두기,쌀", "소금,마늘,새우젓(깍두기)"),
  m("d7", "dinner", "오징어볶음·쌈채소·밥", 20, 550, 27, ["grain", "protein", "veg"], "오징어,양배추,양파,상추,쌀", "고추장,고춧가루,간장"),

  m("s1", "snack", "사과·무가당 두유", 3, 180, 7, ["fruit", "protein"], "사과,두유"),
  m("s2", "snack", "귤·호두", 1, 170, 4, ["fruit"], "귤,호두"),
  m("s3", "snack", "플레인 요거트·블루베리", 3, 160, 8, ["fruit", "dairy"], "플레인요거트,블루베리"),
  m("s4", "snack", "배·치즈", 3, 180, 6, ["fruit", "dairy"], "배,치즈"),
];

/** 줄이 "·"로 시작하지 않게, 가운뎃점 뒤에서만 줄을 바꾼다. */
export const wrapName = (name: string) => name.replaceAll("·", "\u2060·\u200b");
