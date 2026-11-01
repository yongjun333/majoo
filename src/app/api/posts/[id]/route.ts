import { NextRequest, NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
  }

  const { id } = await params;
  const db = await getDb();

  const post = await db
    .prepare("SELECT id, user_id, image_path FROM posts WHERE id = ?")
    .get<{ id: string; user_id: string; image_path: string }>(id);

  if (!post) {
    return NextResponse.json({ error: "게시물을 찾을 수 없어요." }, { status: 404 });
  }
  if (post.user_id !== user.id) {
    return NextResponse.json({ error: "삭제 권한이 없어요." }, { status: 403 });
  }

  await db.prepare("DELETE FROM posts WHERE id = ?").run(id);

  const filename = post.image_path.split("/").pop();
  if (filename) {
    const { env } = await getCloudflareContext({ async: true });
    await env.UPLOADS.delete(filename).catch(() => {});
  }

  return NextResponse.json({ ok: true });
}
