import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { VISIBLE_POST_SQL } from "@/lib/moderation";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
  }

  const db = await getDb();
  const scope = req.nextUrl.searchParams.get("scope") || "feed";

  let rows;
  if (scope === "mine") {
    rows = await db
      .prepare(
        `SELECT posts.id, posts.image_path, posts.caption, posts.created_at,
                users.nickname, users.display_name, users.avatar_path
         FROM posts JOIN users ON posts.user_id = users.id
         WHERE users.id = ?
         ORDER BY posts.created_at DESC`
      )
      .all(user.id);
  } else {
    // feed: posts from people I follow + myself
    rows = await db
      .prepare(
        `SELECT posts.id, posts.image_path, posts.caption, posts.created_at,
                users.nickname, users.display_name, users.avatar_path
         FROM posts
         JOIN users ON posts.user_id = users.id
         WHERE (posts.user_id = ?
            OR posts.user_id IN (
              SELECT followee_id FROM follows WHERE follower_id = ?
            ))
           AND ${VISIBLE_POST_SQL}
         ORDER BY posts.created_at DESC
         LIMIT 100`
      )
      .all(user.id, user.id, user.id, user.id);
  }

  return NextResponse.json({ posts: rows });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
  }

  const formData = await req.formData();
  const file = formData.get("image") as File | null;
  const caption = (formData.get("caption") as string) || "";

  if (!file) {
    return NextResponse.json({ error: "사진을 선택해주세요." }, { status: 400 });
  }

  const { env } = await getCloudflareContext({ async: true });
  const ext = (file.type.split("/")[1] || "jpg").replace("jpeg", "jpg");
  const filename = `${nanoid()}.${ext}`;

  await env.UPLOADS.put(filename, await file.arrayBuffer(), {
    httpMetadata: { contentType: file.type || "image/jpeg" },
  });

  const db = await getDb();
  const id = nanoid();
  await db
    .prepare(
      `INSERT INTO posts (id, user_id, image_path, caption, created_at)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(id, user.id, `/api/uploads/${filename}`, caption, new Date().toISOString());

  return NextResponse.json({ ok: true, id });
}
