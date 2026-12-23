import test from "node:test";
import assert from "node:assert/strict";
import { parseLog, weekGroups } from "../lib/log.ts";

test("예전 '먹었어요' 목록을 이어 쓰고, 새 기록이 먼저다", () => {
  const log = parseLog('{"2026-12-24:lunch":{"menu":"l1","feel":"good"}}', '["2026-12-24:lunch","2026-12-23:dinner","엉뚱한 값"]');
  assert.deepEqual(log, { "2026-12-24:lunch": { menu: "l1", feel: "good" }, "2026-12-23:dinner": {} });
});
test("깨진 값과 모르는 메뉴는 버리되 먹었다는 표시는 남긴다", () => {
  assert.deepEqual(parseLog("{깨짐", "[깨짐"), {});
  assert.deepEqual(parseLog("null", null), {});
  assert.deepEqual(parseLog('{"2026-12-24:lunch":{"menu":"없음","feel":"x"},"나쁜키":{},"2026-12-24:dinner":{"text":"  "},"2026-12-24:snack":3}', null), { "2026-12-24:lunch": {}, "2026-12-24:dinner": {} });
  assert.equal(parseLog(`{"2026-12-24:lunch":{"text":"${"가".repeat(50)}"}}`, null)["2026-12-24:lunch"].text!.length, 30);
});
test("식품군은 그 주에 메뉴로 남긴 끼니만 요일별로 센다", () => {
  const g = weekGroups({ "2026-12-21:lunch": { menu: "l10" }, "2026-12-22:lunch": { text: "국밥" }, "2026-12-28:lunch": { menu: "l1" } }, "2026-12-21");
  assert.deepEqual(g.find((x) => x.id === "veg")!.days, [true, false, false, false, false, false, false]);
  assert.ok(g.find((x) => x.id === "protein")!.days.every((x) => !x));
});
