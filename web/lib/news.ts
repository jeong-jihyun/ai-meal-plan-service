// 건강 식단 뉴스: 식약처·질병관리청이 직접 올린 보도자료에서 식생활 소식만 고른다.
// 제목·날짜·출처와 원문 주소만 다루고 본문은 옮기지 않는다.
import { addDays, todayKst } from "./date.ts";

export type NewsTag = "recall" | "poison" | "care" | "food";
export type News = { id: string; org: string; title: string; date: string; url: string; tag: NewsTag };
export type NewsResult = { items: News[]; failed: string[] };
export const NEWS_TAGS: { id: NewsTag; name: string }[] = [
  { id: "recall", name: "회수·적발" }, { id: "poison", name: "식중독" }, { id: "care", name: "질환 관리" }, { id: "food", name: "식생활" },
];
export const ORGS = [
  { name: "식약처", url: "https://www.mfds.go.kr/brd/m_99/list.do" },
  { name: "질병관리청", url: "https://www.kdca.go.kr/kdca/2847/subview.do" },
];
const DAYS = 90;

const POISON = /식중독|노로바이러스|살모넬라/;
const CARE = /당뇨|혈당|혈압|콜레스테롤|이상지질|콩팥|신장질환|비만|만성질환|심근경색|뇌졸중/;
const FOOD = /식품|알레르기|나트륨|당류|영양|식생활|식습관|식단|급식|음식|먹거리|조리|농산물|수산물|축산물|임산부|임신부/;
const RECALL = /회수|부적합|검출|적발|미표시|부당\s?광고/;
// 식품이 아닌 물건, 그리고 업체·기관을 위한 소식
const NOT_FOOD = /의료기기|의약품|화장품|측정시스템|측정기|마약|백신|의약외품|위생용품|생리대/;
const BUSINESS = /수출|영업자|업계|업체 모집|간담회|설명회|업무협약|협약 체결|위원회|콘퍼런스|심포지엄|세미나|워크숍|개최|시상|수상|공모|모집|가이드라인|예산|인사|간소화|규제|담보사업|현장점검|업무보고/;

export function tagOf(title: string): NewsTag | null {
  const t = title.replace(/식품의약품(안전처|안전평가원)?/g, "");
  if (BUSINESS.test(t)) return null;
  const poison = POISON.test(t), food = FOOD.test(t);
  if (NOT_FOOD.test(t) && !food) return null;
  if (RECALL.test(t) && (food || poison)) return "recall";
  if (poison) return "poison";
  if (CARE.test(t)) return "care";
  return food ? "food" : null;
}

const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", middot: "·", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", hellip: "…" };
const decode = (s: string) => s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (all, k: string) => {
  if (k[0] !== "#") return ENT[k] ?? all;
  const n = /^#x/i.test(k) ? parseInt(k.slice(2), 16) : Number(k.slice(1));
  return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : "";
});
/** 태그와 "[보도참고]" "(12.15.화)" 같은 꼬리표를 뗀 제목 */
export function cleanTitle(raw: string): string {
  return decode(raw.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim()
    .replace(/^(\[[^\]]*\]\s*|\(정부합동\)\s*|\(관계부처합동\)\s*)+/, "").replace(/\s*\(\d{1,2}\.\d{1,2}\.[^)]*\)$/, "").trim();
}

type Raw = Omit<News, "tag">;
const mfds = (seq: string, title: string, date: string): Raw => ({ id: "m" + seq, org: "식약처", title: cleanTitle(title), date, url: `https://www.mfds.go.kr/brd/m_99/view.do?seq=${seq}` });

