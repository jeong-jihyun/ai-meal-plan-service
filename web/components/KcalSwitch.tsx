"use client";
import { useFlag } from "@/lib/store";

export function KcalSwitch() {
  const [hide, setHide] = useFlag("hideKcal");
  return (
    <label className="switch">
      <span><b>칼로리·영양소 숫자 숨기기</b><small>모든 화면에서 숫자가 사라져요</small></span>
      <input type="checkbox" role="switch" checked={hide} onChange={(e) => setHide(e.target.checked)} />
    </label>
  );
}
