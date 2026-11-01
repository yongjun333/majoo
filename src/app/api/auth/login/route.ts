import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";
import { hashPassword, createSession, setSessionCookie } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const nickname = (body.nickname || "").trim();
  const password = body.password || "";

  const user = db
    .prepare(
      "SELECT id, password_hash FROM users WHERE nickname = ?"
    )
    .get(nickname) as { id: string; password_hash: string } | undefined;

  if (!user || user.password_hash !== hashPassword(password)) {
    return NextResponse.json(
      { error: "닉네임 또는 비밀번호가 올바르지 않아요." },
      { status: 401 }
    );
  }

  const token = createSession(user.id);
  await setSessionCookie(token);

  return NextResponse.json({ ok: true });
}
