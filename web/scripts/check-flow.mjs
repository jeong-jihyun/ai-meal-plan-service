// 흐름 시험: node scripts/check-flow.mjs [주소]
import { chromium } from "playwright";
const base = process.argv[2] ?? "http://localhost:3000";
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const errs = []; let bad = 0;
const ok = (n, v) => { if (!v) bad++; console.log(v ? "✅" : "❌", n); };
const p = await (await b.newContext({ serviceWorkers: "block", viewport: { width: 390, height: 844 } })).newPage();
p.setDefaultTimeout(8000);
p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
const btn = (name) => p.getByRole("button", { name, exact: true });
const title = (name) => p.getByRole("heading", { level: 1, name }).waitFor().then(() => true, () => false);
const says = (t) => p.locator(".error").filter({ hasText: t }).waitFor().then(() => true, () => false);
const CARE = "어떤 식사 관리가 필요하세요?", ALLERGY = "알레르기가 있나요?", TASTE = "취향을 알려 주세요", WISH = "어떤 식사를 바라세요?";

// 1. 처음 설정
await p.goto(base); await p.locator(".demo").waitFor();
ok("처음 오면 예시 식단이 보임", (await p.locator(".meal").count()) === 4 && (await p.locator(".meal.open").count()) === 1 && (await p.locator(".eat").count()) === 0);
await p.getByRole("link", { name: "내 식단 만들기" }).click();
ok("내 식단 만들기 → 설정", await title(CARE));
await btn("다음").click(); ok("고르지 않으면 안내", await says("하나 이상"));
await p.getByLabel("혈압 관리").check(); await btn("다음").click();
ok("혈압을 골라도 막히지 않고 알레르기 단계로", await title(ALLERGY));
await btn("다음").click(); ok("알레르기는 꼭 답함", await says("알레르기를"));
await btn("새우").click();
const other = p.getByLabel("목록에 없는 재료");
await other.fill("계란"); await btn("다음").click(); ok("적다 만 재료가 있으면 알려 줌", await says("적던"));
await other.press("Enter");
ok("'계란'을 적으면 달걀이 골라짐", (await btn("달걀").getAttribute("aria-pressed")) === "true");
await btn("다음").click(); await title(TASTE);
await p.goBack(); await title(ALLERGY);
ok("뒤로 가도 고른 것이 남음", (await btn("새우").getAttribute("aria-pressed")) === "true");
await btn("다음").click(); await title(TASTE); await btn("버섯").click(); await btn("다음").click(); await title(WISH);
await p.getByLabel("한 줄로 적기").fill("매운 건 못 먹고 생선을 좋아해요, 오이는 싫어요, 당뇨가 있어요, 라라라"); await btn("다음").click(); await p.locator(".understood").waitFor();
let got = await p.locator(".understood").innerText();
ok("한 줄 말을 읽고 어떻게 이해했는지 먼저 보여 줌", (await title(WISH)) && got.includes("생선, 맵지 않게") && got.includes("오이") && got.includes("식사 관리 질문") && got.includes("라라라"));
ok("읽은 말이 고르기에 표시됨", (await btn("생선").getAttribute("aria-pressed")) === "true");
await p.getByLabel("아침이 바빠요").check(); await btn("다음").click(); await title("준비됐어요");
await p.locator(".review summary").first().click();
const why = await p.locator(".why").first().innerText();
ok("뺀 메뉴와 이유", why.includes("달걀") && why.includes("버섯"));
await btn("식단 보기").click(); await p.locator(".meal").first().waitFor();
await p.goto(base + "/week"); await p.locator(".week").waitFor();
let text = await p.locator(".week").innerText(); await btn("다음 주").click(); text += await p.locator(".week").innerText();
ok("식단에 달걀·버섯 메뉴 없음", !text.includes("달걀") && !text.includes("버섯"));
ok("적은 말대로 오이가 빠짐", !text.includes("오이"));
ok("혈압 초안에 국·찌개·김치 없음", !/찌개|미역국|곰탕|전골|김치|깍두기/.test(text));

