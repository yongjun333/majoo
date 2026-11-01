import { getDb } from "@/lib/db";

export const INTEREST_STREAK_TARGET = 7;

function daysBetween(earlier: string, later: string): number {
  const a = new Date(`${earlier}T00:00:00Z`).getTime();
  const b = new Date(`${later}T00:00:00Z`).getTime();
  return Math.round((b - a) / 86400000);
}

export async function getTodayLocalDate(): Promise<string> {
  const db = await getDb();
  const row = await db
    .prepare(`SELECT date('now', 'localtime') AS d`)
    .get<{ d: string }>();
  return row!.d;
}

// the target_id the user already registered interest in today, if any
export async function getTodayRegistrationTarget(
  userId: string
): Promise<string | null> {
  const db = await getDb();
  const row = await db
    .prepare(
      `SELECT target_id FROM interest_registrations
       WHERE user_id = ? AND date(created_at, 'localtime') = date('now', 'localtime')
       LIMIT 1`
    )
    .get<{ target_id: string }>(userId);
  return row ? row.target_id : null;
}

export async function isUnlocked(
  followerId: string,
  followeeId: string
): Promise<boolean> {
  const db = await getDb();
  const row = await db
    .prepare(
      "SELECT 1 FROM interest_unlocks WHERE follower_id = ? AND followee_id = ?"
    )
    .get(followerId, followeeId);
  return !!row;
}

// consecutive-day streak of interest registrations by followerId on targetId,
// alive only if the most recent registration is today or yesterday
export async function getInterestStreak(
  followerId: string,
  targetId: string
): Promise<number> {
  const db = await getDb();
  const rows = await db
    .prepare(
      `SELECT DISTINCT date(created_at, 'localtime') AS d
       FROM interest_registrations
       WHERE user_id = ? AND target_id = ?
       ORDER BY d DESC`
    )
    .all<{ d: string }>(followerId, targetId);

  if (rows.length === 0) return 0;

  const today = await getTodayLocalDate();
  const gapFromToday = daysBetween(rows[0].d, today);
  if (gapFromToday > 1) return 0; // a day was missed; streak died

  let streak = 1;
  for (let i = 1; i < rows.length; i++) {
    const diff = daysBetween(rows[i].d, rows[i - 1].d);
    if (diff === 1) {
      streak++;
    } else {
      break;
    }
  }
  return streak;
}
