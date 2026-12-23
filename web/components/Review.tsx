import { wrapName } from "@/lib/menus";
import { review } from "@/lib/plan";
import type { Profile } from "@/lib/profile";

/** 뺀 메뉴·확인 필요한 메뉴와 그 이유 */
export function Review({ profile }: { profile: Profile }) {
  const r = review(profile);
  const list = (rows: typeof r.out) => (
    <ul className="why">{rows.map(({ menu, verdict }) => (
      <li key={menu.id}><b>{wrapName(menu.name)}</b><span>{verdict.why.join(" · ")}</span></li>
    ))}</ul>
  );
  return (
    <div className="review">
      <p>메뉴 {r.total}개 가운데 <b>{r.total - r.out.length}개</b>{profile.mode === "pick" ? "에서 고를 수 있어요." : "로 식단을 만들어요."}</p>
      {r.out.length > 0 && <details><summary><span className="tag out">뺀 메뉴</span>{r.out.length}개</summary>{list(r.out)}</details>}
      {r.check.length > 0 && <details><summary><span className="tag check">성분 확인 필요</span>{r.check.length}개</summary>{list(r.check)}</details>}
    </div>
  );
}
