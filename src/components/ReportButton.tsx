"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { REPORT_REASONS } from "@/lib/moderation-reasons";

export default function ReportButton({ postId }: { postId: string }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  async function report(reason: string) {
    setBusy(true);
    setError("");
    const res = await fetch(`/api/posts/${postId}/report`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason }),
    });
    setBusy(false);
    if (res.ok) {
      router.refresh();
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "신고하지 못했어요. 다시 시도해주세요.");
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="text-xs text-ink-faint hover:text-ink-soft"
      >
        신고
      </button>
    );
  }

  return (
    <div className="w-full rounded-[6px] border border-line bg-surface p-3">
      <p className="mb-2 text-sm text-ink-soft">
        어떤 문제인가요? 신고하면 이 사진은 바로 숨겨져요.
      </p>
      <div className="flex flex-col items-start gap-1.5">
        {REPORT_REASONS.map((r) => (
          <button
            key={r}
            disabled={busy}
            onClick={() => report(r)}
            className="text-left text-sm text-ink underline decoration-line underline-offset-4 hover:decoration-ink-faint disabled:opacity-50"
          >
            {r}
          </button>
        ))}
      </div>
      {error && <p className="mt-2 text-xs text-danger">{error}</p>}
      <button
        onClick={() => setOpen(false)}
        className="mt-3 text-xs text-ink-faint hover:text-ink-soft"
      >
        취소
      </button>
    </div>
  );
}
