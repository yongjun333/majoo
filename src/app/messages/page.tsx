"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import NavBar from "@/components/NavBar";
import Avatar from "@/components/Avatar";

type Conversation = {
  nickname: string;
  display_name: string;
  avatar_path: string | null;
  last_body: string;
  last_at: string;
  last_sender_id: string;
};

export default function MessagesPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetch("/api/messages")
      .then((r) => r.json())
      .then((d) => {
        setConversations(d.conversations || []);
        setLoaded(true);
      });
  }, []);

  return (
    <>
      <NavBar />
      <main className="mx-auto w-full max-w-[30rem] flex-1 px-5 pb-28 pt-10">
        <h1 className="mb-2 font-serif text-2xl">메시지</h1>
        <p className="mb-8 text-sm text-ink-soft">
          하루에 한 사람에게, 한 통만 보낼 수 있어요.
        </p>
        {loaded && conversations.length === 0 && (
          <p className="border-t border-line pt-8 text-sm leading-relaxed text-ink-faint">
            아직 주고받은 메시지가 없어요. 7일 동안 관심을 이어간 사람의
            프로필에서 첫 메시지를 보낼 수 있어요.
          </p>
        )}
        <div
          className={`flex flex-col divide-y divide-line ${
            conversations.length > 0 ? "border-t border-line" : ""
          }`}
        >
          {conversations.map((c) => (
            <Link
              key={c.nickname}
              href={`/messages/${c.nickname}`}
              className="flex items-center gap-3.5 py-4"
            >
              <Avatar src={c.avatar_path} name={c.display_name} size={44} />
              <div className="min-w-0 flex-1">
                <p className="font-serif text-[15px]">{c.display_name}</p>
                <p className="truncate text-sm text-ink-faint">{c.last_body}</p>
              </div>
            </Link>
          ))}
        </div>
      </main>
    </>
  );
}
