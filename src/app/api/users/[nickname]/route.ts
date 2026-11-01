import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ nickname: string }> }
) {
  const { nickname } = await params;
  const me = await getCurrentUser();

  const profile = db
    .prepare(
      "SELECT id, nickname, display_name, bio, avatar_path, created_at FROM users WHERE nickname = ?"
    )
    .get(nickname) as
    | {
        id: string;
        nickname: string;
        display_name: string;
        bio: string;
        avatar_path: string | null;
        created_at: string;
      }
    | undefined;

  if (!profile) {
    return NextResponse.json({ error: "사용자를 찾을 수 없어요." }, { status: 404 });
  }

  const posts = db
    .prepare(
      "SELECT id, image_path, caption, created_at FROM posts WHERE user_id = ? ORDER BY created_at DESC"
    )
    .all(profile.id);

  let isFollowing = false;
  if (me && me.id !== profile.id) {
    const row = db
      .prepare(
        "SELECT 1 FROM follows WHERE follower_id = ? AND followee_id = ?"
      )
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
