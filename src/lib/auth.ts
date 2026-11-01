import { cookies } from "next/headers";
import { nanoid } from "nanoid";
import { getDb } from "./db";

export type User = {
  id: string;
  nickname: string;
  display_name: string;
  bio: string;
  avatar_path: string | null;
};

const SESSION_COOKIE = "qs_session";
const PBKDF2_ITERATIONS = 100_000;

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function fromHex(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.substr(i * 2, 2), 16);
  }
  return out;
}

// Workers 런타임의 Web Crypto API로 비밀번호를 해시해요 (PBKDF2 + 랜덤 salt).
// 저장 형식: "pbkdf2:<salt-hex>:<hash-hex>"
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: PBKDF2_ITERATIONS, hash: "SHA-256" },
    key,
    256
  );
  return `pbkdf2:${toHex(salt.buffer as ArrayBuffer)}:${toHex(bits)}`;
}

// 옛날 계정은 salt 없는 sha256으로 저장돼 있었어요. 로그인 성공 시 자동으로 새 형식으로 바꿔요.
async function legacySha256(password: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(password)
  );
  return toHex(digest);
}

export async function verifyPassword(
  password: string,
  stored: string
): Promise<boolean> {
  if (stored.startsWith("pbkdf2:")) {
    const [, saltHex, hashHex] = stored.split(":");
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(password),
      "PBKDF2",
      false,
      ["deriveBits"]
    );
    const bits = await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt: fromHex(saltHex) as BufferSource,
        iterations: PBKDF2_ITERATIONS,
        hash: "SHA-256",
      },
      key,
      256
    );
    return toHex(bits) === hashHex;
  }
  // 레거시 sha256 형식
  return (await legacySha256(password)) === stored;
}

export async function createSession(userId: string): Promise<string> {
  const db = await getDb();
  const token = nanoid(32);
  await db
    .prepare("INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)")
    .run(token, userId, new Date().toISOString());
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

  const db = await getDb();
  const session = await db
    .prepare("SELECT user_id FROM sessions WHERE token = ?")
    .get<{ user_id: string }>(token);
  if (!session) return null;

  const user = await db
    .prepare(
      "SELECT id, nickname, display_name, bio, avatar_path FROM users WHERE id = ?"
    )
    .get<User>(session.user_id);

  return user ?? null;
}
