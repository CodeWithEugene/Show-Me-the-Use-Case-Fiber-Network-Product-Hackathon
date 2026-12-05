import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { sql } from 'drizzle-orm'
import { fileURLToPath } from 'node:url'
import type { Db } from './client.ts'

const folder = fileURLToPath(new URL('./migrations', import.meta.url))

/** Apply migrations under an advisory lock so two processes never migrate at once. */
export async function runMigrations(db: Db): Promise<void> {
  await db.execute(sql`select pg_advisory_lock(hashtext('dakika.migrate'))`)
  try {
    await migrate(db, { migrationsFolder: folder })
  } finally {
    await db.execute(sql`select pg_advisory_unlock(hashtext('dakika.migrate'))`)
  }
}
