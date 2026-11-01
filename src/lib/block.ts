import { getDb } from "@/lib/db";

export async function isBlocked(
  blockerId: string,
  blockedId: string
): Promise<boolean> {
  const db = await getDb();
  const row = await db
    .prepare("SELECT 1 FROM blocks WHERE blocker_id = ? AND blocked_id = ?")
    .get(blockerId, blockedId);
  return !!row;
}

export async function isBlockedEitherWay(
  aId: string,
  bId: string
): Promise<boolean> {
  return (await isBlocked(aId, bId)) || (await isBlocked(bId, aId));
}
