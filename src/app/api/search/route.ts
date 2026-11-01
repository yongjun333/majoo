import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const me = await getCurrentUser();
  if (!me) {
    return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
  }

  const q = (req.nextUrl.searchParams.get("q") || "").trim();
  if (!q) {
    return NextResponse.json({ users: [] });
  }

  const db = await getDb();
  const users = await db
    .prepare(
      `SELECT nickname, display_name, avatar_path FROM users
       WHERE nickname LIKE ? OR display_name LIKE ?
       LIMIT 20`
    )
    .all(`%${q}%`, `%${q}%`);

  return NextResponse.json({ users });
}
