/**
 * 기기 기록과 서버 기록 합치기(순수 함수).
 * 기기에는 지금처럼 `mealmap:` 저장값이 있고, 서버에는 아래 묶음(doc)으로 나눠 둔다.
 * 건강 정보(health)는 따로 동의한 사람만 서버에 올린다.
 */
export type Json = null | boolean | number | string | Json[] | { [k: string]: Json };
type Obj = { [k: string]: Json };
export type Docs = Record<string, Json>;
/** 기기 저장값 {이름: 글자}. 이름에는 `mealmap:`이 붙지 않는다. */
export type Local = Record<string, string | null>;

const HEALTH = ["care", "quiet", "clinicAvoid", "memo", "allergens", "otherAllergies", "line"];
const TASTE = ["dislikes", "slots", "people", "maxMinutes", "budget", "wish", "asked"];
const MAPS = ["picks", "kcal", "shop"], LISTS = ["foods", "sets", "favs", "searches"];
export const LOCAL_KEYS = ["profile", "goal", "hideKcal", "log", "eaten", ...MAPS, ...LISTS];

const isObj = (v: Json | undefined): v is Obj => !!v && typeof v === "object" && !Array.isArray(v);
const parse = (raw: string | null | undefined): Json | undefined => { try { return raw ? (JSON.parse(raw) as Json) : undefined; } catch { return undefined; } };
const pick = (o: Obj, keys: string[]): Obj => Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));
/** 글자 순서가 달라도 같은 내용이면 같다 */
export const same = (a: Json | undefined, b: Json | undefined): boolean => stable(a) === stable(b);
function stable(v: Json | undefined): string {
  if (Array.isArray(v)) return `[${v.map(stable).join(",")}]`;
  if (isObj(v)) return `{${Object.keys(v).sort().map((k) => JSON.stringify(k) + ":" + stable(v[k])).join(",")}}`;
  return JSON.stringify(v) ?? "";
}

/** 기기 저장값 → 서버 묶음. 기록(log)은 달마다 나눈다. */
export function toDocs(l: Local): Docs {
  const d: Docs = {}, p = parse(l.profile), goal = parse(l.goal);
  if (isObj(p) && p.v === 3) { d.health = pick(p, HEALTH); d.taste = pick(p, TASTE); }
  if (typeof goal === "number") d.health = { ...(d.health as Obj | undefined), goal };
  if (l.hideKcal !== null && l.hideKcal !== undefined) d.view = { hideKcal: l.hideKcal === "1" };
  for (const k of MAPS) { const v = parse(l[k]); if (isObj(v)) d[k] = v; }
  for (const k of LISTS) { const v = parse(l[k]); if (Array.isArray(v)) d[k] = v; }
  const old = parse(l.eaten), log = { ...(Array.isArray(old) ? Object.fromEntries(old.filter((k) => typeof k === "string").map((k) => [k, {}])) : {}), ...(isObj(parse(l.log)) ? (parse(l.log) as Obj) : {}) };
  for (const [k, v] of Object.entries(log)) if (/^\d{4}-\d{2}-/.test(k)) (d[`log:${k.slice(0, 7)}`] ??= {} as Obj)[k as keyof Json] = v as never;
  return d;
}
/** 서버 묶음 → 기기 저장값. 건강 정보가 없으면 설정(profile)은 만들지 않고, 처음 설정에 쓸 취향(taste)만 준다. */
export function toLocal(d: Docs): Local {
  const l: Local = {}, h = isObj(d.health) ? d.health : undefined, t = isObj(d.taste) ? d.taste : undefined;
  l.profile = h && Array.isArray(h.allergens) && Array.isArray(h.care) ? JSON.stringify({ v: 3, ...pick(h, HEALTH), ...(t ? pick(t, TASTE) : {}) }) : null;
  l.taste = !l.profile && t ? JSON.stringify(t) : null;
  l.goal = typeof h?.goal === "number" ? String(h.goal) : null;
  l.hideKcal = isObj(d.view) ? (d.view.hideKcal ? "1" : "0") : null;
  for (const k of [...MAPS, ...LISTS]) l[k] = d[k] === undefined ? null : JSON.stringify(d[k]);
  const log = Object.assign({}, ...Object.entries(d).filter(([k, v]) => k.startsWith("log:") && isObj(v)).map(([, v]) => v)) as Obj;
  l.log = Object.keys(log).length ? JSON.stringify(log) : null; l.eaten = null;
  return l;
}

