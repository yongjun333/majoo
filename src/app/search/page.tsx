"use client";

import { useState } from "react";
import Link from "next/link";
import NavBar from "@/components/NavBar";
import Avatar from "@/components/Avatar";

type UserResult = {
  nickname: string;
  display_name: string;
  avatar_path: string | null;
};

export default function SearchPage() {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<UserResult[]>([]);
  const [loading, setLoading] = useState(false);

  async function handleChange(value: string) {
    setQ(value);
    if (!value.trim()) {
      setResults([]);
      return;
    }
    setLoading(true);
    const res = await fetch(`/api/search?q=${encodeURIComponent(value)}`);
    const data = await res.json();
    setResults(data.users || []);
    setLoading(false);
  }

  return (
    <>
      <NavBar />
      <main className="mx-auto w-full max-w-[30rem] flex-1 px-5 pb-28 pt-10">
        <h1 className="mb-2 font-serif text-2xl">찾기</h1>
        <p className="mb-6 text-sm text-ink-soft">
          아는 사람의 닉네임이나 이름으로 찾아요. 추천은 없어요.
        </p>
        <input
          autoFocus
          className="field"
          placeholder="닉네임 또는 이름"
          aria-label="닉네임 또는 이름으로 찾기"
          value={q}
          onChange={(e) => handleChange(e.target.value)}
        />
        <div className="mt-6 flex flex-col divide-y divide-line">
          {loading && <p className="py-4 text-sm text-ink-faint">찾는 중</p>}
          {!loading &&
            results.map((u) => (
              <Link
                key={u.nickname}
                href={`/u/${u.nickname}`}
                className="flex items-center gap-3.5 py-4"
              >
                <Avatar src={u.avatar_path} name={u.display_name} size={40} />
                <div className="min-w-0">
                  <p className="truncate font-serif text-[15px]">{u.display_name}</p>
                  <p className="truncate text-xs text-ink-faint">@{u.nickname}</p>
                </div>
              </Link>
            ))}
          {!loading && q && results.length === 0 && (
            <p className="py-4 text-sm text-ink-faint">
              일치하는 사람이 없어요. 철자를 다시 확인해보세요.
            </p>
          )}
        </div>
      </main>
    </>
  );
}
