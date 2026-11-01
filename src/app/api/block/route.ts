import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const me = await getCurrentUser();
  if (!me) {
    return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
  }

  const { nickname, action } = (await req.json()) as {
    nickname: string;
    action: "block" | "unblock";
  };
  const db = await getDb();
  const target = await db
    .prepare("SELECT id FROM users WHERE nickname = ?")
    .get<{ id: string }>(nickname);

  if (!target) {
    return NextResponse.json({ error: "사용자를 찾을 수 없어요." }, { status: 404 });
  }
  if (target.id === me.id) {
    return NextResponse.json({ error: "스스로를 차단할 수 없어요." }, { status: 400 });
  }

  if (action === "block") {
    await db
      .prepare(
        `INSERT OR IGNORE INTO blocks (blocker_id, blocked_id, created_at)
         VALUES (?, ?, ?)`
      )
      .run(me.id, target.id, new Date().toISOString());
  } else {
    await db
      .prepare("DELETE FROM blocks WHERE blocker_id = ? AND blocked_id = ?")
      .run(me.id, target.id);
  }

  return NextResponse.json({ ok: true });
}
