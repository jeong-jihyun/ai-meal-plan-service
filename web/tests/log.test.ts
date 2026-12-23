import test from "node:test";
import assert from "node:assert/strict";
import { asPlanned, dayGroups, fromMenu, parseLog } from "../lib/log.ts";
import { menuById } from "../lib/menus.ts";

const K = "2026-12-24:lunch", one = (v: unknown) => parseLog(JSON.stringify({ [K]: v }), null)[K];
const l12 = [{ name: "대구살 채소찜", kcal: 250 }, { name: "잡곡밥", kcal: 250 }];

test("예전 기록을 그대로 이어 쓴다", () => {
  const log = parseLog('{"2026-12-24:lunch":{"menu":"l12","feel":"good"}}', '["2026-12-24:lunch","2026-12-23:dinner","엉뚱한 값"]');
  assert.deepEqual(log, { [K]: { menu: "l12", foods: l12, feel: "good" }, "2026-12-23:dinner": { foods: [] } });
  assert.deepEqual(one({ menu: "l12", kcal: 300 }).foods, [{ name: "대구살 채소찜, 잡곡밥", kcal: 300, was: 500 }]);
  assert.deepEqual(one({ text: "짜장면", food: "자장면" }).foods, [{ name: "짜장면", kcal: 797 }]);
  assert.deepEqual(one({ text: "엄마 집밥", kcal: 450 }).foods, [{ name: "엄마 집밥", kcal: 450, was: null }]);
});
test("깨진 값은 버리되 먹었다는 표시는 남긴다", () => {
  for (const [a, b] of [["{깨짐", "[깨짐"], ["null", null]] as const) assert.deepEqual(parseLog(a, b), {});
  assert.deepEqual(parseLog('{"나쁜키":{},"2026-12-24:snack":3}', null), {});
  assert.deepEqual(one({ menu: "없음", feel: "x" }), { foods: [] });
  assert.deepEqual(one({ foods: [{ name: "사과", kcal: 99999 }, { name: " " }, null, { kcal: 3 }] }).foods, [{ name: "사과", kcal: null }]);
  assert.equal(one({ foods: Array(50).fill({ name: "가".repeat(50), kcal: 1 }) }).foods.length, 12);
});
test("식단대로 먹었는지: 더하거나 빼거나 고치면 아니다", () => {
  const e = fromMenu(menuById("l12")!);
  assert.deepEqual(e, { menu: "l12", foods: l12 });
  assert.ok(asPlanned(e));
  assert.ok(!asPlanned({ ...e, foods: e.foods.slice(1) }));
  assert.ok(!asPlanned({ ...e, foods: [...e.foods, { name: "사과", kcal: 100 }] }));
  assert.ok(!asPlanned({ ...e, foods: [{ ...l12[0], kcal: 1, was: 250 }, l12[1]] }));
  assert.ok(!asPlanned({ foods: [] }));
});
test("먹은 식품군은 실제로 먹은 음식으로 센다", () => {
  assert.deepEqual(dayGroups([{ foods: [{ name: "국밥", kcal: null }] }, { foods: [] }]), []);
  assert.deepEqual(dayGroups([{ menu: "l12", foods: [l12[1], { name: "사과", kcal: 100 }] }]).sort(), ["fruit", "grain"]);
});
