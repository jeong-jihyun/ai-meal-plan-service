// 로그인과 저장 시험: 흉내 서버(4000)와 브라우저 두 대로 본다. 진짜 서버에는 쓰지 않는다.
// 사용: NEXT_PUBLIC_SUPABASE_URL=http://localhost:4000 npm run build && npx next start  →  node scripts/check-account.mjs
import http from "node:http";
import { chromium } from "playwright";
const base = process.argv[2] ?? "http://localhost:3000", errs = []; let bad = 0, down = false;
const ok = (n, v) => { if (!v) bad++; console.log(v ? "✅" : "❌", n); };
const voice = { n: 0, list: [], leak: false }, db = {}, me = (r) => { try { return JSON.parse(Buffer.from((r.headers.authorization ?? "").split(".")[1], "base64url").toString()).sub; } catch { return null; } };
const session = (email) => { const id = `id-${email}`, exp = Math.floor(Date.now() / 1000) + 3600, b = (o) => Buffer.from(JSON.stringify(o)).toString("base64url"); return { access_token: `${b({ alg: "HS256", typ: "JWT" })}.${b({ sub: id, exp, role: "authenticated" })}.x`, token_type: "bearer", expires_in: 3600, expires_at: exp, refresh_token: email, user: { id, aud: "authenticated", email, app_metadata: { provider: "email" }, user_metadata: { name: email.split("@")[0] }, created_at: "2026-12-24T00:00:00Z" } }; };
http.createServer((q, s) => {
  let raw = ""; q.on("data", (c) => (raw += c)); q.on("end", () => {
    s.setHeader("Access-Control-Allow-Origin", "*"); s.setHeader("Access-Control-Allow-Headers", "*"); s.setHeader("Access-Control-Allow-Methods", "*"); s.setHeader("Content-Type", "application/json");
    const send = (c, v) => { s.statusCode = c; s.end(v === undefined ? "" : JSON.stringify(v)); };
    if (q.method === "OPTIONS") return send(200, {}); if (down) return q.socket.destroy();
    const u = new URL(q.url, "http://x"), b = raw ? JSON.parse(raw) : {}, id = me(q), my = id && (db[id] ??= { kinds: new Set(), rows: {} });
    if (u.pathname === "/auth/v1/otp") return send(200, {});
    if (u.pathname === "/auth/v1/verify") return b.token === "123456" ? send(200, session(b.email)) : send(403, { code: "otp_expired", message: "x" });
    if (u.pathname === "/auth/v1/token") return send(200, session(b.refresh_token)); if (u.pathname === "/auth/v1/logout") return send(204);
    if (u.pathname === "/rest/v1/rpc/meal_feedback_send") { if (q.headers.authorization) voice.leak = true; voice.list.unshift({ id: ++voice.n, kind: b.p_kind, body: b.p_body, done: false, created_at: new Date().toISOString() }); return send(204); }
    if (!my) return send(401, { code: "42501", message: "x" });
    const boss = id === "id-boss@test.kr";
    if (u.pathname === "/rest/v1/rpc/meal_is_admin") return send(200, boss);
    if (u.pathname === "/rest/v1/rpc/meal_admin_stats") return boss ? send(200, { people: 3, today: 1, week: 2, month: 3, health: 1, unread: voice.list.filter((x) => !x.done).length, days: [{ day: "2026-12-24", n: 1 }] }) : send(403, { code: "42501", message: "x" });
    if (u.pathname === "/rest/v1/meal_feedback") { if (!boss) return send(200, []); const k = Number((u.searchParams.get("id") ?? "").replace("eq.", "")); if (q.method === "PATCH") voice.list.find((x) => x.id === k).done = b.done; if (q.method === "DELETE") voice.list = voice.list.filter((x) => x.id !== k); return q.method === "GET" ? send(200, voice.list) : send(204); }
    if (u.pathname === "/rest/v1/meal_consents") { if (q.method === "GET") return send(200, [...my.kinds].map((kind) => ({ kind }))); for (const x of [b].flat()) my.kinds.add(x.kind); return send(201); }
    if (u.pathname === "/rest/v1/meal_data") return send(200, Object.entries(my.rows).map(([key, r]) => ({ key, ...r })));
    if (u.pathname === "/rest/v1/rpc/meal_withdraw") { if (b.p_kind === "basic") delete db[id]; else { my.kinds.delete("health"); delete my.rows.health; } return send(200, null); }
    if (u.pathname === "/rest/v1/rpc/meal_put") { if (!my.kinds.has("basic") || (b.p_key === "health" && !my.kinds.has("health"))) return send(403, { code: "42501", message: "x" }); const r = my.rows[b.p_key]; if ((r?.rev ?? 0) !== b.p_rev) return send(200, null); my.rows[b.p_key] = { data: b.p_data, rev: b.p_rev + 1 }; return send(200, b.p_rev + 1); }
    send(404, {});
  });
}).listen(4000);
const br = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const P = { v: 3, care: ["sugar"], quiet: false, clinicAvoid: [], memo: "", allergens: ["egg"], otherAllergies: [], dislikes: ["오이"], slots: ["breakfast", "lunch", "dinner", "snack"], people: 2, maxMinutes: 0, budget: 0, wish: [], line: "", asked: true };
const device = async (local = {}) => {
  const c = await br.newContext({ serviceWorkers: "block", viewport: { width: 390, height: 844 } }), p = await c.newPage(); p.setDefaultTimeout(8000);
  p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => m.type() === "error" && !/Failed to load|ERR_/.test(m.text()) && errs.push(m.text()));
  await p.goto(base + "/privacy"); await p.evaluate((v) => { for (const k in v) localStorage.setItem("mealmap:" + k, v[k]); }, local); return p;
};
const btn = (p, name) => p.getByRole("button", { name, exact: true }), get = (p, k) => p.evaluate((k) => localStorage.getItem("mealmap:" + k), k), title = (p, name) => p.getByRole("heading", { level: 1, name }).waitFor().then(() => true, () => false);
const login = async (p, email) => { await p.goto(base + "/login"); await p.getByLabel("이메일로 로그인").fill(email); await btn(p, "번호 받기").click(); await p.getByLabel("인증번호").fill("123456"); };
const until = async (f) => { for (let i = 0; i < 60; i++) { if (await f()) return true; await new Promise((r) => setTimeout(r, 100)); } return false; };
const agree = async (p, health) => { await title(p, "저장해도 될까요?"); await p.getByLabel(/만 14세/).check(); await p.getByLabel(/식사 기록과 취향/).check(); if (health) await p.getByLabel(/건강 정보 저장/).check(); await btn(p, "동의하고 시작하기").click(); };
const today = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10), eat = async (p, slot) => { await p.goto(base + `/log/meal?slot=${slot}`); await btn(p, "식단대로 먹었어요").click(); };
const A = "id-kim@test.kr";

