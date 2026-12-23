"use client";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { Profile } from "@/lib/profile";
import { useProfile } from "@/lib/store";

/** 처음 설정(건강 확인·알레르기)을 마치기 전에는 설정 화면으로 보낸다. */
export function Gate({ children }: { children: (p: Profile) => React.ReactNode }) {
  const profile = useProfile(), router = useRouter(), path = usePathname();
  useEffect(() => { if (profile === null) router.replace("/setup"); }, [profile, router, path]);
  if (!profile) return <div className="loading" role="status">불러오는 중이에요</div>;
  return <>{children(profile)}</>;
}
