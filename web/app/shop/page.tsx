import { DayWatcher } from "@/components/DayWatcher";
import { Shop } from "@/components/Shop";
import { todayKst } from "@/lib/date";
export const metadata = { title: "장보기" };
export const dynamic = "force-dynamic";
export default function Page() { const today = todayKst(); return <><DayWatcher today={today} /><Shop key={today} today={today} /></>; }
