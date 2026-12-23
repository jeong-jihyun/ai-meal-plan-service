import { DayWatcher } from "@/components/DayWatcher";
import { Today } from "@/components/Today";
import { hourKst, todayKst } from "@/lib/date";
import { currentSlot } from "@/lib/plan";

export const dynamic = "force-dynamic";
export default function Page() {
  const today = todayKst();
  return <><DayWatcher today={today} /><Today key={today} today={today} now={currentSlot(hourKst())} /></>;
}
