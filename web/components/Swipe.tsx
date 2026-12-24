"use client";
import { useEffect, useRef, useState } from "react";
import type { PointerEvent, ReactNode } from "react";

/** 옆으로 밀면 빠지는 한 줄. 왼쪽·오른쪽 모두 되고, 조금만 밀다 놓으면 제자리로 돌아온다. 위아래로 넘기는 동작은 막지 않는다. */
export function Swipe({ onDrop, children }: { onDrop: () => void; children: ReactNode }) {
  const [x, setX] = useState(0), [moving, setMoving] = useState(false);
  const from = useRef<{ x: number; y: number; t: number; on: boolean } | null>(null), dragged = useRef(false);
  const drop = useRef(onDrop), timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => { drop.current = onDrop; });
  useEffect(() => () => clearTimeout(timer.current), []);

  const down = (e: PointerEvent) => { dragged.current = false; if (e.isPrimary && e.button === 0 && !timer.current) from.current = { x: e.clientX, y: e.clientY, t: e.timeStamp, on: false }; };
  const move = (e: PointerEvent<HTMLLIElement>) => {
    const f = from.current; if (!f || !e.isPrimary) return;
    const dx = e.clientX - f.x, dy = e.clientY - f.y;
    if (!f.on) {
      if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) { from.current = null; return; }
      if (Math.abs(dx) < 10) return;
      f.on = dragged.current = true; setMoving(true); e.currentTarget.setPointerCapture(e.pointerId);
    }
    setX(dx);
  };
  const up = (e: PointerEvent<HTMLLIElement>) => {
    const f = from.current; from.current = null; if (!f?.on) return;
    const dx = e.clientX - f.x, w = e.currentTarget.offsetWidth, far = Math.abs(dx);
    setMoving(false);
    if (far > Math.min(140, w * 0.35) || (far > 50 && far / Math.max(1, e.timeStamp - f.t) > 0.6)) { setX(Math.sign(dx) * w); timer.current = setTimeout(() => drop.current(), 170); }
    else setX(0);
  };
  return (
    <li className={moving ? "moving" : undefined} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { from.current = null; setMoving(false); setX(0); }}
      onClickCapture={(e) => { if (dragged.current) { dragged.current = false; e.preventDefault(); e.stopPropagation(); } }}>
      {x !== 0 && <span className={x > 0 ? "swipe-bg" : "swipe-bg end"} style={{ width: Math.abs(x) }} aria-hidden="true">빼기</span>}
      <div className="buy" style={x ? { transform: `translateX(${x}px)` } : undefined}>{children}</div>
    </li>
  );
}
