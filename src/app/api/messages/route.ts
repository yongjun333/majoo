import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const me = await getCurrentUser();
  if (!me) {
    return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
  }

  const db = await getDb();

  // one row per conversation partner, with the latest message
  const rows = await db
    .prepare(
      `SELECT
         u.nickname AS nickname,
         u.display_name AS display_name,
         u.avatar_path AS avatar_path,
         m.body AS last_body,
         m.created_at AS last_at,
         m.sender_id AS last_sender_id
       FROM messages m
       JOIN users u ON u.id = CASE WHEN m.sender_id = ? THEN m.recipient_id ELSE m.sender_id END
       WHERE m.id IN (
         SELECT m2.id FROM messages m2
         WHERE (m2.sender_id = ? OR m2.recipient_id = ?)
         GROUP BY CASE WHEN m2.sender_id = ? THEN m2.recipient_id ELSE m2.sender_id END
         HAVING m2.created_at = MAX(m2.created_at)
       )
       AND (m.sender_id = ? OR m.recipient_id = ?)
       ORDER BY m.created_at DESC`
    )
    .all(me.id, me.id, me.id, me.id, me.id, me.id);

  return NextResponse.json({ conversations: rows });
}
