type Amt = { amount: string }
export interface Booking {
  id: string; role: 'tutor' | 'student'; tutor: { display_name: string; slug: string }; student: { display_name: string }
  start_at: string; end_at: string; duration_minutes: number; rate_per_minute: Amt; estimate: { total: Amt }
  late_cancel_policy: string; late_cancel_at: string; status: 'requested' | 'confirmed' | 'cancelled' | 'completed' | 'failed' | string
  outcome: string | null; session_id: string | null; room_url: string
  deposit: {
    amount: Amt; fee: Amt; state: string; payment_reference: string | null; held_at: string | null
    pay_from: 'dakika' | 'own_node'; own_node_invoice: string | null; hub_address: string | null; pay_by: string | null
  }
  actions: { can_cancel: boolean; cancel_outcome_now: 'returned' | 'paid_to_tutor' | null; calendar_url: string }
}
export const DEPOSIT_STATE: Record<string, string> = {
  holding: 'Holding your deposit', held: 'Deposit held', updating: 'Updating', used_for_lesson: 'Used for the first minutes',
  paid_to_tutor: 'Paid to the tutor', returned: 'Returned', not_held: 'Not held',
}
export const STATUS: Record<string, string> = { requested: 'Confirming', confirmed: 'Confirmed', cancelled: 'Cancelled', completed: 'Completed', failed: 'Did not go through', no_show: 'Missed' }
