import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { isUnlocked } from "@/lib/interest";
import { isBlocked, isBlockedEitherWay } from "@/lib/block";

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
  const other = await db
    .prepare(
      "SELECT id, nickname, display_name, avatar_path FROM users WHERE nickname = ?"
    )
    .get<{ id: string; nickname: string; display_name: string; avatar_path: string | null }>(
      nickname
    );

  if (!other) {
    return NextResponse.json({ error: "사용자를 찾을 수 없어요." }, { status: 404 });
  }

  const messages = await db
    .prepare(
      `SELECT id, sender_id, body, created_at FROM messages
       WHERE (sender_id = ? AND recipient_id = ?)
          OR (sender_id = ? AND recipient_id = ?)
       ORDER BY created_at ASC`
    )
    .all<{ id: string; sender_id: string; body: string; created_at: string }>(
      me.id,
      other.id,
      other.id,
      me.id
    );

  const sentToday = await db
    .prepare(
      `SELECT 1 FROM messages
       WHERE sender_id = ? AND date(created_at, 'localtime') = date('now', 'localtime')`
    )
    .get(me.id);

  const unlocked = await isUnlocked(me.id, other.id);
  const blockedByMe = await isBlocked(me.id, other.id);
  const blocked = blockedByMe || (await isBlocked(other.id, me.id));

  return NextResponse.json({
    other: {
      nickname: other.nickname,
      displayName: other.display_name,
      avatarPath: other.avatar_path,
    },
    messages: messages.map((row) => ({
      id: row.id,
      body: row.body,
      createdAt: row.created_at,
      fromMe: row.sender_id === me.id,
    })),
    unlocked,
    blocked,
    blockedByMe,
    canSendToday: unlocked && !sentToday && !blocked,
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
  const other = await db
    .prepare("SELECT id FROM users WHERE nickname = ?")
    .get<{ id: string }>(nickname);

  if (!other) {
    return NextResponse.json({ error: "사용자를 찾을 수 없어요." }, { status: 404 });
  }
  if (other.id === me.id) {
    return NextResponse.json({ error: "스스로에게 보낼 수 없어요." }, { status: 400 });
  }
  if (!(await isUnlocked(me.id, other.id))) {
    return NextResponse.json(
      { error: "아직 관심 등록 7일을 채우지 않아서 메시지를 보낼 수 없어요." },
      { status: 403 }
    );
  }
  if (await isBlockedEitherWay(me.id, other.id)) {
    return NextResponse.json({ error: "메시지를 보낼 수 없어요." }, { status: 403 });
  }

  const { body } = (await req.json()) as { body: string };
  const text = (body || "").trim();
  if (!text) {
    return NextResponse.json({ error: "메시지를 입력해주세요." }, { status: 400 });
  }
  if (text.length > 1000) {
    return NextResponse.json({ error: "메시지가 너무 길어요." }, { status: 400 });
  }

  const sentToday = await db
    .prepare(
      `SELECT 1 FROM messages
       WHERE sender_id = ? AND date(created_at, 'localtime') = date('now', 'localtime')`
    )
    .get(me.id);

  if (sentToday) {
    return NextResponse.json(
      { error: "오늘은 이미 한 사람에게 메시지를 보냈어요. 내일 다시 보내주세요." },
      { status: 429 }
    );
  }

  const id = nanoid();
  const now = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO messages (id, sender_id, recipient_id, body, created_at)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(id, me.id, other.id, text, now);

  return NextResponse.json({ ok: true, id });
}
