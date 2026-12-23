// 1단계 흐름 시험: node scripts/check-flow.mjs [주소]
import { chromium } from "playwright";
const base = process.argv[2] ?? "http://localhost:3000";
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
const errs = []; p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
let bad = 0; const ok = (n, v) => { if (!v) bad++; console.log(v ? "✅" : "❌", n); };
await p.goto(base);
ok("끼니 카드 4개", (await p.locator(".meal").count()) === 4);
ok("지금 끼니 1개 표시", (await p.locator(".meal.current").count()) === 1);
await p.getByRole("button", { name: "점심 먹었어요" }).click();
ok("먹었어요가 지도에 표시", (await p.locator(".map-days i.ate").count()) === 1);
await p.reload();
await p.waitForSelector(".map-days i.ate");
ok("새로고침해도 남아 있음", (await p.getByRole("button", { name: "점심 먹었어요" }).getAttribute("aria-pressed")) === "true");
await p.getByRole("button", { name: "점심 먹었어요" }).click();
ok("다시 누르면 취소", (await p.locator(".map-days i.ate").count()) === 0);
await p.locator(".meal summary").first().click();
ok("재료 펼치기", await p.locator(".meal details p").first().isVisible());
const days = p.locator(".map-days button"); const last = days.nth(6);
if (!(await last.getAttribute("aria-label")).includes("오늘")) {
  await last.click();
  ok("다른 날 보기 + 앞날은 '예정'", (await p.locator(".later").count()) === 4);
  await p.getByRole("button", { name: "오늘로" }).click();
  ok("오늘로 돌아오기", await p.getByRole("heading", { name: "오늘의 끼니" }).isVisible());
}
await p.getByRole("link", { name: "마이" }).click(); await p.getByRole("switch").click();
await p.getByRole("link", { name: "오늘", exact: true }).click(); await p.waitForSelector(".meal");
ok("숫자 숨기기: 오늘", !(await p.locator(".meals").innerText()).includes("kcal"));
await p.getByRole("link", { name: "주간", exact: true }).click(); await p.waitForSelector(".week");
ok("숫자 숨기기: 주간", !(await p.locator(".week").innerText()).includes("kcal"));
const before = await p.locator(".page-head p").innerText();
await p.getByRole("button", { name: "다음 주" }).click();
ok("다음 주 보기", (await p.locator(".page-head p").innerText()) !== before && (await p.locator(".day").count()) === 7);
ok("화면 오류 없음 " + errs.join("|"), errs.length === 0);
await b.close(); process.exit(bad ? 1 : 0);
