import { WEEKDAYS, label, weekdayIndex } from "@/lib/date";
import { comma } from "@/lib/foods";
import type { Week } from "@/lib/log";

export function Bars({ days, today, tall }: { days: Week["days"]; today: string; tall?: boolean }) {
  const max = Math.max(1, ...days.map((d) => d.kcal ?? 0));
  return (
    <span className={"bars" + (tall ? " tall" : "")} role="img" aria-label={days.map((d) => `${label(d.date)} ${d.kcal === null ? "기록 없음" : `${comma(d.kcal)}kcal`}`).join(", ")}>
      {days.map((d) => <span key={d.date} className={d.date === today ? "on" : undefined}>{tall && <em>{d.kcal === null ? "" : comma(d.kcal)}</em>}<i style={{ height: `${d.kcal === null ? 3 : Math.max(6, Math.round((d.kcal / max) * (tall ? 120 : 64)))}px` }} />{d.date === today ? "오늘" : WEEKDAYS[weekdayIndex(d.date)]}</span>)}
    </span>
  );
}
