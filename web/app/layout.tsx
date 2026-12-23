import type { Metadata, Viewport } from "next";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";
import { Nav } from "@/components/Nav";
import { Logo } from "@/components/icons";

export const metadata: Metadata = {
  title: { default: "끼니맵", template: "%s | 끼니맵" },
  description: "취향과 알레르기를 반영해 일주일 식단과 장보기 목록을 정리해 주는 서비스",
};
export const viewport: Viewport = { themeColor: "#FFFCFA", viewportFit: "cover", width: "device-width", initialScale: 1 };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <Nav />
        <div className="shell">
          <div className="mobile-top"><Logo /></div>
          <main>{children}</main>
          <footer>지금 보이는 메뉴와 영양 수치는 예시 추정치예요. 끼니맵은 식사 계획을 돕는 서비스이며 의료 조언이 아니에요.</footer>
        </div>
      </body>
    </html>
  );
}