/** 식약처 RSS */
export function parseMfdsRss(xml: string): Raw[] {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].flatMap(([, x]) => {
    const title = x.match(/<title>([\s\S]*?)<\/title>/)?.[1], seq = x.match(/view\.do\?seq=(\d+)/)?.[1], at = Date.parse(x.match(/<pubDate>(.*?)<\/pubDate>/)?.[1] ?? "");
    return title && seq && at ? [mfds(seq, title, todayKst(new Date(at)))] : [];
  });
}
/** 식약처 보도자료 검색 목록 */
export function parseMfdsList(html: string): Raw[] {
  return html.split(/<div class="num">/).slice(1).flatMap((x) => {
    const a = x.match(/view\.do\?seq=(\d+)[^>]*>([\s\S]*?)<\/a>/), d = x.match(/class="right_column">\s*(\d{4}-\d{2}-\d{2})/);
    return a && d ? [mfds(a[1], a[2], d[1])] : [];
  });
}
/** 질병관리청 보도자료 목록 */
export function parseKdcaList(html: string): Raw[] {
  return html.split(/<td class="td-title/).slice(1).flatMap((x) => {
    const id = x.match(/jf_viewArtcl\([^)]*?(\d{4,})\D*\)/)?.[1], title = x.match(/<strong>([\s\S]*?)<\/strong>/)?.[1], d = x.match(/class="td-date">\s*(\d{4})\.(\d{2})\.(\d{2})/);
    return id && title && d ? [{ id: "k" + id, org: "질병관리청", title: cleanTitle(title), date: `${d[1]}-${d[2]}-${d[3]}`, url: `https://www.kdca.go.kr/bbs/kdca/42/${id}/artclView.do` }] : [];
  });
}

/** 식생활 소식만, 최근 90일, 새 글부터, 같은 글은 한 번 */
export function pickNews(raws: Raw[], today: string): News[] {
  const seen = new Set<string>(), from = addDays(today, -DAYS);
  return raws.flatMap((r) => {
    const tag = tagOf(r.title);
    if (!tag || r.date < from || r.date > today || seen.has(r.id) || seen.has(r.title)) return [];
    seen.add(r.id).add(r.title);
    return [{ ...r, tag }];
  }).sort((a, b) => b.date.localeCompare(a.date) || Number(b.id.slice(1)) - Number(a.id.slice(1)));
}

type Source = { org: string; url: string; parse: (s: string) => Raw[] };
const search = (word: string, page = 1): Source => ({ org: "식약처", url: `https://www.mfds.go.kr/brd/m_99/list.do?page=${page}&srchTp=0&srchWord=${encodeURIComponent(word)}`, parse: parseMfdsList });
const SOURCES: Source[] = [
  { org: "식약처", url: "https://www.mfds.go.kr/www/rss/brd.do?brdId=ntc0021", parse: parseMfdsRss },
  search("식품"), search("식품", 2), search("식중독"), search("영양"),
  ...[1, 2, 3, 4].map((n): Source => ({ org: "질병관리청", url: `https://www.kdca.go.kr/bbs/kdca/42/artclList.do?page=${n}`, parse: parseKdcaList })),
];

/** 한 곳이 막혀도 나머지는 보여 준다. 한 기관의 모든 주소에서 글을 하나도 못 읽으면 failed에 적는다. */
export async function loadNews(today: string, get: (url: string) => Promise<string>): Promise<NewsResult> {
  const got = await Promise.all(SOURCES.map(async (s) => {
    try { return { org: s.org, raws: s.parse(await get(s.url)) }; }
    catch (e) { console.warn("[news]", s.url, String(e), e instanceof Error && e.cause ? String(e.cause) : ""); return { org: s.org, raws: [] }; }
  }));
  return { items: pickNews(got.flatMap((g) => g.raws), today), failed: ORGS.map((o) => o.name).filter((o) => !got.some((g) => g.org === o && g.raws.length)) };
}

/** 사람에 맞춘 순서와 제외: 숫자를 숨긴 분에게는 체중 이야기를 빼고, 알레르기가 있으면 최근 2주 알레르기 회수를 맨 위로 */
export function forMe(items: News[], me: { quiet: boolean; allergy: boolean }, today: string): News[] {
  const list = me.quiet ? items.filter((n) => !/체중|비만|다이어트|칼로리|열량/.test(n.title)) : items;
  if (!me.allergy) return list;
  const top = (n: News) => n.tag === "recall" && n.title.includes("알레르기") && n.date >= addDays(today, -14);
  return [...list.filter(top), ...list.filter((n) => !top(n))];
}
