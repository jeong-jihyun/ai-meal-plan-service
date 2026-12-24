import { findNear, parseAsk } from "@/lib/near";

export const dynamic = "force-dynamic";
// 한 사람이 너무 자주 부르지 못하게 잠깐만 센다(서버 기억 안에서만, 기록하지 않음)
const calls = new Map<string, number[]>();
function tooMany(who: string) {
  const t = Date.now(), mine = (calls.get(who) ?? []).filter((x) => t - x < 60_000); mine.push(t);
  if (calls.size > 2000) calls.clear(); calls.set(who, mine); return mine.length > 30;
}
const send = (v: unknown, status = 200) => Response.json(v, { status, headers: { "cache-control": "no-store" } });
/** 위치가 주소창이나 접속 기록에 남지 않게 본문으로 받는다. */
export async function POST(req: Request) {
  const site = req.headers.get("sec-fetch-site"); if (site && site !== "same-origin") return send({ error: "ask" }, 403);
  const key = process.env.KAKAO_REST_KEY; if (!key) return send({ error: "key" }, 503);
  if (tooMany(req.headers.get("x-forwarded-for")?.split(",")[0] ?? "")) return send({ error: "full" }, 429);
  const ask = parseAsk(await req.json().catch(() => null)); if (!ask) return send({ error: "ask" }, 400);
  const r = await findNear(ask, async (path) => { const a = await fetch("https://dapi.kakao.com" + path, { cache: "no-store", signal: AbortSignal.timeout(6000), headers: { Authorization: `KakaoAK ${key}` } }); return { status: a.status, body: await a.json().catch(() => null) }; });
  if ("error" in r && r.error === "key") console.error("near: 카카오 키 또는 카카오맵 사용 설정을 확인하세요");
  return send(r, "error" in r && r.error !== "where" ? 502 : 200);
}
