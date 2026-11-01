import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import path from "path";
import fs from "fs/promises";
import db from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { VISIBLE_POST_SQL } from "@/lib/moderation";

const UPLOAD_DIR = path.join(process.cwd(), "uploads");

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
  }

  const scope = req.nextUrl.searchParams.get("scope") || "feed";

  let rows;
  if (scope === "mine") {
    rows = db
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
    rows = db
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

  await fs.mkdir(UPLOAD_DIR, { recursive: true });

  const ext = (file.type.split("/")[1] || "jpg").replace("jpeg", "jpg");
  const filename = `${nanoid()}.${ext}`;
  const filepath = path.join(UPLOAD_DIR, filename);

  const buffer = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(filepath, buffer);

  const id = nanoid();
  db.prepare(
    `INSERT INTO posts (id, user_id, image_path, caption, created_at)
     VALUES (?, ?, ?, ?, ?)`
  ).run(id, user.id, `/api/uploads/${filename}`, caption, new Date().toISOString());

  return NextResponse.json({ ok: true, id });
}
