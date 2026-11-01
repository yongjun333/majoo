import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { REPORT_REASONS } from "@/lib/moderation-reasons";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const me = await getCurrentUser();
  if (!me) {
    return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
  }

  const { id } = await params;
  const db = await getDb();
  const post = await db
    .prepare("SELECT id, user_id FROM posts WHERE id = ?")
    .get<{ id: string; user_id: string }>(id);

  if (!post) {
    return NextResponse.json({ error: "사진을 찾을 수 없어요." }, { status: 404 });
  }
  if (post.user_id === me.id) {
    return NextResponse.json({ error: "내 사진은 신고할 수 없어요." }, { status: 400 });
  }

  const { reason } = (await req.json().catch(() => ({ reason: "" }))) as {
    reason: string;
  };
  if (!(REPORT_REASONS as readonly string[]).includes(reason)) {
    return NextResponse.json({ error: "신고 사유를 골라주세요." }, { status: 400 });
  }

  await db
    .prepare(
      `INSERT OR IGNORE INTO reports (id, reporter_id, post_id, reason, status, created_at)
       VALUES (?, ?, ?, ?, 'open', ?)`
    )
    .run(nanoid(), me.id, post.id, reason, new Date().toISOString());

  return NextResponse.json({ ok: true });
}
