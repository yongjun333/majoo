"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import NavBar from "@/components/NavBar";
import Avatar from "@/components/Avatar";

function formatDay(iso: string) {
  return new Date(iso).toLocaleDateString("ko-KR", {
    month: "long",
    day: "numeric",
  });
}

type Message = {
  id: string;
  body: string;
  createdAt: string;
  fromMe: boolean;
};

type ThreadData = {
  other: { nickname: string; displayName: string; avatarPath: string | null };
  messages: Message[];
  unlocked: boolean;
  blocked: boolean;
  blockedByMe: boolean;
  canSendToday: boolean;
};

export default function MessageThreadPage() {
  const params = useParams<{ nickname: string }>();
  const nickname = params.nickname;
  const [data, setData] = useState<ThreadData | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const [reloadKey, setReloadKey] = useState(0);
  const [blockBusy, setBlockBusy] = useState(false);

  useEffect(() => {
    fetch(`/api/messages/${nickname}`).then((res) => {
      if (!res.ok) {
        router.push("/messages");
        return;
      }
      res.json().then((d) => setData(d));
    });
  }, [nickname, router, reloadKey]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [data?.messages.length]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    setError("");
    const res = await fetch(`/api/messages/${nickname}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body: text }),
    });
    const resData = await res.json();
    setSending(false);
    if (!res.ok) {
      setError(resData.error || "전송에 실패했어요.");
      return;
    }
    setText("");
    setReloadKey((k) => k + 1);
  }

  async function toggleBlock() {
    if (!data) return;
    const action = data.blockedByMe ? "unblock" : "block";
    if (action === "block" && !confirm("이 사람을 차단할까요? 메시지를 주고받을 수 없게 돼요.")) {
      return;
    }
    setBlockBusy(true);
    const res = await fetch("/api/block", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nickname, action }),
    });
    setBlockBusy(false);
    if (res.ok) {
      setReloadKey((k) => k + 1);
    } else {
      const d = await res.json().catch(() => ({}));
      alert(d.error || "처리에 실패했어요.");
    }
  }

  if (!data) {
    return (
      <>
        <NavBar />
        <main className="mx-auto w-full max-w-[30rem] flex-1 px-5 pt-10">
          <p className="text-sm text-ink-faint">불러오는 중</p>
        </main>
      </>
    );
  }

  return (
    <>
      <NavBar />
      <main className="mx-auto flex w-full max-w-[30rem] flex-1 flex-col px-5 pb-10 pt-8">
        <div className="mb-8 flex items-center gap-3.5 border-b border-line pb-6">
          <Avatar
            src={data.other.avatarPath}
            name={data.other.displayName}
            size={40}
          />
          <Link
            href={`/u/${data.other.nickname}`}
            className="flex-1 truncate font-serif text-lg"
          >
            {data.other.displayName}
          </Link>
          <button
            onClick={toggleBlock}
            disabled={blockBusy}
            className="text-xs text-ink-faint underline-offset-4 hover:text-ink-soft hover:underline disabled:opacity-50"
          >
            {data.blockedByMe ? "차단 해제" : "차단"}
          </button>
        </div>

        <div className="flex-1 space-y-7 overflow-y-auto">
          {data.messages.length === 0 && (
            <p className="mt-6 text-sm leading-relaxed text-ink-faint">
              아직 주고받은 메시지가 없어요. 하루 한 통, 천천히 시작해보세요.
            </p>
          )}
          {data.messages.map((m) => (
            <div
              key={m.id}
              className={`flex max-w-[85%] flex-col ${
                m.fromMe ? "ml-auto items-end" : "items-start"
              }`}
            >
              <p className="mb-1.5 text-xs text-ink-faint">
                {formatDay(m.createdAt)}
              </p>
              <div
                className={`whitespace-pre-line rounded-[6px] px-4 py-3 text-[15px] leading-relaxed ${
                  m.fromMe
                    ? "bg-[#e2e4de] text-ink"
                    : "border border-line bg-surface text-ink"
                }`}
              >
                {m.body}
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        <form
          onSubmit={handleSend}
          className="mt-8 flex flex-col gap-2.5 border-t border-line pt-5"
        >
          {data.blocked && (
            <p className="text-xs text-ink-faint">
              {data.blockedByMe
                ? "차단한 상대예요. 차단을 해제해야 다시 보낼 수 있어요."
                : "메시지를 보낼 수 없는 상대예요."}
            </p>
          )}
          {!data.blocked && !data.unlocked && (
            <p className="text-xs text-ink-faint">
              7일 연속으로 관심을 등록해야 메시지를 보낼 수 있어요.
            </p>
          )}
          {!data.blocked && data.unlocked && !data.canSendToday && (
            <p className="text-xs text-ink-faint">
              오늘은 이미 한 통을 보냈어요. 내일 다시 보낼 수 있어요.
            </p>
          )}
          {error && <p className="text-xs text-danger">{error}</p>}
          <div className="flex gap-2">
            <input
              className="field flex-1"
              placeholder="오늘의 한 통"
              aria-label="메시지"
              value={text}
              onChange={(e) => setText(e.target.value)}
              disabled={!data.canSendToday || sending}
            />
            <button
              type="submit"
              disabled={!data.canSendToday || sending || !text.trim()}
              className="btn btn-ink px-5"
            >
              보내기
            </button>
          </div>
        </form>
      </main>
    </>
  );
}
