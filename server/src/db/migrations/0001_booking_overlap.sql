CREATE EXTENSION IF NOT EXISTS btree_gist;
--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_no_overlap" EXCLUDE USING gist ("tutor_id" WITH =, tstzrange("start_at", "end_at", '[)') WITH &&) WHERE ("status" IN ('requested', 'confirmed'));
--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_cancelled_by" CHECK ("status" <> 'cancelled' OR "cancelled_by" IS NOT NULL);
--> statement-breakpoint
-- Rate, payee and tick fields never change after insert (007 data model invariant).
CREATE FUNCTION sessions_frozen_fields() RETURNS trigger AS $$
BEGIN
  IF NEW.rate_per_minute <> OLD.rate_per_minute OR NEW.tutor_payee_pubkey <> OLD.tutor_payee_pubkey
     OR NEW.tick_seconds <> OLD.tick_seconds OR NEW.tick_amount <> OLD.tick_amount THEN
    RAISE EXCEPTION 'frozen session field changed';
  END IF;
  RETURN NEW;
END $$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER sessions_frozen BEFORE UPDATE ON "sessions" FOR EACH ROW EXECUTE FUNCTION sessions_frozen_fields();
