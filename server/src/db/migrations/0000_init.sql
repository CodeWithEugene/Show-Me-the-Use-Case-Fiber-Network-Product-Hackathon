CREATE TYPE "public"."display_currency" AS ENUM('USD', 'KES');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('tutor', 'student', 'operator');--> statement-breakpoint
CREATE TYPE "public"."user_status" AS ENUM('active', 'suspended', 'deletion_scheduled', 'deleted');--> statement-breakpoint
CREATE TYPE "public"."late_cancel_policy" AS ENUM('deposit_to_tutor', 'refund');--> statement-breakpoint
CREATE TYPE "public"."tutor_profile_status" AS ENUM('draft', 'published', 'deleted');--> statement-breakpoint
CREATE TYPE "public"."payment_account_role" AS ENUM('hub', 'tutor', 'student');--> statement-breakpoint
CREATE TYPE "public"."payment_account_status" AS ENUM('pooled', 'provisioning', 'ready', 'error', 'closing', 'closed');--> statement-breakpoint
CREATE TYPE "public"."tutor_readiness" AS ENUM('not_started', 'provisioning', 'activating', 'ready', 'low_capacity', 'delayed', 'action_needed');--> statement-breakpoint
CREATE TYPE "public"."session_deposit_state" AS ENUM('none', 'held', 'settling', 'settled', 'releasing', 'released');--> statement-breakpoint
CREATE TYPE "public"."end_reason" AS ENUM('ended_by_student', 'ended_by_tutor', 'abandoned', 'cap_declined', 'not_started', 'ended_by_operator', 'safety_report', 'error');--> statement-breakpoint
CREATE TYPE "public"."pause_reason" AS ENUM('presence_lost', 'cap_reached', 'low_balance', 'payment_failed', 'preflight_failed', 'service_interrupted', 'operator');--> statement-breakpoint
CREATE TYPE "public"."session_state" AS ENUM('created', 'preflight', 'running', 'paused', 'ended');--> statement-breakpoint
CREATE TYPE "public"."tick_status" AS ENUM('created', 'invoiced', 'paying', 'paid', 'failed');--> statement-breakpoint
CREATE TYPE "public"."booking_status" AS ENUM('requested', 'confirmed', 'completed', 'student_no_show', 'tutor_no_show', 'missed', 'cancelled', 'failed');--> statement-breakpoint
CREATE TYPE "public"."deposit_status" AS ENUM('pending', 'held', 'settling', 'settled', 'releasing', 'released', 'failed');--> statement-breakpoint
CREATE TYPE "public"."deposit_outcome" AS ENUM('minute_10', 'student_no_show', 'tutor_no_show', 'neither_present', 'not_started', 'cancelled_in_time', 'cancelled_late', 'ended_early', 'tutor_cancelled', 'hold_lost', 'safety_release', 'hold_not_confirmed');--> statement-breakpoint
CREATE TABLE "domain_events" (
	"id" text PRIMARY KEY NOT NULL,
	"type" text NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"occurred_at" timestamp with time zone NOT NULL,
	"data" jsonb NOT NULL,
	"subject_id" text NOT NULL,
	"correlation_id" text,
	"livemode" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "event_deliveries" (
	"event_id" text NOT NULL,
	"subscriber" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"next_attempt_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_error" text,
	"delivered_at" timestamp with time zone,
	CONSTRAINT "event_deliveries_event_id_subscriber_pk" PRIMARY KEY("event_id","subscriber")
);
--> statement-breakpoint
CREATE TABLE "auth_sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"token_hash" "bytea" NOT NULL,
	"user_id" text NOT NULL,
	"shared_device" boolean DEFAULT false NOT NULL,
	"device_label" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"idle_expires_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	"revoke_reason" text
);
--> statement-breakpoint
CREATE TABLE "sign_in_codes" (
	"id" text PRIMARY KEY NOT NULL,
	"purpose" text DEFAULT 'sign_in' NOT NULL,
	"email" text NOT NULL,
	"user_id" text,
	"code_hmac" "bytea" NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"consumed_at" timestamp with time zone,
	"consumed_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sign_in_throttles" (
	"email" text PRIMARY KEY NOT NULL,
	"request_times" timestamp with time zone[] DEFAULT '{}' NOT NULL,
	"failed_attempts" integer DEFAULT 0 NOT NULL,
	"locked_until" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"email_verified_at" timestamp with time zone NOT NULL,
	"role" "user_role" NOT NULL,
	"display_name" text NOT NULL,
	"display_currency" "display_currency" NOT NULL,
	"time_zone" text DEFAULT 'Africa/Nairobi' NOT NULL,
	"language" text DEFAULT 'en' NOT NULL,
	"pays_for_minor" boolean DEFAULT false NOT NULL,
	"learner_name" text,
	"is_demo" boolean DEFAULT false NOT NULL,
	"internal" boolean DEFAULT false NOT NULL,
	"status" "user_status" DEFAULT 'active' NOT NULL,
	"suspended_reason" text,
	"last_signed_in_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "tutor_profiles" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"status" "tutor_profile_status" DEFAULT 'draft' NOT NULL,
	"display_name" text,
	"subjects" text[] DEFAULT '{}' NOT NULL,
	"rate_per_minute" bigint,
	"rate_entry_unit" text DEFAULT 'minute' NOT NULL,
	"bio" text,
	"languages" text[] DEFAULT '{English}' NOT NULL,
	"time_zone" text DEFAULT 'Africa/Nairobi' NOT NULL,
	"avatar_seed" smallint DEFAULT 0 NOT NULL,
	"slug" text,
	"previous_slug" text,
	"slug_changed_at" timestamp with time zone,
	"bookings_open" boolean DEFAULT true NOT NULL,
	"availability" jsonb,
	"late_cancel_policy" "late_cancel_policy" DEFAULT 'deposit_to_tutor' NOT NULL,
	"is_demo" boolean DEFAULT false NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"published_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tutor_profiles_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "balance_snapshots" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "balance_snapshots_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"account_id" text NOT NULL,
	"spendable" numeric(39, 0) NOT NULL,
	"held" numeric(39, 0) NOT NULL,
	"inbound_remaining" numeric(39, 0),
	"ready_channels" smallint NOT NULL,
	"source" text NOT NULL,
	"cause_ref" text,
	"taken_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "channels" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "channels_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"account_id" text NOT NULL,
	"purpose" text NOT NULL,
	"counterparty_pubkey" text NOT NULL,
	"temporary_channel_id" text,
	"channel_id" text,
	"funder" text NOT NULL,
	"funding_amount" numeric(39, 0) NOT NULL,
	"is_public" boolean NOT NULL,
	"fee_ppm" integer,
	"state" text DEFAULT 'requested' NOT NULL,
	"local_balance" numeric(39, 0),
	"remote_balance" numeric(39, 0),
	"offered_tlc_balance" numeric(39, 0),
	"received_tlc_balance" numeric(39, 0),
	"wallet_event_id" text,
	"failure_detail" text,
	"opened_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ready_at" timestamp with time zone,
	"last_synced_at" timestamp with time zone,
	CONSTRAINT "channels_temporary_channel_id_unique" UNIQUE("temporary_channel_id"),
	CONSTRAINT "channels_channel_id_unique" UNIQUE("channel_id")
);
--> statement-breakpoint
CREATE TABLE "payment_accounts" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text,
	"role" "payment_account_role",
	"provider" text NOT NULL,
	"node_ref" text NOT NULL,
	"rpc_url" text NOT NULL,
	"pubkey" text NOT NULL,
	"p2p_address" text,
	"fnn_version" text,
	"status" "payment_account_status" NOT NULL,
	"status_reason" text,
	"readiness" "tutor_readiness" DEFAULT 'not_started' NOT NULL,
	"readiness_since" timestamp with time zone DEFAULT now() NOT NULL,
	"activation_step" text,
	"activation_attempt" smallint DEFAULT 0 NOT NULL,
	"activation_requested_at" timestamp with time zone,
	"activated_at" timestamp with time zone,
	"is_demo" boolean DEFAULT false NOT NULL,
	"assigned_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payment_accounts_node_ref_unique" UNIQUE("node_ref"),
	CONSTRAINT "payment_accounts_pubkey_unique" UNIQUE("pubkey")
);
--> statement-breakpoint
CREATE TABLE "wallet_events" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"account_id" text NOT NULL,
	"kind" text NOT NULL,
	"amount" bigint NOT NULL,
	"currency" text DEFAULT 'CKB' NOT NULL,
	"status" text NOT NULL,
	"stage" text NOT NULL,
	"mock" boolean DEFAULT true NOT NULL,
	"rate_snapshot" jsonb,
	"phone_masked" text,
	"payment_hash" text,
	"failure_code" text,
	"idempotency_key" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "presence_events" (
	"id" text PRIMARY KEY NOT NULL,
	"session_id" text NOT NULL,
	"user_id" text NOT NULL,
	"role" text NOT NULL,
	"kind" text NOT NULL,
	"at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rooms" (
	"id" text PRIMARY KEY NOT NULL,
	"tutor_id" text NOT NULL,
	"call_mode" text DEFAULT 'own_call' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rooms_tutor_id_unique" UNIQUE("tutor_id")
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"room_id" text NOT NULL,
	"tutor_id" text NOT NULL,
	"student_id" text NOT NULL,
	"booking_id" text,
	"tutor_payee_pubkey" text NOT NULL,
	"rate_per_minute" bigint NOT NULL,
	"tick_seconds" integer NOT NULL,
	"demo" boolean DEFAULT false NOT NULL,
	"tick_amount" bigint NOT NULL,
	"demo_speed" boolean NOT NULL,
	"cap_amount" bigint,
	"cap_warned_for" bigint,
	"expected_fee" bigint DEFAULT 0 NOT NULL,
	"state" "session_state" DEFAULT 'created' NOT NULL,
	"pause_reason" "pause_reason",
	"pause_detail" text,
	"preflight_failure" text,
	"end_reason" "end_reason",
	"ended_by" text,
	"segment_started_at" timestamp with time zone,
	"running_minutes" integer DEFAULT 0 NOT NULL,
	"next_seq" integer DEFAULT 1 NOT NULL,
	"deposit_minutes" integer DEFAULT 0 NOT NULL,
	"deposit_state" "session_deposit_state" DEFAULT 'none' NOT NULL,
	"minutes_paid" integer DEFAULT 0 NOT NULL,
	"total_spent" bigint DEFAULT 0 NOT NULL,
	"total_paid" bigint DEFAULT 0 NOT NULL,
	"total_fees" bigint DEFAULT 0 NOT NULL,
	"pause_count" integer DEFAULT 0 NOT NULL,
	"risk_flags" text[] DEFAULT '{}' NOT NULL,
	"started_at" timestamp with time zone,
	"paused_at" timestamp with time zone,
	"student_absent_since" timestamp with time zone,
	"ended_at" timestamp with time zone,
	"finalized_at" timestamp with time zone,
	"version" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sessions_not_self" CHECK (student_id <> tutor_id),
	CONSTRAINT "sessions_spent_sum" CHECK (total_spent = total_paid + total_fees),
	CONSTRAINT "sessions_cap" CHECK (cap_amount is null or total_spent <= cap_amount)
);
--> statement-breakpoint
CREATE TABLE "ticks" (
	"id" text PRIMARY KEY NOT NULL,
	"session_id" text NOT NULL,
	"seq" integer NOT NULL,
	"kind" text DEFAULT 'minute' NOT NULL,
	"minutes" integer DEFAULT 1 NOT NULL,
	"amount" bigint NOT NULL,
	"fee" bigint,
	"invoice_address" text,
	"payment_hash" text,
	"superseded_payment_hashes" text[] DEFAULT '{}' NOT NULL,
	"status" "tick_status" DEFAULT 'created' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"error_code" text,
	"error" text,
	"due_at" timestamp with time zone NOT NULL,
	"payment_started_at" timestamp with time zone,
	"paid_at" timestamp with time zone,
	"latency_ms" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bookings" (
	"id" text PRIMARY KEY NOT NULL,
	"tutor_id" text NOT NULL,
	"student_id" text NOT NULL,
	"start_at" timestamp with time zone NOT NULL,
	"end_at" timestamp with time zone NOT NULL,
	"duration_minutes" integer NOT NULL,
	"rate_per_minute" bigint NOT NULL,
	"late_cancel_policy" "late_cancel_policy" NOT NULL,
	"late_cancel_at" timestamp with time zone NOT NULL,
	"grace_minutes" integer NOT NULL,
	"resolution_at" timestamp with time zone NOT NULL,
	"status" "booking_status" DEFAULT 'requested' NOT NULL,
	"outcome" "deposit_outcome",
	"cancelled_by" text,
	"cancelled_at" timestamp with time zone,
	"session_id" text,
	"needs_review" boolean DEFAULT false NOT NULL,
	"is_demo" boolean NOT NULL,
	"tutor_time_zone" text NOT NULL,
	"student_time_zone" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"confirmed_at" timestamp with time zone,
	"resolved_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bookings_session_id_unique" UNIQUE("session_id")
);
--> statement-breakpoint
CREATE TABLE "deposits" (
	"id" text PRIMARY KEY NOT NULL,
	"booking_id" text NOT NULL,
	"amount" bigint NOT NULL,
	"currency" text DEFAULT 'CKB' NOT NULL,
	"payment_hash" text NOT NULL,
	"preimage_enc" "bytea" NOT NULL,
	"invoice_address" text NOT NULL,
	"payee_pubkey" text NOT NULL,
	"status" "deposit_status" DEFAULT 'pending' NOT NULL,
	"outcome" "deposit_outcome",
	"expected_fee" bigint DEFAULT 0 NOT NULL,
	"fee" bigint,
	"payment_sent_at" timestamp with time zone,
	"held_at" timestamp with time zone,
	"hold_expires_at" timestamp with time zone,
	"safety_release_at" timestamp with time zone,
	"confirm_deadline_at" timestamp with time zone,
	"decided_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"attempts" integer DEFAULT 0 NOT NULL,
	"last_error" text,
	"node_invoice_status" text,
	"node_payment_status" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "deposits_booking_id_unique" UNIQUE("booking_id"),
	CONSTRAINT "deposits_payment_hash_unique" UNIQUE("payment_hash")
);
--> statement-breakpoint
CREATE TABLE "reconciliation_issues" (
	"id" text PRIMARY KEY NOT NULL,
	"run_id" text NOT NULL,
	"session_id" text,
	"booking_id" text,
	"line_ref" text NOT NULL,
	"kind" text NOT NULL,
	"detail" jsonb NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "reconciliation_runs" (
	"id" text PRIMARY KEY NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"finished_at" timestamp with time zone,
	"checked" integer DEFAULT 0 NOT NULL,
	"matched" integer DEFAULT 0 NOT NULL,
	"issues" integer DEFAULT 0 NOT NULL,
	"status" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "alerts" (
	"id" text PRIMARY KEY NOT NULL,
	"rule" text NOT NULL,
	"severity" text NOT NULL,
	"subject_id" text,
	"message" text NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"opened_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "audit_log" (
	"id" text PRIMARY KEY NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	"actor_type" text NOT NULL,
	"actor_id" text,
	"action" text NOT NULL,
	"subject_id" text,
	"detail" jsonb,
	"request_id" text
);
--> statement-breakpoint
CREATE TABLE "email_messages" (
	"id" text PRIMARY KEY NOT NULL,
	"to_email" text NOT NULL,
	"template" text NOT NULL,
	"status" text NOT NULL,
	"provider_id" text,
	"error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"kind" text NOT NULL,
	"params" jsonb NOT NULL,
	"link" text,
	"source_event_id" text,
	"read_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "event_deliveries" ADD CONSTRAINT "event_deliveries_event_id_domain_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."domain_events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth_sessions" ADD CONSTRAINT "auth_sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sign_in_codes" ADD CONSTRAINT "sign_in_codes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tutor_profiles" ADD CONSTRAINT "tutor_profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "balance_snapshots" ADD CONSTRAINT "balance_snapshots_account_id_payment_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."payment_accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "channels" ADD CONSTRAINT "channels_account_id_payment_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."payment_accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_accounts" ADD CONSTRAINT "payment_accounts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallet_events" ADD CONSTRAINT "wallet_events_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallet_events" ADD CONSTRAINT "wallet_events_account_id_payment_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."payment_accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "presence_events" ADD CONSTRAINT "presence_events_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "presence_events" ADD CONSTRAINT "presence_events_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rooms" ADD CONSTRAINT "rooms_tutor_id_users_id_fk" FOREIGN KEY ("tutor_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."rooms"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_tutor_id_users_id_fk" FOREIGN KEY ("tutor_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_student_id_users_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ticks" ADD CONSTRAINT "ticks_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_tutor_id_users_id_fk" FOREIGN KEY ("tutor_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_student_id_users_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deposits" ADD CONSTRAINT "deposits_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reconciliation_issues" ADD CONSTRAINT "reconciliation_issues_run_id_reconciliation_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."reconciliation_runs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "domain_events_subject" ON "domain_events" USING btree ("subject_id");--> statement-breakpoint
CREATE INDEX "domain_events_created" ON "domain_events" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "event_deliveries_due" ON "event_deliveries" USING btree ("status","next_attempt_at");--> statement-breakpoint
CREATE UNIQUE INDEX "auth_sessions_token" ON "auth_sessions" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "auth_sessions_user" ON "auth_sessions" USING btree ("user_id") WHERE revoked_at is null;--> statement-breakpoint
CREATE INDEX "sign_in_codes_open" ON "sign_in_codes" USING btree ("email","purpose") WHERE consumed_at is null;--> statement-breakpoint
CREATE INDEX "users_role_status" ON "users" USING btree ("role","status");--> statement-breakpoint
CREATE UNIQUE INDEX "tutor_profiles_slug" ON "tutor_profiles" USING btree (lower("slug"));--> statement-breakpoint
CREATE UNIQUE INDEX "tutor_profiles_prev_slug" ON "tutor_profiles" USING btree (lower("previous_slug"));--> statement-breakpoint
CREATE INDEX "balance_snapshots_account" ON "balance_snapshots" USING btree ("account_id","taken_at");--> statement-breakpoint
CREATE INDEX "channels_account_state" ON "channels" USING btree ("account_id","state");--> statement-breakpoint
CREATE UNIQUE INDEX "payment_accounts_user" ON "payment_accounts" USING btree ("user_id") WHERE user_id is not null;--> statement-breakpoint
CREATE INDEX "payment_accounts_pooled" ON "payment_accounts" USING btree ("status") WHERE status = 'pooled';--> statement-breakpoint
CREATE INDEX "wallet_events_user" ON "wallet_events" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "wallet_events_idem" ON "wallet_events" USING btree ("user_id","idempotency_key") WHERE idempotency_key is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "wallet_events_one_topup" ON "wallet_events" USING btree ("user_id") WHERE kind = 'topup' and status = 'pending';--> statement-breakpoint
CREATE INDEX "presence_events_session" ON "presence_events" USING btree ("session_id","at");--> statement-breakpoint
CREATE UNIQUE INDEX "sessions_pair_open" ON "sessions" USING btree ("tutor_id","student_id") WHERE state <> 'ended';--> statement-breakpoint
CREATE UNIQUE INDEX "sessions_tutor_live" ON "sessions" USING btree ("tutor_id") WHERE state in ('preflight','running','paused');--> statement-breakpoint
CREATE UNIQUE INDEX "sessions_student_live" ON "sessions" USING btree ("student_id") WHERE state in ('preflight','running','paused');--> statement-breakpoint
CREATE UNIQUE INDEX "sessions_booking" ON "sessions" USING btree ("booking_id") WHERE booking_id is not null;--> statement-breakpoint
CREATE INDEX "sessions_state" ON "sessions" USING btree ("state");--> statement-breakpoint
CREATE UNIQUE INDEX "ticks_session_seq" ON "ticks" USING btree ("session_id","seq");--> statement-breakpoint
CREATE UNIQUE INDEX "ticks_payment_hash" ON "ticks" USING btree ("payment_hash") WHERE payment_hash is not null;--> statement-breakpoint
CREATE INDEX "ticks_status" ON "ticks" USING btree ("status");--> statement-breakpoint
CREATE INDEX "ticks_session_paid" ON "ticks" USING btree ("session_id","paid_at");--> statement-breakpoint
CREATE UNIQUE INDEX "bookings_one_open_per_slot" ON "bookings" USING btree ("student_id","tutor_id","start_at") WHERE status in ('requested','confirmed');--> statement-breakpoint
CREATE INDEX "bookings_due" ON "bookings" USING btree ("status","resolution_at");--> statement-breakpoint
CREATE INDEX "bookings_tutor_start" ON "bookings" USING btree ("tutor_id","start_at");--> statement-breakpoint
CREATE INDEX "bookings_student_start" ON "bookings" USING btree ("student_id","start_at");--> statement-breakpoint
CREATE INDEX "deposits_open" ON "deposits" USING btree ("status") WHERE status in ('pending','held','settling','releasing');--> statement-breakpoint
CREATE INDEX "reconciliation_issues_open" ON "reconciliation_issues" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "alerts_open" ON "alerts" USING btree ("status","opened_at");--> statement-breakpoint
CREATE INDEX "audit_log_at" ON "audit_log" USING btree ("at");--> statement-breakpoint
CREATE INDEX "audit_log_subject" ON "audit_log" USING btree ("subject_id");--> statement-breakpoint
CREATE INDEX "notifications_user" ON "notifications" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "notifications_dedupe" ON "notifications" USING btree ("user_id","kind","source_event_id");