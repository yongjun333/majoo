import { cookies } from "next/headers";
import { nanoid } from "nanoid";
import crypto from "crypto";
import db from "./db";

export type User = {
  id: string;
  nickname: string;
  display_name: string;
  bio: string;
  avatar_path: string | null;
};

const SESSION_COOKIE = "qs_session";

export function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password).digest("hex");
}

export function createSession(userId: string): string {
  const token = nanoid(32);
  db.prepare(
    "INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)"
  ).run(token, userId, new Date().toISOString());
  return token;
}

export async function setSessionCookie(token: string) {
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export async function getCurrentUser(): Promise<User | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = db
    .prepare("SELECT user_id FROM sessions WHERE token = ?")
    .get(token) as { user_id: string } | undefined;
  if (!session) return null;

  const user = db
    .prepare(
      "SELECT id, nickname, display_name, bio, avatar_path FROM users WHERE id = ?"
    )
    .get(session.user_id) as User | undefined;

  return user ?? null;
}
