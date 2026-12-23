import test from "node:test";
import assert from "node:assert/strict";
import { FOODS, allFoods, exactFood, itemKcal, menuKcal, parseKcal, parseMyKcal, ratio, similarFoods, sumOf, toEaten } from "../lib/foods.ts";
import { DISHES, MENUS, dishesOf, menuById } from "../lib/menus.ts";

const ALL = allFoods([], {});
test("음식 자료: 이름이 겹치지 않고, 영양소로 셈한 열량이 표와 맞는다", () => {
  assert.equal(new Set(ALL.map((f) => f.name)).size, ALL.length);
  assert.ok(FOODS.length > 200);
  for (const f of FOODS) {
    const g = Number(f.unit.match(/(\d+)g/)![1]);
    assert.ok(g >= 20 && g <= 1000 && f.kcal / g > 0.09 && f.kcal / g < 5, f.name);
    if (f.nut) assert.ok(Math.abs(f.nut.c * 4 + f.nut.p * 4 + f.nut.f * 9 - f.kcal) <= Math.max(12, f.kcal * 0.15), f.name);
  }
});
test("식단 음식: 합이 메뉴 칼로리와 같고, 영양소도 칼로리와 맞는다", () => {
  for (const m of MENUS) {
    const ds = dishesOf(m);
    assert.equal(ds.reduce((n, d) => n + d.kcal, 0), m.kcal, m.name);
    assert.deepEqual([...new Set(ds.flatMap((d) => d.groups))].sort(), [...m.groups].sort(), m.name);
    for (const d of ds) assert.deepEqual(d, DISHES.get(d.name), d.name);
  }
  for (const d of DISHES.values()) assert.ok(Math.abs(d.nut.c * 4 + d.nut.p * 4 + d.nut.f * 9 - d.kcal) <= Math.max(8, d.kcal * 0.1), d.name);
  assert.ok(MENUS.filter((m) => m.name.includes("·")).every((m) => dishesOf(m).length > 1));
});
test("다르게 적어도 같은 음식을 찾는다", () => {
  assert.equal(exactFood(ALL, "짜장면")?.kcal, 797);
  assert.equal(exactFood(ALL, "순댓국")?.name, "순대국");
  assert.equal(exactFood(ALL, "치킨")?.name, "닭튀김");
  assert.equal(exactFood(ALL, "치킨버거")?.name, "치킨버거");
  assert.equal(exactFood(ALL, "밥")?.kcal, 250);
  assert.ok(similarFoods(ALL, "친구와 국밥").some((f) => f.name === "소머리국밥"));
  assert.equal(similarFoods(ALL, "라면")[0].name, "라면");
  assert.equal(similarFoods(ALL, "김치")[0].name.includes("김치"), true);
  assert.deepEqual(similarFoods(ALL, "엄마표 뚝딱"), []);
  assert.deepEqual(similarFoods(ALL, ""), []);
});
test("내 음식이 먼저이고, 직접 고친 칼로리는 그 음식이 든 모든 메뉴에 쓴다", () => {
  const mine = parseMyKcal('{"잡곡밥":200,"없는 음식":1,"사과":-3}');
  assert.deepEqual(mine, { 잡곡밥: 200 });
  assert.equal(menuKcal(menuById("l12")!, mine), 450);
  const list = allFoods([{ name: "김치찌개", unit: "한 그릇", kcal: 111 }], mine);
  assert.equal(exactFood(list, "김치찌개")?.kcal, 111);
  assert.equal(list.filter((f) => f.name === "김치찌개").length, 1);
  const rice = exactFood(list, "잡곡밥")!;
  assert.equal(rice.kcal, 200);
  assert.ok(Math.abs(rice.nut!.c - 53 * 0.8) < 0.01);
  for (const [a, b] of [["1,200", 1200], ["", null], ["12.5", null], ["-1", null], ["5001", null], ["많이", null]] as const) assert.equal(parseKcal(a), b);
});
test("합계: 양을 곱하고, 모르는 음식 수를 따로 센다", () => {
  const rice = toEaten(exactFood(ALL, "현미밥")!, 0.5);
  assert.equal(itemKcal(rice), 125);
  const s = sumOf([rice, { name: "집밥", qty: 2, kcal: null }, { name: "과자", qty: 2, kcal: 100 }]);
  assert.equal(s.kcal, 325); assert.equal(s.unknown, 1); assert.equal(s.noNut, 2); assert.equal(s.nut!.c, 26.5);
  assert.deepEqual(sumOf([]), { kcal: null, unknown: 0, nut: null, noNut: 0 });
  assert.deepEqual(ratio({ c: 0, p: 0, f: 0 }), null);
  const r = ratio({ c: 33, p: 33, f: 14.7 })!; assert.equal(r.c + r.p + r.f, 100);
});
