# Ops API, research registry and product metrics contract

Base `https://api.dakika.codewitheugene.top/ops`. Every endpoint requires an operator session (the `__Secure-dakika_session` cookie, DR-006) through 004's `requireOperator`, the `Origin` allow list check for writes, returns `X-Request-Id` (DR-002), and writes an audit entry through 012 for every change. Routes are implemented in `server/src/growth/routes.ts` and registered on 012's ops surface (requested in the final report).

## GET /ops/research/participants

Query `stage`, `role`. Participants are addressed by their pseudonym `code` and their internal `rsp_` id is never returned, so the list is not paginated. It returns every matching participant (pilot scale, at most a few hundred) in 001's list shape with `has_more` always false.

Response `200`.

```json
{
  "object": "list",
  "data": [
    {
      "code": "P07",
      "role": "tutor",
      "channel": "whatsapp_group",
      "stage": "pilot_scheduled",
      "consents": { "interview": true, "notes": true, "anonymous_quotes": true, "named_quotes": false, "screenshots": true, "clip": false, "follow_up": true },
      "consent_recorded_at": "2026-12-05T10:00:00Z",
      "consent_method": "verbal_noted",
      "consent_script_version": "v1",
      "contact": "amina@example.com",
      "notes_location": "Team drive / Interviews / P07",
      "linked": true,
      "pilot_window": { "start": "2026-12-12T21:00:00Z", "end": "2026-12-15T20:59:59Z" },
      "debrief": { "payment_feel": null, "confused": null, "confused_screen": null, "would_use_again": null, "topup_preference": null },
      "approved_uses": [ { "kind": "quote", "label": "Q3 in results", "named": false } ],
      "version": 4
    }
  ],
  "has_more": false
}
```

The linked account id is not returned, only `linked`.

## POST /ops/research/participants

Create. Request has `role`, `channel`, `stage`, `consents`, `consent_recorded_at`, `consent_method`, `consent_script_version`, optional `contact`, `notes_location`. The server assigns the next `code`. Response `201` with the participant.

| Status | type | code | When |
|---|---|---|---|
| 400 | invalid_request | consent_record_incomplete | A consent is true but date, method or script version missing |
| 400 | invalid_request | contact_invalid | Phone number pattern or over 120 characters |
| 400 | invalid_request | notes_location_invalid | Looks like content rather than a location (contains `@` or long digit runs, over 120 characters) |

## PATCH /ops/research/participants/{code}

Partial update including `stage`, consents, `contact`, `notes_location`, `pilot_window`, `debrief`, `approved_uses`. Requires `version` equal to the stored version.

| Status | type | code | When |
|---|---|---|---|
| 409 | conflict | version_conflict | Someone saved first. Body has the current record |
| 400 | invalid_request | use_not_consented | An approved use without the matching consent. Body lists the consents held |
| 400 | invalid_request | stage_invalid | Moving backwards or out of `withdrawn` |
| 404 | not_found | participant_not_found | Unknown code |

## POST /ops/research/participants/{code}/link

Link to an account. Request `{ "email": "amina@example.com" }`. The server looks up the user through 004 and stores only the id. Response `200` with `linked: true`.

| Status | type | code | When |
|---|---|---|---|
| 404 | not_found | account_not_found | No account with that email |
| 409 | conflict | account_already_linked | Linked to another participant |

`DELETE /ops/research/participants/{code}/link` unlinks.

## POST /ops/research/participants/{code}/withdraw

Response `200` `{ "code": "P07", "stage": "withdrawn", "remove_from_drafts": [ { "kind": "quote", "label": "Q3 in results", "named": false } ] }`.

## GET /ops/research/participants/{code}/export

Returns one participant's record as JSON for a subject access request, without other participants' data.

## GET /ops/research/survey-links

Response `200` `{ "data": [ { "name": "Tutor survey", "url": "https://forms.example/...?src=fb-group-1", "source": "fb-group-1" } ] }`. Built from configured survey addresses and the `src` values in the recruitment channel list. No participant data is ever added to a link.

## GET /ops/metrics/product

Query `from`, `to` (ISO dates, default the current Nairobi week), `cohort` (`all` or `pilot`). Response `200` is the `ProductMetrics` shape in [metrics-definitions.md](metrics-definitions.md).
