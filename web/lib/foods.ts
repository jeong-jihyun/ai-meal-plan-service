import type { Entry } from "./log.ts";
import { DISHES, dishesOf } from "./menus.ts";
import type { Menu } from "./menus.ts";

/**
 * 직접 적은 음식의 칼로리. 식약처 "외식 영양성분 자료집" 2012·2015·2017년판에 실린 1인분 실측값(이름|1인분 g|kcal).
 * 표에서 이름이나 숫자를 또렷이 읽지 못한 음식은 넣지 않았다. 새로 넣을 때도 자료집에서 확인한 값만 넣는다.
 */
const DATA = `어묵국|600|251
만둣국|700|434
떡만둣국|700|625
소고기육개장|700|340
콩나물해장국|700|223
소머리국밥|800|632
순대국|800|540
선짓국|800|337
갈비탕|600|237
곰탕|700|580
꼬리곰탕|700|766
내장탕|700|547
알탕|700|426
추어탕|700|341
도가니탕|800|573
삼계탕|1000|918
김치찌개|400|243
된장찌개|400|145
순두부찌개|400|200
청국장찌개|400|272
동태찌개|800|368
쫄면|450|602
비빔국수|550|618
비빔냉면|550|623
막국수|550|600
회냉면|550|630
자장면|650|797
간자장|650|825
우동(일식)|700|422
우동(중식)|1000|648
물냉면|800|552
열무냉면|800|525
콩국수|800|667
해물칼국수|900|628
짬뽕|1000|688
김밥|200|318
김치김밥|250|345
샐러드김밥|250|406
소고기김밥|250|401
참치김밥|250|418
고추장불고기 삼각김밥|100|165
숯불갈비 삼각김밥|100|161
참치마요네즈 삼각김밥|100|172
유부초밥|250|446
광어초밥|300|454
모둠초밥|300|462
알밥|400|619
볶음밥|400|773
새우볶음밥|400|700
김치볶음밥|500|755
오므라이스|450|730
비빔밥|500|707
불고기덮밥|500|669
오징어덮밥|500|680
자장밥|500|742
제육덮밥|500|782
참치덮밥|500|679
카레라이스|500|672
회덮밥|500|683
잡채밥|650|885
잡탕밥|750|777
팥죽|600|498
호박죽|600|443
깨죽|800|515
게살죽|800|565
소고기버섯죽|800|578
전복죽|800|591
가래떡|100|208
꿀떡|100|218
찹쌀떡|100|277
무지개떡|100|229
백설기|100|228
시루떡|100|217
약식|100|244
인절미|100|221
절편|100|193
증편|100|193
물만두|120|157
군만두|250|685
고기만두|250|452
김치만두|250|421
새우튀김|100|301
오징어튀김|100|308
김말이튀김|100|251
채소튀김|100|321
닭꼬치|70|177
양념장어구이|150|433
골뱅이무침|100|109
돼지고기볶음|200|351
떡볶이|200|304
마늘빵|70|297
모닝빵|70|232
페이스트리빵|70|320
버터크림빵|60|230
꽈배기|65|262
찹쌀도넛|70|207
채소고로케|100|301
햄치즈샌드위치|200|437
족발|150|394
순대|300|542
육회|150|230
고추잡채|200|257
깐풍기|200|589
난자완스|200|346
라조기|200|399
마파두부|200|228
탕수육|200|457
양장피|250|230
팔보채|300|241
도미구이|250|397
임연수구이|250|494
굴국밥|650|683
근대된장국|450|102
김치국|450|89
달걀국|450|182
닭개장|700|307
바지락조개국|550|157
소고기뭇국|400|123
소고기미역국|650|151
시금치된장국|400|123
시래기된장국|450|99
쑥된장국|450|124
아욱된장국|450|106
오이냉국|450|83
오징어국|500|167
우거지된장국|450|91
홍합미역국|650|167
김치라면|650|552
라면|550|526
치즈라면|600|595
멸치주먹밥|150|312
채소죽|800|521
미역국|500|51
배추된장국|700|121
맑은감자국|700|221
선지해장국|1000|312
뼈다귀해장국|1000|714
메기매운탕|600|400
햄김치찌개|300|189
꽁치찌개|300|355
호박찌개|300|95
소고기전골|300|205
닭칼국수|900|663
열무김치국수|800|431
닭찜|500|685
꽁치조림|150|285
고등어조림|250|457
동태조림|250|276
굴전|100|195
채소전|100|194
호박부침개|100|129
두부부침|100|142
꽁치구이|100|299
고추튀김|100|202
닭튀김|300|903
해파리냉채|150|91
참치샌드위치|250|555
콤비네이션피자|200|477
페퍼로니피자|200|532
불고기피자|200|505
치즈피자|200|553
포테이토피자|250|628
불고기버거|200|495
햄버거|200|482
치킨버거|200|513
팥빙수|400|479`;
export type Food = { name: string; grams: number; kcal: number };
export const FOODS: Food[] = DATA.split("\n").map((l) => { const [name, g, k] = l.split("|"); return { name, grams: Number(g), kcal: Number(k) }; });
const BY_NAME = new Map(FOODS.map((f) => [f.name, f]));
export const foodByName = (name: string) => BY_NAME.get(name);

