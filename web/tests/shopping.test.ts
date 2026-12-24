import test from "node:test";
import assert from "node:assert/strict";
import { GOODS, amount, missing, parseShop, shareText, shoppingList } from "../lib/shopping.ts";
import { MENUS } from "../lib/menus.ts";
import { weekPlan } from "../lib/plan.ts";
import { EMPTY } from "../lib/profile.ts";
const W = "2026-12-21", none = new Set<string>();

test("모든 메뉴 재료에 매대와 양이 있다", () => {
  for (const m of MENUS) for (const i of m.ingredients) assert.ok(GOODS[i]?.[1] > 0, i);
});
test("목록은 식단에 나온 재료와 정확히 같다", () => {
  const days = weekPlan(W, EMPTY), { items, meals } = shoppingList(days, EMPTY, W, none);
  const all = days.flatMap((d) => d.meals.flatMap((m) => m.menu?.ingredients ?? []));
  assert.equal(meals, days.flatMap((d) => d.meals).filter((m) => m.menu).length);
  assert.equal(items.reduce((n, x) => n + x.uses.length, 0), all.length);
  assert.deepEqual(new Set(items.map((x) => x.name)), new Set(all));
});
test("지난 날과 먹은 끼니의 재료는 뺀다", () => {
  const days = weekPlan(W, EMPTY), r = shoppingList(days, EMPTY, "2026-12-24", new Set(["2026-12-24:lunch"]));
  assert.ok(r.items.every((x) => x.uses.every((u) => u.date >= "2026-12-24" && !(u.date === "2026-12-24" && u.slot === "lunch"))));
});
test("산 뒤에 식단이나 사람 수가 바뀌면 새로 필요한 만큼만 다시 나온다", () => {
  const day = (id: string) => ({ date: W, meals: [{ slot: "dinner" as const, menu: MENUS.find((m) => m.id === id)! }] }) as never;
  const list = (ds: string[], people = 1) => shoppingList(ds.map((id, i) => ({ ...(day(id) as object), date: `2026-12-2${i + 1}` }) as never), { ...EMPTY, people }, W, none).items.find((x) => x.name === "두부")!;
  const before = list(["d1"]), mark = { how: "bought" as const, uses: before.uses.map((u) => u.key) };
  assert.equal(missing(before, mark).length, 0);
  assert.equal(missing(list(["d1", "d10"]), mark).length, 1);
  assert.equal(missing(list(["d1"], 2), mark).length, 1);
});
test("양을 살 수 있는 단위로 보여 준다", () => {
  assert.equal(amount("두부", 1), "반 모쯤"); assert.equal(amount("두부", 3), "1모쯤"); assert.equal(amount("두부", 4), "1모 반쯤");
  assert.equal(amount("달걀", 5), "5개쯤"); assert.equal(amount("소고기", 3), "약 250g"); assert.equal(amount("통밀식빵", 1), "2장쯤"); assert.equal(amount("콩나물", 1), "1봉쯤");
});
test("보내는 글에 건강 정보가 없고, 깨진 저장값은 비운다", () => {
  const p = { ...EMPTY, care: ["sugar" as const], allergens: ["egg" as const], memo: "비밀" };
  const { items } = shoppingList(weekPlan(W, p), p, W, none), t = shareText("장보기", items.map((item) => ({ item, left: item.uses })), ["물"], 1);
  assert.ok(!/혈당|알레르기|비밀|- 달걀/.test(t) && t.includes("- 물"));
  assert.deepEqual(parseShop("{깨짐"), { marks: {}, extra: [] });
  assert.deepEqual(parseShop('{"marks":{"a":1},"extra":[3]}'), { marks: {}, extra: [] });
});
test("뺀 재료는 저장했다 읽어도 빠져 있고, 새 끼니에 필요해지면 다시 나온다", () => {
  const { items } = shoppingList(weekPlan(W, EMPTY), EMPTY, W, none), item = items[0], raw = { marks: { [item.name]: { how: "skip", uses: item.uses.map((u) => u.key) } }, extra: [] };
  const mark = parseShop(JSON.stringify(raw)).marks[item.name];
  assert.equal(mark.how, "skip"); assert.equal(missing(item, mark).length, 0);
  assert.equal(missing({ ...item, uses: [...item.uses, { ...item.uses[0], key: "새 끼니" }] }, mark).length, 1);
});
