export interface Tick { id: string; seq: number; kind: 'minute' | 'deposit' | 'early_end_bundle'; minutes: number; amount: string; paid_at: string; payment_reference: string | null }
export interface SessionView {
  id: string; booking_id: string | null; role: 'tutor' | 'student'; state: 'created' | 'preflight' | 'running' | 'paused' | 'ended'
  pause_reason: string | null; preflight_failure: string | null; end_reason: string | null; version: number
  tutor: { display_name: string; present: boolean }; student: { display_name: string; present: boolean }
  rate_per_minute: string; tick_seconds: number; demo_speed: boolean; demo: boolean; phone_hint: boolean; call_mode: string
  deposit: { state: string; minutes: number; covers_minutes: number; amount: string } | null
  running_minutes: number; minutes_paid: number; total_paid: string; next_boundary_at: string | null
  in_progress_tick: { seq: number; status: string; attempt: number } | null; recent_ticks: Tick[]
  student_only: { cap_amount: string | null; total_spent: string; total_fees: string; expected_fee: string; minutes_left: number | null; minutes_left_limited_by: string | null; default_cap: string; min_cap: string; balance: string } | null
  started_at: string | null; ended_at: string | null; finalized_at: string | null
}

type Copy = { student: string | null; tutor: string | null }
export function preflightCopy(code: string, tutor: string): Copy {
  const t: Record<string, Copy> = {
    tutor_not_present: { student: `${tutor} has not joined yet.`, tutor: null },
    student_not_present: { student: null, tutor: 'Your student has not joined yet.' },
    tutor_not_ready: { student: `We are still setting up ${tutor}'s payment account. Sessions will start once it is ready.`, tutor: 'We are still setting up your payment account.' },
    student_not_ready: { student: 'We are still setting up your payment account.', tutor: "We are still setting up your student's payment account." },
    tutor_unreachable: { student: `We could not reach ${tutor}'s payment account. Try again in a moment.`, tutor: 'We could not reach your payment account. Try again in a moment.' },
    student_unreachable: { student: 'We could not reach your payment account. Try again in a moment.', tutor: "We could not reach your student's payment account." },
    student_balance_low: { student: 'Add money to start. Your balance does not cover one minute.', tutor: 'Your student needs to add money first.' },
    tutor_cannot_receive: { student: `${tutor} cannot receive payments right now. We are fixing it.`, tutor: 'Your payment account cannot receive right now. We are fixing it.' },
    route_not_found: { student: 'The payment path is still getting ready. Try again in a moment.', tutor: 'The payment path is still getting ready. Try again in a moment.' },
    deposit_not_held: { student: 'We could not find your deposit for this booking.', tutor: "We could not find your student's deposit." },
    cap_too_low: { student: 'Your limit is too low to start.', tutor: null },
  }
  return t[code] ?? { student: 'This is taking longer than usual. Try again.', tutor: 'This is taking longer than usual. Try again.' }
}

/** Pause copy from 007 contracts/ui-routes.md. Returns the line for this viewer. */
export function pauseCopy(v: SessionView): string {
  const student = v.role === 'student'
  const other = student ? v.tutor.display_name : v.student.display_name
  switch (v.pause_reason) {
    case 'presence_lost': {
      const away = !v.tutor.present ? v.tutor.display_name : !v.student.present ? v.student.display_name : other
      return v.phone_hint
        ? `Paused. ${away}'s phone put this page to sleep. Nobody is charged while paused. Keep this page open, or use the call on another device.`
        : `Paused. Waiting for ${away} to reconnect. Nobody is charged while paused.`
    }
    case 'cap_reached': return student ? 'You reached your limit. Raise it to continue, or end the session.' : 'Paused, waiting for your student.'
    case 'low_balance': return student ? 'Paused. Your balance is too low for the next minute. You are not being charged.' : 'Paused, waiting for your student.'
    case 'payment_failed': return student
      ? "Paused. We could not complete this minute's payment. You are not being charged. We will try again when you tap Resume."
      : "Paused. We could not complete this minute's payment. This minute was not paid. We will try again when someone taps Resume."
    case 'preflight_failed': return (student ? preflightCopy(v.preflight_failure ?? '', other).student : preflightCopy(v.preflight_failure ?? '', v.tutor.display_name).tutor) ?? 'Paused.'
    case 'service_interrupted': return 'Paused. We lost touch for a moment. We will continue when you are both back.'
    case 'operator': return 'Paused by Dakika support. Nobody is charged while paused.'
    default: return 'Paused. Nobody is charged while paused.'
  }
}
