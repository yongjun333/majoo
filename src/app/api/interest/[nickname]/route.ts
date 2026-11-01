import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import {
  INTEREST_STREAK_TARGET,
  getInterestStreak,
  getTodayRegistrationTarget,
  isUnlocked,
} from "@/lib/interest";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ nickname: string }> }
) {
  const me = await getCurrentUser();
  if (!me) {
    return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
  }

  const { nickname } = await params;
  const db = await getDb();
  const target = await db
    .prepare("SELECT id FROM users WHERE nickname = ?")
    .get<{ id: string }>(nickname);

  if (!target) {
    return NextResponse.json({ error: "사용자를 찾을 수 없어요." }, { status: 404 });
  }
  if (target.id === me.id) {
    return NextResponse.json({ error: "스스로에게는 등록할 수 없어요." }, { status: 400 });
  }

  const unlocked = await isUnlocked(me.id, target.id);
  const streak = unlocked
    ? INTEREST_STREAK_TARGET
    : await getInterestStreak(me.id, target.id);
  const todayTarget = await getTodayRegistrationTarget(me.id);
  const registeredToday = todayTarget === target.id;
  const canRegisterToday = !todayTarget || registeredToday;

  return NextResponse.json({
    streak,
    target: INTEREST_STREAK_TARGET,
    unlocked,
    registeredToday,
    canRegisterToday,
  });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ nickname: string }> }
) {
  const me = await getCurrentUser();
  if (!me) {
    return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
  }

  const { nickname } = await params;
  const db = await getDb();
  const target = await db
    .prepare("SELECT id FROM users WHERE nickname = ?")
    .get<{ id: string }>(nickname);

  if (!target) {
    return NextResponse.json({ error: "사용자를 찾을 수 없어요." }, { status: 404 });
  }
  if (target.id === me.id) {
    return NextResponse.json({ error: "스스로에게는 등록할 수 없어요." }, { status: 400 });
  }

  if (await isUnlocked(me.id, target.id)) {
    return NextResponse.json({
      ok: true,
      streak: INTEREST_STREAK_TARGET,
      unlocked: true,
    });
  }

  const todayTarget = await getTodayRegistrationTarget(me.id);

  if (todayTarget && todayTarget !== target.id) {
    return NextResponse.json(
      { error: "오늘은 이미 다른 사람에게 관심을 등록했어요. 내일 다시 시도해주세요." },
      { status: 429 }
    );
  }

  if (todayTarget === target.id) {
    const streak = await getInterestStreak(me.id, target.id);
    return NextResponse.json({ ok: true, streak, unlocked: streak >= INTEREST_STREAK_TARGET });
  }

  await db
    .prepare(
      `INSERT INTO interest_registrations (id, user_id, target_id, created_at)
       VALUES (?, ?, ?, ?)`
    )
    .run(nanoid(), me.id, target.id, new Date().toISOString());

  const streak = await getInterestStreak(me.id, target.id);
  const unlocked = streak >= INTEREST_STREAK_TARGET;

  if (unlocked) {
    await db
      .prepare(
        `INSERT OR IGNORE INTO interest_unlocks (follower_id, followee_id, created_at)
         VALUES (?, ?, ?)`
      )
      .run(me.id, target.id, new Date().toISOString());
  }

  return NextResponse.json({ ok: true, streak, unlocked });
}
