import test from "node:test";
import assert from "node:assert/strict";
import { dayPlan, weekPlan, currentSlot, groupsOf, review } from "../lib/plan.ts";
import { addDays, todayKst, weekStart, weekdayIndex, label } from "../lib/date.ts";
import { MENUS } from "../lib/menus.ts";
import { ALLERGENS, INGREDIENTS, toAllergen } from "../lib/allergens.ts";
import { EMPTY, judge, parseProfile } from "../lib/profile.ts";
import type { Profile } from "../lib/profile.ts";

const me = (x: Partial<Profile> = {}): Profile => ({ ...EMPTY, autoPlan: true, ...x });
const menu = (id: string) => MENUS.find((m) => m.id === id)!;

test("한국 시간 기준 날짜: UTC 15시는 다음 날", () => {
  assert.equal(todayKst(new Date("2026-12-23T14:59:00Z")), "2026-12-23");
  assert.equal(todayKst(new Date("2026-12-23T15:00:00Z")), "2026-12-24");
});
test("주는 월요일에 시작하고 해를 넘겨도 맞다", () => {
  assert.equal(weekStart("2027-01-03"), "2026-12-28");
  assert.equal(weekdayIndex("2026-12-27"), 6);
  assert.equal(label("2026-12-23"), "12월 23일 수요일");
});
test("모든 메뉴 재료의 성분 정보가 등록돼 있다", () => {
  for (const m of MENUS) for (const i of [...m.ingredients, ...m.seasonings]) assert.ok(INGREDIENTS[i], `${m.name}: ${i}`);
});
test("알레르기 26종(조개류에 굴·전복·홍합 포함) 하나씩: 들어 있는 메뉴는 식단에 절대 안 나온다", () => {
  assert.equal(ALLERGENS.length + 3, 26);
  for (const a of ALLERGENS) {
    const p = me({ allergens: [a.id] });
    for (let w = 0; w < 30; w++) for (const d of weekPlan(addDays("2026-12-21", w * 7), p)) for (const x of d.meals) {
      if (!x.menu) continue;
      for (const i of [...x.menu.ingredients, ...x.menu.seasonings]) {
        assert.ok(!INGREDIENTS[i].has?.includes(a.id), `${a.name}: ${x.menu.name}/${i}`);
        if (INGREDIENTS[i].may?.includes(a.id)) assert.equal(x.verdict.status, "check");
      }
    }
  }
});
test("양념 속 성분도 거른다", () => {
  assert.equal(judge(menu("d1"), me({ allergens: ["wheat"] })).status, "out"); // 간장의 밀
  assert.deepEqual(judge(menu("l6"), me({ allergens: ["shrimp"] })), { status: "check", why: ["김치 속 새우"] });
  assert.equal(judge(menu("b1"), me({ allergens: ["shrimp"] })).status, "fit");
});
test("직접 적은 알레르기: 이름이 맞으면 빼고, 섞인 가공식품은 확인 필요", () => {
  assert.equal(judge(menu("l2"), me({ otherAllergies: ["연어"] })).status, "out");
  assert.equal(judge(menu("l6"), me({ otherAllergies: ["키위"] })).status, "check");
  assert.equal(judge(menu("b5"), me({ otherAllergies: ["키위"] })).status, "fit");
  assert.equal(toAllergen("계란"), "egg");
});
test("성분을 모르는 재료는 확인 필요", () => {
  const odd = { ...menu("b5"), ingredients: ["처음보는재료"] };
  assert.equal(judge(odd, me({ allergens: ["egg"] })).status, "check");
  assert.equal(judge(odd, me()).status, "fit");
});
test("싫어하는 재료: 한 글자 '배'가 '배추'를 빼지 않는다", () => {
  assert.equal(judge(menu("d5"), me({ dislikes: ["배"] })).status, "fit");
  assert.equal(judge(menu("s4"), me({ dislikes: ["배"] })).status, "out");
  assert.equal(judge(menu("d5"), me({ dislikes: ["버섯"] })).status, "out");
});
test("조리 시간과 끼니 고르기", () => {
  const p = me({ maxMinutes: 15, slots: ["lunch"] });
  for (const d of weekPlan("2026-12-23", p)) { assert.equal(d.meals.length, 1); assert.ok((d.meals[0].menu?.minutes ?? 0) <= 15); }
});
test("같은 메뉴는 한 주에 2번까지, 부족하면 빈 끼니", () => {
  for (const p of [me(), me({ allergens: ["soy"] }), me({ allergens: ["egg", "milk", "wheat"] }), me({ maxMinutes: 15 })])
    for (let w = 0; w < 104; w++) {
      const count = new Map<string, number>();
      for (const d of weekPlan(addDays("2026-12-21", w * 7), p)) for (const x of d.meals) if (x.menu) count.set(x.menu.id, (count.get(x.menu.id) ?? 0) + 1);
      assert.ok(Math.max(0, ...count.values()) <= 2);
    }
  assert.ok(weekPlan("2026-12-21", me({ allergens: ["soy"] })).some((d) => d.meals.some((x) => !x.menu)));
});
test("건강 확인에서 멈추면 식단을 만들지 않는다", () => {
  assert.deepEqual(dayPlan("2026-12-23", { ...EMPTY, autoPlan: false }).meals, []);
});
test("저장값이 깨지면 설정부터 다시 받는다", () => {
  assert.equal(parseProfile("{"), null);
  assert.equal(parseProfile(JSON.stringify({ ...me(), allergens: ["없는것"] })), null);
  assert.equal(parseProfile(JSON.stringify({ ...me(), allergens: undefined })), null);
  assert.deepEqual(parseProfile(JSON.stringify(me({ allergens: ["egg"], people: 3 }))), me({ allergens: ["egg"], people: 3 }));
  assert.deepEqual(parseProfile(JSON.stringify(me({ slots: [] })))!.slots, EMPTY.slots);
});
test("지금 끼니, 식품군, 메뉴 검토 수", () => {
  assert.deepEqual([7, 12, 16, 20].map(currentSlot), ["breakfast", "lunch", "snack", "dinner"]);
  assert.ok(groupsOf(dayPlan("2026-12-23", me())).length >= 3);
  assert.equal(review(me()).total, MENUS.length);
});
