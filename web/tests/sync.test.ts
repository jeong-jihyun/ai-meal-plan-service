import test from "node:test";
import assert from "node:assert/strict";
import { merge, mergeDocs, parseSynced, same, toDocs, toLocal } from "../lib/sync.ts";
import type { Json, Local } from "../lib/sync.ts";

const P = { v: 3, care: ["sugar"], quiet: false, clinicAvoid: [], memo: "나트륨 주의", allergens: ["egg"], otherAllergies: [], line: "매운 건 못 먹어요", dislikes: ["오이"], slots: ["lunch"], people: 2, maxMinutes: 0, budget: 0, wish: [], asked: true };
const L: Local = { profile: JSON.stringify(P), goal: "1800", hideKcal: "0", log: '{"2026-12-24:lunch":{"foods":[]},"2027-01-01:dinner":{"foods":[]}}', eaten: '["2026-12-20:lunch"]', picks: '{"a":"b"}', favs: '["사과"]' };

test("나눠 담았다가 되돌려도 같다", () => {
  const d = toDocs(L);
  assert.deepEqual(Object.keys(d).sort(), ["favs", "health", "log:2026-12", "log:2027-01", "picks", "taste", "view"]);
  const back = toLocal(d);
  assert.ok(same(JSON.parse(back.profile!), P)); assert.equal(back.goal, "1800"); assert.equal(back.hideKcal, "0");
  assert.deepEqual(Object.keys(JSON.parse(back.log!)).sort(), ["2026-12-20:lunch", "2026-12-24:lunch", "2027-01-01:dinner"]);
});
test("건강 정보는 health 묶음에만 있다", () => {
  const { health, ...rest } = toDocs(L), t = JSON.stringify(rest);
  for (const w of ["sugar", "egg", "나트륨", "매운", "1800", "quiet"]) assert.ok(JSON.stringify(health).includes(w) && !t.includes(w), w);
});
test("건강 정보가 없으면 설정을 만들지 않고 취향만 준다(알레르기를 없음으로 보지 않게)", () => {
  const { health: _, ...rest } = toDocs(L), l = toLocal(rest);
  assert.equal(l.profile, null); assert.ok(l.taste!.includes("오이"));
});
test("한쪽만 고치면 고친 쪽, 지운 것은 되살아나지 않는다", () => {
  const b = { x: 1, y: 1, z: 1 };
  assert.deepEqual(merge(b, { x: 2, y: 1, z: 1 }, { x: 1, y: 3, z: 1 }), { x: 2, y: 3, z: 1 });
  assert.deepEqual(merge(b, { x: 1, y: 1 }, b), { x: 1, y: 1 });
  assert.deepEqual(merge(b, b, { x: 1, y: 1 }), { x: 1, y: 1 });
  assert.deepEqual(merge(b, { x: 9, y: 1, z: 1 }, { x: 5, y: 1, z: 1 }), { x: 9, y: 1, z: 1 });
  assert.deepEqual(merge(b, { y: 1, z: 1 }, { x: 5, y: 1, z: 1 }), { x: 5, y: 1, z: 1 });
});
test("처음 합칠 때는 양쪽 것을 모두 남긴다", () => {
  assert.deepEqual(merge(undefined, { a: 1 }, { b: 2 }), { a: 1, b: 2 });
  assert.deepEqual(merge(undefined, { allergens: ["egg"] }, { allergens: ["shrimp"] }), { allergens: ["egg", "shrimp"] });
  assert.deepEqual(merge(undefined, undefined, { b: 2 }), { b: 2 }); assert.deepEqual(merge(undefined, ["가"], undefined), ["가"]);
});
test("두 기기에서 알레르기를 더하면 모두 남고, 한쪽에서 뺀 것은 빠진다", () => {
  assert.deepEqual(merge({ allergens: ["egg"] }, { allergens: ["egg", "milk"] }, { allergens: ["egg", "shrimp"] }), { allergens: ["egg", "milk", "shrimp"] });
  assert.deepEqual(merge({ allergens: ["egg", "milk"] }, { allergens: ["egg", "milk"] }, { allergens: ["egg"] }), { allergens: ["egg"] });
  assert.deepEqual(merge({ allergens: ["egg", "milk"] }, { allergens: ["egg"] }, { allergens: ["egg", "milk"] }), { allergens: ["egg"] });
});
test("내 음식은 이름으로 합친다", () => {
  const f = (name: string, kcal: number): Json => ({ name, kcal });
  assert.deepEqual(merge([f("국", 1), f("밥", 1)], [f("국", 2), f("밥", 1)], [f("국", 1), f("밥", 3), f("죽", 1)]), [f("국", 2), f("밥", 3), f("죽", 1)]);
  assert.deepEqual(merge([f("국", 1)], [f("국", 1)], []), []); assert.deepEqual(merge([f("국", 1)], [], [f("국", 1)]), []);
});
test("한 달 기록이 모두 지워져도 되살아나지 않고, 깨진 상태는 버린다", () => {
  assert.deepEqual(merge({ k: 1 }, undefined, { k: 1 }), {});
  for (const x of [null, "{", "3", '{"user":1}']) assert.equal(parseSynced(x), null);
});
test("설정이 아직 없는 새 기기는 두 번 맞춰도 서버의 취향과 건강 정보를 비우지 않는다", () => {
  const server = { taste: { people: 2 }, health: { allergens: ["egg"] }, favs: ["사과"], "log:2026-12": { k: 1 } };
  assert.deepEqual(mergeDocs({}, {}, server), server);
  assert.deepEqual(mergeDocs(server, {}, server), { ...server, "log:2026-12": {} });
});
