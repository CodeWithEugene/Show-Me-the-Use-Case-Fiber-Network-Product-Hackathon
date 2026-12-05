import { registerRoutes } from '../app.ts'
import { receiptRoutes } from './routes.ts'
import { reconcile } from './service.ts'
import { config } from '../config.ts'

registerRoutes(receiptRoutes)

let timer: NodeJS.Timeout | undefined
export function startReconciliation(): void {
  timer = setInterval(() => { void reconcile() }, config().RECONCILE_INTERVAL_MINUTES * 60_000)
  timer.unref()
}
export const stopReconciliation = () => { if (timer) clearInterval(timer) }
