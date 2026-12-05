import { connect, disconnect } from './client.ts'
import { runMigrations } from './migrate.ts'

const url = process.env.DATABASE_URL
if (!url) throw new Error('DATABASE_URL is required')
await runMigrations(connect(url))
await disconnect()
console.log('migrations applied')
