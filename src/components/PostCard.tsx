import Link from "next/link";
import DeleteButton from "@/components/DeleteButton";
import Avatar from "@/components/Avatar";
import ReportButton from "@/components/ReportButton";

export type PostCardData = {
  id: string;
  image_path: string;
  caption: string;
  nickname: string;
  display_name: string;
  avatar_path: string | null;
};

export default function PostCard({
  post,
  isOwn,
  rightSlot,
}: {
  post: PostCardData;
  isOwn: boolean;
  rightSlot?: React.ReactNode;
}) {
  return (
    <article>
      <div className="mb-3 flex items-center justify-between gap-3">
        <Link
          href={`/u/${post.nickname}`}
          className="flex min-w-0 items-center gap-2.5"
        >
          <Avatar src={post.avatar_path} name={post.display_name} size={28} />
          <span className="truncate font-serif text-[15px]">
            {post.display_name}
          </span>
        </Link>
        {isOwn ? <DeleteButton postId={post.id} /> : rightSlot}
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={post.image_path}
        alt=""
        className="w-full rounded-[2px] bg-line object-cover"
      />
      <div className="mt-3 flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        {post.caption ? (
          <p className="max-w-[34em] flex-1 text-[15px] leading-relaxed text-ink-soft">
            {post.caption}
          </p>
        ) : (
          <span />
        )}
        {!isOwn && <ReportButton postId={post.id} />}
      </div>
    </article>
  );
}
