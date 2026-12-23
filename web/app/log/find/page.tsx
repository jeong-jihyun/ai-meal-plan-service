import { Find } from "@/components/log/Find";
import { readAt } from "@/lib/at";
import type { Query } from "@/lib/at";
export const metadata = { title: "음식 찾기" };
export default async function Page({ searchParams }: { searchParams: Query }) {
  const at = await readAt(searchParams);
  return <Find key={at.date + at.slot} {...at} />;
}
