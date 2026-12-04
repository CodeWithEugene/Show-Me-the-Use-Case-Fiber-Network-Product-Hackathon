# Contract: Identifiers

## Format

```
<prefix>_<22 characters from 0-9 A-Z a-z>
```

* The random part has 22 characters, each chosen uniformly with `crypto.randomInt(62)` (about 131 bits).
* Case sensitive. Never lower cased, trimmed or normalised by the server.
* Regex per prefix `^<prefix>_[0-9A-Za-z]{22}$`.
* The secret part of an API key (`dk_test_...`, `dk_live_...`) is not an identifier and is defined by 011.

## Interface (`server/src/shared/ids.ts`, exported to the client)

```ts
export const ID_PREFIXES = { /* table below */ } as const
export type IdPrefix = keyof typeof ID_PREFIXES
export type Id<P extends IdPrefix> = `${P}_${string}` & { readonly __id: P }

export function newId<P extends IdPrefix>(prefix: P): Id<P>
export function isId<P extends IdPrefix>(prefix: P, value: unknown): value is Id<P>
export function parseId<P extends IdPrefix>(prefix: P, value: unknown, param?: string): Id<P>
// throws AppError('invalid_request', 'id_invalid', undefined, { param })
export function idSchema<P extends IdPrefix>(prefix: P): z.ZodType<Id<P>>
```

## Prefix registry

The registry is exactly the master map table, including the prefixes added by DR-004.

| Prefix | Entity | Owner |
|---|---|---|
| `usr` | User | 004 |
| `tut` | Tutor profile | 005 |
| `pac` | Payment account | 006 |
| `wev` | Wallet event | 006 |
| `room` | Room | 007 |
| `ses` | Session | 007 |
| `tick` | Tick | 007 |
| `pev` | Presence event | 007 |
| `bkg` | Booking | 008 |
| `dep` | Deposit | 008 |
| `stm` | Statement | 009 |
| `rrn` | Reconciliation run | 009 |
| `rci` | Reconciliation issue | 009 |
| `rsl` | Receipt share link (Later) | 009 |
| `ntf` | Notification | 010 |
| `eml` | Email message | 010 |
| `key` | API key record | 011 |
| `whe` | Webhook endpoint | 011 |
| `whd` | Webhook delivery | 011 |
| `sln` | Session link | 011 |
| `evt` | Domain event, exposed by 011 as the webhook event | 001 (stored), 011 (exposed) |
| `req` | Request id | 001 |
| `aud` | Audit log entry | 012 |
| `opa` | Operator action | 012 |
| `alt` | Alert | 012 |
| `hck` | Health check | 012 |
| `drs` | Demo reset | 013 |
| `rpt` | Abuse report | 014 |

A feature that needs a new prefix adds it to the master map table and to `decisions.md` first, then to `ID_PREFIXES` in the same pull request as its schema. A unit test asserts every prefix is unique, 2 to 4 lower case letters, and present in the master map table, and that the master map table has no prefix missing from `ID_PREFIXES`.

## Usage rules

* Route parameters and body fields that hold ids are validated with `idSchema(prefix)` in the route schema, so a wrong prefix fails as `id_invalid` before any query.
* An id that is well formed but not visible to the caller returns `not_found`, never `permission`, so ids cannot be probed.
* Ids never encode time, sequence or owner.
