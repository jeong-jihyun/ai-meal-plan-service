"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { todayKst } from "@/lib/date";

/** 앱을 켜 둔 채 자정이 지나면, 다시 볼 때 오늘 날짜로 새로 고친다. */
export function DayWatcher({ today }: { today: string }) {
  const router = useRouter();
  useEffect(() => {
    const check = () => { if (!document.hidden && todayKst() !== today) router.refresh(); };
    check();
    document.addEventListener("visibilitychange", check);
    const t = setInterval(check, 60_000);
    return () => { document.removeEventListener("visibilitychange", check); clearInterval(t); };
  }, [today, router]);
  return null;
}
