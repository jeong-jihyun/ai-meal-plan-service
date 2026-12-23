import { SetForm } from "@/components/log/SetForm";
import { readAt } from "@/lib/at";
import type { Query } from "@/lib/at";
export const metadata = { title: "내 식사" };
export default async function Page({ searchParams }: { searchParams: Query }) {
  const at = await readAt(searchParams);
  return <SetForm name={at.name} at={at.from === "meal" ? { date: at.date, slot: at.slot } : null} />;
}