const a = await device({ profile: JSON.stringify(P), log: JSON.stringify({ [`${today}:breakfast`]: { foods: [{ name: "사과", qty: 1, kcal: 100 }] } }), goal: "1800" });
await a.goto(base + "/my"); ok("로그인 전: 마이에 로그인 단추", await a.getByRole("link", { name: "로그인", exact: true }).isVisible()); const net = await a.evaluate(() => performance.getEntriesByType("resource").some((r) => r.name.includes(":4000"))); ok("로그인 전에는 서버에 아무것도 보내지 않음", !net);
await a.goto(base + "/login"); await a.getByLabel("이메일로 로그인").fill("kim@test.kr"); await btn(a, "번호 받기").click(); await a.getByLabel("인증번호").fill("000000"); ok("틀린 번호 안내", await a.getByText("번호가 맞지 않거나").waitFor().then(() => true, () => false)); await a.getByLabel("인증번호").fill("123456");
ok("처음 로그인하면 동의를 먼저 물음", (await title(a, "저장해도 될까요?")) && (await btn(a, "동의하고 시작하기").isDisabled()) && !(await a.getByLabel(/건강 정보 저장/).isChecked()));
await a.goto(base + "/my"); ok("동의 전에는 저장하지 않음", (await a.getByRole("link", { name: "이어서 하기" }).waitFor().then(() => true, () => false)) && !Object.keys(db[A]?.rows ?? {}).length); await a.getByRole("link", { name: "이어서 하기" }).click();
await agree(a, false); ok("이 기기의 기록을 어떻게 할지 물음", await title(a, "이 기기에 있던 기록")); await btn(a, "내 것이에요, 합치기").click(); await title(a, "마이");
ok("기록과 취향이 서버에 올라감", await until(() => db[A].rows[`log:${today.slice(0, 7)}`] && db[A].rows.taste)); const text = JSON.stringify(db[A].rows);
ok("동의하지 않은 건강 정보는 올라가지 않음", !db[A].rows.health && !text.includes("sugar") && !text.includes("egg") && !text.includes("1800"));

