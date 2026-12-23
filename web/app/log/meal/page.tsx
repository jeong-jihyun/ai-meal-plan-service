import { Meal } from "@/components/log/Meal";
import { readAt } from "@/lib/at";
import type { Query } from "@/lib/at";
export const metadata = { title: "끼니 기록" };
export default async function Page({ searchParams }: { searchParams: Query }) {
  const at = await readAt(searchParams);
  return <Meal key={at.date + at.slot} {...at} />;
}
