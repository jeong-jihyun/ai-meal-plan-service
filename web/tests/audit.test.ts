import test from "node:test";
import assert from "node:assert/strict";
import { auditCsv, auditRows, findRows } from "../lib/audit.ts";
import { MENUS } from "../lib/menus.ts";
import { EMPTY, judge } from "../lib/profile.ts";
import { ALLERGENS } from "../lib/allergens.ts";
const rows = auditRows();
test("점검표에 모든 메뉴가 있고 모르는 재료가 없다", () => { assert.equal(rows.length, MENUS.length); assert.deepEqual(rows.flatMap((r) => r.unknown), []); });
test("점검표의 알레르기 표시는 식단에서 빼고 확인하는 판단과 같다", () => {
  for (const r of rows) for (const { id } of ALLERGENS) {
    const v = judge(r.menu, { ...EMPTY, allergens: [id] }).status, mine = r.has.some((x) => x.id === id) ? "out" : r.may.some((x) => x.id === id) ? "check" : "fit";
    assert.equal(mine, v, `${r.name} ${id}`);
  }
});
test("재료, 끼니, 성분으로 찾는다", () => {
  assert.ok(findRows(rows, "두 부", "", "").every((r) => /두부/.test([r.name, ...r.menu.ingredients].join())));
  assert.ok(findRows(rows, "", "lunch", "egg").every((r) => r.menu.slot === "lunch" && [...r.has, ...r.may].some((x) => x.id === "egg"))); assert.equal(findRows(rows, "없는재료", "", "").length, 0);
});
test("파일은 줄마다 칸 수가 같다", () => {
  const lines = auditCsv(rows).slice(1).split("\r\n"), cols = (l: string) => l.replace(/"(?:[^"]|"")*"/g, "x").split(",").length;
  assert.equal(lines.length, rows.length + 1); assert.ok(lines.every((l) => cols(l) === 14));
});
