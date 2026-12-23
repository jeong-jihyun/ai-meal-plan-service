import { FoodForm } from "@/components/log/FoodForm";
import { readAt } from "@/lib/at";
import type { Query } from "@/lib/at";
export const metadata = { title: "내 음식" };
export default async function Page({ searchParams }: { searchParams: Query }) {
  const at = await readAt(searchParams);
  return <FoodForm name={at.name} isNew={at.from === "new"} />;
}
