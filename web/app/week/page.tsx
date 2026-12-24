import type { Metadata } from "next";
import { Week } from "@/components/Week";
import { todayKst } from "@/lib/date";

export const metadata: Metadata = { title: "주간 식단" };
export const dynamic = "force-dynamic";
export default function Page() {
  const today = todayKst();
  return <Week today={today} />;
}
