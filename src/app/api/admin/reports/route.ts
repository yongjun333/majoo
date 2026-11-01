import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import db from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { isAdmin } from "@/lib/moderation";

export async function POST(req: NextRequest) {
  const me = await getCurrentUser();
  if (!isAdmin(me)) {
    return NextResponse.json({ error: "권한이 없어요." }, { status: 403 });
  }

  const { postId, action } = await req.json().catch(() => ({}));
  if (!postId || (action !== "dismiss" && action !== "delete")) {
    return NextResponse.json({ error: "잘못된 요청이에요." }, { status: 400 });
  }

  const post = db
    .prepare("SELECT id, image_path FROM posts WHERE id = ?")
    .get(postId) as { id: string; image_path: string } | undefined;

  if (!post) {
    return NextResponse.json({ error: "사진을 찾을 수 없어요." }, { status: 404 });
  }

  if (action === "dismiss") {
    db.prepare(
      "UPDATE reports SET status = 'dismissed' WHERE post_id = ? AND status = 'open'"
    ).run(postId);
  } else {
    db.prepare(
      "UPDATE reports SET status = 'removed' WHERE post_id = ?"
    ).run(postId);
    db.prepare("DELETE FROM posts WHERE id = ?").run(postId);
    const filePath = path.join(
      process.cwd(),
      "uploads",
      path.basename(post.image_path)
    );
    fs.unlink(filePath, () => {});
  }

  return NextResponse.json({ ok: true });
}
