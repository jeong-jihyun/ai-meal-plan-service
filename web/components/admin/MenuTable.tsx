"use client";
import { useMemo, useState } from "react";
import { ALLERGENS, allergenName } from "@/lib/allergens";
import { auditCsv, auditRows, findRows } from "@/lib/audit";
import type { Row } from "@/lib/audit";
import { SLOTS } from "@/lib/menus";
import { todayKst } from "@/lib/date";

const names = (x: Row["has"]) => x.map((a) => `${allergenName(a.id)}(${a.from.join(", ")})`).join(", ") || "없음";
/** 메뉴·알레르기 점검표 */
export function MenuTable() {
  const rows = useMemo(auditRows, []), [text, setText] = useState(""), [slot, setSlot] = useState(""), [al, setAl] = useState("");
  const list = findRows(rows, text, slot, al), unknown = rows.filter((r) => r.unknown.length);
  const save = () => {
    const a = document.createElement("a"), url = URL.createObjectURL(new Blob([auditCsv(list)], { type: "text/csv;charset=utf-8" }));
    a.href = url; a.download = `끼니맵-메뉴점검표-${todayKst()}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <>
      <section className="card finder">
        <label htmlFor="find-menu">메뉴나 재료 찾기</label><div className="word-row"><input id="find-menu" value={text} placeholder="예: 두부" autoComplete="off" onChange={(e) => setText(e.target.value)} /></div>
        <label htmlFor="find-al">알레르기 성분</label><select id="find-al" value={al} onChange={(e) => setAl(e.target.value)}><option value="">모두</option>{ALLERGENS.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select>
        <div className="chips" role="group" aria-label="끼니">{[{ id: "", name: "모든 끼니" }, ...SLOTS].map((s) => <button key={s.id} className={"chip" + (slot === s.id ? " on" : "")} aria-pressed={slot === s.id} onClick={() => setSlot(s.id)}>{s.name}</button>)}</div>
      </section>
      {unknown.length > 0 && <p className="error" role="alert">성분을 모르는 재료가 있는 메뉴 {unknown.length}개: {unknown.map((r) => r.name).join(", ")}</p>}
      <div className="panel-head count"><p>메뉴 {list.length}개</p><button className="link" disabled={!list.length} onClick={save}>엑셀용 파일로 받기</button></div>
      {!list.length && <section className="panel"><p className="muted">맞는 메뉴가 없어요.</p></section>}
      {list.map((r) => (
        <details key={r.menu.id} className="panel audit"><summary><span><b>{r.name}</b><small>{r.slot}, {r.kcal}kcal, {r.menu.minutes}분</small></span></summary>
          <dl className="kv">
            <div><dt>음식별 칼로리</dt><dd>{r.dishes.map((d) => `${d.name} ${d.kcal}`).join(", ")}</dd></div>
            <div><dt>재료</dt><dd>{r.menu.ingredients.join(", ")}</dd></div><div><dt>양념</dt><dd>{r.menu.seasonings.join(", ") || "없음"}</dd></div>
            <div><dt>들어 있음</dt><dd>{names(r.has)}</dd></div><div><dt>들어 있을 수 있음</dt><dd>{names(r.may)}</dd></div>
          </dl></details>
      ))}
      <p className="source">칼로리와 성분은 앱이 식단을 짤 때 쓰는 추정치 그대로예요. 전문가 확인을 받지 않았어요.</p>
    </>
  );
}
