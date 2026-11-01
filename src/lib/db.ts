import { getCloudflareContext } from "@opennextjs/cloudflare";

// better-sqlite3의 .get()/.all()/.run() 과 비슷한 모양을 유지하는 D1 래퍼예요.
// 차이는 전부 비동기라서 호출부에서 await를 붙여야 한다는 것뿐이에요.
type Row = Record<string, unknown>;

class Stmt {
  constructor(private d1: D1Database, private sql: string) {}

  async get<T = Row>(...args: unknown[]): Promise<T | undefined> {
    const row = await this.d1
      .prepare(this.sql)
      .bind(...args)
      .first();
    return (row as T | null) ?? undefined;
  }

  async all<T = Row>(...args: unknown[]): Promise<T[]> {
    const res = await this.d1
      .prepare(this.sql)
      .bind(...args)
      .all();
    return (res.results as T[]) ?? [];
  }

  async run(...args: unknown[]): Promise<void> {
    await this.d1
      .prepare(this.sql)
      .bind(...args)
      .run();
  }
}

class DB {
  constructor(private d1: D1Database) {}
  prepare(sql: string) {
    return new Stmt(this.d1, sql);
  }
}

let cached: DB | null = null;

export async function getDb(): Promise<DB> {
  if (cached) return cached;
  const { env } = await getCloudflareContext({ async: true });
  cached = new DB(env.DB);
  return cached;
}

// 테이블 스키마는 migrations/0001_init.sql 에 있어요.
// `npx wrangler d1 migrations apply majoo-db` (로컬은 --local)로 적용해요.
