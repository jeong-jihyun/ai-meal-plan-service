import { Soon } from "@/components/Soon";
export const metadata = { title: "장보기" };
export default function Page() {
  return <Soon icon="shop" title="장보기" step={5}
    items={["일주일 재료를 한 목록으로 합치기", "집에 있는 재료 빼기", "산 재료 체크하기"]} />;
}
