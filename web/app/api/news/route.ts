import { todayKst } from "@/lib/date";
import { loadNews } from "@/lib/news";

export const dynamic = "force-dynamic";
export async function GET() {
  const data = await loadNews(todayKst(), async (url) => {
    const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(8000), headers: { "user-agent": "MEALMAP news reader (+https://ai-meal-plan-service.vercel.app)" } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.text();
  });
  // 두 기관에 부담을 주지 않게 1시간에 한 번만 새로 읽는다. 못 읽은 곳이 있으면 5분 뒤 다시.
  const keep = data.failed.length ? "s-maxage=300, stale-while-revalidate=3600" : "s-maxage=3600, stale-while-revalidate=86400";
  return Response.json(data, { headers: { "cache-control": `public, max-age=0, ${keep}` } });
}
