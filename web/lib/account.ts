"use client";
import { useSyncExternalStore } from "react";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { onWrite, readRaw, writeRaw } from "./store";
import { LOCAL_KEYS, mergeDocs, parseSynced, same, toDocs, toLocal } from "./sync";
import type { Json, Local, Synced } from "./sync";

// 공용 Supabase(다른 프로젝트와 로그인을 함께 쓴다). 공개 키는 화면에 드러나도 되는 값이고, 내 것만 보이게 막는 일은 DB 규칙이 한다.
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://vvnbwfkmjaxgwjfrrbvk.supabase.co";
const KEY = process.env.NEXT_PUBLIC_SUPABASE_KEY || "sb_publishable_euxWhCbSijGQmKVjqc5imQ_sxpbcxJ_";
const AUTH = "mealmap.auth";
export const REST = { url: URL_, key: KEY };
export const CONSENT_VERSION = "2026-12-24";

export type Me = { id: string; name: string; email: string; via: string };
/** step: out 로그인 전 / wait 확인 중 / consent 동의 전 / choose 기기 기록을 어떻게 할지 / in 저장 중 */
export type Account = { step: "out" | "wait" | "consent" | "choose" | "in"; me: Me | null; health: boolean; state: "ok" | "busy" | "offline" | "full"; at: number };
let now: Account = { step: "out", me: null, health: false, state: "ok", at: 0 };
const OUT = now, listeners = new Set<() => void>();
const put = (x: Partial<Account>) => { now = { ...now, ...x }; listeners.forEach((l) => l()); };
export const useAccount = () => useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l); }; }, () => now, () => OUT);

let client: Promise<SupabaseClient> | null = null, started = false, hold = false;
/** 로그인 도구는 필요한 사람에게만 내려받는다 */
export const sb = () => (client ??= import("@supabase/supabase-js").then(({ createClient }) => createClient(URL_, KEY, { auth: { flowType: "pkce", storageKey: AUTH, detectSessionInUrl: true, persistSession: true, autoRefreshToken: true } })));
const VIA: Record<string, string> = { google: "구글", kakao: "카카오", "custom:naver": "네이버", email: "이메일" };
const toMe = (u: User): Me => {
  const m = u.user_metadata ?? {}, name = [m.name, m.nickname, m.full_name, m.preferred_username].find((x) => typeof x === "string" && x.trim());
  return { id: u.id, email: u.email ?? "", name: String(name ?? u.email?.split("@")[0] ?? "내 계정").slice(0, 30), via: VIA[u.app_metadata?.provider ?? ""] ?? "" };
};

const local = (): Local => Object.fromEntries(LOCAL_KEYS.map((k) => [k, readRaw(k)]));
const synced = (): Synced | null => parseSynced(readRaw("sync"));
const keep = (s: Synced) => writeRaw("sync", JSON.stringify(s));
const wipe = () => { for (const k of [...LOCAL_KEYS, "taste", "work", "sync"]) writeRaw(k, null); };
/** 이 기기에 아직 계정과 잇지 않은 기록이 있는지 */
const hasLocal = () => Object.values(toDocs(local())).some((v) => (Array.isArray(v) ? v.length : v && typeof v === "object" ? Object.keys(v).length : false));

