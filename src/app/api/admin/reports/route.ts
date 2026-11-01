import { NextRequest, NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { isAdmin } from "@/lib/moderation";

export async function POST(req: NextRequest) {
  const me = await getCurrentUser();
  if (!(await isAdmin(me))) {
    return NextResponse.json({ error: "권한이 없어요." }, { status: 403 });
  }

  const { postId, action } = (await req.json().catch(() => ({}))) as {
    postId?: string;
    action?: "dismiss" | "delete";
  };
  if (!postId || (action !== "dismiss" && action !== "delete")) {
    return NextResponse.json({ error: "잘못된 요청이에요." }, { status: 400 });
  }

  const db = await getDb();
  const post = await db
    .prepare("SELECT id, image_path FROM posts WHERE id = ?")
    .get<{ id: string; image_path: string }>(postId);

  if (!post) {
    return NextResponse.json({ error: "사진을 찾을 수 없어요." }, { status: 404 });
  }

  if (action === "dismiss") {
    await db
      .prepare(
        "UPDATE reports SET status = 'dismissed' WHERE post_id = ? AND status = 'open'"
      )
      .run(postId);
  } else {
    await db
      .prepare("UPDATE reports SET status = 'removed' WHERE post_id = ?")
      .run(postId);
    await db.prepare("DELETE FROM posts WHERE id = ?").run(postId);

    const filename = post.image_path.split("/").pop();
    if (filename) {
      const { env } = await getCloudflareContext({ async: true });
      await env.UPLOADS.delete(filename).catch(() => {});
    }
  }

  return NextResponse.json({ ok: true });
}
