import test from "node:test";
import assert from "node:assert/strict";
import { addWishes, understand, wishesFor, WISHES } from "../lib/wish.ts";
import { choices, weekPlan } from "../lib/plan.ts";
import { addDays } from "../lib/date.ts";
import { EMPTY, judge, parseProfile } from "../lib/profile.ts";
import type { Profile } from "../lib/profile.ts";
const me = (x: Partial<Profile> = {}): Profile => ({ ...EMPTY, ...x });
const W = "2026-12-21";

test("한 줄 말을 읽는다", () => {
  const f = (s: string) => { const r = understand(s); return [r.wish.join(","), r.dislikes.join(","), r.notes.join(","), r.unknown.join("|")]; };
  assert.deepEqual(f("매운 건 못 먹고 생선을 좋아해요, 아침이 바빠요"), ["fish,notSpicy,quickMorning", "", "", ""]);
  assert.deepEqual(f("오이는 싫어하고 두부 좋아해요"), ["bean", "오이", "", ""]);
  assert.deepEqual(f("맵지 않게 해 주세요. 점심은 도시락 싸 가요"), ["notSpicy,lunchbox", "", "", ""]);
  assert.deepEqual(f("얼큰한 게 좋아요"), ["spicy", "", "", ""]);
  assert.deepEqual(f("생선은 별로예요"), ["", "고등어,연어,대구", "", ""]);
  assert.deepEqual(f("짜지 않게, 나물 많이"), ["veg,mildSalt", "", "", ""]);
  assert.deepEqual(f("야근이 많아서 저녁을 늦게 먹어요"), ["quickDinner", "", "", ""]);
  assert.deepEqual(f("하면 좋겠어요"), ["", "", "", "하면 좋겠어요"]); // '면'으로 읽지 않는다
});
test("알레르기·질환·체중 말은 식단에 바로 쓰지 않고 안내로 돌린다", () => {
  assert.deepEqual(understand("새우 알레르기가 있어요, 당뇨가 있어요, 살 빼고 싶어요"), { wish: [], dislikes: [], notes: ["allergy", "care", "weight"], unknown: [] });
});
test("매콤하게와 맵지 않게는 나중 것만 남는다", () => {
  assert.deepEqual(addWishes(["spicy"], ["notSpicy"]), ["notSpicy"]);
});
test("바라는 식사가 식단에 반영된다", () => {
  const names = (p: Profile, slot: string) => weekPlan(W, p).map((d) => d.meals.find((m) => m.slot === slot)!.menu!);
  const count = (p: Profile) => names(p, "dinner").filter((m) => m.ingredients.some((i) => ["고등어", "대구"].includes(i))).length;
  assert.ok(count(me({ wish: ["fish"] })) > count(me()));
  assert.ok(names(me({ wish: ["quickMorning"] }), "breakfast").every((m) => m.minutes <= 12));
  assert.ok(names(me({ wish: ["quickDinner"] }), "dinner").every((m) => m.minutes <= 20));
  assert.ok(names(me({ wish: ["notSpicy"] }), "dinner").every((m) => !m.seasonings.includes("고추장") && !m.seasonings.includes("고춧가루")));
  assert.ok(names(me({ wish: ["lunchbox"] }), "lunch").every((m) => !m.marks.includes("raw") && !m.ingredients.includes("메밀면")));
});
test("무엇을 바라도 알레르기·관리 목적이 먼저이고 한 주에 같은 메뉴는 2번까지", () => {
  for (const w of WISHES) for (const care of [[], ["pressure"], ["kidney"], ["sugar", "lipid"]] as Profile["care"][]) {
    const p = me({ wish: [w.id], care, allergens: ["mackerel", "wheat"] });
    for (let k = 0; k < 8; k++) {
      const n = new Map<string, number>();
      for (const d of weekPlan(addDays(W, k * 7), p)) for (const x of d.meals) if (x.menu) {
        assert.notEqual(judge(x.menu, p).status, "out");
        if (choices(x.slot, p).filter((c) => c.fit.score >= 0).length >= 4) assert.ok(x.fit.score >= 0, `${w.id} ${x.menu.name}`);
        n.set(x.menu.id, (n.get(x.menu.id) ?? 0) + 1);
      }
      assert.ok(Math.max(0, ...n.values()) <= 2, w.id);
    }
  }
});
test("콩팥 관리에서는 단백질·통곡물 늘리기를 묻지 않고, 남아 있어도 쓰지 않는다", () => {
  assert.ok(!wishesFor(["kidney"]).some((w) => w.id === "protein" || w.id === "whole"));
  const p = me({ care: ["kidney"] });
  assert.deepEqual(choices("dinner", p).map((x) => x.menu.id), choices("dinner", { ...p, wish: ["protein"] }).map((x) => x.menu.id));
});
test("예전 설정은 그대로 이어지고 새 질문만 비어 있다", () => {
  const { wish: _w, line: _l, asked: _a, ...old } = me({ allergens: ["egg"], care: ["sugar"] });
  const p = parseProfile(JSON.stringify(old))!;
  assert.deepEqual([p.allergens, p.care, p.wish, p.line, p.asked], [["egg"], ["sugar"], [], "", false]);
});
