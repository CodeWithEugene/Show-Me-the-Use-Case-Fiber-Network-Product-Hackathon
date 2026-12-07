// Start sequence: config, database and migrations, leader lock, Fiber checks, jobs, listen.
import { loadConfig } from './config.ts'
import { createLogger, log } from './platform/logger.ts'
import { connect, disconnect } from './db/client.ts'
import { runMigrations } from './db/migrate.ts'
import { setEncryptionKeys } from './platform/crypto.ts'
import { acquireLeadership, releaseLeadership } from './platform/leader.ts'
import { startJobs, stopJobs } from './platform/jobs.ts'
import { startDispatcher, stopDispatcher } from './events/bus.ts'
import { buildApp } from './app.ts'
import { startModules, stopModules } from './modules.ts'
import { setExpectedVersion } from './fiber/version.ts'

const c = loadConfig()
createLogger(c.LOG_LEVEL, c.DAKIKA_ENV === 'local')
setEncryptionKeys(c.APP_ENCRYPTION_KEY, c.APP_ENCRYPTION_KEY_VERSION, c.APP_ENCRYPTION_KEY_PREVIOUS)
setExpectedVersion(c.FIBER_VERSION)
const db = connect(c.DATABASE_URL)
await runMigrations(db)
const leader = await acquireLeadership(c.DATABASE_URL)
if (!leader) {
  // Without the lock no timer runs, so sessions would never pause and deposits would never resolve. Refuse to serve.
  console.error('another dakika api holds the leader lock, exiting')
  process.exit(1)
}
const app = await buildApp()
await startModules({ leader })
startDispatcher()
await startJobs(c.DATABASE_URL, leader)
await app.listen({ port: c.PORT, host: '0.0.0.0' })
log().info({ env: c.DAKIKA_ENV, commit: c.GIT_SHA, leader }, 'dakika api started')

let stopping = false
async function shutdown(signal: string) {
  if (stopping) return
  stopping = true
  log().info({ signal }, 'shutting down')
  const force = setTimeout(() => process.exit(1), 30_000)
  await app.close()
  await stopModules()
  stopDispatcher()
  await stopJobs()
  await releaseLeadership()
  await disconnect()
  clearTimeout(force)
  process.exit(0)
}
process.on('SIGTERM', () => void shutdown('SIGTERM'))
process.on('SIGINT', () => void shutdown('SIGINT'))