// 2. 오늘
const today = async () => { await p.goto(base); await p.locator(".meal").first().waitFor(); };
const openMeal = async (n) => { const m = p.locator(".meal").nth(n); if (await m.locator(".more").count()) await m.locator(".more").click(); await m.locator(".box").waitFor(); return m; };
await today(); await (await openMeal(0)).locator(".eat").click();
ok("먹었어요가 달력 점에 표시", (await p.locator(".days i.ate").count()) === 1);
await p.reload(); await p.locator(".days i.ate").waitFor();
ok("새로고침해도 남아 있음", (await (await openMeal(0)).locator(".eat").getAttribute("aria-pressed")) === "true");
ok("펼친 끼니는 늘 하나", (await p.locator(".meal.open").count()) === 1);
const last = p.locator(".days button").nth(6);
if (!(await last.getAttribute("aria-label")).includes("오늘")) {
  await last.click(); ok("앞날에는 '먹었어요'가 없음", (await p.locator(".eat").count()) === 0);
  await btn("오늘로").click(); ok("오늘로 돌아오기", await title("오늘의 끼니"));
}

// 3. 마이에서 바꾸기
const my = async () => { await p.goto(base + "/my"); await title("마이"); };
await my(); await p.getByRole("link", { name: "바꾸기" }).nth(2).click(); await title(TASTE);
await btn("간식").click(); await btn("저장").click(); await title("마이");
ok("끼니 바꾸기 저장", !(await p.locator(".kv").innerText()).includes("간식"));
await today(); ok("오늘 화면에서 간식이 빠짐", (await p.locator(".meal").count()) === 3);
await p.goto(base + "/menu/d3"); await p.locator(".steps").waitFor(); const shown = (await p.locator("main").innerText()).includes("kcal");
await today(); const kcalOn = (await p.locator(".meals").innerText()).includes("kcal") && (await p.locator(".sum").innerText()).includes("합계");
await p.goto(base + "/week"); await p.locator(".week").waitFor(); ok("오늘·주간에 칼로리와 합계", kcalOn && (await p.locator(".day-sum").count()) === 7);
await my(); await p.getByRole("switch").click(); await today(); ok("숫자 숨기기면 오늘 화면에서도 사라짐", !(await p.locator(".today").innerText()).includes("kcal")); await p.goto(base + "/menu/d3"); await p.locator(".steps").waitFor();
ok("숫자 숨기기", shown && !(await p.locator("main").innerText()).includes("kcal"));

// 4. 바꾸기, 메뉴 상세, 길잡이
await p.goto(base); await p.locator(".meal").first().waitFor();
ok("관리 목적 안내가 보임", (await p.locator(".care-note").innerText()).includes("혈압"));
await p.locator(".days button").nth(6).click(); await (await openMeal(2)).getByRole("link", { name: "바꾸기" }).click(); await title("저녁 바꾸기");
const row = p.locator(".picks button[aria-pressed=false]").last(), name = await row.locator("b").first().innerText(); await row.click();
await p.locator(".meal").nth(2).filter({ hasText: name }).waitFor(); ok("다른 날 메뉴를 바꾸면 그날로 돌아와 반영", (await p.locator(".days button").nth(6).getAttribute("aria-pressed")) === "true");
await p.reload(); await p.locator(".meal").nth(2).filter({ hasText: name }).waitFor(); ok("새로고침해도 바꾼 메뉴 유지", true);
await (await openMeal(0)).getByRole("link", { name: "만드는 법" }).click(); await p.locator(".steps li").first().waitFor();
ok("만드는 법과 재료", (await p.locator(".steps li").count()) >= 2);
await p.getByRole("button", { name: "뒤로" }).click(); await title("의 끼니");
await p.locator(".guides a").first().click();
ok("내 관리 목적의 길잡이가 먼저, 출처 표시", (await title("혈압 관리")) && (await p.locator(".source a").count()) > 0);

