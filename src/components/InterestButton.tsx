"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function InterestButton({
  nickname,
  initialStreak,
  initialRegisteredToday,
  initialCanRegisterToday,
  target = 7,
  size = "md",
}: {
  nickname: string;
  initialStreak: number;
  initialRegisteredToday: boolean;
  initialCanRegisterToday: boolean;
  target?: number;
  size?: "sm" | "md";
}) {
  const [streak, setStreak] = useState(initialStreak);
  const [registeredToday, setRegisteredToday] = useState(initialRegisteredToday);
  const [canRegisterToday, setCanRegisterToday] = useState(initialCanRegisterToday);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function register() {
    setLoading(true);
    const res = await fetch(`/api/interest/${nickname}`, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (res.ok) {
      setStreak(data.streak);
      setRegisteredToday(true);
      setCanRegisterToday(false);
      if (data.unlocked) {
        router.refresh();
      }
    } else {
      alert(data.error || "처리에 실패했어요.");
    }
  }

  const disabled = loading || registeredToday || !canRegisterToday;
  const sm = size === "sm";
  const label = registeredToday ? "오늘 등록함" : "관심 등록";

  return (
    <button
      onClick={register}
      disabled={disabled}
      aria-label={`${label}, ${target}일 중 ${streak}일 연속`}
      title={`${target}일 연속 등록하면 팔로우와 메시지가 열려요.`}
      className={`btn btn-line ${sm ? "btn-sm" : ""} ${
        registeredToday ? "disabled:opacity-100" : ""
      }`}
    >
      <span aria-hidden className="flex items-center gap-[3px]">
        {Array.from({ length: target }, (_, i) => (
          <span
            key={i}
            className={`block rounded-[1px] transition-colors duration-500 ${
              sm ? "h-2.5 w-[2px]" : "h-3 w-[3px]"
            } ${i < streak ? "bg-indigo" : "bg-line"}`}
          />
        ))}
      </span>
      <span className={registeredToday ? "text-ink-faint" : "text-ink"}>
        {label}
      </span>
    </button>
  );
}
