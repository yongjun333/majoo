"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import NavBar from "@/components/NavBar";
import Avatar from "@/components/Avatar";

type Me = {
  nickname: string;
  display_name: string;
  bio: string;
  avatar_path: string | null;
};

export default function SettingsPage() {
  const [me, setMe] = useState<Me | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const router = useRouter();

  useEffect(() => {
    fetch("/api/me")
      .then((r) => r.json())
      .then((d) => {
        if (!d.user) {
          router.push("/login");
          return;
        }
        setMe(d.user);
        setDisplayName(d.user.display_name);
        setBio(d.user.bio || "");
      });
  }, [router]);

  function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0] || null;
    setAvatarFile(f);
    setPreview(f ? URL.createObjectURL(f) : null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setSaved(false);
    const formData = new FormData();
    formData.append("displayName", displayName);
    formData.append("bio", bio);
    if (avatarFile) formData.append("avatar", avatarFile);

    const res = await fetch("/api/profile", { method: "PATCH", body: formData });
    setLoading(false);
    if (res.ok) {
      setSaved(true);
      router.refresh();
    }
  }

  if (!me) {
    return (
      <>
        <NavBar />
        <main className="mx-auto w-full max-w-[30rem] flex-1 px-5 pt-10">
          <p className="text-sm text-ink-faint">불러오는 중</p>
        </main>
      </>
    );
  }

  const currentAvatar = preview || me.avatar_path;

  return (
    <>
      <NavBar />
      <main className="mx-auto w-full max-w-[30rem] flex-1 px-5 pb-28 pt-10">
        <h1 className="mb-8 font-serif text-2xl">프로필 편집</h1>
        <form onSubmit={handleSubmit} className="flex flex-col gap-7">
          <label className="flex w-fit cursor-pointer items-center gap-5">
            <Avatar src={currentAvatar} name={me.display_name} size={84} />
            <span className="text-sm text-ink-soft underline decoration-line underline-offset-4">
              사진 바꾸기
            </span>
            <input
              type="file"
              accept="image/*"
              onChange={handleAvatarChange}
              className="sr-only"
            />
          </label>

          <div className="flex flex-col gap-2">
            <label htmlFor="displayName" className="text-sm text-ink-soft">
              보여질 이름
            </label>
            <input
              id="displayName"
              className="field"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="bio" className="text-sm text-ink-soft">
              소개
            </label>
            <textarea
              id="bio"
              className="field resize-none leading-relaxed"
              rows={4}
              placeholder="나를 짧게 소개해주세요"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>

          <div className="flex items-center gap-4">
            <button type="submit" disabled={loading} className="btn btn-ink px-6 py-3">
              {loading ? "저장 중" : "저장하기"}
            </button>
            {saved && (
              <p role="status" className="text-sm text-ink-soft">
                저장했어요.
              </p>
            )}
          </div>
        </form>
      </main>
    </>
  );
}