// 5. 누구도 막히지 않음
for (const c of ["혈당 관리", "콜레스테롤 관리", "콩팥 관리", "임신·수유"]) {
  await my(); await p.getByRole("link", { name: "바꾸기" }).first().click(); await title(CARE);
  for (const box of await p.locator(".rows input:checked").all()) await box.uncheck();
  await p.getByLabel(c).check(); await btn("저장").click(); await title("마이");
  await p.goto(base); await p.locator(".meal").first().waitFor();
  ok(`${c}: 첫 페이지에 식단이 나옴`, (await p.locator(".meal:not(.empty)").count()) === 3);
}
await my(); await p.getByRole("link", { name: "바꾸기" }).first().click(); await title(CARE);
await p.getByLabel("병원에서 피하라고 한 음식").fill("두부"); await btn("넣기").click(); await p.getByLabel("열량 숫자와 줄이라는 말을 숨겨요").check(); await btn("저장").click(); await title("마이");
await p.goto(base + "/week"); await p.locator(".week").waitFor(); text = await p.locator(".week").innerText();
ok("병원에서 피하라고 한 음식이 빠짐", !text.includes("두부"));
ok("숫자 숨기기를 켜면 열량이 안 보임", !text.includes("kcal"));

// 답하지 않은 예전 사용자에게 권하고, 답하면 사라짐
await p.evaluate(() => { const v = JSON.parse(localStorage.getItem("mealmap:profile")); delete v.asked; delete v.wish; delete v.line; v.quiet = false; localStorage.setItem("mealmap:profile", JSON.stringify(v)); });
await p.goto(base); await p.locator(".ask").getByRole("link", { name: "답하기" }).click(); await title(WISH);
await btn("두부·콩").click(); await btn("저장").click(); await title("의 끼니"); await p.locator(".meal").first().waitFor();
ok("바라는 식사에 답하면 첫 페이지로 돌아오고 권유가 사라짐", (await p.locator(".ask").count()) === 0);
await p.goto(base + "/my"); await p.getByText("바라는 식사", { exact: true }).waitFor(); ok("마이에 바라는 식사 표시", (await p.locator("main").innerText()).includes("두부·콩"));
await p.evaluate(() => { const v = JSON.parse(localStorage.getItem("mealmap:profile")); v.quiet = true; localStorage.setItem("mealmap:profile", JSON.stringify(v)); });

