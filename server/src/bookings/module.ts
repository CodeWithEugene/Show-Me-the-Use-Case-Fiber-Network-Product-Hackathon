import { registerRoutes } from '../app.ts'
import { registerJob, enqueue } from '../platform/jobs.ts'
import { bookingRoutes } from './routes.ts'
import { checkHold, sweep } from './deposits.ts'
import { log } from '../platform/logger.ts'

registerRoutes(bookingRoutes)

registerJob('bookings.confirm_hold', async (d) => {
  const r = await checkHold(String(d.depositId))
  if (r === 'pending') await enqueue('bookings.confirm_hold', d, { startAfterSeconds: d.slow ? 3 : 1 })
})

let timer: NodeJS.Timeout | undefined
export function startBookingSweep(): void {
  timer = setInterval(() => { void sweep().catch((e) => log().error({ err: e }, 'deposit sweep failed')) }, 30_000)
  timer.unref()
}
export const stopBookingSweep = () => { if (timer) clearInterval(timer) }
