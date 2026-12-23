import { Soon } from "@/components/Soon";
export const metadata = { title: "기록" };
export default function Page() {
  return <Soon icon="log" title="기록" step={6}
    items={["먹은 끼니 모아 보기", "끼니 만족도 남기기", "로그인하면 다른 기기에서도 이어 보기"]} />;
}
