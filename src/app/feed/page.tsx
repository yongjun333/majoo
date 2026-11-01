import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import NavBar from "@/components/NavBar";
import PostCard, { PostCardData } from "@/components/PostCard";
import FollowButton from "@/components/FollowButton";
import InterestButton from "@/components/InterestButton";
import {
  INTEREST_STREAK_TARGET,
  getInterestStreak,
  getTodayRegistrationTarget,
  isUnlocked,
} from "@/lib/interest";
import { VISIBLE_POST_SQL } from "@/lib/moderation";

export default async function FeedPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const db = await getDb();

  const followedPosts = await db
    .prepare(
      `SELECT posts.id, posts.image_path, posts.caption, posts.created_at,
              users.nickname, users.display_name, users.avatar_path
       FROM posts
       JOIN users ON posts.user_id = users.id
       WHERE (posts.user_id = ?
          OR posts.user_id IN (
            SELECT followee_id FROM follows WHERE follower_id = ?
          ))
         AND ${VISIBLE_POST_SQL}
       ORDER BY posts.created_at DESC
       LIMIT 100`
    )
    .all<PostCardData>(user.id, user.id, user.id, user.id);

  const explorePosts = await db
    .prepare(
      `SELECT posts.id, posts.image_path, posts.caption, posts.created_at,
              users.nickname, users.display_name, users.avatar_path, users.id AS user_id
       FROM posts
       JOIN users ON posts.user_id = users.id
       WHERE posts.user_id != ?
         AND posts.user_id NOT IN (
           SELECT followee_id FROM follows WHERE follower_id = ?
         )
         AND ${VISIBLE_POST_SQL}
       ORDER BY RANDOM()
       LIMIT 20`
    )
    .all<PostCardData & { user_id: string }>(user.id, user.id, user.id, user.id);

  const todayInterestTarget = await getTodayRegistrationTarget(user.id);
  const interestByNickname = new Map<
    string,
    { streak: number; unlocked: boolean; registeredToday: boolean; canRegisterToday: boolean }
  >();
  for (const post of explorePosts) {
    if (interestByNickname.has(post.nickname)) continue;
    const unlocked = await isUnlocked(user.id, post.user_id);
    const streak = unlocked
      ? INTEREST_STREAK_TARGET
      : await getInterestStreak(user.id, post.user_id);
    const registeredToday = todayInterestTarget === post.user_id;
    const canRegisterToday = !todayInterestTarget || registeredToday;
    interestByNickname.set(post.nickname, {
      streak,
      unlocked,
      registeredToday,
      canRegisterToday,
    });
  }

  return (
    <>
      <NavBar />
      <main className="mx-auto w-full max-w-[30rem] flex-1 px-5 pb-28 pt-10">
        {followedPosts.length === 0 ? (
          <section className="border-b border-line pb-12">
            <p className="font-serif text-lg">아직 마주한 사람이 없어요.</p>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              아래 사진들을 둘러보다 마음이 가는 사람에게 관심을 등록해보세요.
              7일을 이어가면 팔로우와 메시지가 열려요. 아는 사람이 있다면{" "}
              <Link href="/search" className="text-ink underline underline-offset-4">
                닉네임으로 찾을
              </Link>{" "}
              수도 있고,{" "}
              <Link href="/upload" className="text-ink underline underline-offset-4">
                첫 사진을 올려도
              </Link>{" "}
              좋아요.
            </p>
          </section>
        ) : (
          <div className="flex flex-col gap-20">
            {followedPosts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                isOwn={post.nickname === user.nickname}
              />
            ))}
          </div>
        )}

        {explorePosts.length > 0 && (
          <section className="mt-24">
            <header className="mb-12 border-t border-line pt-8">
              <h2 className="font-serif text-lg">둘러보기</h2>
              <p className="mt-1 text-sm text-ink-soft">
                아직 마주하지 않은 사람들의 사진이에요. 올 때마다 순서가 바뀌어요.
              </p>
            </header>
            <div className="flex flex-col gap-20">
              {explorePosts.map((post) => {
                const info = interestByNickname.get(post.nickname)!;
                return (
                  <PostCard
                    key={post.id}
                    post={post}
                    isOwn={false}
                    rightSlot={
                      info.unlocked ? (
                        <FollowButton
                          nickname={post.nickname}
                          initialFollowing={false}
                          size="sm"
                        />
                      ) : (
                        <InterestButton
                          nickname={post.nickname}
                          initialStreak={info.streak}
                          initialRegisteredToday={info.registeredToday}
                          initialCanRegisterToday={info.canRegisterToday}
                          target={INTEREST_STREAK_TARGET}
                          size="sm"
                        />
                      )
                    }
                  />
                );
              })}
            </div>
          </section>
        )}
      </main>
    </>
  );
}
