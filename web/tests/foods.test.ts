import test from "node:test";
import assert from "node:assert/strict";
import { FOODS, entryKcal, exactFood, similarFoods } from "../lib/foods.ts";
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
