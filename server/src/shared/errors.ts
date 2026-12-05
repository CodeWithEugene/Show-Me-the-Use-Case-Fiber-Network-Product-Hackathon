import { z } from 'zod'

export type ErrorType =
  | 'invalid_request' | 'authentication' | 'permission' | 'not_found' | 'conflict'
  | 'rate_limited' | 'payment_failed' | 'fiber_unavailable' | 'internal'

export const STATUS_FOR_TYPE: Record<ErrorType, number> = {
  invalid_request: 400, authentication: 401, permission: 403, not_found: 404, conflict: 409,
  rate_limited: 429, payment_failed: 402, fiber_unavailable: 503, internal: 500,
}

// Code registry. Messages are plain language and never use crypto words on the App API.
const BASE = {
  parameter_missing: 'A required field is missing.',
  parameter_invalid: 'One of the fields is not valid.',
  id_invalid: 'That reference is not valid.',
  amount_invalid: 'That amount is not valid.',
  body_too_large: 'The request is too large.',
  content_type_unsupported: 'The request format is not supported.',
  route_not_found: 'There is nothing at this address.',
  resource_not_found: 'We could not find what you were looking for.',
  method_not_allowed: 'This action is not supported here.',
  authentication_required: 'Please sign in to continue.',
  permission_denied: 'You do not have access to this.',
  origin_not_allowed: 'This request did not come from Dakika. Please reload the page.',
  rate_limited: 'Too many attempts. Please wait a moment and try again.',
  request_timeout: 'This took too long. Please try again.',
  fiber_unavailable: 'Payments are paused while we reconnect. Nobody is being charged.',
  fiber_version_mismatch: 'Payments are paused for maintenance. Nobody is being charged.',
  internal_error: 'Something went wrong on our side. Please try again.',
  maintenance: 'Dakika is being updated. Please try again in a minute.',
} as const

// 004 identity
const IDENTITY = {
  invalid_email: 'Please enter a valid email address.',
  invalid_body: 'One of the fields is not valid.',
  resend_too_soon: 'Please wait a moment before asking for another code.',
  code_requests_exceeded: 'Too many codes requested. Please wait a few minutes.',
  email_locked: 'Too many wrong codes. Please wait 15 minutes and try again.',
  ip_rate_limited: 'Too many sign in attempts from this network. Please wait and try again.',
  code_invalid: 'That code is not right. Please check it and try again.',
  code_expired: 'That code has expired. Please ask for a new one.',
  account_suspended: 'This account is suspended. Please contact support.',
  signup_token_invalid: 'Your sign in expired. Please start again.',
  role_invalid: 'Please choose tutor or student.',
  display_name_invalid: 'Please enter a name between 2 and 40 characters.',
  learner_fields_not_allowed: 'Only students can add a learner name.',
  terms_agreement_required: 'Please accept the terms to continue.',
  not_signed_in: 'Please sign in to continue.',
  session_expired: 'Your sign in has expired. Please sign in again.',
  role_required: 'This page is for a different kind of account.',
  operator_required: 'This page is for the Dakika team only.',
  demo_account_restricted: 'Demo accounts cannot do this.',
} as const

// 005 tutor workspace
const TUTORS = {
  profile_not_found: 'We could not find that tutor.',
  rate_out_of_range: 'The rate must be between the lowest and highest allowed rates.',
  slug_taken: 'That link name is taken. Please try another.',
  slug_invalid: 'Link names use 3 to 30 lowercase letters, numbers and single hyphens.',
  slug_reserved: 'That link name is reserved. Please try another.',
  slug_change_used: 'You have already changed your link once.',
  profile_incomplete: 'Please finish your profile first.',
  version_conflict: 'This profile changed in another tab. Please reload.',
  not_tutor: 'This is for tutors only.',
  name_invalid: 'Use 2 to 40 characters, including at least one letter.',
  subjects_invalid: 'Choose between 1 and 3 subjects.',
  bio_too_long: 'Keep your bio to 280 characters.',
  bio_has_link: 'Links are not allowed in your bio. Students reach you through your room link.',
  languages_invalid: 'Choose up to 5 languages.',
  time_zone_invalid: 'Choose a time zone from the list.',
  availability_invalid: 'Each time range must start before it ends, and ranges must not overlap.',
  policy_invalid: 'Choose a late cancellation policy.',
  not_published: 'Publish your profile first.',
  tutor_not_found: 'We could not find that tutor.',
  activation_queue_unavailable: 'Your room is published. We are still setting up payments, please try again shortly.',
} as const

// 006 money
const MONEY = {
  not_ready: 'Your payment account is not ready yet.',
  empty: 'There is no money in your balance yet.',
  unreachable: 'We could not reach the payment account. Nobody is being charged.',
  limit_reached: 'You have reached the limit for adding money today.',
  treasury_unavailable: 'Adding money is paused for a moment. Please try again soon.',
  balance_not_empty: 'Please withdraw your balance first.',
  open_obligations: 'Please finish your open sessions and bookings first.',
  not_demo_account: 'This is only available for demo accounts.',
  topup_in_progress: 'You are already adding money. Please wait for it to finish.',
  phone_invalid: 'Please enter a Kenyan mobile number, for example 0712 345 678.',
  not_student: 'This is for students only.',
  wrong_role: 'This is for a different kind of account.',
  account_not_ready: 'Your payment account is still being set up. Please try again in a minute.',
  topup_below_minimum: 'Please add at least the smallest amount shown.',
  topup_above_maximum: 'That is more than you can add at once on the testnet demo.',
  topup_daily_limit: 'You can add money 3 times a day on the testnet demo.',
  demo_topup_disabled: 'Demo accounts are topped up automatically.',
  amount_above_available: 'That is more than your balance.',
  withdrawal_in_progress: 'A withdrawal is already in progress.',
  hub_unreachable: 'Withdrawals are paused while we reconnect. Please try again soon.',
  no_profile: 'You have not set up your tutor profile yet.',
  demo_account_locked: 'Demo accounts are shared and reset every night, so this cannot be changed.',
} as const

