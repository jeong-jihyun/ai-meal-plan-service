import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cleanTitle, forMe, loadNews, parseKdcaList, parseMfdsList, parseMfdsRss, pickNews, tagOf } from "../lib/news.ts";

const read = (f: string) => readFileSync(new URL("fixtures/" + f, import.meta.url), "utf8");
const T = "2026-12-23";
const get = async (u: string) => read(u.includes("rss") ? "mfds.xml" : u.includes("mfds") ? "mfds-list.html" : "kdca-list.html");

test("세 자료에서 제목·한국 날짜·원문 주소를 읽는다", () => {
  const rss = parseMfdsRss(read("mfds.xml")), list = parseMfdsList(read("mfds-list.html")), kdca = parseKdcaList(read("kdca-list.html"));
  assert.equal(rss.length, 29); assert.equal(list.length, 10); assert.equal(kdca.length, 4);
  assert.deepEqual(rss[0], { id: "m50633", org: "식약처", title: "알레르기 유발물질 미표시 '절임식품' 회수 조치", date: T, url: "https://www.mfds.go.kr/brd/m_99/view.do?seq=50633" });
  assert.deepEqual(list[0], rss[0]);
  assert.equal(rss.find((r) => r.id === "m50624")!.date, "2026-12-22"); // UTC로는 21일
  assert.equal(kdca[0].url, "https://www.kdca.go.kr/bbs/kdca/42/313831/artclView.do");
  assert.equal(kdca[1].title, "심근경색, 뇌졸중 발생 전년대비 감소, 뇌졸중 치명률은 증가");
});
test("식생활 소식만 고른다", () => {
  const yes = { "알레르기 유발물질 미표시 '절임식품' 회수 조치": "recall", "식중독균 검출된 '달걀' 회수 조치": "recall", "식약처, 겨울철 노로바이러스 식중독 주의 당부": "poison", "심근경색, 뇌졸중 발생 전년대비 감소": "care", "어린이 기호식품 판매업소 대상, 영양성분 등 표시 점검 결과 발표": "food" };
  for (const [t, tag] of Object.entries(yes)) assert.equal(tagOf(t), tag, t);
  for (const t of ["개인용혈당측정시스템 부적합 제품 회수", "식약처, 2026 해외직구 화장품 구매검사 결과 발표", "식품의약품안전처, 연탄 나눔 봉사", "질병관리청, 중국 신장위구르자치구 ‘메르스 중점검역관리지역’ 지정", "식약처, K-푸드 수출 지원을 위한 '미국 식품첨가물 신청 가이드' 배포", "식약처, 소비자단체와 식품 표시 정책 소통 간담회 개최"]) assert.equal(tagOf(t), null, t);
});
test("새 글부터, 같은 글은 한 번, 90일 지난 글은 뺀다", async () => {
  const { items, failed } = await loadNews(T, get);
  assert.deepEqual(failed, []);
  assert.equal(new Set(items.map((n) => n.id)).size, items.length);
  assert.deepEqual(items.map((n) => n.date), items.map((n) => n.date).sort().reverse());
  assert.ok(items.length >= 5);
  assert.equal(pickNews(parseMfdsRss(read("mfds.xml")), "2027-06-01").length, 0);
});
test("한 기관이 막히면 나머지는 보여 주고, 모양이 바뀌어 못 읽어도 알아챈다", async () => {
  const one = await loadNews(T, async (u) => { if (u.includes("kdca")) throw new Error("x"); return get(u); });
  assert.deepEqual(one.failed, ["질병관리청"]); assert.ok(one.items.length > 0);
  assert.deepEqual(await loadNews(T, async () => "<html></html>"), { items: [], failed: ["식약처", "질병관리청"] });
});
test("숫자를 숨긴 분에게는 체중 소식을 빼고, 알레르기 회수는 맨 위로", () => {
  const items = pickNews(parseMfdsRss(read("mfds.xml")), T);
  assert.ok(items.some((n) => n.title.includes("체중")));
  assert.ok(!forMe(items, { quiet: true, allergy: false }, T).some((n) => n.title.includes("체중")));
  assert.ok(forMe(items, { quiet: false, allergy: true }, T).slice(0, 2).every((n) => n.title.includes("알레르기")));
});
test("제목 속 기호를 풀고 태그는 글자로만 다룬다", () => {
  assert.equal(cleanTitle("[보도참고] A &amp; B &#39;C&#39;(12.15.화)"), "A & B 'C'");
  assert.equal(cleanTitle("<b>굵게</b> 제목"), "굵게 제목");
});
