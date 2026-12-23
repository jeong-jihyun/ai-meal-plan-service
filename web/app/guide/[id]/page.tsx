import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/icons";
import { Plate } from "@/components/Plate";
import { CARES, careById, fit } from "@/lib/care";
import { MENUS, wrapName } from "@/lib/menus";

type P = { params: Promise<{ id: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => CARES.map((c) => ({ id: c.id }));
export const generateMetadata = async ({ params }: P) => ({ title: careById((await params).id)?.name });

export default async function Page({ params }: P) {
  const care = careById((await params).id);
  if (!care) notFound();
  const best = MENUS.filter((m) => m.slot !== "snack" && !(care.id === "pregnancy" && m.marks.includes("raw"))).map((m) => ({ m, f: fit(m, [care.id]) }))
    .sort((a, b) => b.f.score - a.f.score).slice(0, 4);
  const tips = [...new Set(care.rules.map((r) => r.tip).filter((t): t is string => !!t))];
  return (
    <div className="narrow">
      <header className="page-head pick-head"><Link className="icon-btn" href="/" aria-label="오늘 화면으로"><Icon name="left" /></Link><div><p className="eyebrow">GUIDE</p><h1>{care.name}</h1></div></header>
      <section className="panel"><h2>이렇게 먹어요</h2><ul className="bullets">{care.points.map((x) => <li key={x}>{x}</li>)}</ul></section>
      {tips.length > 0 && <section className="panel"><h2>끼니에서 바로 할 일</h2><ul className="bullets">{tips.map((x) => <li key={x}>{x}</li>)}</ul></section>}
      <section className="caution"><p><Icon name="alert" size={18} /><b>꼭 알아 두세요</b></p><ul className="bullets">{care.caution.map((x) => <li key={x}>{x}</li>)}</ul></section>
      {care.id !== "kidney" && <section className="panel"><h2>잘 맞는 메뉴</h2>
        <ul className="mini">{best.map(({ m, f }) => (
          <li key={m.id}><Link href={`/menu/${m.id}`}><Plate groups={m.groups} size={36} /><span><b>{wrapName(m.name)}</b><span className="meta">{f.good.join(" · ")}</span></span></Link></li>
        ))}</ul></section>}
      <p className="source">참고한 자료: {care.sources.map((s) => <a key={s.url} href={s.url} target="_blank" rel="noreferrer">{s.name}</a>)}<br />끼니맵이 쉬운 말로 줄여 쓴 내용이에요. 치료 방법은 병원에서 정해 주세요.</p>
    </div>
  );
}
