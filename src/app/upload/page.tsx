"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import NavBar from "@/components/NavBar";

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0] || null;
    setFile(f);
    setPreview(f ? URL.createObjectURL(f) : null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setError("사진을 선택해주세요.");
      return;
    }
    setLoading(true);
    setError("");
    const formData = new FormData();
    formData.append("image", file);
    formData.append("caption", caption);

    const res = await fetch("/api/posts", { method: "POST", body: formData });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json();
      setError(data.error || "업로드에 실패했어요.");
      return;
    }
    router.push("/feed");
    router.refresh();
  }

  return (
    <>
      <NavBar />
      <main className="mx-auto w-full max-w-[30rem] flex-1 px-5 pb-28 pt-10">
        <h1 className="mb-8 font-serif text-2xl">사진 올리기</h1>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex aspect-square w-full cursor-pointer items-center justify-center overflow-hidden rounded-[2px] border border-dashed border-ink-faint/60 bg-surface transition-colors hover:border-ink-soft focus-within:border-ink-soft">
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className="text-center text-sm leading-relaxed text-ink-faint">
                사진을 골라주세요
                <br />
                <span className="text-xs">사진 한 장, 짧은 메모 하나</span>
              </span>
            )}
            <input
              type="file"
              accept="image/*"
              onChange={handleFile}
              className="sr-only"
            />
          </label>
          <textarea
            className="field resize-none leading-relaxed"
            placeholder="짧은 메모 (선택)"
            aria-label="메모"
            rows={3}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
          />
          {error && <p className="text-sm text-danger">{error}</p>}
          <button type="submit" disabled={loading} className="btn btn-ink py-3">
            {loading ? "올리는 중" : "올리기"}
          </button>
        </form>
      </main>
    </>
  );
}