// 먹은 기록
const setP = (o) => p.evaluate((o) => { const v = JSON.parse(localStorage.getItem("mealmap:profile")); localStorage.setItem("mealmap:profile", JSON.stringify({ ...v, ...o })); }, o), store = (k) => p.evaluate((k) => localStorage.getItem("mealmap:" + k), k);
await setP({ quiet: false }); await p.evaluate(() => { localStorage.setItem("mealmap:hideKcal", "0"); localStorage.removeItem("mealmap:log"); });
const num = async (l) => Number((await l.innerText()).replace(/\D/g, "")), big = () => num(p.locator(".big").first()), rowOf = (n) => p.locator(".slots li").filter({ has: p.locator("b", { hasText: new RegExp(`^${n}$`) }) }), dayPage = async () => { await p.goto(base + "/log"); await title("기록"); await p.locator(".slots").waitFor(); };
await dayPage(); ok("여섯 끼니 칸이 있음", (await p.locator(".slots li").count()) === 6 && (await big()) === 0);
await rowOf("점심").locator(".slot-row").click(); await title("점심"); await btn("식단대로 먹었어요").click(); const ate = p.locator(".ate-row"), n0 = await ate.count();
const nums = async () => (await ate.locator("small").allInnerTexts()).map((x) => Number(x.split("kcal")[0].replace(/\D/g, ""))), mealSum = () => num(p.locator(".card-head b").first()), same = async () => (await nums()).reduce((a, b) => a + b, 0) === (await mealSum());
ok("식단대로: 음식마다 칼로리, 합계가 맞음", n0 >= 1 && (await same()));
const k1 = (await nums())[0]; await ate.first().getByRole("button", { name: /줄이기$/ }).click(); ok("반 인분으로 줄이면 칼로리도 반", Math.abs((await nums())[0] - k1 / 2) <= 1 && (await same())); await ate.first().getByRole("button", { name: /늘리기$/ }).click();
const box = p.getByLabel("칼로리", { exact: true });
await ate.first().locator(".ate-main").click(); await box.fill("많이"); ok("숫자가 아니면 저장 못 함", await btn("저장").isDisabled()); await box.fill(""); await box.pressSequentially("123"); ok("입력칸 글자가 보이는 크기", (await p.locator("#kcal").evaluate((x) => parseFloat(getComputedStyle(x).fontSize))) >= 16);
await btn("저장").click(); ok("칼로리를 고치면 합계도 바뀜", (await nums())[0] === 123 && (await same()));
await ate.first().locator(".ate-main").click(); await p.getByRole("button", { name: /^원래 값/ }).click(); ok("원래 값으로 되돌림", (await nums())[0] === k1);
await ate.first().getByRole("button", { name: /빼기$/ }).click(); const less = (await ate.count()) === n0 - 1; await btn("되돌리기").click(); ok("빼고 되돌리기", less && (await ate.count()) === n0);
await btn("좋았어요").click();
await p.getByRole("link", { name: "음식 찾기" }).click(); await title("점심에 먹은 음식"); const findBox = p.getByLabel("음식 이름 찾기"), pick = (n) => p.getByRole("checkbox", { name: new RegExp(`^${n}`) });
await findBox.fill("짜장면"); await pick("자장면").click(); await findBox.fill("새우볶음밥"); ok("알레르기 재료가 든 음식을 알려 줌", (await pick("새우볶음밥").innerText()).includes("새우 확인")); await findBox.fill("사과"); await pick("사과").click(); await btn("사과 늘리기").click();
ok("여러 음식을 골라 합계 보기", (await p.locator(".float").innerText()).includes("2가지 남기기, 947kcal"));
await findBox.fill("엄마표 뚝딱"); await p.getByRole("link", { name: /내 음식으로 만들기/ }).click(); await title("새 음식"); ok("없는 음식은 이름을 이어받아 만들기", (await p.getByLabel("음식 이름").inputValue()) === "엄마표 뚝딱" && (await btn("저장").isDisabled()));
await p.getByLabel("1인분 칼로리").fill("120"); await p.getByLabel("탄수화물").fill("9"); ok("영양소는 셋 다 적거나 비움", await btn("저장").isDisabled()); await p.getByLabel("지방").fill("4"); await p.getByLabel("단백질").fill("8"); await btn("저장").click(); await title("점심에 먹은 음식");
ok("돌아와도 고르던 음식이 남아 있음", (await p.locator(".float").innerText()).includes("2가지")); await btn("내 음식").click(); await pick("엄마표 뚝딱").click(); await p.locator(".float .btn").click(); await p.getByRole("link", { name: "음식 찾기" }).waitFor();
ok("세 가지가 한꺼번에 남음", (await ate.count()) === n0 + 3 && (await same()));
await p.getByRole("link", { name: "내 식사로 저장" }).click(); await title("새 식사"); await p.getByLabel("식사 이름").fill("든든한 점심"); await btn("저장").click(); await title("점심");
await p.goto(base + "/log/meal?slot=night"); await title("저녁 간식"); await btn("내 식사").click(); await pick("든든한 점심").click(); await p.locator(".float .btn").click(); await ate.first().waitFor(); ok("내 식사를 한 번에 남김", (await ate.count()) === n0 + 3);
await btn("끼니 지우기").click(); await p.locator(".ways").waitFor(); ok("끼니 지우기", (await ate.count()) === 0);
await btn("칼로리만 적기").click(); await box.fill("300"); await btn("저장").click(); await ate.first().waitFor(); ok("칼로리만 적기", (await mealSum()) === 300);
await p.goto(base + "/log/find?slot=am"); await title("오전 간식에 먹은 음식"); await btn("최근").click(); ok("최근에 먹은 음식", (await pick("자장면").count()) === 1 && (await pick("칼로리만").count()) === 0); await btn("자장면 즐겨찾기").click(); await btn("즐겨찾기").click(); ok("별을 누르면 즐겨찾기에 모임", (await pick("자장면").count()) === 1);
ok("최근 검색이 남음", (await p.locator(".chip.word").count()) >= 2); await btn("모두 삭제").click(); ok("최근 검색 모두 삭제", (await p.locator(".chip.word").count()) === 0);
await p.goto(base + "/log/meal?slot=am"); await title("오전 간식"); await btn("건너뛰기").click(); await dayPage(); ok("건너뛴 끼니 표시", (await rowOf("오전 간식").innerText()).includes("건너뛰었어요"));
const t0 = await big(); ok("하루 합계 = 끼니 합", (await p.locator(".slots strong").allInnerTexts()).reduce((a, x) => a + Number(x.replace(/\D/g, "")), 0) === t0 && (await p.locator(".nuts dd").first().innerText()) !== "-");
ok("목표는 적기 전에는 없음", (await p.locator(".goal-bar").count()) === 0); await btn("하루 목표 적기").click(); await p.getByLabel("하루 목표").fill("800"); ok("너무 낮은 목표는 저장 못 함", await btn("저장").isDisabled()); await p.getByLabel("하루 목표").fill("1800"); await btn("저장").click(); ok("적은 목표만 막대로 보임", (await p.locator(".goal-bar").count()) === 1);
const [y, m, d] = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10).split("-"), shiftDay = async () => p.evaluate(([from, to]) => { const l = JSON.parse(localStorage.getItem("mealmap:log")); for (const k of Object.keys(l)) if (k.startsWith(to)) l[k.replace(to, from)] = l[k]; for (const k of Object.keys(l)) if (k.startsWith(to)) delete l[k]; localStorage.setItem("mealmap:log", JSON.stringify(l)); }, [new Date(Date.UTC(+y, m - 1, +d - 1)).toISOString().slice(0, 10), `${y}-${m}-${d}`]);
await shiftDay(); await p.goto(base + "/log/meal?slot=lunch"); await title("점심"); await btn("어제와 같게").click(); await ate.first().waitFor(); ok("어제와 같게", (await ate.count()) === n0 + 3);
await p.goto(base + "/log/week"); await title("지난 7일"); await btn("미리 보기").click(); ok("지난 7일: 평균과 보낼 글", (await big()) > 0 && (await p.locator(".report").innerText()).includes("자장면") && !(await p.locator(".report").innerText()).includes("알레르기"));
await dayPage(); await btn("하루 전").click(); ok("하루 전으로 이동", (await p.locator(".day-pill").innerText()) === "어제" && (await rowOf("점심").innerText()).includes("자장면"));
await p.goto(base + "/log?date=9999-99-99"); await p.locator(".slots").waitFor(); ok("이상한 날짜 주소는 오늘로", (await p.locator(".day-pill").innerText()) === "오늘");
await p.goto(base + "/log/food?name=" + encodeURIComponent("엄마표 뚝딱")); await title("내 음식 고치기"); await btn("이 음식 지우기").click(); await btn("지우기").click(); await p.waitForTimeout(200); ok("내 음식 지우기", (await store("foods")) === "[]");
await setP({ quiet: true }); await dayPage(); let plain = await p.locator("main").innerText(); await p.goto(base + "/log/meal?slot=lunch"); await ate.first().waitFor(); plain += await p.locator("main").innerText(); await p.goto(base + "/log/week"); await title("지난 7일"); await btn("미리 보기").click(); plain += await p.locator("main").innerText(); ok("숫자를 숨기면 기록 어디에도 숫자가 없음", !plain.includes("kcal") && !plain.includes("탄수화물") && !plain.includes("목표"));
await p.goto(base + "/menu/l12"); await setP({ quiet: false }); await p.reload(); await p.locator(".steps").waitFor(); await p.getByRole("button", { name: "잡곡밥 칼로리 고치기" }).click(); await box.fill("200"); await btn("저장").click();
const l12 = (await p.locator(".page-head").innerText()).includes("합계 약 450kcal"); await p.goto(base + "/menu/b9"); await p.locator(".steps").waitFor();
ok("음식 칼로리를 고치면 그 음식이 든 다른 메뉴도 바뀜", l12 && (await p.locator(".page-head").innerText()).includes("합계 약 340kcal")); await p.getByRole("button", { name: "잡곡밥 칼로리 고치기" }).click(); await p.getByRole("button", { name: /^원래 값/ }).click();
await setP({ quiet: true }); await p.evaluate(() => localStorage.removeItem("mealmap:log"));

