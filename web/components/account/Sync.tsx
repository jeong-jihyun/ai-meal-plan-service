"use client";
import { useEffect } from "react";
import { startAccount, watch } from "@/lib/account";

/** 화면에 보이지 않는다. 로그인한 적이 있으면 기록을 서버와 맞춘다. */
export function Sync() {
  useEffect(() => { void startAccount(); return watch(); }, []);
  return null;
}
