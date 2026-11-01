import db from "@/lib/db";

export function isBlocked(blockerId: string, blockedId: string): boolean {
  const row = db
    .prepare("SELECT 1 FROM blocks WHERE blocker_id = ? AND blocked_id = ?")
    .get(blockerId, blockedId);
  return !!row;
}

export function isBlockedEitherWay(aId: string, bId: string): boolean {
  return isBlocked(aId, bId) || isBlocked(bId, aId);
}