/**
 * 세 갈래 합치기: base = 지난번에 맞춘 값, mine = 이 기기, theirs = 서버.
 * 한쪽만 고쳤으면 고친 쪽, 둘 다 고쳤으면 이 기기 것. 알레르기 같은 목록은 양쪽에서 더한 것을 모두 남긴다.
 */
export function merge(base: Json | undefined, mine: Json | undefined, theirs: Json | undefined): Json | undefined {
  if (theirs === undefined) return mine;
  if (mine === undefined) return isObj(base) && isObj(theirs) ? merge(base, {}, theirs) : theirs;
  if (Array.isArray(mine) && Array.isArray(theirs)) return mergeList(Array.isArray(base) ? base : [], mine, theirs);
  if (isObj(mine) && isObj(theirs)) {
    const b = isObj(base) ? base : {}, out: Obj = {};
    for (const k of new Set([...Object.keys(theirs), ...Object.keys(mine)])) {
      const v = strings(mine[k]) && strings(theirs[k]) ? mergeList(strings(b[k]) ? (b[k] as Json[]) : [], mine[k] as Json[], theirs[k] as Json[]) : one(b[k], mine[k], theirs[k]);
      if (v !== undefined) out[k] = v;
    }
    return out;
  }
  return one(base, mine, theirs);
}
const one = (b: Json | undefined, m: Json | undefined, t: Json | undefined) => (same(b, m) ? t : same(b, t) ? m : m === undefined ? t : m);
const strings = (v: Json | undefined): boolean => Array.isArray(v) && v.every((x) => typeof x === "string");
const id = (v: Json) => (isObj(v) && typeof v.name === "string" ? v.name : stable(v));
function mergeList(base: Json[], mine: Json[], theirs: Json[]): Json[] {
  const b = new Map(base.map((x) => [id(x), x])), t = new Map(theirs.map((x) => [id(x), x])), m = new Map(mine.map((x) => [id(x), x]));
  const kept = mine.flatMap((x) => { const k = id(x), v = b.has(k) && !t.has(k) && same(b.get(k), x) ? undefined : one(b.get(k), x, t.get(k) ?? x); return v === undefined ? [] : [v]; });
  return [...kept, ...theirs.filter((x) => { const k = id(x); return !m.has(k) && !(b.has(k) && same(b.get(k), x)); })];
}

/**
 * 묶음 전체 합치기. 기기에 묶음이 통째로 없으면 "지웠다"가 아니라 "아직 없다"로 보고 서버 것을 받는다.
 * 달마다 나눈 기록(log:)만 예외다. 그 달 끼니를 모두 지우면 묶음이 사라지기 때문이다.
 */
export function mergeDocs(base: Docs, mine: Docs, theirs: Docs): Docs {
  const out: Docs = {};
  for (const k of new Set([...Object.keys(theirs), ...Object.keys(mine)])) {
    const v = mine[k] === undefined && !k.startsWith("log:") ? theirs[k] : merge(base[k], mine[k], theirs[k]);
    if (v !== undefined) out[k] = v;
  }
  return out;
}

/** 지난번에 맞춘 상태. user가 다르면 다른 사람의 기록이다. */
export type Synced = { user: string; docs: Record<string, { rev: number; data: Json }> };
export function parseSynced(raw: string | null): Synced | null {
  const v = parse(raw);
  return isObj(v) && typeof v.user === "string" && isObj(v.docs) ? (v as unknown as Synced) : null;
}
