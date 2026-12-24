// 끊겨도 열리는지 시험: 서버를 직접 띄웠다가 끄고(또는 느리게 하고) 본다. 사용: npm run build && node scripts/check-offline.mjs
import { spawn } from "node:child_process";
import http from "node:http";
import { chromium } from "playwright";
const PORT = 3100, base = "http://localhost:3101"; let bad = 0, app, mode = "ok"; const errs = [];
const ok = (n, v) => { if (!v) bad++; console.log(v ? "✅" : "❌", n); };
const start = async () => { app = spawn("node", ["node_modules/next/dist/bin/next", "start", "-p", PORT], { stdio: "ignore" }); for (let i = 0; i < 80; i++) { try { await fetch(`http://localhost:${PORT}/privacy`); return; } catch { await new Promise((r) => setTimeout(r, 150)); } } };
// 가운데서 끊거나(down) 붙잡아 두는(slow) 다리
const held = [], bridge = http.createServer((q, s) => {
  if (mode === "down") return q.socket.destroy(); if (mode === "slow") { held.push(q.socket); return; }
  const r = http.request({ port: PORT, path: q.url, method: q.method, headers: q.headers }, (a) => { s.writeHead(a.statusCode, a.headers); a.pipe(s); }); r.on("error", () => s.destroy()); q.pipe(r);
}).listen(3101);
await start();
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined }), c = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await c.newPage(); p.setDefaultTimeout(12000);
p.on("pageerror", (e) => errs.push(e.message));
const P = { v: 3, care: ["sugar"], quiet: false, clinicAvoid: [], memo: "", allergens: ["egg"], otherAllergies: [], dislikes: [], slots: ["breakfast", "lunch", "dinner", "snack"], people: 2, maxMinutes: 0, budget: 0, wish: [], line: "", asked: true };
const h1 = (t) => p.getByRole("heading", { level: 1, name: t }).waitFor().then(() => true, () => false);
await p.goto(base + "/privacy"); await p.evaluate((v) => localStorage.setItem("mealmap:profile", v), JSON.stringify(P));
await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => !!navigator.serviceWorker.controller);
const kept = await p.evaluate(async () => { const n = await caches.keys(), c = await caches.open(n[0]); return { n, keys: (await c.keys()).map((r) => new URL(r.url).pathname) }; });
ok("처음 온 뒤 다섯 화면을 받아 둠", kept.n.length === 1 && ["/", "/week", "/shop", "/log", "/my"].every((x) => kept.keys.includes(x)));

mode = "down"; await p.goto(base + "/shop"); ok("끊겨도 장보기가 열림(전에 연 적 없는 화면)", (await h1("장보기")) && (await p.locator(".swipe > li").first().waitFor().then(() => true, () => false)));
ok("끊겨도 글꼴 말고는 모양이 그대로", (await p.evaluate(() => getComputedStyle(document.body).backgroundColor)) === "rgb(243, 245, 248)");
const first = p.locator(".swipe input").first(); await first.click(); await p.reload(); await p.locator(".swipe > li").first().waitFor(); ok("끊긴 동안 체크한 것이 남음", await first.isChecked());
await p.locator(".nav").getByRole("link", { name: "기록" }).click(); ok("끊겨도 아래 단추로 화면을 옮김", await h1("기록"));
await p.locator(".nav").getByRole("link", { name: "오늘" }).click(); ok("오늘 화면으로 옮김", await p.locator(".meal").first().waitFor().then(() => true, () => false));
await p.goto(base + "/guide/sugar"); ok("받아 두지 않은 화면은 안내가 나옴", (await h1("인터넷이 끊겨 있어요")) && (await p.getByRole("link", { name: "장보기" }).isVisible())); await p.getByRole("link", { name: "장보기" }).click(); ok("안내에서 장보기로 감", await h1("장보기"));

// 다음 날에도 끊겨 있을 때: 보관한 화면이 어제 것이어도 오늘 날짜로 보인다
const q = await c.newPage(); q.setDefaultTimeout(8000); await q.clock.setFixedTime(new Date(Date.now() + 864e5)); await q.goto(base + "/shop"); await q.getByRole("heading", { level: 1 }).waitFor(); await q.waitForTimeout(400);
const t = new Date(Date.now() + 864e5 + 9 * 36e5), day = `${t.getUTCMonth() + 1}.${t.getUTCDate()}`; ok("다음 날 끊긴 채 열어도 오늘 날짜부터 보여 줌", (await q.locator(".page-head p").innerText()).startsWith(day + " ")); let loads = 0; q.on("load", () => loads++); await q.waitForTimeout(1500); ok("화면이 되풀이해 열리지 않음", loads === 0); await q.close();

mode = "ok"; await p.goto(base + "/week"); let docs = 0; p.on("request", (q) => { if (q.isNavigationRequest()) docs++; }); await p.waitForTimeout(4200); await p.locator(".nav").getByRole("link", { name: "마이" }).click(); await h1("마이"); ok("잘 연결됐을 때는 화면을 통째로 다시 열지 않음", docs === 0);
mode = "slow"; const at = Date.now(); await p.goto(base + "/shop", { waitUntil: "commit" }); const got = await h1("장보기"), sec = (Date.now() - at) / 1000; ok(`신호가 약해도 몇 초 안에 열림(${sec.toFixed(1)}초)`, got && sec > 3 && sec < 6);
const at2 = Date.now(); await p.goto(base + "/log", { waitUntil: "commit" }); ok("약한 동안 다음 화면은 바로 열림", (await h1("기록")) && Date.now() - at2 < 2000);
mode = "ok"; held.forEach((s) => s.destroy()); await p.waitForTimeout(300); await c.setOffline(true); ok("끊긴 것을 한 줄로 알려 줌", await p.locator(".offline").waitFor().then(() => true, () => false)); await c.setOffline(false); ok("연결되면 안내가 사라짐", await p.locator(".offline").waitFor({ state: "detached" }).then(() => true, () => false));
const safe = await p.evaluate(async () => { const c = await caches.open((await caches.keys())[0]); return (await c.keys()).every((r) => !/\/(login|admin|api\/(?!news)|feedback)/.test(new URL(r.url).pathname)); }); await p.goto(base + "/login?code=abc"); await p.waitForTimeout(500);
ok("로그인 주소는 보관하지 않음", safe && !(await p.evaluate(async () => !!(await caches.match("/login?code=abc")))));
ok("화면 오류 없음", !errs.length); if (errs.length) console.log(errs.slice(0, 5));
await b.close(); app.kill(); bridge.close(); bridge.closeAllConnections(); console.log(bad ? `실패 ${bad}개` : "모두 통과"); process.exit(bad ? 1 : 0);
