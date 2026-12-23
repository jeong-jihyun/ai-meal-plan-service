import { DayWatcher } from "@/components/DayWatcher";
import { LogView } from "@/components/LogView";
import { todayKst } from "@/lib/date";
export const metadata = { title: "기록" };
export const dynamic = "force-dynamic";
export default function Page() { const today = todayKst(); return <><DayWatcher today={today} /><LogView key={today} today={today} /></>; }
