import test from "node:test";
import assert from "node:assert/strict";
import { FOODS, baseKcal, entryKcal, exactFood, parseKcal, parseMyKcal, similarFoods } from "../lib/foods.ts";
import { parseLog } from "../lib/log.ts";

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
test("먹은 끼니의 칼로리: 메뉴, 고른 음식, 모르는 음식", () => {
  const log = parseLog('{"2026-12-24:lunch":{"text":"짜장면","food":"자장면"},"2026-12-24:dinner":{"text":"집밥","food":"없는 음식"},"2026-12-24:breakfast":{"menu":"b1"}}', null);
  assert.equal(entryKcal(log["2026-12-24:lunch"]), 797);
  assert.equal(entryKcal(log["2026-12-24:dinner"]), null);
  assert.equal(entryKcal(log["2026-12-24:breakfast"]), 400);
});
test("직접 고친 칼로리: 이 끼니만 고친 값이 먼저, 다음은 메뉴에 고친 값", () => {
  const mine = parseMyKcal('{"b1":350,"없는메뉴":1,"b2":-3}');
  assert.deepEqual(mine, { b1: 350 });
  assert.equal(entryKcal({ menu: "b1" }, mine), 350);
  assert.equal(entryKcal({ menu: "b1", kcal: 200 }, mine), 200);
  assert.equal(baseKcal({ menu: "b1", kcal: 200 }, mine), 350);
  assert.equal(entryKcal({ text: "집밥", kcal: 0 }), 0);
  assert.equal(parseLog('{"2026-12-24:lunch":{"text":"집밥","kcal":99999}}', null)["2026-12-24:lunch"].kcal, undefined);
  for (const [a, b] of [["1,200", 1200], ["", null], ["12.5", null], ["-1", null], ["5001", null], ["많이", null]] as const) assert.equal(parseKcal(a), b);
});