const hadLogin = () => { try { return !!localStorage.getItem(AUTH); } catch { return false; /* 저장이 막힌 브라우저 */ } };
/** 앱을 켤 때 한 번. 로그인한 적이 없으면 아무것도 내려받지 않는다(force = 로그인 화면). */
export async function startAccount(force = false) {
  const had = hadLogin();
  if (started || (!had && !force)) return;
  started = true; put({ step: "wait" });
  try {
    const c = await sb();
    // 이 안에서 c를 기다리면 서로 막히므로 다음 차례로 넘긴다
    c.auth.onAuthStateChange((_, session) => { const u = session?.user; setTimeout(() => void enter(u ? toMe(u) : null), 0); });
  } catch { started = false; client = null; put(had ? { step: "wait", state: "offline" } : { step: "out" }); }
}
async function enter(me: Me | null) {
  // 로그인한 적이 있는데 끊겨서 확인하지 못한 것은 로그아웃이 아니다
  if (!me) return put(hadLogin() ? { step: "wait", state: "offline", me: null, health: false } : { step: "out", state: "ok", me: null, health: false });
  if (now.me?.id === me.id && now.step !== "wait" && now.step !== "out") return;
  put({ me, step: "wait" }); await check();
}
/** 동의 여부를 읽고 다음 할 일을 정한다 */
export async function check() {
  const me = now.me; if (!me) return;
  const { data, error } = await (await sb()).from("meal_consents").select("kind");
  if (now.me?.id !== me.id) return;
  const linked = synced()?.user === me.id;
  if (error) return put({ step: linked ? "in" : "wait", state: "offline" });
  const kinds = (data as { kind: string }[]).map((x) => x.kind), health = kinds.includes("health");
  if (!kinds.includes("basic")) return put({ step: "consent", health });
  if (!linked && hasLocal()) return put({ step: "choose", health });
  if (!linked) keep({ user: me.id, docs: {} });
  put({ step: "in", health }); await sync(true);
}
export async function agree(health: boolean): Promise<boolean> {
  const { error } = await (await sb()).from("meal_consents").insert([{ kind: "basic", version: CONSENT_VERSION }, ...(health ? [{ kind: "health", version: CONSENT_VERSION }] : [])]);
  if (error && error.code !== "23505") return false;
  await check(); return true;
}
/** 기기에 있던 기록: 계정에 합치거나, 지우고 계정 것만 쓴다 */
export async function choose(join: boolean) {
  const me = now.me; if (!me) return;
  hold = true; if (!join) wipe(); keep({ user: me.id, docs: {} }); hold = false;
  put({ step: "in" }); await sync(true);
}
export async function setHealth(on: boolean): Promise<boolean> {
  const c = await sb();
  const { error } = on ? await c.from("meal_consents").insert({ kind: "health", version: CONSENT_VERSION }) : await c.rpc("meal_withdraw", { p_kind: "health" });
  if (error && error.code !== "23505") return false;
  if (!on) { const s = synced(); if (s) { delete s.docs.health; keep(s); } }
  put({ health: on }); if (on) await sync(true);
  return true;
}
/** 로그아웃. clear = 이 기기의 기록도 지운다 */
export async function signOut(clear: boolean) {
  if (now.step === "in") await sync(false);
  hold = true; if (clear) wipe(); else writeRaw("sync", null); hold = false;
  await (await sb()).auth.signOut({ scope: "local" });
  put({ step: "out", me: null, health: false, at: 0, state: "ok" });
}
/** 서버에 저장한 끼니맵 기록과 동의를 모두 지우고 로그아웃한다. 로그인 계정은 다른 앱과 함께 써서 남는다. */
export async function eraseServer(clear: boolean): Promise<boolean> {
  const { error } = await (await sb()).rpc("meal_withdraw", { p_kind: "basic" });
  if (error) return false;
  put({ step: "wait" }); await signOut(clear); return true;
}