/** 흔히 다르게 적는 말을 자료집 이름에 맞춘다. */
const same = (s: string) => s.replace(/\s/g, "").replace(/짜장/g, "자장").replace(/쇠고기/g, "소고기").replace(/계란/g, "달걀").replace(/야채/g, "채소").replace(/순댓국/g, "순대국")
  .replace(/만두국/g, "만둣국").replace(/선지국/g, "선짓국").replace(/(후라이드|프라이드)?치킨(?!버거)/g, "닭튀김").replace(/떡복이|떡볶기/g, "떡볶이").replace(/^냉면$/, "물냉면");
/** 찾을 수 있는 음식: 자료집 음식 먼저, 다음은 식단에 나오는 음식(1인분 무게 모름, 추정치) */
export type Found = { name: string; grams?: number; kcal: number };
const KEYS = [...FOODS, ...[...DISHES.values()].filter((d) => !BY_NAME.has(d.name))].map((f: Found) => ({ f, key: same(f.name) }));
/** 이름이 똑같은 음식 */
export const exactFood = (text: string) => KEYS.find((x) => x.key === same(text))?.f;
/** 적은 말과 비슷한 음식 4개까지. "친구와 국밥"처럼 다른 말이 섞여도 찾는다. */
export function similarFoods(text: string): Found[] {
  const whole = same(text), words = [whole, ...text.split(/\s+/).map(same)].filter((w) => w.length >= 2 || w === whole && w);
  const score = (key: string) => Math.max(0, ...words.map((w) => (key === w ? 100 : w.length < 2 ? 0 : key.startsWith(w) || key.endsWith(w) ? 60 : key.includes(w) ? 40 : key.length > 1 && w.includes(key) ? 50 : 0)));
  return KEYS.map((x) => ({ f: x.f, s: score(x.key), n: x.key.length })).filter((x) => x.s).sort((a, b) => b.s - a.s || a.n - b.n).slice(0, 4).map((x) => x.f);
}
/** 식단에 나오는 음식마다 직접 고친 칼로리 {음식 이름: kcal}. 그 음식이 든 모든 메뉴에 쓴다. */
export type MyKcal = Record<string, number>;
/** 0~5000 정수만. 아니면 null */
export function parseKcal(v: unknown): number | null {
  const n = typeof v === "number" ? v : typeof v === "string" && /^[\d,]+$/.test(v.trim()) ? Number(v.replace(/,/g, "")) : NaN;
  return Number.isInteger(n) && n >= 0 && n <= 5000 ? n : null;
}
export function parseMyKcal(raw: string | null): MyKcal {
  try { return Object.fromEntries(Object.entries((JSON.parse(raw ?? "{}") ?? {}) as MyKcal).filter(([name, k]) => DISHES.has(name) && parseKcal(k) !== null)); } catch { return {}; }
}
export const menuKcal = (menu: Menu, mine: MyKcal) => dishesOf(menu).reduce((n, d) => n + (mine[d.name] ?? d.kcal), 0);
/** 먹은 끼니의 음식별 칼로리 합. unknown = 칼로리를 모르는 음식 수. 아는 음식이 하나도 없으면 kcal은 null */
export function entryKcal(e: Entry): { kcal: number | null; unknown: number } {
  const known = e.foods.map((f) => f.kcal).filter((k) => k !== null);
  return { kcal: known.length ? known.reduce((a, b) => a + b, 0) : null, unknown: e.foods.length ? e.foods.length - known.length : 1 };
}
/** 합계는 10단위로 어림한다(모두 추정치라서). */
export const about = (n: number) => (Math.round(n / 10) * 10).toLocaleString("ko-KR");
