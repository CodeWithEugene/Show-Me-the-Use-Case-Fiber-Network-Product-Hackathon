import pg from 'pg'
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres'
import * as schema from './schema.ts'

export type Db = NodePgDatabase<typeof schema>
export type Tx = Parameters<Parameters<Db['transaction']>[0]>[0]
export type DbOrTx = Db | Tx

let pool: pg.Pool | undefined
let instance: Db | undefined

export function connect(url: string): Db {
  pool = new pg.Pool({ connectionString: url, max: 20 })
  instance = drizzle(pool, { schema })
  return instance
}

export function db(): Db {
  if (!instance) throw new Error('database not connected')
  return instance
}

export function rawPool(): pg.Pool {
  if (!pool) throw new Error('database not connected')
  return pool
}

export async function disconnect(): Promise<void> {
  await pool?.end()
  pool = undefined
  instance = undefined
}

export const withTx = <T>(fn: (tx: Tx) => Promise<T>): Promise<T> => db().transaction(fn)
