"use client";
import { useCallback, useSyncExternalStore } from "react";

// 이 기기에만 저장한다. 저장이 막힌 브라우저에서도 화면은 그대로 동작한다.
const memory = new Map<string, string>();
const listeners = new Set<() => void>();
const PREFIX = "mealmap:";

function read(key: string): string | null {
  if (memory.has(key)) return memory.get(key)!;
  try { return localStorage.getItem(PREFIX + key); } catch { return null; }
}
function write(key: string, value: string) {
  try { localStorage.setItem(PREFIX + key, value); memory.delete(key); } catch { memory.set(key, value); }
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  window.addEventListener("storage", l);
  return () => { listeners.delete(l); window.removeEventListener("storage", l); };
}

export function useFlag(key: string): [boolean, (v: boolean) => void] {
  const raw = useSyncExternalStore(subscribe, () => read(key), () => null);
  return [raw === "1", useCallback((v: boolean) => write(key, v ? "1" : "0"), [key])];
}

const parse = (raw: string | null): Set<string> => {
  try { const v = JSON.parse(raw ?? "[]"); return new Set(Array.isArray(v) ? v : []); } catch { return new Set(); }
};
/** 먹은 끼니 표시. 키는 "날짜:끼니" */
export function useEaten(): [Set<string>, (id: string) => void] {
  const raw = useSyncExternalStore(subscribe, () => read("eaten"), () => null);
  const toggle = useCallback((id: string) => {
    const next = parse(read("eaten"));
    if (!next.delete(id)) next.add(id);
    write("eaten", JSON.stringify([...next]));
  }, []);
  return [parse(raw), toggle];
}