let running: Promise<void> | null = null, again = false, timer: ReturnType<typeof setTimeout> | undefined;
/** 맞추기. full = 서버 것을 먼저 받는다. 겹쳐 부르면 끝난 뒤 한 번 더 한다. */
export function sync(full: boolean): Promise<void> {
  if (running) { again = true; return running; }
  running = run(full).finally(() => { running = null; if (again) { again = false; void sync(false); } });
  return running;
}
async function run(full: boolean, retry = 2): Promise<void> {
  const me = now.me, s0 = synced();
  if (!me || now.step !== "in" || s0?.user !== me.id) return;
  put({ state: "busy" });
  const c = await sb(); let server: Synced["docs"] | null = null;
  if (full) {
    const { data, error } = await c.from("meal_data").select("key,data,rev");
    if (error) return put({ state: "offline" });
    server = Object.fromEntries((data as { key: string; data: Json; rev: number }[]).map((r) => [r.key, { rev: r.rev, data: r.data }]));
  }
  if (now.me?.id !== me.id || now.step !== "in") return;
  // 여기부터 기기에 쓰기까지는 멈추지 않고 한 번에 한다(그사이 고친 것이 사라지지 않게)
  const s = synced() ?? s0, theirs = server ?? s.docs, data = (d: Synced["docs"]) => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v.data]));
  if (!now.health) delete theirs.health;
  const next = mergeDocs(data(s.docs), toDocs(local()), data(theirs));
  if (server) {
    const to = toLocal(next), was = local(); hold = true;
    for (const [k, v] of Object.entries(to)) if (k === "taste" ? readRaw(k) !== v : v !== null || k === "eaten" || k === "log" || (k === "goal" && next.health !== undefined && was.goal !== "null") ? !sameRaw(v, was[k]) : false) writeRaw(k, v);
    hold = false;
  }
  const docs = { ...theirs }; let stale = false, failed: Account["state"] = "ok";
  for (const [k, v] of Object.entries(next)) {
    if ((k === "health" && !now.health) || (theirs[k] && same(theirs[k].data, v))) continue;
    const { data: rev, error } = await c.rpc("meal_put", { p_key: k, p_data: v, p_rev: theirs[k]?.rev ?? 0 });
    if (now.me?.id !== me.id) return;
    if (error) { if (error.code === "42501") { failed = "offline"; void recheck(); } else failed = /MEAL_QUOTA/.test(error.message) || error.code === "23514" ? "full" : "offline"; if (!server && s.docs[k]) docs[k] = s.docs[k]; continue; }
    if (rev === null) { stale = true; delete docs[k]; if (s.docs[k]) docs[k] = s.docs[k]; } else docs[k] = { rev: rev as number, data: v };
  }
  // 서버에 올리지 못한 것은 지난번 상태로 두어 다음에 다시 견준다
  hold = true; keep({ user: me.id, docs: Object.fromEntries(Object.entries(docs).map(([k, d]) => [k, !same(d.data, next[k]) && s.docs[k] ? { ...d, data: s.docs[k].data } : d])) }); hold = false;
  if (stale && retry > 0) return run(true, retry - 1);
  put({ state: failed, at: Date.now() });
}
const sameRaw = (a: string | null, b: string | null) => { if (a === b) return true; try { return a !== null && b !== null && same(JSON.parse(a) as Json, JSON.parse(b) as Json); } catch { return false; } };
async function recheck() {
  const { data, error } = await (await sb()).from("meal_consents").select("kind");
  if (error) return;
  const kinds = (data as { kind: string }[]).map((x) => x.kind);
  if (!kinds.includes("basic")) put({ step: "consent", health: false }); else put({ health: kinds.includes("health") });
}
let later: ReturnType<typeof setTimeout> | undefined;
/** 끊긴 동안 확인하지 못한 로그인을 잇는다. 로그인 도구가 실패를 잠시 기억하므로 될 때까지 몇 번 더 본다. */
async function resume(left = 12): Promise<void> {
  clearTimeout(later);
  try { const { data } = await (await sb()).auth.getSession(); if (data.session) return await enter(toMe(data.session.user)); } catch { /* 아직 끊겨 있음 */ }
  if (left > 0 && now.step === "wait" && !now.me && hadLogin()) later = setTimeout(() => void resume(left - 1), 8000);
}
/** 기기에 무엇을 적으면 잠시 뒤 올리고, 화면으로 돌아오면 다른 기기 것을 받는다 */
export function watch(): () => void {
  const off = onWrite((key) => { if (hold || now.step !== "in" || !LOCAL_KEYS.includes(key)) return; clearTimeout(timer); timer = setTimeout(() => void sync(false), 1200); });
  const back = () => { if (document.visibilityState === "visible") { if (now.step === "in") void sync(true); else if (now.step === "wait") void (now.me ? check() : started ? resume() : startAccount()); } else if (now.step === "in") { clearTimeout(timer); void sync(false); } };
  document.addEventListener("visibilitychange", back); window.addEventListener("online", back);
  return () => { off(); document.removeEventListener("visibilitychange", back); window.removeEventListener("online", back); };
}
