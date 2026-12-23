// 날짜는 모두 "YYYY-MM-DD" 글자로 다룬다. 기준 시간대는 한국(Asia/Seoul).
const DAY = 86_400_000;
const toMs = (iso: string) => Date.parse(iso + "T00:00:00Z");
export const WEEKDAYS = ["월", "화", "수", "목", "금", "토", "일"] as const;

export function todayKst(now = new Date()): string {
  return new Date(now.getTime() + 9 * 3_600_000).toISOString().slice(0, 10);
}
export function hourKst(now = new Date()): number {
  return new Date(now.getTime() + 9 * 3_600_000).getUTCHours();
}
export function addDays(iso: string, n: number): string {
  return new Date(toMs(iso) + n * DAY).toISOString().slice(0, 10);
}
/** 월요일=0 … 일요일=6 */
export function weekdayIndex(iso: string): number {
  return (new Date(toMs(iso)).getUTCDay() + 6) % 7;
}
export function weekStart(iso: string): string {
  return addDays(iso, -weekdayIndex(iso));
}
/** 1970-01-05(월)부터 센 주 번호 */
export function weekNumber(iso: string): number {
  return Math.round((toMs(weekStart(iso)) - toMs("1970-01-05")) / (7 * DAY));
}
export function label(iso: string): string {
  const [, m, d] = iso.split("-").map(Number);
  return `${m}월 ${d}일 ${WEEKDAYS[weekdayIndex(iso)]}요일`;
}
export function shortLabel(iso: string): string {
  const [, m, d] = iso.split("-").map(Number);
  return `${m}.${d}`;
}