// 007 live sessions
const SESSIONS = {
  room_not_found: 'We could not find that room.',
  session_not_found: 'We could not find that session.',
  self_session: 'You cannot start a session with yourself.',
  not_participant: 'This session is private.',
  student_busy: 'You are already in another session.',
  tutor_busy: 'This tutor is in another session right now.',
  booking_not_attachable: 'This booking can no longer be used for a session.',
  demo_student_real_tutor: 'Demo students can only have sessions with demo tutors.',
  cap_too_low: 'The limit must cover at least one more minute.',
  cap_not_raised: 'The new limit must be higher than the current one.',
  tutor_not_present: 'Your tutor has not joined yet.',
  student_not_present: 'Your student has not joined yet.',
  tutor_not_ready: 'This tutor is still getting their payments ready.',
  student_not_ready: 'Your payment account is still being set up.',
  invalid_state: 'This session cannot do that right now.',
  not_resumable: 'This session will resume on its own.',
  call_not_embedded: 'This room uses your own call.',
  call_mode_unavailable: 'Built in calls are not available yet. Use your own call.',
  not_student: 'Only the student can do this.',
} as const

// 008 bookings
const BOOKINGS = {
  booking_not_found: 'We could not find that booking.',
  bookings_closed: 'This tutor is not taking bookings right now.',
  invalid_start_at: 'Please choose one of the available times.',
  invalid_duration: 'Please choose one of the lesson lengths.',
  not_a_student: 'Only students can book lessons.',
  own_profile: 'You cannot book a lesson with yourself.',
  deposit_changed: 'The tutor changed their rate. Please check the new deposit.',
  student_unreachable: 'We could not reach your payment account. Nothing was charged.',
  tutor_unreachable: 'We could not reach the tutor right now. Nothing was charged.',
  booking_failed: 'This booking did not go through.',
  already_resolved: 'This booking is already finished.',
  session_started: 'This lesson has already started.',
  cancel_outcome_changed: 'The cancellation terms just changed. Please check again.',
  slot_taken: 'That time was just taken. Please choose another.',
  too_many_open_bookings: 'You can have up to 3 upcoming bookings.',
  insufficient_balance: 'Please add money to cover the deposit.',
  deposit_not_held: 'We could not hold your deposit. Nothing was charged.',
  not_cancellable: 'This booking can no longer be cancelled.',
  not_booking_student: 'This booking belongs to someone else.',
} as const

// 009 receipts
const RECEIPTS = {
  receipt_not_found: 'We could not find that receipt.',
  line_not_found: 'That payment reference is not on this receipt.',
  invalid_reference: 'A payment reference starts with 0x and has 64 more characters.',
  invalid_filter: 'Please check the filters.',
  not_a_tutor: 'This is for tutors only.',
} as const

// 013 demo
const DEMO = {
  demo_disabled: 'The demo is not available right now.',
  payment_reference_invalid: 'That payment reference is not valid.',
  payment_reference_not_in_demo: 'Not found in the demo.',
  demo_pair_busy: 'This demo tutor is in a session. Try another pair.',
} as const

// 012 ops
const OPS = {
  not_found_ops: 'Not found.',
} as const

const MESSAGES = { ...BASE, ...IDENTITY, ...TUTORS, ...MONEY, ...SESSIONS, ...BOOKINGS, ...RECEIPTS, ...DEMO, ...OPS }
export type ErrorCode = keyof typeof MESSAGES
export const ERROR_CODES: Readonly<Record<string, string>> = MESSAGES

export interface AppErrorOptions { param?: string; docUrl?: string; retryAfterSeconds?: number; details?: Record<string, unknown>; cause?: unknown }

export class AppError extends Error {
  readonly type: ErrorType
  readonly code: ErrorCode
  readonly options: AppErrorOptions | undefined
  constructor(type: ErrorType, code: ErrorCode, message?: string, options?: AppErrorOptions) {
    super(message ?? MESSAGES[code] ?? code, options?.cause ? { cause: options.cause } : undefined)
    this.type = type
    this.code = code
    this.options = options
  }
  get status(): number { return this.code === 'body_too_large' ? 413 : this.code === 'content_type_unsupported' ? 415 : STATUS_FOR_TYPE[this.type] }
}

export const errorEnvelopeSchema = z.object({
  error: z.object({
    type: z.enum(['invalid_request', 'authentication', 'permission', 'not_found', 'conflict', 'rate_limited', 'payment_failed', 'fiber_unavailable', 'internal']),
    code: z.string(),
    message: z.string(),
    param: z.string().optional(),
    request_id: z.string(),
    doc_url: z.string().optional(),
  }).passthrough(),
})
