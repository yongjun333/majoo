"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ReportAdminActions({ postId }: { postId: string }) {
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function act(action: "dismiss" | "delete") {
    setBusy(true);
    await fetch("/api/admin/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ postId, action }),
    });
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="flex gap-3">
      <button
        onClick={() => act("dismiss")}
        disabled={busy}
        className="btn btn-sm btn-line"
      >
        문제없음
      </button>
      <button
        onClick={() => act("delete")}
        disabled={busy}
        className="btn btn-sm text-danger"
      >
        삭제
      </button>
    </div>
  );
}
