"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function RegisterPage() {
  const [nickname, setNickname] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nickname, displayName, password }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(data.error || "가입에 실패했어요.");
      return;
    }
    router.push("/feed");
    router.refresh();
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[22rem] flex-col justify-center px-6 py-16">
      <h1 className="font-serif text-5xl font-bold tracking-[0.14em]">마주</h1>
      <p className="mt-5 mb-12 font-serif text-[17px] leading-relaxed text-ink-soft">
        좋아요도, 댓글도, 숫자도 없어요.<br />사진과 사람만 있어요.
      </p>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <input
          className="field"
          placeholder="닉네임 (영문, 숫자 3~20자)"
          aria-label="닉네임"
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
        />
        <input
          className="field"
          placeholder="보여질 이름 (선택)"
          aria-label="보여질 이름"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
        />
        <input
          className="field"
          placeholder="비밀번호"
          aria-label="비밀번호"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && <p className="text-sm text-danger">{error}</p>}
        <button type="submit" disabled={loading} className="btn btn-ink mt-3 py-3">
          가입하기
        </button>
      </form>
      <p className="mt-8 text-sm text-ink-soft">
        이미 계정이 있다면{" "}
        <Link href="/login" className="text-ink underline underline-offset-4">
          로그인
        </Link>
      </p>
    </main>
  );
}