const b = await device(); await login(b, "kim@test.kr"); await title(b, "마이"); await b.goto(base + "/setup"); ok("새 기기: 건강 정보는 다시 묻고 취향은 채워 둠", (await b.getByText("건강 정보는 서버에 저장하지 않아서").waitFor().then(() => true, () => false)) && (await get(b, "profile")) === null && (await get(b, "taste")).includes("오이"));
ok("새 기기에서 기록이 이어짐", (await get(b, "log")).includes("사과"));
await a.goto(base + "/my"); await a.getByRole("switch", { name: /건강 정보도 저장/ }).waitFor(); await a.locator(".account .switch").click(); await btn(a, "동의").click(); ok("나중에 건강 정보 동의하면 올라감", await until(() => db[A].rows.health?.data.allergens?.[0] === "egg" && db[A].rows.health.data.goal === 1800));
await b.goto(base + "/"); ok("다른 기기에 알레르기와 식단이 이어짐", await until(async () => (await get(b, "profile"))?.includes("egg") && (await get(b, "goal")) === "1800"));

await eat(a, "lunch"); ok("먹은 끼니를 적으면 저절로 올라감", await until(() => !!db[A].rows[`log:${today.slice(0, 7)}`].data[`${today}:lunch`]));
await eat(b, "dinner"); ok("두 기기에서 따로 적어도 모두 남음", await until(() => { const l = db[A].rows[`log:${today.slice(0, 7)}`].data; return l[`${today}:lunch`] && l[`${today}:dinner`] && l[`${today}:breakfast`]; }));
await b.goto(base + "/log/meal?slot=lunch"); await until(async () => (await get(b, "log")).includes(":lunch")); await btn(b, "끼니 지우기").click(); await until(() => !db[A].rows[`log:${today.slice(0, 7)}`].data[`${today}:lunch`]); await a.goto(base + "/log"); ok("한쪽에서 지우면 다른 쪽에서도 지워지고 되살아나지 않음", await until(async () => !(await get(a, "log")).includes(":lunch") && (await get(a, "log")).includes(":dinner")));
down = true; await eat(a, "snack"); await a.waitForTimeout(1800); await a.goto(base + "/my"); const off = await a.getByText(/아직 서버에 저장하지 못했어요|인터넷에 연결되면/).waitFor().then(() => true, () => false); down = false; await a.reload(); ok("인터넷이 끊겨도 기기에 남고, 연결되면 올라감", off && (await until(() => !!db[A].rows[`log:${today.slice(0, 7)}`].data[`${today}:snack`])));

await a.locator(".account .switch").click(); await btn(a, "지우기").click(); ok("건강 정보 동의를 거두면 서버에서 지워지고 기기에는 남음", (await until(() => !db[A].rows.health && !db[A].kinds.has("health"))) && (await get(a, "profile")).includes("egg")); await eat(a, "breakfast").catch(() => {}); await a.waitForTimeout(1500); ok("거둔 뒤 다시 올라가지 않음", !db[A].rows.health);
await a.goto(base + "/my"); await btn(a, "로그아웃").click(); await btn(a, "지우고 로그아웃").click(); await a.getByRole("link", { name: "로그인", exact: true }).waitFor(); ok("지우고 로그아웃하면 기기에 남지 않음", (await get(a, "log")) === null && (await get(a, "profile")) === null && (await get(a, "sync")) === null && !!db[A].rows.taste);

const c = await device({ profile: JSON.stringify({ ...P, allergens: ["milk"] }), log: JSON.stringify({ [`${today}:night`]: { foods: [{ name: "남의 과자", qty: 1, kcal: 1 }] } }) }); await login(c, "lee@test.kr"); await agree(c, true); await title(c, "이 기기에 있던 기록"); await btn(c, "합치지 않고 계정 기록만 쓰기").click(); await btn(c, "지우고 계속").click(); await title(c, "마이"); await c.waitForTimeout(500);
ok("합치지 않으면 남의 기록이 계정에 섞이지 않음", !JSON.stringify(db["id-lee@test.kr"].rows).includes("남의 과자") && (await get(c, "log")) === null);
await b.goto(base + "/my"); await btn(b, "서버 기록 지우기").click(); await btn(b, "모두 지우기").click(); await b.getByRole("link", { name: "로그인", exact: true }).waitFor(); ok("서버 기록 지우기: 서버는 비고 기기는 그대로", !Object.keys(db[A]?.rows ?? {}).length && !db[A]?.kinds.size && (await get(b, "log")).includes("사과"));

