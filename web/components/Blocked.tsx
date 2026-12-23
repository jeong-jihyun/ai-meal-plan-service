import Link from "next/link";
import { Icon } from "./icons";

export function BlockedText() {
  return (
    <>
      <p className="alert"><Icon name="alert" />지금은 의사·영양사와 먼저 상의하는 게 좋아요</p>
      <p>답해 주신 내용에 해당하면 필요한 식사가 사람마다 달라서, 끼니맵이 식단을 자동으로 만들지 않아요.</p>
      <ul className="bullets">
        <li>다니는 병원이나 보건소에서 식사 상담을 받을 수 있는지 물어보세요.</li>
        <li>약을 먹고 있다면 함께 먹으면 안 되는 음식을 약사에게 확인하세요.</li>
        <li>18세 미만이라면 보호자와 함께 상의해 주세요.</li>
      </ul>
    </>
  );
}
export function Blocked({ title }: { title: string }) {
  return (
    <div className="narrow">
      <header className="page-head"><h1>{title}</h1></header>
      <section className="panel blocked">
        <BlockedText />
        <p className="muted">장보기와 기록은 자동 식단 없이도 직접 적어서 쓸 수 있게 준비하고 있어요(5·6단계).</p>
        <Link className="btn wide" href="/setup?step=1&edit=1">건강 확인 다시 답하기</Link>
      </section>
    </div>
  );
}
