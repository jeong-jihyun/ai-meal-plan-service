"use client";
import { useCallback, useMemo, useSyncExternalStore } from "react";
import { parseProfile } from "./profile";
import type { Profile } from "./profile";
import type { Picks } from "./plan";
import { addDays } from "./date";
import { parseKcal, parseMyKcal } from "./foods";
import type { MyKcal } from "./foods";
import { fromMenu, parseLog, parseMyFoods, parseNames, parseSets } from "./log";
import { menuById } from "./menus";
import type { Entry, Log } from "./log";
import { parseShop } from "./shopping";
import type { ShopState } from "./shopping";

// 늘 이 기기에 먼저 저장한다. 로그인한 사람은 lib/account.ts가 서버와 맞춘다. 저장이 막힌 브라우저에서도 화면은 그대로 동작한다.
const memory = new Map<string, string>();
const listeners = new Set<() => void>();
const PREFIX = "mealmap:";

function read(key: string): string | null {
  if (memory.has(key)) return memory.get(key)!;
  try { return localStorage.getItem(PREFIX + key); } catch { return null; }
}
function write(key: string, value: string) {
  try { localStorage.setItem(PREFIX + key, value); memory.delete(key); } catch { memory.set(key, value); }
  listeners.forEach((l) => l()); writers.forEach((f) => f(key));
}
/** 로그인한 사람의 저장(lib/account.ts)이 쓰는 문 */
const writers = new Set<(key: string) => void>();
export const onWrite = (f: (key: string) => void) => { writers.add(f); return () => { writers.delete(f); }; };
export const readRaw = read;
export function writeRaw(key: string, value: string | null) {
  if (value !== null) return write(key, value);
  memory.delete(key); try { localStorage.removeItem(PREFIX + key); } catch { /* 저장이 막힌 브라우저 */ }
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

/** 글자 하나를 이 기기에만 둔다(서버와 맞추지 않음). 빈 글자는 지운다. */
export function useText(key: string): [string, (v: string) => void] {
  const raw = useSyncExternalStore(subscribe, () => read(key), () => null);
  return [raw ?? "", useCallback((v: string) => writeRaw(key, v || null), [key])];
}
const useParsed = <T,>(key: string, parse: (raw: string | null) => T): [T, (v: T) => void] => {
  const raw = useSyncExternalStore(subscribe, () => read(key), () => null);
  return [useMemo(() => parse(raw), [raw, parse]), useCallback((v: T) => write(key, JSON.stringify(v)), [key])];
};
/** 내 음식 · 내 식사 · 즐겨찾기(음식 이름) · 최근 검색 */
export const useMyFoods = () => useParsed("foods", parseMyFoods);
export const useSets = () => useParsed("sets", parseSets);
export const useFavs = () => useParsed("favs", parseNames);
export const useSearches = () => useParsed("searches", parseNames);
/** 하루 목표 칼로리. 직접 적은 사람만 쓰고, 앱이 계산하지 않는다. */
export const MIN_GOAL = 1200;
const parseGoal = (raw: string | null) => { const v = parseKcal(Number(raw ?? NaN)); return v !== null && v >= MIN_GOAL ? v : null; };
export const useGoal = () => useParsed<number | null>("goal", parseGoal);

/** 칼로리를 보여도 되는지. 마이의 스위치나 "숫자를 숨겨요" 설정이면 어디에도 보이지 않는다. */
export const useKcal = (p: Profile) => !useFlag("hideKcal")[0] && !p.quiet;

/** 식단 음식마다 직접 고친 칼로리. 그 음식이 든 모든 메뉴에 쓴다. set(이름, null)은 원래 값으로 */
export function useMyKcal(): [MyKcal, (name: string, v: number | null) => void] {
  const raw = useSyncExternalStore(subscribe, () => read("kcal"), () => null);
  const set = useCallback((name: string, v: number | null) => { const { [name]: _, ...rest } = parseMyKcal(read("kcal")); write("kcal", JSON.stringify(v === null ? rest : { ...rest, [name]: v })); }, []);
  return [useMemo(() => parseMyKcal(raw), [raw]), set];
}

const readLog = () => parseLog(read("log"), read("eaten"));
/** 먹은 기록. set(키, null)은 지우기 */
export function useLog(): [Log, (key: string, e: Entry | null) => void] {
  const raw = useSyncExternalStore(subscribe, () => read("log"), () => null), old = useSyncExternalStore(subscribe, () => read("eaten"), () => null);
  const set = useCallback((key: string, e: Entry | null) => {
    const { [key]: _, ...rest } = readLog();
    write("log", JSON.stringify(e ? { ...rest, [key]: e } : rest));
    if (read("eaten")) write("eaten", "[]"); // 예전 목록은 위에서 옮겨 적었다
  }, []);
  return [useMemo(() => parseLog(raw, old), [raw, old]), set];
}

/** undefined = 아직 읽는 중, null = 처음 설정 전 */
export function useProfile(): Profile | null | undefined {
  const raw = useSyncExternalStore(subscribe, () => read("profile") ?? "", () => undefined);
  return useMemo(() => (raw === undefined ? undefined : parseProfile(raw)), [raw]);
}
/** 다른 기기에서 정한 취향. 건강 정보를 서버에 두지 않은 사람이 새 기기에서 처음 설정을 할 때 채워 준다. */
export const readTaste = (): Partial<Profile> => {
  const raw = read("taste"); if (!raw) return {};
  try { const p = parseProfile(JSON.stringify({ ...JSON.parse(raw), v: 3, care: [], allergens: [] })); return p ? { dislikes: p.dislikes, slots: p.slots, people: p.people, maxMinutes: p.maxMinutes, budget: p.budget, wish: p.wish, asked: p.asked } : {}; } catch { return {}; }
};
export const saveProfile = (p: Profile) => write("profile", JSON.stringify(p));

/** 이 기기에 저장된 끼니맵 기록을 모두 지운다. */
export function clearAll() {
  memory.clear();
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith(PREFIX)) localStorage.removeItem(k);
  } catch { /* 저장이 막힌 브라우저: 지울 것이 없다 */ }
  listeners.forEach((l) => l());
}

