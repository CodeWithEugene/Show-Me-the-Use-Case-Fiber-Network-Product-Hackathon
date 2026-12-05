// Domain event envelope (001 contracts/domain-events.md).
export const PUBLIC_EVENT_TYPES = [
  'account.created', 'tutor.ready', 'topup.completed', 'withdrawal.completed',
  'session.started', 'session.minute_paid', 'session.paused', 'session.resumed', 'session.ended',
  'booking.created', 'booking.cancelled', 'deposit.held', 'deposit.settled', 'deposit.released',
  'receipt.ready', 'reconciliation.issue',
] as const
export const INTERNAL_EVENT_TYPES = [
  'account.deletion_scheduled', 'account.deletion_cancelled', 'account.deleted', 'account.suspended',
  'report.created', 'endpoint.test', 'money.readiness_changed', 'money.treasury_low',
] as const
export type EventType = (typeof PUBLIC_EVENT_TYPES)[number] | (typeof INTERNAL_EVENT_TYPES)[number]

export interface DomainEventEnvelope {
  id: string
  type: EventType
  version: number
  occurred_at: string
  livemode: boolean
  data: Record<string, unknown>
  correlation_id: string | null
}
