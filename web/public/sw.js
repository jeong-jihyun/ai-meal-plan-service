// 끼니맵: 인터넷이 끊기거나 약해도 앱이 열리게 한다. 화면 틀만 보관하고, 사람의 기록은 여기에 담지 않는다(기록은 localStorage).
// 배포할 때마다 주소의 v가 바뀌어 새로 받아 두고 앞의 것은 지운다.
const NAME = "mealmap-" + new URL(location.href).searchParams.get("v");
const MAIN = ["/", "/week", "/shop", "/log", "/my"], NEVER = /^\/(login|admin|api|feedback)(\/|$)/, WAIT = 3500;
let slowAt = 0;
const weak = () => !navigator.onLine || Date.now() - slowAt < 15000;

async function warm() {
  const c = await caches.open(NAME), files = new Set();
  await Promise.allSettled(MAIN.map(async (p) => {
    const r = await fetch(p, { cache: "no-store" }); if (!r.ok || r.redirected) return;
    for (const f of (await r.clone().text()).match(/\/_next\/static\/[\w./~()%-]+\.(?:js|css|woff2)/g) ?? []) files.add(f);
    await c.put(p, r);
  }));
  await Promise.allSettled([...files].map(async (f) => { if (!(await c.match(f))) await c.add(f); }));
}
self.addEventListener("install", (e) => { self.skipWaiting(); e.waitUntil(warm()); });
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("mealmap-") && k !== NAME) await caches.delete(k);
  await self.clients.claim();
})()));

/** 정한 시간 안에 오지 않으면 그만 기다리고, 그때만 느리다고 기억한다 */
const within = (net, ms) => new Promise((yes, no) => { const t = setTimeout(() => { slowAt = Date.now(); no(new Error("late")); }, ms); net.then((v) => { clearTimeout(t); yes(v); }, (x) => { clearTimeout(t); no(x); }); });
async function page(e, url) {
  const c = await caches.open(NAME), key = url.pathname + url.search;
  const old = (await c.match(key)) ?? (await c.match(url.pathname));
  const net = fetch(e.request).then(async (r) => {
    slowAt = 0;
    if (r.ok && !r.redirected && r.type === "basic") {
      await c.put(key, r.clone());
      const more = (await c.keys()).filter((q) => { const u = new URL(q.url); return !u.pathname.startsWith("/_next") && !MAIN.includes(u.pathname + u.search); });
      for (const q of more.slice(0, Math.max(0, more.length - 40))) await c.delete(q);
    }
    return r;
  });
  e.waitUntil(net.catch(() => {}));
  if (!old) return net.catch(() => new Response(NONE, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } }));
  if (weak()) return old;
  return within(net, WAIT).catch(() => old);
}
async function asset(req) {
  const c = await caches.open(NAME), hit = await c.match(req, { ignoreSearch: true }); if (hit) return hit;
  const r = await fetch(req); if (r.ok) await c.put(req, r.clone()); return r;
}
async function news(req) {
  const c = await caches.open(NAME);
  try { const r = await within(fetch(req), 8000); if (r.ok) await c.put(req, r.clone()); return r; } catch { return (await c.match(req)) ?? Response.error(); }
}
self.addEventListener("fetch", (e) => {
  const r = e.request, url = new URL(r.url);
  if (r.method !== "GET" || url.origin !== location.origin) return;
  if (url.pathname.startsWith("/_next/static/")) return e.respondWith(asset(r));
  if (url.pathname === "/api/news") return e.respondWith(news(r));
  if (NEVER.test(url.pathname)) return;
  if (r.mode === "navigate") return e.respondWith(page(e, url));
  // 화면을 옮길 때 받는 조각: 오래 걸리면 멈춘다. 그러면 앱이 화면을 통째로 열어 위의 보관한 화면이 나온다.
  if (r.headers.get("rsc") || url.searchParams.has("_rsc")) return e.respondWith(weak() ? Response.error() : within(fetch(r), WAIT).catch(() => Response.error()));
});
const NONE = `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>끼니맵</title>
<body style="margin:0;background:#F3F5F8;color:#23262B;font:16px/1.5 sans-serif;word-break:keep-all"><main style="max-width:600px;margin:auto;padding:48px 22px"><h1 style="font-size:25px">인터넷이 끊겨 있어요</h1><p>이 화면은 연결된 뒤에 볼 수 있어요. 아래 화면은 지금도 열려요.</p>
<p style="display:grid;gap:8px">${[["/", "오늘"], ["/shop", "장보기"], ["/log", "기록"]].map(([u, n]) => `<a href="${u}" style="display:block;padding:14px 20px;border-radius:14px;background:#fff;color:#2F4A70;font-weight:600;text-decoration:none">${n}</a>`).join("")}</p></main></body></html>`;
