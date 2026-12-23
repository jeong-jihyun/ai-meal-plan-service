import { DayWatcher } from "@/components/DayWatcher";
import { LogWeek } from "@/components/log/LogWeek";
import { readAt } from "@/lib/at";
import type { Query } from "@/lib/at";
export const metadata = { title: "지난 7일" };
export default async function Page({ searchParams }: { searchParams: Query }) {
  const at = await readAt(searchParams);
  return <><DayWatcher today={at.today} /><LogWeek today={at.today} /></>;
}
