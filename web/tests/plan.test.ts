import test from "node:test";
import assert from "node:assert/strict";
import { dayPlan, weekPlan, currentSlot, groupsOf, review, choices } from "../lib/plan.ts";
import { addDays, todayKst, weekStart, weekdayIndex, label } from "../lib/date.ts";
import { MENUS } from "../lib/menus.ts";
import { ALLERGENS, INGREDIENTS, toAllergen } from "../lib/allergens.ts";
import { CARES, fit, traits } from "../lib/care.ts";
import { EMPTY, judge, parseProfile } from "../lib/profile.ts";
import type { Profile } from "../lib/profile.ts";

const me = (x: Partial<Profile> = {}): Profile => ({ ...EMPTY, ...x });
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
  for (const p of [me(), me({ allergens: ["soy"] }), me({ allergens: ["egg", "milk", "wheat"] }), me({ maxMinutes: 15 }), ...CARES.map((c) => me({ care: [c.id] })), me({ care: ["sugar", "pressure", "lipid"] })])
    for (let w = 0; w < 104; w++) {
      const count = new Map<string, number>();
      for (const d of weekPlan(addDays("2026-12-21", w * 7), p)) for (const x of d.meals) if (x.menu) count.set(x.menu.id, (count.get(x.menu.id) ?? 0) + 1);
      assert.ok(Math.max(0, ...count.values()) <= 2);
    }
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
test("바꾼 메뉴가 먼저 나오고, 알레르기를 바꾸면 맞지 않는 메뉴는 빠진다", () => {
  const picks = { "2026-12-23:lunch": "l3", "2026-12-23:dinner": "l3" }, at = (p: Profile) => dayPlan("2026-12-23", p, picks).meals;
  assert.equal(at(me())[1].menu?.id, "l3");
  assert.notEqual(at(me())[2].menu?.id, "l3"); // 다른 끼니의 메뉴 번호는 무시
  assert.notEqual(at(me({ allergens: ["chicken"] }))[1].menu?.id, "l3");
});
test("관리 목적이 무엇이든 하루 네 끼 초안이 나온다", () => {
  for (const p of [...CARES.map((c) => me({ care: [c.id] })), me({ care: CARES.map((c) => c.id) }), me({ quiet: true })])
    for (const d of weekPlan("2026-12-23", p)) assert.ok(d.meals.length === 4 && d.meals.every((m) => m.menu));
});
const week = (p: Profile) => weekPlan("2026-12-23", p).flatMap((d) => d.meals.map((m) => m.menu!));
test("혈당: 주요 끼니에 통곡물이 든 메뉴가 더 많아진다", () => {
  const n = (p: Profile) => week(p).filter((m) => m.slot !== "snack" && traits(m).has("whole")).length;
  assert.ok(n(me({ care: ["sugar"] })) > n(me()));
});
test("혈압: 국물·짠 메뉴가 초안에서 빠진다", () => {
  assert.ok(week(me({ care: ["pressure"] })).every((m) => !traits(m).has("soup") && !traits(m).has("salty")));
});
test("콜레스테롤: 기름진 고기·치즈·오징어가 초안에서 빠진다", () => {
  assert.ok(week(me({ care: ["lipid"] })).every((m) => !traits(m).has("squid") && !(traits(m).has("fatty") && m.slot !== "snack")));
});
test("콩팥: 칼륨이 많은 재료의 장점은 점수로 치지 않고 확인하라고 알린다", () => {
  const f = fit(menu("b5"), ["kidney", "pressure"]);
  assert.ok(f.score < 0 && f.good.length === 0 && f.tips.some((x) => x.includes("칼륨")));
});
test("임신·수유: 날것이 든 메뉴는 고를 수도 없다", () => {
  assert.ok(choices("lunch", me({ care: ["pregnancy"] })).every((c) => !c.menu.marks.includes("raw")));
});
test("병원에서 피하라고 한 음식은 넓게 뺀다", () => {
  assert.equal(judge(menu("d2"), me({ clinicAvoid: ["된장"] })).status, "out");
  assert.equal(judge(menu("d1"), me({ clinicAvoid: ["시금치"] })).status, "out");
});
test("예전 저장값: 자동 식단은 이어 쓰고, 멈춤·직접 고르기는 다시 묻는다", () => {
  const v = (x: object) => parseProfile(JSON.stringify({ ...me({ allergens: ["egg"] }), care: undefined, ...x }));
  assert.deepEqual(v({ v: 2, mode: "auto" }), me({ allergens: ["egg"] }));
  assert.equal(v({ v: 2, mode: "pick" }), null);
  assert.equal(v({ v: 1, autoPlan: false }), null);
  assert.equal(v({ v: 3, care: ["없는것"] }), null);
});
