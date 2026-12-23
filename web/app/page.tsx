import { DayWatcher } from "@/components/DayWatcher";
import { Today } from "@/components/Today";
import { hourKst, todayKst, weekStart } from "@/lib/date";
import { currentSlot } from "@/lib/plan";

export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  const today = todayKst(), { d } = await searchParams;
  // 메뉴를 고르고 돌아올 때 보던 날짜(?d=)로 연다. 이번 주가 아니면 오늘.
  const start = d && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)) && weekStart(d) === weekStart(today) ? d : today;
  return <><DayWatcher today={today} /><Today key={today + start} today={today} start={start} now={currentSlot(hourKst())} /></>;
}
