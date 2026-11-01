import { getDb } from "@/lib/db";
import type { User } from "@/lib/auth";

// 열린 신고가 이 건수 이상이면 모두에게 숨겨요.
export const HIDE_THRESHOLD = 3;

// posts 테이블을 `posts`로 조회하는 쿼리에 붙이는 조건이에요.
// 파라미터: viewerId를 순서대로 2번 넘겨요 (신고한 사진 제외, 차단한 사람 제외)
export const VISIBLE_POST_SQL = `
  posts.id NOT IN (SELECT post_id FROM reports WHERE reporter_id = ?)
  AND posts.user_id NOT IN (SELECT blocked_id FROM blocks WHERE blocker_id = ?)
  AND (SELECT COUNT(*) FROM reports r WHERE r.post_id = posts.id AND r.status = 'open') < ${HIDE_THRESHOLD}
`;

// 가장 먼저 가입한 사람, 또는 ADMIN_NICKNAME으로 지정한 사람이 관리자예요.
export async function isAdmin(user: User | null): Promise<boolean> {
  if (!user) return false;
  const envNickname = process.env.ADMIN_NICKNAME;
  if (envNickname) return user.nickname === envNickname;
  const db = await getDb();
  const first = await db
    .prepare("SELECT id FROM users ORDER BY created_at ASC LIMIT 1")
    .get<{ id: string }>();
  return !!first && first.id === user.id;
}
