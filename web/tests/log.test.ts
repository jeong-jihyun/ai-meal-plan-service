import test from "node:test";
import assert from "node:assert/strict";
import { asPlanned, dayGroups, editKcal, entryText, fromMenu, habits, lastWeek, nameWarn, parseLog, parseMyFoods, parseNames, parseSets, reportText, setQty } from "../lib/log.ts";
import type { Log } from "../lib/log.ts";
import { menuById } from "../lib/menus.ts";
import { EMPTY } from "../lib/profile.ts";

const D = "2026-12-24", K = `${D}:lunch`, one = (v: unknown) => parseLog(JSON.stringify({ [K]: v }), null)[K];
const l12 = fromMenu(menuById("l12")!);

test("예전 기록을 그대로 이어 쓴다", () => {
  const log = parseLog(`{"${K}":{"menu":"l12","feel":"good"}}`, `["${K}","2026-12-23:dinner","엉뚱한 값"]`);
  assert.deepEqual(log, { [K]: { ...l12, feel: "good" }, "2026-12-23:dinner": { foods: [] } });
  assert.deepEqual(one({ menu: "l12", kcal: 300 }).foods, [{ name: "대구살 채소찜, 잡곡밥", qty: 1, kcal: 300, was: 500 }]);
  assert.equal(one({ text: "짜장면", food: "자장면" }).foods[0].kcal, 797);
  assert.deepEqual(one({ text: "엄마 집밥", kcal: 450 }).foods, [{ name: "엄마 집밥", qty: 1, kcal: 450, was: null }]);
  // 양과 영양소가 없던 어제까지의 모양: 식단 음식이면 영양소를 채운다
  assert.deepEqual(one({ menu: "l12", foods: [{ name: "잡곡밥", kcal: 125 }, { name: "국밥", kcal: 600 }] }).foods, [{ name: "잡곡밥", qty: 1, kcal: 125, nut: { c: 26.5, p: 3, f: 1 } }, { name: "국밥", qty: 1, kcal: 600 }]);
});
test("깨진 값은 버리되 먹었다는 표시는 남긴다", () => {
  for (const [a, b] of [["{깨짐", "[깨짐"], ["null", null]] as const) assert.deepEqual(parseLog(a, b), {});
  assert.deepEqual(parseLog(`{"나쁜키":{},"${D}:snack":3}`, null), {});
  assert.deepEqual(one({ menu: "없음", feel: "x" }), { foods: [] });
  assert.deepEqual(one({ skip: true, foods: [{ name: "사과", kcal: 1 }] }), { foods: [], skip: true });
  assert.deepEqual(one({ foods: [{ name: "과자", kcal: 99999, qty: 99, nut: { c: -1, p: 0, f: 0 } }, { name: " " }, null, { kcal: 3 }] }).foods, [{ name: "과자", qty: 1, kcal: null }]);
  assert.equal(one({ foods: Array(50).fill({ name: "가".repeat(50), kcal: 1 }) }).foods.length, 20);
  for (const f of [parseMyFoods, parseSets, parseNames]) for (const raw of [null, "{깨짐", "null", "3", '[null,3,{"name":""}]']) assert.deepEqual(f(raw), []);
});
test("저장했다가 다시 읽어도 같다", () => {
  const e = { ...l12, foods: [setQty(l12.foods[0], 0.5), editKcal(l12.foods[1], 200)] };
  assert.deepEqual(one(JSON.parse(JSON.stringify(e))), e);
  assert.deepEqual(parseSets(JSON.stringify([{ name: "아침", foods: e.foods }])), [{ name: "아침", foods: e.foods }]);
});
test("양은 반 인분에서 10인분 사이, 칼로리를 고치면 영양소도 같은 비율로 바뀌고 되돌릴 수 있다", () => {
  assert.equal(setQty(l12.foods[0], 0).qty, 0.5); assert.equal(setQty(l12.foods[0], 99).qty, 10);
  const half = editKcal(l12.foods[1], 125); assert.deepEqual(half, { name: "잡곡밥", qty: 1, kcal: 125, was: 250, nut: { c: 26.5, p: 3, f: 1 } });
  assert.deepEqual(editKcal(half, null), l12.foods[1]);
  assert.deepEqual(editKcal({ name: "집밥", qty: 1, kcal: null }, 300), { name: "집밥", qty: 1, kcal: 300, was: null });
});
test("식단대로 먹었는지: 더하거나 빼거나 고치거나 양을 바꾸면 아니다", () => {
  assert.ok(asPlanned(l12));
  for (const foods of [l12.foods.slice(1), [...l12.foods, { name: "사과", qty: 1, kcal: 100 }], [setQty(l12.foods[0], 2), l12.foods[1]], [editKcal(l12.foods[0], 1), l12.foods[1]]]) assert.ok(!asPlanned({ ...l12, foods }));
  assert.ok(!asPlanned({ foods: [] }));
});
const LOG: Log = {
  [`${D}:breakfast`]: { foods: [{ name: "잡곡밥", qty: 1, kcal: 250, nut: { c: 53, p: 6, f: 2 } }, { name: "배추김치", qty: 1, kcal: 19 }] },
  [`${D}:lunch`]: { foods: [], skip: true },
  "2026-12-22:dinner": { foods: [{ name: "잡곡밥", qty: 0.5, kcal: 250, nut: { c: 53, p: 6, f: 2 } }, { name: "집밥", qty: 1, kcal: null }] },
  "2026-12-01:dinner": { foods: [{ name: "피자", qty: 1, kcal: 500 }] },
};
test("최근과 자주: 새것부터, 두 번 이상 먹은 것만", () => {
  const h = habits(LOG);
  assert.deepEqual(h.recent.map((f) => f.name), ["잡곡밥", "배추김치", "집밥", "피자"]);
  assert.deepEqual(h.often.map((x) => [x.food.name, x.n]), [["잡곡밥", 2]]);
});
test("지난 7일: 칼로리를 아는 날만 평균 내고, 건너뛴 끼니는 세지 않는다", () => {
  const w = lastWeek(LOG, D);
  assert.equal(w.recorded, 2); assert.equal(w.avg, Math.round((269 + 125) / 2)); assert.equal(w.unknown, 1);
  assert.deepEqual(w.days.map((d) => d.kcal), [null, null, null, null, 125, null, 269]);
  assert.deepEqual(w.top[0], { name: "잡곡밥", n: 2 });
  assert.equal(lastWeek({}, D).avg, null);
});
test("보낼 글: 먹은 것만 적고, 숫자를 숨기면 숫자가 없다", () => {
  const t = reportText(LOG, D, true);
  assert.ok(t.includes("- 아침: 잡곡밥, 배추김치 약 269kcal") && t.includes("- 점심: 건너뜀") && t.includes("잡곡밥 반 인분") && t.includes("모르는 음식 1개 빼고") && !t.includes("피자"));
  assert.ok(!reportText(LOG, D, false).includes("kcal"));
  assert.equal(reportText({}, D, true), "");
});
test("이름으로 알레르기 확인: 이름에 드러나지 않는 재료도 짐작되는 것은 알린다", () => {
  const p = { ...EMPTY, allergens: ["shrimp", "pork", "wheat"] as (typeof EMPTY)["allergens"], otherAllergies: ["키위"], clinicAvoid: ["된장"] };
  assert.deepEqual(nameWarn("새우볶음밥", p), ["새우"]);
  assert.deepEqual(nameWarn("삼겹살", p), ["돼지고기"]);
  assert.deepEqual(nameWarn("피자", p), ["밀"]);
  assert.deepEqual(nameWarn("된장찌개", p), ["된장"]);
  assert.deepEqual(nameWarn("키위 주스", p), ["키위"]);
  assert.deepEqual(nameWarn("사과", p), []);
});
test("한 줄 요약과 식품군", () => {
  assert.equal(entryText({ foods: [], skip: true }), "건너뛰었어요"); assert.equal(entryText({ foods: [] }), "먹었어요");
  assert.equal(entryText({ foods: [setQty(l12.foods[1], 0.5)] }), "잡곡밥 반 인분");
  assert.deepEqual(dayGroups([{ foods: [l12.foods[1], { name: "사과", qty: 1, kcal: 100 }, { name: "국밥", qty: 1, kcal: null }] }]).sort(), ["fruit", "grain"]);
});
