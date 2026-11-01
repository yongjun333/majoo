import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import NavBar from "@/components/NavBar";
import FollowButton from "@/components/FollowButton";
import InterestButton from "@/components/InterestButton";
import DeleteButton from "@/components/DeleteButton";
import BlockButton from "@/components/BlockButton";
import Avatar from "@/components/Avatar";
import Link from "next/link";
import {
  INTEREST_STREAK_TARGET,
  getInterestStreak,
  getTodayRegistrationTarget,
  isUnlocked,
} from "@/lib/interest";
import { isBlocked } from "@/lib/block";
import { VISIBLE_POST_SQL } from "@/lib/moderation";

type ProfileRow = {
  id: string;
  nickname: string;
  display_name: string;
  bio: string;
  avatar_path: string | null;
};

type PostRow = {
  id: string;
  image_path: string;
  caption: string;
};

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ nickname: string }>;
}) {
  const me = await getCurrentUser();
  if (!me) redirect("/login");

  const { nickname } = await params;
  const db = await getDb();

  const profile = await db
    .prepare(
      "SELECT id, nickname, display_name, bio, avatar_path FROM users WHERE nickname = ?"
    )
    .get<ProfileRow>(nickname);

  if (!profile) notFound();

  const isSelf = me.id === profile.id;
  const blockedByMe = isSelf ? false : await isBlocked(me.id, profile.id);

  const posts = isSelf
    ? await db
        .prepare(
          "SELECT id, image_path, caption FROM posts WHERE user_id = ? ORDER BY created_at DESC"
        )
        .all<PostRow>(profile.id)
    : blockedByMe
    ? []
    : await db
        .prepare(
          `SELECT id, image_path, caption FROM posts
           WHERE user_id = ? AND ${VISIBLE_POST_SQL}
           ORDER BY created_at DESC`
        )
        .all<PostRow>(profile.id, me.id, me.id, me.id);

  const isFollowing = isSelf
    ? false
    : !!(await db
        .prepare("SELECT 1 FROM follows WHERE follower_id = ? AND followee_id = ?")
        .get(me.id, profile.id));

  const unlocked = isSelf ? false : await isUnlocked(me.id, profile.id);
  const streak = isSelf
    ? 0
    : unlocked
    ? INTEREST_STREAK_TARGET
    : await getInterestStreak(me.id, profile.id);
  const todayTarget = isSelf ? null : await getTodayRegistrationTarget(me.id);
  const registeredToday = !isSelf && todayTarget === profile.id;
  const canRegisterToday = isSelf ? false : !todayTarget || registeredToday;

  return (
    <>
      <NavBar />
      <main className="mx-auto w-full max-w-[30rem] flex-1 px-5 pb-28 pt-10">
        <section className="mb-12">
          <div className="flex items-center gap-5">
            <Avatar
              src={profile.avatar_path}
              name={profile.display_name}
              size={76}
            />
            <div className="min-w-0">
              <h1 className="font-serif text-2xl leading-tight">
                {profile.display_name}
              </h1>
              <p className="mt-1 text-sm text-ink-faint">@{profile.nickname}</p>
            </div>
          </div>

          {profile.bio && (
            <p className="mt-5 max-w-[32em] whitespace-pre-line text-[15px] leading-relaxed text-ink-soft">
              {profile.bio}
            </p>
          )}

          <div className="mt-6">
            {isSelf && (
              <Link href="/settings" className="btn btn-line">
                프로필 편집
              </Link>
            )}
            {!isSelf && blockedByMe && (
              <div>
                <p className="text-sm text-ink-faint">차단한 사람이에요. 서로의 사진이 보이지 않아요.</p>
                <div className="mt-2">
                  <BlockButton nickname={profile.nickname} blocked={blockedByMe} />
                </div>
              </div>
            )}
            {!isSelf && !blockedByMe && unlocked && (
              <div className="flex flex-wrap items-center gap-2">
                <FollowButton
                  nickname={profile.nickname}
                  initialFollowing={isFollowing}
                />
                <Link
                  href={`/messages/${profile.nickname}`}
                  className="btn btn-line"
                >
                  메시지
                </Link>
                <p className="ml-2 flex items-center gap-2 text-xs text-ink-faint">
                  <span aria-hidden className="flex gap-[3px]">
                    {Array.from({ length: INTEREST_STREAK_TARGET }, (_, i) => (
                      <span key={i} className="block h-3 w-[3px] rounded-[1px] bg-indigo" />
                    ))}
                  </span>
                  마주한 사이
                </p>
                <BlockButton nickname={profile.nickname} blocked={blockedByMe} />
              </div>
            )}
            {!isSelf && !blockedByMe && !unlocked && (
              <div>
                <InterestButton
                  nickname={profile.nickname}
                  initialStreak={streak}
                  initialRegisteredToday={registeredToday}
                  initialCanRegisterToday={canRegisterToday}
                  target={INTEREST_STREAK_TARGET}
                />
                <p className="mt-2.5 text-xs leading-relaxed text-ink-faint">
                  {INTEREST_STREAK_TARGET}일 연속으로 관심을 등록하면 팔로우와 메시지가 열려요.
                  하루라도 비우면 처음부터 다시 시작해요.
                </p>
                <div className="mt-2">
                  <BlockButton nickname={profile.nickname} blocked={blockedByMe} />
                </div>
              </div>
            )}
          </div>
        </section>

        {posts.length === 0 ? (
          <p className="border-t border-line pt-10 text-sm text-ink-faint">
            {isSelf ? "아직 올린 사진이 없어요. 첫 사진을 올려보세요." : "아직 올린 사진이 없어요."}
          </p>
        ) : (
          <div className="grid grid-cols-3 gap-[3px]">
            {posts.map((post) => (
              <div key={post.id} className="group relative aspect-square bg-line">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={post.image_path}
                  alt=""
                  className="h-full w-full object-cover"
                />
                {isSelf && (
                  <div className="absolute bottom-1.5 right-1.5 rounded-[4px] bg-paper/95 px-2 py-0.5 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
                    <DeleteButton postId={post.id} />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
