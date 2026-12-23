"use client";
import { useFlag } from "@/lib/store";

export function KcalSwitch() {
  const [hide, setHide] = useFlag("hideKcal");
  return (
    <label className="switch">
      <span><b>열량·단백질 숫자 숨기기</b><small>오늘과 주간 화면에서 숫자가 사라져요</small></span>
      <input type="checkbox" role="switch" checked={hide} onChange={(e) => setHide(e.target.checked)} />
    </label>
  );
}
