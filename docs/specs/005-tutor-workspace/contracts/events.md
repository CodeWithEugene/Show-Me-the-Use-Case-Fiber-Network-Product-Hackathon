# Events emitted: Tutor workspace

This feature emits no domain events in the master table of `docs/specs/README.md`. The "tutor is ready" moment is `tutor.ready`, owned by 006. It does write audit entries (012) and analytics events (015).

## Audit entries (through 012 `AuditService.record`)

| Action | Actor | Target | Data recorded |
|---|---|---|---|
| `tutor.profile_published` | tutor | `tut_` id | slug |
| `tutor.rate_changed` | tutor | `tut_` id | old and new `rate_per_minute` in shannons, profile version |
| `tutor.slug_changed` | tutor | `tut_` id | old and new slug |
| `tutor.policy_changed` | tutor | `tut_` id | old and new `late_cancel_policy` |
| `tutor.availability_changed` | tutor | `tut_` id | `bookings_open`, availability before and after |
| `tutor.profile_deleted` | system (004 deletion) | `tut_` id | none |

No names, bios or emails are written to the audit log.

## Analytics events (through 015)

Property values never include names, emails, slugs or free text.

| Event | When | Properties |
|---|---|---|
| `tutor_setup_step_completed` | A wizard step saves | `step` (1 to 4), `seconds_on_step` |
| `tutor_setup_published` | Publish succeeds | `seconds_since_signup`, `rate_band` (`low`, `mid`, `high` thirds of the allowed range), `display_currency` |
| `tutor_share_clicked` | Any share action | `link` (`room` or `booking`), `channel` (`copy`, `whatsapp`, `native`, `qr_download`, `email_signature`) |
| `tutor_ready_seen` | The client first renders `ready` for a tutor | `seconds_since_publish` |
| `tutor_slug_changed` | Slug change succeeds | none |

`seconds_since_signup` on `tutor_setup_published` feeds the onboarding time metric in `docs/5. solution/07-business-model-and-metrics.md` and SC-001.
