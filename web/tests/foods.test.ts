import test from "node:test";
import assert from "node:assert/strict";
import { FOODS, entryKcal, exactFood, menuKcal, parseKcal, parseMyKcal, similarFoods } from "../lib/foods.ts";
import { DISHES, MENUS, dishesOf, menuById } from "../lib/menus.ts";

test("음식 자료: 이름이 겹치지 않고 무게와 칼로리가 말이 되는 범위다", () => {
  assert.equal(new Set(FOODS.map((f) => f.name)).size, FOODS.length);
  for (const f of FOODS) assert.ok(f.grams >= 50 && f.grams <= 1000 && f.kcal / f.grams > 0.09 && f.kcal / f.grams < 5, f.name);
});
test("다르게 적어도 같은 음식을 찾는다", () => {
  assert.equal(exactFood("짜장면")?.kcal, 797);
  assert.equal(exactFood("순댓국")?.name, "순대국");
  assert.equal(exactFood("치킨")?.name, "닭튀김");
  assert.equal(exactFood("치킨버거")?.name, "치킨버거");
  assert.ok(similarFoods("친구와 국밥").some((f) => f.name === "소머리국밥"));
  assert.equal(similarFoods("라면")[0].name, "라면");
  assert.deepEqual(similarFoods("엄마표 뚝딱"), []);
  assert.deepEqual(similarFoods(""), []);
});
test("메뉴를 나눈 음식: 합이 메뉴 칼로리와 같고, 같은 이름은 같은 값이다", () => {
  for (const m of MENUS) {
    const ds = dishesOf(m);
    assert.equal(ds.reduce((n, d) => n + d.kcal, 0), m.kcal, m.name);
    assert.deepEqual([...new Set(ds.flatMap((d) => d.groups))].sort(), [...m.groups].sort(), m.name);
    for (const d of ds) assert.deepEqual(d, DISHES.get(d.name), d.name);
  }
  assert.ok(MENUS.filter((m) => m.name.includes("·")).every((m) => dishesOf(m).length > 1));
});
test("끼니 칼로리는 음식별 칼로리의 합이고, 모르는 음식 수를 따로 센다", () => {
  assert.deepEqual(entryKcal({ foods: [{ name: "가", kcal: 200 }, { name: "나", kcal: null }, { name: "다", kcal: 0 }] }), { kcal: 200, unknown: 1 });
  assert.deepEqual(entryKcal({ foods: [{ name: "나", kcal: null }] }), { kcal: null, unknown: 1 });
  assert.deepEqual(entryKcal({ foods: [] }), { kcal: null, unknown: 1 });
});
test("음식에 직접 고친 칼로리는 그 음식이 든 모든 메뉴에 쓴다", () => {
  const mine = parseMyKcal('{"잡곡밥":200,"없는 음식":1,"사과":-3}');
  assert.deepEqual(mine, { 잡곡밥: 200 });
  assert.equal(menuKcal(menuById("l12")!, mine), 450);
  assert.equal(menuKcal(menuById("b9")!, mine), 340);
  for (const [a, b] of [["1,200", 1200], ["", null], ["12.5", null], ["-1", null], ["5001", null], ["많이", null]] as const) assert.equal(parseKcal(a), b);
});
test("식단에 나오는 음식도 찾는다", () => {
  assert.equal(similarFoods("사과")[0].kcal, 100);
  assert.equal(exactFood("밥")?.kcal, 250);
});
