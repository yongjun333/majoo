"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function LoginPage() {
  const [nickname, setNickname] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nickname, password }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(data.error || "로그인에 실패했어요.");
      return;
    }
    router.push("/feed");
    router.refresh();
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[22rem] flex-col justify-center px-6 py-16">
      <h1 className="font-serif text-5xl font-bold tracking-[0.14em]">마주</h1>
      <p className="mt-5 mb-12 font-serif text-[17px] leading-relaxed text-ink-soft">
        누구나 볼 수 있지만,<br />마주하려면 시간이 걸려요.
      </p>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <input
          className="field"
          placeholder="닉네임"
          aria-label="닉네임"
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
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
          로그인
        </button>
      </form>
      <p className="mt-8 text-sm text-ink-soft">
        처음이라면{" "}
        <Link href="/register" className="text-ink underline underline-offset-4">
          가입하기
        </Link>
      </p>
    </main>
  );
}
