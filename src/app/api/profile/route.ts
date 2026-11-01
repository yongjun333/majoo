import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import path from "path";
import fs from "fs/promises";
import db from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

const UPLOAD_DIR = path.join(process.cwd(), "uploads");

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
  }

  const formData = await req.formData();
  const displayName = (formData.get("displayName") as string | null)?.trim();
  const bio = (formData.get("bio") as string | null) ?? undefined;
  const avatar = formData.get("avatar") as File | null;

  let avatarPath: string | undefined;

  if (avatar && avatar.size > 0) {
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    const ext = (avatar.type.split("/")[1] || "jpg").replace("jpeg", "jpg");
    const filename = `avatar-${nanoid()}.${ext}`;
    const filepath = path.join(UPLOAD_DIR, filename);
    const buffer = Buffer.from(await avatar.arrayBuffer());
    await fs.writeFile(filepath, buffer);
    avatarPath = `/api/uploads/${filename}`;

    // clean up old avatar file if any
    const old = db
      .prepare("SELECT avatar_path FROM users WHERE id = ?")
      .get(user.id) as { avatar_path: string | null } | undefined;
    if (old?.avatar_path) {
      const oldFilename = old.avatar_path.split("/").pop();
      if (oldFilename) {
        await fs.unlink(path.join(UPLOAD_DIR, oldFilename)).catch(() => {});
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
    db.prepare(`UPDATE users SET ${updates.join(", ")} WHERE id = ?`).run(
      ...values
    );
  }

  return NextResponse.json({ ok: true, avatarPath });
}
