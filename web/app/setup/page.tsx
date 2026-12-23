import { Suspense } from "react";
import { Setup } from "@/components/Setup";
export const metadata = { title: "처음 설정" };
export default function Page() {
  return <Suspense fallback={<div className="loading">불러오는 중이에요</div>}><Setup /></Suspense>;
}