// 장보기
await p.goto(base + "/shop"); await p.getByRole("button", { name: "다음 주" }).click(); await p.locator(".goods").first().waitFor();
const sum = () => p.locator(".shop-sum b").innerText(), first = p.locator(".aisle .buy input").first(), item = (await first.getAttribute("aria-label")).replace(" 샀어요", "");
ok("장보기: 병원에서 피하라고 한 재료가 없음", !(await p.locator(".good-name b").allInnerTexts()).some((x) => x.includes("두부")));
const order = () => p.locator(".swipe:not(.extra) .good-name b").allInnerTexts(), before = await order();
await p.locator(".swipe > li").first().locator(".uses").click(); await p.waitForTimeout(400); ok("줄을 누르면 체크만 되고 자리는 그대로", (await first.isChecked()) && (await sum()).includes("1개 준비") && (await order()).join() === before.join() && (await p.locator(".cut").count()) === 0);
await p.locator(".have").first().click(); await p.locator(".swipe").getByText("집에 있음").waitFor(); ok("집에 있는 재료 표시, 자리는 그대로", (await sum()).includes("2개 준비") && (await order()).join() === before.join());
await p.getByLabel("더 살 것 적기").fill("키친타월"); await btn("넣기").click(); await p.locator(".extra").getByText("키친타월").waitFor();
await p.reload(); await p.getByRole("button", { name: "다음 주" }).click(); await p.locator(".swipe .off").first().waitFor(); ok("새로고침해도 장보기 표시 유지", (await sum()).includes("2개 준비") && (await p.locator(".extra").innerText()).includes("키친타월"));
await p.getByLabel(item + " 샀어요").click(); await p.waitForTimeout(200); ok("잘못 누른 것을 되돌림", (await sum()).includes("1개 준비"));

