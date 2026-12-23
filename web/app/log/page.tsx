import { DayWatcher } from "@/components/DayWatcher";
import { LogView } from "@/components/LogView";
import { todayKst } from "@/lib/date";
export const metadata = { title: "기록" };
export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const today = todayKst(), { date } = await searchParams;
  const ok = typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date)) && date <= today;
  return <><DayWatcher today={today} /><LogView key={today + (ok ? date : "")} today={today} start={ok ? date! : today} /></>;
}
