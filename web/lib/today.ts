"use client";
import { useEffect, useState } from "react";
import { todayKst } from "./date";

/** 서버가 준 오늘 날짜로 시작하고, 자정이 지났거나 저장해 둔 화면을 열었으면 기기 시각의 오늘(한국 시간)로 바꾼다. */
export function useToday(first: string): string {
  const [today, set] = useState(first);
  useEffect(() => {
    const check = () => { if (!document.hidden) set(todayKst()); };
    check(); document.addEventListener("visibilitychange", check); const t = setInterval(check, 60_000);
    return () => { document.removeEventListener("visibilitychange", check); clearInterval(t); };
  }, []);
  return today;
}