// 장보기: 옆으로 밀어 빼기 (마우스, 그다음 손가락)
const good = (n) => p.locator(".swipe > li").filter({ has: p.getByText(n, { exact: true }) });
const slide = async (n, dx, dy = 0) => { const r = good(n); await r.scrollIntoViewIfNeeded(); const c = await r.boundingBox(), x = c.x + c.width / 2, y = c.y + c.height / 2; await p.mouse.move(x, y); await p.mouse.down(); for (let i = 1; i <= 8; i++) { await p.mouse.move(x + dx * i / 8, y + dy * i / 8); await p.waitForTimeout(25); } await p.mouse.up(); await p.waitForTimeout(350); };
const all0 = Number((await sum()).match(/^\d+/)[0]), names = await p.locator(".swipe:not(.extra) .good-name b:not(.off)").allInnerTexts();
await slide(names[0], -60); ok("조금만 밀면 그대로 있고 체크되지 않음", (await good(names[0]).count()) === 1 && !(await p.getByLabel(names[0] + " 샀어요").isChecked()));
await slide(names[0], 5, 60); ok("위아래로 움직이면 빠지지 않음", (await good(names[0]).count()) === 1);
await slide(names[0], -200); ok("왼쪽으로 밀면 목록에서 빠지고 개수도 줄어듦", (await good(names[0]).count()) === 0 && (await sum()).startsWith(`${all0 - 1}개`));
await btn("되돌리기").click(); ok("되돌리기를 누르면 돌아옴", (await good(names[0]).count()) === 1 && (await sum()).startsWith(`${all0}개`));
await slide(names[0], 200); await slide(names[1], -200); ok("오른쪽으로 밀어도, 연달아 밀어도 빠짐", (await good(names[0]).count()) === 0 && (await good(names[1]).count()) === 0);
await slide("키친타월", -200); const gone = (await good("키친타월").count()) === 0; await btn("되돌리기").click(); ok("직접 적은 것도 밀어서 빼고 되돌림", gone && (await good("키친타월").count()) === 1);
await p.reload(); await p.getByRole("button", { name: "다음 주" }).click(); await p.locator(".cut summary").click(); ok("새로고침해도 빠져 있고 '뺀 재료'에 모임", (await p.locator(".cut li").count()) === 2 && (await good(names[0]).count()) === 0);
await btn(names[0] + " 다시 넣기").click(); await btn(names[1] + " 다시 넣기").click(); ok("뺀 재료를 다시 넣음", (await good(names[0]).count()) === 1 && (await sum()).startsWith(`${all0}개`));
await btn(names[0] + " 목록에서 빼기").click(); ok("키보드로도 빼고 되돌림", await p.waitForFunction(() => document.activeElement?.textContent === "되돌리기").then(() => true, () => false)); await btn("되돌리기").click();
{
  const t = await (await b.newContext({ serviceWorkers: "block", viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, storageState: await p.context().storageState() })).newPage(), cdp = await t.context().newCDPSession(t);
  await t.goto(base + "/shop"); await t.getByRole("button", { name: "다음 주" }).click(); const r = t.locator(".swipe > li").first(), n = await r.locator("b").innerText(); await r.scrollIntoViewIfNeeded(); const c = await r.boundingBox(), y = c.y + c.height / 2;
  const touch = (type, x, yy = y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y: yy }] });
  await r.tap(); await t.waitForTimeout(400); const tapped = (await r.locator("b").innerText()) === n && (await r.locator("input").isChecked()); await r.tap(); await t.waitForTimeout(400);
  ok("손가락으로 누르면 체크만 되고, 다시 누르면 풀림", tapped && !(await r.locator("input").isChecked()) && (await t.locator(".cut").count()) === 0);
  if (process.env.SHOT) { await r.tap(); await t.locator(".have").nth(1).tap(); await t.waitForTimeout(300); await t.screenshot({ path: process.env.SHOT.replace(".png", "-tap.png") }); await r.tap(); }
  await touch("touchStart", 300); for (let x = 285; x >= 90; x -= 15) { await touch("touchMove", x); await t.waitForTimeout(16); }
  if (process.env.SHOT) await t.screenshot({ path: process.env.SHOT });
  await touch("touchEnd"); await t.waitForTimeout(400); ok("손가락으로 밀어서 뺌", (await t.locator(".snackbar").innerText()).includes(n) && (await t.locator(".cut summary").innerText()).includes("1"));
  if (process.env.SHOT) await t.screenshot({ path: process.env.SHOT.replace(".png", "-2.png") });
  await t.context().close();
}

