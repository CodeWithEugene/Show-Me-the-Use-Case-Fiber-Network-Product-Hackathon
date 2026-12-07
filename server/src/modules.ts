// Feature modules: importing one registers its routes, subscribers and jobs before the app is built.
import { markStarted } from './events/bus.ts'
import './wallet/module.ts'
import './tutors/module.ts'
import './sessions/module.ts'
import './demo/module.ts'
import './ops/module.ts'
import { startBookingSweep, stopBookingSweep } from './bookings/module.ts'
import { startSessionEngine, stopSessionEngine } from './sessions/service.ts'
import { startReconciliation, stopReconciliation } from './receipts/module.ts'
import { startDemoRefill, stopDemoRefill } from './demo/refill.ts'

export async function startModules(opts: { leader: boolean }): Promise<void> {
  markStarted()
  // shortcut: timers and presence run in the leader only, so the API runs as one replica until presence moves to LISTEN/NOTIFY.
  if (opts.leader) {
    await startSessionEngine()
    startBookingSweep()
    startReconciliation()
    startDemoRefill()
  }
}
export async function stopModules(): Promise<void> {
  stopSessionEngine()
  stopBookingSweep()
  stopReconciliation()
  stopDemoRefill()
}
