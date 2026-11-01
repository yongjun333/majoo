import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import {
  verifyPassword,
  hashPassword,
  createSession,
  setSessionCookie,
} from "@/lib/auth";

export async function POST(req: NextRequest) {
  const body = (await req.json()) as { nickname?: string; password?: string };
  const nickname = (body.nickname || "").trim();
  const password = body.password || "";

  const db = await getDb();
  const user = await db
    .prepare("SELECT id, password_hash FROM users WHERE nickname = ?")
    .get<{ id: string; password_hash: string }>(nickname);

  if (!user || !(await verifyPassword(password, user.password_hash))) {
    return NextResponse.json(
      { error: "닉네임 또는 비밀번호가 올바르지 않아요." },
      { status: 401 }
    );
  }

  // 레거시(salt 없는) 해시였다면 이번 로그인 참에 안전한 형식으로 바꿔둬요.
  if (!user.password_hash.startsWith("pbkdf2:")) {
    const newHash = await hashPassword(password);
    await db
      .prepare("UPDATE users SET password_hash = ? WHERE id = ?")
      .run(newHash, user.id);
  }

  const token = await createSession(user.id);
  await setSessionCookie(token);

  return NextResponse.json({ ok: true });
}
