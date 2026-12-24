import test from "node:test";
import assert from "node:assert/strict";
import { EATS, eatsOf, wants } from "../lib/eatout.ts";
import { findNear, parseAsk } from "../lib/near.ts";
import { MENUS } from "../lib/menus.ts";
import { EMPTY } from "../lib/profile.ts";
import { ALLERGENS } from "../lib/allergens.ts";
const D = "2026-12-24";
test("간식 말고 모든 메뉴에 밖에서 먹을 음식 짝이 있다", () => {
  for (const m of MENUS) if (m.slot !== "snack") assert.ok(eatsOf(m).length, m.name);
  for (const e of EATS) for (const id of e.menus) assert.ok(MENUS.some((m) => m.id === id), id);
});
test("주재료에 알레르기가 있으면 빼고, 흔히 들어가면 물어보라고 알린다", () => {
  for (const { id } of ALLERGENS) for (const s of ["breakfast", "lunch", "dinner"] as const) for (const w of wants({ ...EMPTY, allergens: [id] }, s, D, {}, 99)) {
    assert.ok(!w.eat.core.includes(id), `${id} ${w.eat.name}`); assert.equal(w.ask.length > 0, w.eat.usual.includes(id));
  }
});
test("그날 식단 메뉴가 먼저 나오고, 짧은 조리 시간을 골라도 줄지 않는다", () => {
  const w = wants(EMPTY, "lunch", D, { [`${D}:lunch`]: "l2" }); assert.equal(w[0].eat.id, "salmon"); assert.ok(w[0].today && w.length <= 6);
  assert.deepEqual(wants({ ...EMPTY, maxMinutes: 5 }, "dinner", D, {}, 99).length, wants(EMPTY, "dinner", D, {}, 99).length);
});
test("싫어하는 음식과 임신 중 날것은 나오지 않는다", () => {
  assert.ok(!wants({ ...EMPTY, dislikes: ["연어"] }, "lunch", D, {}, 99).some((w) => w.eat.id === "salmon"));
  assert.ok(!wants({ ...EMPTY, care: ["pregnancy"] }, "lunch", D, {}, 99).some((w) => w.eat.id === "salmon"));
});
test("받은 말을 가려낸다", () => {
  const ok = { eats: ["pasta"], radius: 500 };
  assert.ok(parseAsk({ ...ok, text: "분당구 불정로 6" })); assert.ok(parseAsk({ ...ok, x: 127.1, y: 37.3 }));
  for (const bad of [null, 1, {}, { ...ok, text: " " }, { ...ok, x: 0, y: 0 }, { ...ok, x: "127", y: "37" }, { ...ok, radius: 9000, text: "회사" }, { eats: ["아무거나"], radius: 500, text: "회사" }]) assert.equal(parseAsk(bad), null);
});
const doc = (id: string, name: string, kind: string, d: number, url = `http://place.map.kakao.com/${id}`) => ({ id, place_name: name, category_name: `음식점 > ${kind}`, distance: String(d), road_address_name: "길 1", place_url: url, x: "127.1", y: "37.3" });
test("이름이나 분류가 맞는 곳만, 가까운 순서로, 같은 가게는 한 번만", async () => {
  const seen: string[] = [], r = await findNear(parseAsk({ eats: ["bibimbap", "barley"], radius: 1000, text: "우리 회사" })!, async (p) => {
    const u = new URL(p, "http://x"), q = u.searchParams.get("query")!; seen.push(p);
    if (p.includes("address.json")) return { status: 200, body: { documents: [] } };
    if (q === "우리 회사") return { status: 200, body: { documents: [{ place_name: "우리 회사", address_name: "정자동 1", x: "127.1", y: "37.3" }] } };
    assert.equal(u.searchParams.get("radius"), "1000");
    return { status: 200, body: { documents: q === "비빔밥" ? [doc("1", "가까운 한식집", "한식", 50), doc("3", "비빔밥집", "한식", 400), doc("2", "전주비빔밥", "한식", 200)] : [doc("2", "전주비빔밥", "한식", 200), doc("4", "보리밥집", "한식", 90, "javascript:alert(1)")] } };
  });
  assert.ok("found" in r); assert.equal(r.place!.name, "우리 회사"); assert.deepEqual(r.found[0].spots.map((s) => [s.id, s.sure]), [["2", true], ["3", true]]);
  assert.deepEqual(r.found[1].spots.map((s) => s.id), ["4"]); assert.equal(r.found[1].spots[0].url, ""); assert.equal(r.found[0].spots[0].url, "https://place.map.kakao.com/2"); assert.equal(seen.length, 4);
});
test("딱 맞는 가게가 없으면 가까운 두 곳만 확인하라고 보여 준다", async () => {
  const r = await findNear(parseAsk({ eats: ["barley"], radius: 1000, x: 127.1, y: 37.3 })!, async () => ({ status: 200, body: { documents: [doc("1", "오리집", "오리", 300), doc("2", "고깃집", "육류", 100), doc("3", "한식집", "한식", 200)] } }));
  assert.ok("found" in r); assert.deepEqual(r.found[0].spots.map((s) => [s.id, s.sure]), [["2", false], ["3", false]]);
});
test("횟집, 아이스크림, 술집은 권하지 않는다", async () => {
  const r = await findNear(parseAsk({ eats: ["codsoup", "yogurt"], radius: 1000, x: 127.1, y: 37.3 })!, async () => ({ status: 200, body: { documents: [doc("1", "회뜨는집", "한식 > 해물,생선 > 회", 50), doc("2", "요거트아이스크림집", "간식 > 아이스크림", 60), doc("3", "오징어랑세꼬시", "한식", 70), doc("4", "매운탕집", "한식 > 해물,생선", 80), doc("5", "포차", "술집", 90), doc("6", "마구로", "일식 > 참치회", 20), doc("7", "이레", "일식 > 초밥,롤", 30)] } }));
  assert.ok("found" in r); assert.deepEqual(r.found.map((f) => f.spots.map((s) => s.id)), [["4"], []]);
});
test("못 찾은 위치, 막힌 키, 한도 넘음을 구분한다", async () => {
  const ask = parseAsk({ eats: ["pasta"], radius: 500, text: "없는 곳" })!, by = (status: number, body: unknown) => findNear(ask, async () => ({ status, body }));
  assert.deepEqual(await by(200, { documents: [] }), { error: "where" }); assert.deepEqual(await by(403, {}), { error: "key" }); assert.deepEqual(await by(400, { code: -10 }), { error: "full" }); assert.deepEqual(await by(429, null), { error: "full" }); assert.deepEqual(await by(500, null), { error: "fail" });
  assert.deepEqual(await findNear(ask, async () => { throw new Error("끊김"); }), { error: "fail" });
});
