"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function DeleteButton({ postId }: { postId: string }) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleDelete() {
    if (!confirm("이 사진을 삭제할까요?")) return;
    setLoading(true);
    const res = await fetch(`/api/posts/${postId}`, { method: "DELETE" });
    setLoading(false);
    if (res.ok) {
      router.refresh();
    } else {
      const data = await res.json().catch(() => ({}));
      alert(data.error || "삭제에 실패했어요.");
    }
  }

  return (
    <button
      onClick={handleDelete}
      disabled={loading}
      className="text-xs text-ink-faint hover:text-danger disabled:opacity-50"
    >
      {loading ? "삭제 중" : "삭제"}
    </button>
  );
}
