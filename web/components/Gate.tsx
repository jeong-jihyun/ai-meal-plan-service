"use client";
import Link from "next/link";
import { EMPTY } from "@/lib/profile";
import type { Profile } from "@/lib/profile";
import { useProfile } from "@/lib/store";

/** 설정을 읽어 화면에 넘긴다. 설정 전이면 예시 설정으로 보여 준다(demo = true). */
export function Gate({ children }: { children: (p: Profile, demo: boolean) => React.ReactNode }) {
  const profile = useProfile();
  if (profile === undefined) return <div className="loading" role="status">불러오는 중이에요</div>;
  return <>{children(profile ?? EMPTY, profile === null)}</>;
}
export function DemoBar() {
  return (
    <section className="demo" aria-label="예시 안내">
      <p><b>예시 식단이에요</b>혈당·혈압·알레르기에 맞춰 드릴게요.</p>
      <Link className="btn main" href="/setup">내 식단 만들기</Link>
    </section>
  );
}
