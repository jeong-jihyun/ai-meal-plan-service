// 흐름 시험: node scripts/check-flow.mjs [주소]
import { chromium } from "playwright";
const base = process.argv[2] ?? "http://localhost:3000";
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const errs = []; let bad = 0;
const ok = (n, v) => { if (!v) bad++; console.log(v ? "✅" : "❌", n); };
const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
p.setDefaultTimeout(8000);
p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
const btn = (name) => p.getByRole("button", { name, exact: true });
const title = (name) => p.getByRole("heading", { level: 1, name }).waitFor().then(() => true, () => false);
const says = (t) => p.locator(".error").filter({ hasText: t }).waitFor().then(() => true, () => false);
const HEALTH = "먼저 건강을 확인할게요", ALLERGY = "알레르기가 있나요?", TASTE = "취향을 알려 주세요";

// 1. 처음 설정
await p.goto(base); await p.locator(".demo").waitFor();
ok("처음 오면 예시 식단이 보임", (await p.locator(".meal").count()) === 4 && (await p.locator(".eat").count()) === 0);
await p.getByRole("link", { name: "내 식단 만들기" }).click();
ok("내 식단 만들기 → 설정", await title(HEALTH));
await btn("다음").click(); ok("답하지 않으면 넘어가지 않음", await says("18세"));
await btn("네").click(); await btn("다음").click(); ok("건강 항목도 꼭 답함", await says("해당하는"));
await p.getByLabel("해당하는 것이 없어요").check(); await btn("다음").click();
ok("알레르기 단계", await title(ALLERGY));
await btn("다음").click(); ok("알레르기도 꼭 답함", await says("알레르기를"));
await btn("새우").click();
const other = p.getByLabel("목록에 없는 재료");
await other.fill("계란"); await btn("다음").click(); ok("적다 만 재료가 있으면 알려 줌", await says("적던"));
await other.press("Enter");
ok("'계란'을 적으면 달걀이 골라짐", (await btn("달걀").getAttribute("aria-pressed")) === "true");
await btn("다음").click(); await title(TASTE);
await p.goBack(); await title(ALLERGY);
ok("뒤로 가도 고른 것이 남음", (await btn("새우").getAttribute("aria-pressed")) === "true");
await btn("다음").click(); await title(TASTE); await btn("버섯").click(); await btn("다음").click(); await title("준비됐어요");
await p.locator(".review summary").first().click();
const why = await p.locator(".why").first().innerText();
ok("뺀 메뉴와 이유", why.includes("달걀") && why.includes("버섯"));
await btn("식단 보기").click(); await p.locator(".meal").first().waitFor();
await p.goto(base + "/week"); await p.locator(".week").waitFor();
let text = await p.locator(".week").innerText(); await btn("다음 주").click(); text += await p.locator(".week").innerText();
ok("식단에 달걀 메뉴 없음", !text.includes("달걀"));
ok("확인 필요 표시", text.includes("성분 확인 필요"));

// 2. 오늘
const today = async () => { await p.goto(base); await p.locator(".meal").first().waitFor(); };
await today(); await p.locator(".eat").first().click();
ok("먹었어요가 달력 점에 표시", (await p.locator(".days i.ate").count()) === 1);
await p.reload(); await p.locator(".days i.ate").waitFor();
ok("새로고침해도 남아 있음", (await p.locator(".eat").first().getAttribute("aria-pressed")) === "true");
const last = p.locator(".days button").nth(6);
if (!(await last.getAttribute("aria-label")).includes("오늘")) {
  await last.click(); ok("앞날에는 '먹었어요'가 없음", (await p.locator(".eat").count()) === 0);
  await btn("오늘로").click(); ok("오늘로 돌아오기", await title("오늘의 끼니"));
}

