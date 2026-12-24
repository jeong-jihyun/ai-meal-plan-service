import Link from "next/link";
import { Icon } from "@/components/icons";
export const metadata = { title: "저장하는 정보" };
export default function Page() {
  return (
    <div className="narrow doc">
      <header className="page-head pick-head"><Link className="icon-btn" href="/my" aria-label="마이로"><Icon name="left" /></Link><div><p>개인정보 처리 안내, 2026년 12월 24일부터</p><h1>저장하는 정보</h1></div></header>
      <section className="panel"><h2>로그인하지 않으면</h2><p>모든 내용은 쓰고 있는 기기에만 저장되고 서버로 보내지 않아요.</p></section>
      <section className="panel"><h2>로그인하면 저장하는 것</h2>
        <dl className="kv">
          <div><dt>계정</dt><dd>이메일, 이름(별명), 프로필 사진 주소, 로그인 방법과 시각</dd></div>
          <div><dt>식사</dt><dd>먹은 기록, 바꾼 메뉴, 장보기, 내 음식과 내 식사, 즐겨찾기, 최근 검색</dd></div>
          <div><dt>취향과 여건</dt><dd>싫어하는 재료, 끼니, 조리 시간, 인원, 식비, 바라는 식사</dd></div>
        </dl>
        <p className="muted">여러 기기에서 이어 쓰는 데에만 써요.</p></section>
      <section className="panel"><h2>따로 동의해야 저장하는 건강 정보</h2>
        <p>식사 관리 목적, 알레르기, 병원에서 피하라고 한 음식과 메모, 바라는 식사를 적은 글, 목표 칼로리, 숫자 숨기기 설정</p>
        <p className="muted">동의하지 않아도 다른 기능은 똑같이 쓸 수 있고, 이 정보는 기기에만 남아요. 마이에서 언제든 켜고 끌 수 있고, 끄면 서버에서 바로 지워요.</p></section>
      <section className="panel"><h2>근처에서 먹기를 쓰면</h2><p>적은 회사 위치는 쓰는 기기에만 저장해요. 찾기를 누를 때 회사 위치나 지금 있는 곳(100m쯤으로 뭉뚱그린 값)과 음식 이름을 카카오 장소 검색에 보내요. 누구인지와 건강 정보는 보내지 않고, 위치와 찾은 결과는 서버에 저장하지 않아요.</p></section>
      <section className="panel"><h2>의견을 보내면</h2><p>적은 글과 종류, 보낸 시각만 저장해요. 누가 보냈는지는 저장하지 않고, 운영자가 읽은 뒤 지우거나 늦어도 1년이 지나면 지워요.</p></section>
      <section className="panel"><h2>보관하는 곳과 기간</h2>
        <ul className="bullets"><li>Supabase의 서울 지역 서버에 보관하고, 화면은 Vercel이 보여 줘요. 두 곳은 저장과 전송만 맡아요.</li><li>지우거나 동의를 거둘 때까지 보관해요. 광고에 쓰거나 다른 곳에 팔지 않아요.</li><li>본인만 자기 기록을 읽고 고칠 수 있어요. 운영 화면에서는 쓰는 사람 수만 세고, 누구의 기록인지는 보여 주지 않아요.</li></ul></section>
      <section className="panel"><h2>지우고 싶을 때</h2>
        <p>마이의 ‘서버 기록 지우기’를 누르면 저장한 기록과 동의 내역을 바로 지워요. 로그인 계정은 같은 운영자의 다른 서비스와 함께 써서 남아 있어요. 계정까지 지우려면 아래로 알려 주세요.</p></section>
      <section className="panel"><h2>그 밖에</h2><ul className="bullets"><li>만 14세 미만은 로그인할 수 없어요. 로그인하지 않고 쓸 수 있어요.</li><li>내 정보를 보거나, 고치거나, 지우거나, 쓰지 말라고 요청할 수 있어요.</li></ul></section>
      <section className="panel"><h2>문의</h2><p>운영자 정지현, <a className="link" href="mailto:mujuk73@gmail.com">mujuk73@gmail.com</a></p></section>
    </div>
  );
}
