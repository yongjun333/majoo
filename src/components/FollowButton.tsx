"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function FollowButton({
  nickname,
  initialFollowing,
  size = "md",
}: {
  nickname: string;
  initialFollowing: boolean;
  size?: "sm" | "md";
}) {
  const [following, setFollowing] = useState(initialFollowing);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function toggle() {
    setLoading(true);
    const action = following ? "unfollow" : "follow";
    const res = await fetch("/api/follow", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nickname, action }),
    });
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (res.ok) {
      setFollowing(!following);
      router.refresh();
    } else {
      alert(data.error || "처리에 실패했어요.");
    }
  }

  return (
    <button
      onClick={toggle}
      disabled={loading}
      className={`btn ${size === "sm" ? "btn-sm" : ""} ${
        following ? "btn-line" : "btn-ink"
      }`}
    >
      {following ? "팔로잉" : "팔로우"}
    </button>
  );
}
