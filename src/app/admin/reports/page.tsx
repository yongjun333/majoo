import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import NavBar from "@/components/NavBar";
import ReportAdminActions from "@/components/ReportAdminActions";
import { HIDE_THRESHOLD, isAdmin } from "@/lib/moderation";

type ReportedPost = {
  id: string;
  image_path: string;
  caption: string;
  nickname: string;
  display_name: string;
  open_count: number;
  reasons: string;
};

export default async function AdminReportsPage() {
  const me = await getCurrentUser();
  if (!me) redirect("/login");
  if (!(await isAdmin(me))) redirect("/feed");

  const db = await getDb();
  const rows = await db
    .prepare(
      `SELECT posts.id, posts.image_path, posts.caption,
              users.nickname, users.display_name,
              COUNT(reports.id) AS open_count,
              GROUP_CONCAT(reports.reason, ' / ') AS reasons
       FROM reports
       JOIN posts ON posts.id = reports.post_id
       JOIN users ON users.id = posts.user_id
       WHERE reports.status = 'open'
       GROUP BY posts.id
       ORDER BY open_count DESC, posts.created_at DESC`
    )
    .all<ReportedPost>();

  return (
    <>
      <NavBar />
      <main className="mx-auto w-full max-w-[34rem] flex-1 px-5 pb-28 pt-10">
        <h1 className="font-serif text-xl">신고 관리</h1>
        <p className="mt-1 text-sm text-ink-soft">
          열린 신고가 있는 사진이에요. 신고가 {HIDE_THRESHOLD}건 이상이면 모두에게 숨겨져 있어요.
        </p>

        {rows.length === 0 ? (
          <p className="mt-10 border-t border-line pt-10 text-sm text-ink-faint">
            열린 신고가 없어요.
          </p>
        ) : (
          <div className="mt-10 flex flex-col gap-10">
            {rows.map((row) => (
              <article key={row.id} className="border-t border-line pt-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-serif text-[15px]">{row.display_name}</p>
                    <p className="text-xs text-ink-faint">@{row.nickname}</p>
                  </div>
                  {row.open_count >= HIDE_THRESHOLD && (
                    <span className="rounded-[4px] bg-danger/10 px-2 py-0.5 text-xs text-danger">
                      모두에게 숨김
                    </span>
                  )}
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={row.image_path}
                  alt=""
                  className="mt-3 w-full rounded-[2px] bg-line object-cover"
                />
                {row.caption && (
                  <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">
                    {row.caption}
                  </p>
                )}
                <p className="mt-3 text-xs text-ink-faint">
                  신고 {row.open_count}건 · {row.reasons}
                </p>
                <div className="mt-4">
                  <ReportAdminActions postId={row.id} />
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