// 근처에서 먹기: 카카오 대신 저장해 둔 예시로 답한다
{
  const { readFileSync } = await import("node:fs"), file = JSON.parse(readFileSync("tests/fixtures/near.json", "utf8")), asks = []; let mode = "ok";
  const c = await b.newContext({ serviceWorkers: "block", viewport: { width: 390, height: 844 }, storageState: await p.context().storageState(), geolocation: { latitude: 37.36713, longitude: 127.10629 }, permissions: ["geolocation"] }), n = await c.newPage(); n.setDefaultTimeout(8000);
  await c.route("**/api/near", (r) => { const a = r.request().postDataJSON(); asks.push(a); return mode === "ok" ? r.fulfill({ json: { place: a.text ? file.place : null, found: file.found.filter((f) => a.eats.includes(f.eat)) } }) : r.fulfill({ status: mode === "where" ? 200 : 502, json: { error: mode } }); });
  const say = (t) => n.getByText(t).first().waitFor().then(() => true, () => false), b2 = (name) => n.getByRole("button", { name, exact: true });
  await n.goto(base + "/"); await n.getByRole("link", { name: /근처에서 먹기/ }).click(); await n.getByRole("heading", { level: 1, name: "근처에서 먹기" }).waitFor(); ok("오늘 화면에서 근처에서 먹기로 감", true);
  await b2("점심").click(); await n.waitForTimeout(300); ok("회사를 적기 전에는 아무것도 보내지 않음", !asks.length);
  await n.getByLabel("회사 주소나 건물 이름").fill("분당구 예시로 1"); await b2("찾기").click(); await n.locator(".eat-out").first().waitFor(); ok("회사를 적으면 점심에 맞는 음식점이 나옴", asks.at(-1).text === "분당구 예시로 1" && (await n.locator(".eat-out li").count()) > 3 && (await say("예시빌딩")));
  ok("보내는 것은 음식 번호와 위치뿐", Object.keys(asks.at(-1)).sort().join() === "eats,radius,text"); const lunch = asks.at(-1).eats.join();
  await b2("저녁").click(); await n.waitForTimeout(500); ok("저녁을 고르면 저녁에 맞게 다시 찾음", asks.at(-1).eats.join() !== lunch); await b2("아침").click(); await n.waitForTimeout(500); ok("아침도 찾음", (await n.locator(".eat-out").count()) > 0);
  ok("위치는 카카오맵으로 열림", /^https:\/\/place\.map\.kakao\.com\/\d+$/.test(await n.locator(".eat-out li a").first().getAttribute("href")));
  await b2("500m 안").click(); await n.waitForTimeout(400); ok("거리를 바꿈", asks.at(-1).radius === 500);
  await b2("지금 있는 곳에서").click(); await say("내 위치 근처"); await n.waitForTimeout(400); ok("지금 있는 곳은 뭉뚱그려 보내고 저장하지 않음", asks.at(-1).x === 127.106 && asks.at(-1).y === 37.367 && !asks.at(-1).text && !(await n.evaluate(() => JSON.stringify(localStorage))).includes("127.10"));
  await n.reload(); await n.locator(".eat-out").first().waitFor(); ok("다시 열면 회사를 기억함", asks.at(-1).text === "분당구 예시로 1");
  mode = "where"; await b2("2km 안").click(); ok("위치를 못 찾으면 알려 줌", await say("이 위치를 찾지 못했어요")); mode = "key"; await b2("500m 안").click(); ok("준비 전이면 알려 줌", await say("음식점 찾기를 준비하고")); mode = "ok"; await b2("다시 찾기").click(); ok("다시 찾기", await n.locator(".eat-out").first().waitFor().then(() => true, () => false));
  await b2("회사 바꾸기").click(); await b2("회사 지우기").click(); ok("회사를 지우면 남지 않음", (await n.evaluate(() => localStorage.getItem("mealmap:work"))) === null && (await n.getByLabel("회사 주소나 건물 이름").isVisible()));
  await c.clearPermissions(); await b2("지금 있는 곳에서 찾기").click(); ok("위치를 막아 두면 방법을 알려 줌", await say(/위치를 허용하거나|알아내지 못했어요/)); await c.close();
}

