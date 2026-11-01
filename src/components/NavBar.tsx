"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

type Me = { nickname: string; display_name: string } | null;

export default function NavBar() {
  const [me, setMe] = useState<Me>(null);
  const [loaded, setLoaded] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    fetch("/api/me")
      .then((r) => r.json())
      .then((d) => {
        setMe(d.user);
        setLoaded(true);
      });
  }, []);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const links = me
    ? [
        { href: "/search", label: "찾기" },
        { href: "/upload", label: "올리기" },
        { href: "/messages", label: "메시지" },
        { href: `/u/${me.nickname}`, label: "나" },
        { href: "/settings", label: "설정" },
      ]
    : [];

  return (
    <header className="sticky top-0 z-10 border-b border-line bg-paper/90 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[30rem] items-baseline justify-between px-5 py-4">
        <Link
          href="/feed"
          className="font-serif text-xl font-bold tracking-[0.12em] text-ink"
        >
          마주
        </Link>
        {loaded && me && (
          <nav className="flex items-baseline gap-3.5 text-[13px]">
            {links.map((l) => {
              const active =
                pathname === l.href || pathname.startsWith(`${l.href}/`);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={active ? "page" : undefined}
                  className={
                    active
                      ? "text-ink underline decoration-line underline-offset-[6px]"
                      : "text-ink-soft hover:text-ink"
                  }
                >
                  {l.label}
                </Link>
              );
            })}
            <button
              onClick={handleLogout}
              className="text-ink-faint hover:text-ink-soft"
            >
              로그아웃
            </button>
          </nav>
        )}
      </div>
    </header>
  );
}
