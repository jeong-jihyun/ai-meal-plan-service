import { DayWatcher } from "@/components/DayWatcher";
import { LogDay } from "@/components/log/LogDay";
import { readAt } from "@/lib/at";
import type { Query } from "@/lib/at";
export const metadata = { title: "기록" };
export default async function Page({ searchParams }: { searchParams: Query }) {
  const at = await readAt(searchParams);
  return <><DayWatcher today={at.today} /><LogDay key={at.date + at.today} today={at.today} start={at.date} /></>;
}
