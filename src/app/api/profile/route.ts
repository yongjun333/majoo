import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
  }

  const db = await getDb();
  const formData = await req.formData();
  const displayName = (formData.get("displayName") as string | null)?.trim();
  const bio = (formData.get("bio") as string | null) ?? undefined;
  const avatar = formData.get("avatar") as File | null;

  let avatarPath: string | undefined;

  if (avatar && avatar.size > 0) {
    const { env } = await getCloudflareContext({ async: true });
    const ext = (avatar.type.split("/")[1] || "jpg").replace("jpeg", "jpg");
    const filename = `avatar-${nanoid()}.${ext}`;
    await env.UPLOADS.put(filename, await avatar.arrayBuffer(), {
      httpMetadata: { contentType: avatar.type || "image/jpeg" },
    });
    avatarPath = `/api/uploads/${filename}`;

    // clean up old avatar file if any
    const old = await db
      .prepare("SELECT avatar_path FROM users WHERE id = ?")
      .get<{ avatar_path: string | null }>(user.id);
    if (old?.avatar_path) {
      const oldFilename = old.avatar_path.split("/").pop();
      if (oldFilename) {
        await env.UPLOADS.delete(oldFilename).catch(() => {});
      }
    }
  }

  const updates: string[] = [];
  const values: (string | null)[] = [];

  if (displayName) {
    updates.push("display_name = ?");
    values.push(displayName);
  }
  if (bio !== undefined) {
    updates.push("bio = ?");
    values.push(bio);
  }
  if (avatarPath) {
    updates.push("avatar_path = ?");
    values.push(avatarPath);
  }

  if (updates.length > 0) {
    values.push(user.id);
    await db
      .prepare(`UPDATE users SET ${updates.join(", ")} WHERE id = ?`)
      .run(...values);
  }

  return NextResponse.json({ ok: true, avatarPath });
}
