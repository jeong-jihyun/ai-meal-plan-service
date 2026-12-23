import type { Metadata, Viewport } from "next";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";
import { Nav } from "@/components/Nav";
import { Logo } from "@/components/icons";

export const metadata: Metadata = {
  title: { default: "끼니맵", template: "%s | 끼니맵" },
  description: "혈당·혈압 관리와 알레르기에 맞춰 일주일 식단을 짜 주는 서비스",
};
export const viewport: Viewport = { themeColor: "#F2F4F6", viewportFit: "cover", width: "device-width", initialScale: 1 };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <Nav />
        <div className="shell">
          <div className="mobile-top"><Logo /><span className="pill">기기에 저장</span></div>
          <main>{children}</main>
          <footer>지금 보이는 메뉴와 영양 수치는 예시 추정치예요. 끼니맵은 식사 계획을 도와요. 진단이나 치료를 대신하지 않아요.</footer>
        </div>
      </body>
    </html>
  );
}