const parsePicks = (raw: string | null): Picks => {
  try { const v = JSON.parse(raw ?? "{}"); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; } catch { return {}; }
};
/** 직접 고른 메뉴. 이미 먹은 끼니는 그때 먹은 메뉴로 보여 준다. */
export function usePicks(): [Picks, (key: string, menuId: string) => void] {
  const raw = useSyncExternalStore(subscribe, () => read("picks"), () => null);
  const [log, setLog] = useLog();
  const pick = useCallback((key: string, id: string) => {
    write("picks", JSON.stringify({ ...parsePicks(read("picks")), [key]: id }));
    const e = readLog()[key];
    if (e) setLog(key, fromMenu(menuById(id)!, parseMyKcal(read("kcal")), e.feel));
  }, [setLog]);
  return [useMemo(() => ({ ...parsePicks(raw), ...Object.fromEntries(Object.entries(log).flatMap(([k, e]) => (e.menu ? [[k, e.menu]] : []))) }), [raw, log]), pick];
}

/** 주마다 따로 저장하는 장보기 표시. 지난주 것은 저장할 때 지운다. */
export function useShop(week: string): [ShopState, (s: ShopState) => void] {
  const raw = useSyncExternalStore(subscribe, () => read("shop"), () => null);
  const all = useMemo<Record<string, unknown>>(() => { try { const v = JSON.parse(raw ?? "{}"); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; } catch { return {}; } }, [raw]);
  const save = useCallback((s: ShopState) => {
    const old = addDays(week, -7);
    write("shop", JSON.stringify({ ...Object.fromEntries(Object.entries(all).filter(([k]) => k >= old)), [week]: s }));
  }, [all, week]);
  return [useMemo(() => parseShop(JSON.stringify(all[week] ?? null)), [all, week]), save];
}
