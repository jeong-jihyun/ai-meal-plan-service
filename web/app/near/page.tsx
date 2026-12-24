import { Near } from "@/components/Near";
import { hourKst, todayKst } from "@/lib/date";
import { toEatSlot } from "@/lib/eatout";
import { currentSlot } from "@/lib/plan";
export const metadata = { title: "근처에서 먹기" };
export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: Promise<{ slot?: string }> }) {
  const { slot } = await searchParams;
  return <Near today={todayKst()} first={toEatSlot(typeof slot === "string" && slot !== "snack" ? slot : currentSlot(hourKst()))} />;
}
