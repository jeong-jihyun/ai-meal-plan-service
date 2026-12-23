import { redirect } from "next/navigation";
import { Pick } from "@/components/Pick";
import { SLOTS } from "@/lib/menus";

export const metadata = { title: "메뉴 고르기" };
export default async function Page({ searchParams }: { searchParams: Promise<{ date?: string; slot?: string; from?: string }> }) {
  const { date = "", slot, from } = await searchParams;
  const s = SLOTS.find((x) => x.id === slot);
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) redirect("/");
  return <Pick date={date} slot={s.id} back={from === "week" ? "/week" : `/?d=${date}`} />;
}
