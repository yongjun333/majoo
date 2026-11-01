import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { isUnlocked } from "@/lib/interest";

const DAILY_FOLLOW_LIMIT = 1;

export async function POST(req: NextRequest) {
  const me = await getCurrentUser();
  if (!me) {
    return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
  }

  const { nickname, action } = (await req.json()) as {
    nickname: string;
    action: "follow" | "unfollow";
  };
  const db = await getDb();
  const target = await db
    .prepare("SELECT id FROM users WHERE nickname = ?")
    .get<{ id: string }>(nickname);

  if (!target) {
    return NextResponse.json({ error: "사용자를 찾을 수 없어요." }, { status: 404 });
  }
  if (target.id === me.id) {
    return NextResponse.json({ error: "스스로를 팔로우할 수 없어요." }, { status: 400 });
  }

  if (action === "follow") {
    if (!(await isUnlocked(me.id, target.id))) {
      return NextResponse.json(
        { error: "아직 관심 등록 7일을 채우지 않아서 팔로우할 수 없어요." },
        { status: 403 }
      );
    }

    // count distinct people followed today (local calendar day)
    const todayCount = await db
      .prepare(
        `SELECT COUNT(DISTINCT followee_id) AS c FROM follow_log
         WHERE follower_id = ? AND date(created_at, 'localtime') = date('now', 'localtime')`
      )
      .get<{ c: number }>(me.id);

    const alreadyFollowedToday = await db
      .prepare(
        `SELECT 1 FROM follow_log
         WHERE follower_id = ? AND followee_id = ?
           AND date(created_at, 'localtime') = date('now', 'localtime')`
      )
      .get(me.id, target.id);

    if (!alreadyFollowedToday && (todayCount?.c ?? 0) >= DAILY_FOLLOW_LIMIT) {
      return NextResponse.json(
        { error: "오늘은 이미 한 명을 팔로우했어요. 내일 다시 시도해주세요." },
        { status: 429 }
      );
    }

    const now = new Date().toISOString();
    await db
      .prepare(
        `INSERT OR IGNORE INTO follows (follower_id, followee_id, created_at)
         VALUES (?, ?, ?)`
      )
      .run(me.id, target.id, now);

    await db
      .prepare(
        `INSERT INTO follow_log (id, follower_id, followee_id, created_at)
         VALUES (?, ?, ?, ?)`
      )
      .run(nanoid(), me.id, target.id, now);
  } else {
    await db
      .prepare("DELETE FROM follows WHERE follower_id = ? AND followee_id = ?")
      .run(me.id, target.id);
  }

  return NextResponse.json({ ok: true });
}
