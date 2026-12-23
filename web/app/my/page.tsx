import { KcalSwitch } from "@/components/KcalSwitch";
export const metadata = { title: "마이" };
export default function Page() {
  return (
    <div className="narrow">
      <header className="page-head"><h1>마이</h1></header>
      <section className="panel"><h2>화면 설정</h2><KcalSwitch /></section>
      <section className="panel"><h2>앞으로 들어올 설정</h2>
        <ul className="plain">
          <li>알레르기·싫어하는 재료<span>2단계</span></li>
          <li>식사 인원·조리 시간·예산<span>2단계</span></li>
          <li>로그인과 데이터 삭제<span>6단계</span></li>
        </ul>
      </section>
    </div>
  );
}
