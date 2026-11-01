import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ nickname: string }> }
) {
  const { nickname } = await params;
  const me = await getCurrentUser();
  const db = await getDb();

  const profile = await db
    .prepare(
      "SELECT id, nickname, display_name, bio, avatar_path, created_at FROM users WHERE nickname = ?"
    )
    .get<{
      id: string;
      nickname: string;
      display_name: string;
      bio: string;
      avatar_path: string | null;
      created_at: string;
    }>(nickname);

  if (!profile) {
    return NextResponse.json({ error: "사용자를 찾을 수 없어요." }, { status: 404 });
  }

  const posts = await db
    .prepare(
      "SELECT id, image_path, caption, created_at FROM posts WHERE user_id = ? ORDER BY created_at DESC"
    )
    .all(profile.id);

  let isFollowing = false;
  if (me && me.id !== profile.id) {
    const row = await db
      .prepare("SELECT 1 FROM follows WHERE follower_id = ? AND followee_id = ?")
      .get(me.id, profile.id);
    isFollowing = !!row;
  }

  return NextResponse.json({
    profile: {
      nickname: profile.nickname,
      displayName: profile.display_name,
      bio: profile.bio,
      avatarPath: profile.avatar_path,
    },
    posts,
    isSelf: me?.id === profile.id,
    isFollowing,
  });
}
