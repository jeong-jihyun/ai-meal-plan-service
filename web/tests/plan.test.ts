import test from "node:test";
import assert from "node:assert/strict";
import { dayPlan, weekPlan, currentSlot, groupsOf } from "../lib/plan.ts";
import { addDays, todayKst, weekStart, weekdayIndex, label } from "../lib/date.ts";
import { SLOTS } from "../lib/menus.ts";

test("한국 시간 기준 날짜: UTC 15시는 다음 날", () => {
  assert.equal(todayKst(new Date("2026-12-23T14:59:00Z")), "2026-12-23");
  assert.equal(todayKst(new Date("2026-12-23T15:00:00Z")), "2026-12-24");
});
test("주는 월요일에 시작하고 해를 넘겨도 맞다", () => {
  assert.equal(weekStart("2026-12-23"), "2026-12-21");
  assert.equal(weekStart("2027-01-03"), "2026-12-28");
  assert.equal(weekdayIndex("2026-12-27"), 6);
  assert.equal(label("2026-12-23"), "12월 23일 수요일");
});
test("같은 메뉴는 한 주에 2번까지 (2년치 확인)", () => {
  for (let w = 0; w < 104; w++) {
    const count = new Map<string, number>();
    for (const d of weekPlan(addDays("2026-12-21", w * 7)))
      for (const s of SLOTS) count.set(d.meals[s.id].id, (count.get(d.meals[s.id].id) ?? 0) + 1);
    assert.ok(Math.max(...count.values()) <= 2);
  }
});
test("끼니 자리에 맞는 메뉴만 들어간다", () => {
  for (const d of weekPlan("2026-12-23")) for (const s of SLOTS) assert.equal(d.meals[s.id].slot, s.id);
  assert.deepEqual(dayPlan("2026-12-23"), weekPlan("2026-12-23")[2]);
});
test("지금 끼니와 식품군", () => {
  assert.deepEqual([7, 12, 16, 20].map(currentSlot), ["breakfast", "lunch", "snack", "dinner"]);
  assert.ok(groupsOf(dayPlan("2026-12-23")).length >= 3);
});
