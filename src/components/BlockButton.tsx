"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function BlockButton({
  nickname,
  blocked,
}: {
  nickname: string;
  blocked: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function toggle() {
    setBusy(true);
    await fetch("/api/block", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nickname, action: blocked ? "unblock" : "block" }),
    });
    setBusy(false);
    router.refresh();
  }

  return (
    <button
      onClick={toggle}
      disabled={busy}
      className="text-xs text-ink-faint underline underline-offset-4 hover:text-danger disabled:opacity-50"
    >
      {blocked ? "차단 해제" : "차단"}
    </button>
  );
}