// 의견과 운영 화면
const v = await device({ profile: JSON.stringify(P) }); await v.goto(base + "/my"); await v.getByRole("link", { name: "의견 보내기" }).click(); await title(v, "의견 보내기"); await btn(v, "보내기").click(); ok("빈 의견은 안내", await v.getByText("두 글자 넘게").waitFor().then(() => true, () => false));
await btn(v, "있으면 좋겠어요").click(); await v.getByLabel("내용").fill("메뉴를\n직접 넣고 싶어요"); down = true; await btn(v, "보내기").click(); ok("끊겨서 못 보내면 글이 남음", (await v.getByText("보내지 못했어요").waitFor().then(() => true, () => false)) && (await v.getByLabel("내용").inputValue()).includes("직접")); down = false;
await btn(v, "보내기").click(); ok("로그인하지 않아도 의견을 보냄", (await v.getByText("잘 받았어요").waitFor().then(() => true, () => false)) && voice.list[0]?.kind === "wish");
await v.goto(base + "/admin"); ok("로그인하지 않으면 운영 화면이 막힘", await v.getByText("운영자만 볼 수 있는").waitFor().then(() => true, () => false));
await c.goto(base + "/feedback"); await c.getByLabel("내용").fill("로그인한 사람의 의견"); await btn(c, "보내기").click(); await c.getByText("잘 받았어요").waitFor(); ok("로그인한 사람도 누구인지 보내지 않음", !voice.leak);
await c.goto(base + "/admin"); ok("운영자가 아니면 막힘", await c.getByText("운영자만 볼 수 있는").waitFor().then(() => true, () => false)); await c.goto(base + "/my"); await c.locator(".account").waitFor(); await c.waitForTimeout(500); ok("운영자가 아니면 마이에 운영 단추가 없음", (await c.getByRole("link", { name: "운영", exact: true }).count()) === 0);
const w = await device({ profile: JSON.stringify(P) }); await login(w, "boss@test.kr"); await agree(w, false); await title(w, "이 기기에 있던 기록"); await btn(w, "내 것이에요, 합치기").click(); await title(w, "마이"); await w.getByRole("link", { name: "운영", exact: true }).click(); ok("운영자는 현황을 봄", (await w.getByText("3명").first().waitFor().then(() => true, () => false)) && (await w.getByText("읽을 의견 2개").isVisible()));
if (process.env.SHOT) await w.screenshot({ path: process.env.SHOT + "-now.png", fullPage: true });
await btn(w, "의견 보기").click(); await w.locator(".voice").first().waitFor(); if (process.env.SHOT) await w.screenshot({ path: process.env.SHOT + "-inbox.png", fullPage: true }); await w.locator(".voice").first().getByRole("button", { name: "처리함" }).click(); ok("처리한 의견은 읽을 것에서 빠짐", await until(async () => (await w.locator(".voice").count()) === 1 && voice.list[0].done));
await w.locator(".voice").getByRole("button", { name: "지우기" }).click(); await w.locator(".confirm").getByRole("button", { name: "지우기" }).click(); ok("의견을 한 번 더 묻고 지움", await until(async () => voice.list.length === 1 && (await w.locator(".voice").count()) === 0));
await btn(w, "메뉴").click(); await w.getByLabel("메뉴나 재료 찾기").fill("두부"); await w.getByLabel("알레르기 성분").selectOption("soy"); await w.locator(".audit").first().locator("summary").click(); if (process.env.SHOT) await w.screenshot({ path: process.env.SHOT + "-menu.png" });
const [file] = await Promise.all([w.waitForEvent("download"), btn(w, "엑셀용 파일로 받기").click()]), csv = await (await import("node:fs/promises")).readFile(await file.path(), "utf8"); ok("메뉴를 찾아 엑셀용 파일로 받음", csv.startsWith("\uFEFF끼니,메뉴") && csv.includes("두부") && csv.split("\r\n").length === (await w.locator(".audit").count()) + 1);
// 로그인 시간이 지난 채 끊겨 있으면 로그아웃된 것처럼 보이지 않는다
await w.goto(base + "/my"); await w.locator(".account").waitFor(); await w.evaluate(() => { const s = JSON.parse(localStorage.getItem("mealmap.auth")); s.expires_at = 1; localStorage.setItem("mealmap.auth", JSON.stringify(s)); }); down = true; await w.reload(); ok("끊긴 채 오래 지나도 로그아웃으로 보이지 않음", await w.getByText("인터넷에 연결되면 로그인 상태를").waitFor({ timeout: 40000 }).then(() => true, () => false)); down = false; await w.evaluate(() => dispatchEvent(new Event("online"))); ok("다시 연결되면 이어서 로그인됨", await w.locator(".account").waitFor({ timeout: 90000 }).then(() => true, () => false));
ok("화면 오류 없음", !errs.length); if (errs.length) console.log(errs.slice(0, 5)); console.log(bad ? `실패 ${bad}개` : "모두 통과"); process.exit(bad ? 1 : 0);
