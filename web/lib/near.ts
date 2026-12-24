// 카카오 장소 검색(서버에서만). 결과는 저장하지 않고 물을 때마다 새로 읽는다(카카오 이용 정책). 위치도 남기지 않는다.
import { eatById } from "./eatout.ts";
import type { Eat } from "./eatout.ts";

export const RADII = [500, 1000, 2000] as const;
export type Spot = { id: string; name: string; kind: string; far: number; address: string; phone: string; url: string; sure: boolean };
export type NearOk = { place: { name: string; address: string } | null; found: { eat: string; spots: Spot[] }[] };
export type NearError = "ask" | "where" | "key" | "full" | "fail";
type Get = (path: string) => Promise<{ status: number; body: unknown }>;
type Doc = Record<string, string | undefined> & { road_address?: { address_name?: string; building_name?: string } | null };
type Ask = { eats: Eat[]; radius: number } & ({ text: string } | { x: number; y: number });

export function parseAsk(v: unknown): Ask | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>, eats = Array.isArray(o.eats) ? [...new Set(o.eats)].map(eatById).filter((x): x is Eat => !!x).slice(0, 6) : [];
  if (!eats.length || !RADII.includes(o.radius as 500)) return null;
  const radius = o.radius as number;
  if (typeof o.text === "string") { const text = o.text.trim().slice(0, 60); return text.length > 1 ? { eats, radius, text } : null; }
  const { x, y } = o; // 한국 안의 좌표만
  return typeof x === "number" && typeof y === "number" && x > 124 && x < 132 && y > 33 && y < 39 ? { eats, radius, x, y } : null;
}
class Stop extends Error { why: NearError; constructor(why: NearError) { super(why); this.why = why; } }
async function docs(get: Get, path: string, q: Record<string, string | number>): Promise<Doc[]> {
  const { status, body } = await get(`${path}?${new URLSearchParams(Object.entries(q).map(([k, v]) => [k, String(v)]))}`), b = body as { documents?: Doc[]; code?: number } | null;
  if (status === 200) return Array.isArray(b?.documents) ? b.documents : [];
  throw new Stop(status === 429 || b?.code === -10 ? "full" : status === 401 || status === 403 ? "key" : "fail");
}
/** 식단을 대신하기 어려운 가게: 횟집(날것), 아이스크림, 술집 */
const SKIP = /회$|횟집|세꼬시|아이스크림|> 술집/, SUSHI = /초밥|스시/;
const link = (u = "") => (/^https?:\/\/place\.map\.kakao\.com\/\d+$/.test(u) ? u.replace("http:", "https:") : "");
export async function findNear(ask: Ask, get: Get): Promise<NearOk | { error: NearError }> {
  try {
    let x: string, y: string, place: NearOk["place"] = null;
    if ("text" in ask) {
      const [a] = await docs(get, "/v2/local/search/address.json", { query: ask.text, size: 1 }), k = a ?? (await docs(get, "/v2/local/search/keyword.json", { query: ask.text, size: 1 }))[0];
      if (!k?.x || !k.y) return { error: "where" };
      x = k.x; y = k.y; const address = k.road_address?.address_name || k.road_address_name || k.address_name || "";
      place = { name: k.place_name || k.road_address?.building_name || address, address };
    } else { x = String(ask.x); y = String(ask.y); }
    const all = await Promise.all(ask.eats.map((e) => docs(get, "/v2/local/search/keyword.json", { query: e.name.split("·")[0], category_group_code: e.cafe ? "CE7" : "FD6", x, y, radius: ask.radius, sort: "accuracy", size: 15 })));
    const used = new Set<string>();
    return { place, found: ask.eats.map((e, i) => {
      // 이름이나 분류로 그 음식을 내세운 가게가 있으면 그곳만, 없으면 가까운 두 곳만 '확인해 보세요'로 보여 준다
      const near = all[i].flatMap((d): Spot[] => (d.id && d.place_name && !SKIP.test(`${d.place_name} ${d.category_name ?? ""}`) && (e.id === "salmon" || !SUSHI.test(`${d.place_name} ${d.category_name ?? ""}`)) ? [{ id: d.id, name: d.place_name, kind: (d.category_name ?? "").split(" > ").at(-1) ?? "", far: Number(d.distance) || 0, address: d.road_address_name || d.address_name || "", phone: d.phone ?? "", url: link(d.place_url), sure: e.match.some((w) => `${d.place_name} ${d.category_name}`.includes(w)) }] : []))
        .filter((s) => !used.has(s.id)).sort((a, b) => a.far - b.far), sure = near.filter((s) => s.sure), spots = sure.length ? sure.slice(0, 3) : near.slice(0, 2);
      spots.forEach((s) => used.add(s.id)); return { eat: e.id, spots };
    }) };
  } catch (e) { return { error: e instanceof Stop ? e.why : "fail" }; }
}
