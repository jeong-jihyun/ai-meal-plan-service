const P = {
  today: <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  week: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  shop: <><path d="M4 9h16l-1.5 10a1.5 1.5 0 0 1-1.5 1.3H7A1.5 1.5 0 0 1 5.500 19z" /><path d="M8 9l3-6M16 9l-3-6M10 13v4M14 13v4" /></>,
  log: <path d="M5 20V11M12 20V4M19 20v-6M3 20h18" />,
  my: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4-6 8-6s7 2 8 6" /></>,
  check: <path d="M5 12.500l4.500 4.500L19 7.500" />,
  left: <path d="M15 18l-6-6 6-6" />,
  alert: <><path d="M12 3.500l9.500 16.500h-19z" /><path d="M12 10v4.500M12 17.300v.2" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  breakfast: <path d="M3 18h18M6 14a6 6 0 0 1 12 0M12 4v2M4.500 8L6 9.500M19.500 8L18 9.500" />,
  lunch: <><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600L7 7M17 17l1.400 1.400M18.400 5.600L17 7M7 17l-1.400 1.400" /></>,
  dinner: <path d="M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z" />,
  snack: <path d="M12 8c-5-3-8 1-7 6s4 7 7 5c3 2 6 0 7-5s-2-9-7-6zM12 8c0-2 1-4 3-4" />,
  search: <><circle cx="11" cy="11" r="6" /><path d="M16 16l4 4" /></>,
  fire: <path d="M12 3c4 4 6 7 6 10a6 6 0 0 1-12 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3 0-6 2-9z" />,
  minus: <path d="M5 12h14" />,
  star: <path d="M12 4l2.500 5.200 5.500.8-4 4 1 5.600-5-2.700-5 2.700 1-5.600-4-4 5.500-.8z" />,
  right: <path d="M9 18l6-6-6-6" />,
};
export type IconName = keyof typeof P;
export function Icon({ name, size = 22 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{P[name]}</svg>
  );
}
/** 로고: 아침·점심·저녁 점 3개와 그릇. 색은 globals.css의 --primary를 따른다. */
export function Logo() {
  return (
    <span className="logo">
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <rect width="64" height="64" rx="16" fill="var(--primary)" />
        <path d="M11 32h42a21 19 0 0 1-13 17.500V52H24v-2.500A21 19 0 0 1 11 32z" fill="#fff" />
        <circle cx="19" cy="21" r="5" fill="#fff" /><circle cx="32" cy="17" r="5" fill="#fff" /><circle cx="45" cy="21" r="5" fill="#fff" />
      </svg>끼니맵
    </span>
  );
}
