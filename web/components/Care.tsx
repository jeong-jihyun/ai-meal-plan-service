import Link from "next/link";
import { CARES, careById } from "@/lib/care";
import type { Fit } from "@/lib/care";
import type { Profile } from "@/lib/profile";
import { Icon } from "./icons";

/** 관리 목적에 맞춘 짧은 안내. 식단을 막지 않고 함께 보여 준다. */
export function CareNote({ p }: { p: Profile }) {
  if (p.quiet) return <p className="care-note">함께 정한 식사 계획이 있다면 그 계획을 먼저 따라 주세요. 끼니맵은 메뉴를 떠올리는 데만 써도 괜찮아요.</p>;
  if (!p.care.length) return null;
  const first = ["kidney", "sugar", "pregnancy"].find((id) => p.care.includes(id as "kidney"));
  return (
    <div className="care-note">
      <p className="care-chips">{p.care.map((id) => <Link key={id} href={`/guide/${id}`}>{careById(id)!.short} 맞춤<Icon name="right" size={14} /></Link>)}</p>
      <p>{first ? careById(first)!.caution[0] : "병원에서 받은 식사 계획이 있다면 그 계획을 먼저 따라 주세요."}</p>
    </div>
  );
}
/** 메뉴가 왜 맞는지, 무엇을 줄이면 좋은지 */
export function Why({ fit, quiet, tips = true, wish = [] }: { fit: Fit; quiet: boolean; tips?: boolean; wish?: string[] }) {
  return (
    <>
      {fit.good.length + wish.length > 0 && <p className="tags">{wish.map((w) => <span key={w} className="tag wish">{w}</span>)}{fit.good.filter((g) => !wish.some((w) => w.includes(g))).map((g) => <span key={g} className="tag good">{g}</span>)}</p>}
      {tips && !quiet && fit.tips.map((t) => <p key={t} className="tip">{t}</p>)}
    </>
  );
}
/** 길잡이 목록: 내 관리 목적이 먼저 */
export function Guides({ p }: { p: Profile }) {
  if (p.quiet) return null;
  const list = [...CARES].sort((a, b) => Number(p.care.includes(b.id)) - Number(p.care.includes(a.id)));
  return (
    <section className="guides" aria-label="식사 관리 길잡이">
      <h2>식사 관리 길잡이</h2>
      <ul>{list.map((c) => (
        <li key={c.id}><Link href={`/guide/${c.id}`}><b>{c.name}</b><span>{c.points[0]}</span></Link></li>
      ))}</ul>
    </section>
  );
}
