import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { getDb } from "@/lib/db";
import { hashPassword, createSession, setSessionCookie } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    nickname?: string;
    displayName?: string;
    password?: string;
  };
  const nickname = (body.nickname || "").trim();
  const displayName = (body.displayName || "").trim() || nickname;
  const password = body.password || "";

  if (!nickname || !password) {
    return NextResponse.json(
      { error: "닉네임과 비밀번호를 입력해주세요." },
      { status: 400 }
    );
  }
  if (!/^[a-zA-Z0-9_.]{3,20}$/.test(nickname)) {
    return NextResponse.json(
      { error: "닉네임은 영문/숫자/._ 3~20자로 입력해주세요." },
      { status: 400 }
    );
  }

  const db = await getDb();

  const existing = await db
    .prepare("SELECT id FROM users WHERE nickname = ?")
    .get(nickname);
  if (existing) {
    return NextResponse.json(
      { error: "이미 사용 중인 닉네임이에요." },
      { status: 409 }
    );
  }

  const id = nanoid();
  const passwordHash = await hashPassword(password);
  await db
    .prepare(
      `INSERT INTO users (id, nickname, display_name, password_hash, bio, avatar_path, created_at)
       VALUES (?, ?, ?, ?, '', NULL, ?)`
    )
    .run(id, nickname, displayName, passwordHash, new Date().toISOString());

  const token = await createSession(id);
  await setSessionCookie(token);

  return NextResponse.json({ ok: true, nickname });
}
