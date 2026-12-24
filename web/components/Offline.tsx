"use client";
import { useEffect, useState } from "react";

/** 끊겨도 열리게 준비하고, 끊긴 동안에만 한 줄로 알려 준다. */
export function Offline() {
  const [off, setOff] = useState(false);
  useEffect(() => {
    if (process.env.NODE_ENV === "production") navigator.serviceWorker?.register(`/sw.js?v=${process.env.BUILD}`, { updateViaCache: "none" }).catch(() => {});
    const see = () => setOff(!navigator.onLine);
    see(); addEventListener("online", see); addEventListener("offline", see);
    return () => { removeEventListener("online", see); removeEventListener("offline", see); };
  }, []);
  return <div role="status">{off && <p className="offline">인터넷이 끊겨 있어요. 적은 내용은 이 기기에 저장돼요.</p>}</div>;
}