// 3. 마이에서 바꾸기
const my = async () => { await p.goto(base + "/my"); await title("마이"); };
await my(); await p.getByRole("link", { name: "바꾸기" }).nth(1).click(); await title(TASTE);
await btn("간식").click(); await btn("저장").click(); await title("마이");
ok("끼니 바꾸기 저장", !(await p.locator(".kv").innerText()).includes("간식"));
await today(); ok("오늘 화면에서 간식이 빠짐", (await p.locator(".meal").count()) === 3);
await my(); await p.getByRole("switch").click(); await today();
ok("숫자 숨기기", !(await p.locator(".meals").innerText()).includes("kcal"));

// 4. 약을 먹는 사람: 막지 않고 직접 고르기
await my(); await p.getByRole("link", { name: "다시 답하기" }).click(); await title(HEALTH);
await btn("네").click(); await p.getByLabel("꾸준히 먹는 약이 있어요").check(); await btn("저장").click();
ok("직접 고르기 안내", await title("메뉴를 직접 골라 담게 도와드릴게요"));
await btn("계속하기").click(); await title("마이"); await p.goto(base); await p.locator(".meal").first().waitFor();
ok("첫 페이지가 열리고 빈 끼니가 보임", (await p.locator(".pick-btn").count()) === 3);
ok("의사·약사 확인 안내", (await p.locator(".check-note").first().innerText()).includes("약사"));
await p.getByRole("link", { name: "점심 메뉴 고르기" }).click(); await title("점심 고르기");
const list = await p.locator(".picks").innerText();
ok("고를 메뉴에 달걀·버섯 없음", !list.includes("달걀말이") && !list.includes("버섯") && !list.includes("비빔밥"));
await p.locator(".picks button").first().click(); await title("오늘의 끼니");
ok("고른 메뉴가 담김", (await p.locator(".pick-btn").count()) === 2);
await p.reload(); await p.locator(".meal").first().waitFor();
ok("새로고침해도 고른 메뉴 유지", (await p.locator(".pick-btn").count()) === 2);
await p.locator(".days button").nth(6).click(); await p.getByRole("link", { name: "저녁 메뉴 고르기" }).click(); await p.locator(".picks button").first().click();
ok("다른 날에 고르면 그날로 돌아옴", await p.locator(".days button").nth(6).and(p.locator("[aria-pressed=true]")).waitFor().then(() => true, () => false));
ok("어떤 항목인지 저장하지 않음", !(await p.evaluate(() => JSON.stringify(localStorage))).includes("약"));
await my(); await p.getByRole("link", { name: "다시 답하기" }).click(); await title(HEALTH);
await btn("네").click(); await p.getByLabel("임신 중이거나 수유 중이에요").check(); await btn("저장").click();
ok("임신·수유는 상담 안내", await title("자동 식단은 만들지 않을게요"));
await btn("확인했어요").click(); await p.getByRole("link", { name: "건강 확인 다시 답하기" }).click(); await title(HEALTH);
await btn("네").click(); await p.getByLabel("해당하는 것이 없어요").check(); await btn("저장").click(); await title(ALLERGY);
ok("다시 열 때 알레르기 이어서 확인, 전에 고른 것 유지", (await btn("새우").getAttribute("aria-pressed")) === "true");

// 5. 지우기, 18세 미만
await btn("다음").click(); await title(TASTE); await btn("건너뛰기").click(); await btn("식단 보기").click(); await p.locator(".meal").first().waitFor();
await my(); await btn("기록 지우기").click(); await btn("모두 지우기").click();
await p.locator(".demo").waitFor(); ok("지우면 예시 상태로", true);
ok("기기에 남은 기록 없음", (await p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("mealmap:")).length)) === 0);
await p.goto(base + "/setup"); await title(HEALTH); await btn("아니요").click(); await btn("다음").click();
ok("18세 미만은 자동 식단 없음", await title("자동 식단은 만들지 않을게요"));
ok("화면 오류 없음 " + errs.join("|"), errs.length === 0);
await b.close(); process.exit(bad ? 1 : 0);
