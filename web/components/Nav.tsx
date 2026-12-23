"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, Logo } from "./icons";
import type { IconName } from "./icons";

const TABS: { href: string; name: string; icon: IconName }[] = [
  { href: "/", name: "오늘", icon: "today" },
  { href: "/week", name: "주간", icon: "week" },
  { href: "/shop", name: "장보기", icon: "shop" },
  { href: "/log", name: "기록", icon: "log" },
  { href: "/my", name: "마이", icon: "my" },
];
export function Nav() {
  const path = usePathname();
  return (
    <nav className="nav" aria-label="주 메뉴">
      <Link href="/" className="nav-logo" aria-label="끼니맵 첫 화면"><Logo /></Link>
      <ul>
        {TABS.map((t) => (
          <li key={t.href} className={t.href === "/shop" ? "center" : undefined}>
            <Link href={t.href} aria-current={path === t.href ? "page" : undefined}>
              <span><Icon name={t.icon} /></span>{t.name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