// 6. 건강 식단 뉴스 (저장해 둔 예시로, 그다음 못 불러온 경우)
let feed = await (await import("node:fs/promises")).readFile(new URL("../tests/fixtures/news.json", import.meta.url), "utf8");
await p.route("**/api/news", (r) => r.fulfill({ body: feed, contentType: "application/json" }));
await p.goto(base); await p.locator(".news-list b").first().waitFor();
ok("첫 페이지에 뉴스 3개, 원문은 두 기관 주소", (await p.locator(".news-list a").count()) === 3 && (await p.locator(".news-list a").evaluateAll((a) => a.every((x) => /^https:\/\/www\.(mfds|kdca)\.go\.kr\//.test(x.href) && x.target === "_blank"))));
ok("숫자를 숨긴 사람에게 체중 소식이 안 보임", !(await p.locator(".news").innerText()).includes("체중"));
await p.locator(".news").getByRole("link", { name: "전체 보기" }).click(); await title("건강 식단 뉴스"); await p.locator(".news-list b").first().waitFor();
const all = await p.locator(".news-list a").count(); await btn("식중독").click();
ok("뉴스 종류로 골라 보기", all > 3 && (await p.locator(".news-list em").allInnerTexts()).every((x) => x === "식중독"));
await p.getByRole("link", { name: "오늘 화면으로" }).click(); await title("의 끼니"); ok("뉴스에서 첫 페이지로 돌아옴", true);
feed = JSON.stringify({ items: [], failed: ["식약처", "질병관리청"] }); await p.goto(base); await p.locator(".news-empty").waitFor();
ok("뉴스를 못 불러와도 식단은 나오고 기관 링크를 줌", (await p.locator(".meal").count()) >= 3 && (await p.locator(".news-empty a").count()) === 2);

// 7. 지우기
await my(); await btn("기록 지우기").click(); await btn("모두 지우기").click(); await p.locator(".demo").waitFor(); ok("지우면 예시 상태로", true);
ok("기기에 남은 기록 없음", (await p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("mealmap:")).length)) === 0);
ok("화면 오류 없음 " + errs.join("|"), errs.length === 0);
await b.close(); process.exit(bad ? 1 : 0);
