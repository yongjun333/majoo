import { NextRequest, NextResponse } from "next/server";
import path from "path";
import fs from "fs/promises";
import db from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

const UPLOAD_DIR = path.join(process.cwd(), "uploads");

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
  }

  const { id } = await params;

  const post = db
    .prepare("SELECT id, user_id, image_path FROM posts WHERE id = ?")
    .get(id) as { id: string; user_id: string; image_path: string } | undefined;

  if (!post) {
    return NextResponse.json({ error: "게시물을 찾을 수 없어요." }, { status: 404 });
  }
  if (post.user_id !== user.id) {
    return NextResponse.json({ error: "삭제 권한이 없어요." }, { status: 403 });
  }

  db.prepare("DELETE FROM posts WHERE id = ?").run(id);

  const filename = post.image_path.split("/").pop();
  if (filename) {
    const filepath = path.join(UPLOAD_DIR, filename);
    await fs.unlink(filepath).catch(() => {});
  }

  return NextResponse.json({ ok: true });
}
