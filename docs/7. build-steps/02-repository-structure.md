# Repository structure

One repository, one small pnpm workspace. Keep it flat and boring.

```
.
├── README.md                  evidence first project README
├── LICENSE.md                 MIT
├── .env.example               placeholders only
├── package.json               workspace scripts
├── pnpm-workspace.yaml
├── apps/
│   ├── web/                   Next.js app (tutor and student screens, operator page)
│   │   ├── app/               routes: /, /signin, /tutor, /r/[slug], /b/[slug], /s/[id], /receipts/[id], /demo-status
│   │   ├── components/        counter, receipt ticker, banners, cards
│   │   └── lib/               API client, money formatting
│   └── api/                   Node + TypeScript service
│       ├── src/
│       │   ├── auth/          email codes, sessions
│       │   ├── tutors/        profiles, slugs
│       │   ├── bookings/      bookings, deposit creation, resolution job
│       │   ├── sessions/      state machine, tick scheduler, presence hub (WebSocket)
│       │   ├── receipts/      receipts, reconciliation job
│       │   ├── wallet/        mock top up, mock withdrawal, treasury transfers
│       │   ├── fiber/         gateway (the only Fiber RPC caller), guards, node provider
│       │   ├── ops/           health and operator endpoints, metrics
│       │   └── db/            schema and migrations
│       └── test/              unit and integration tests
├── infra/
│   ├── docker-compose.yml     api, db, hub, caddy
│   ├── Caddyfile
│   └── fiber/                 config notes, hub setup scripts
├── scripts/
│   ├── hub-connect-public.sh  connect and open channels to bottle and bracer
│   ├── provision-demo.sh      create demo tutor and student with funded channels
│   └── smoke.sh               end to end smoke test against the hosted stack
├── docs/                      this documentation
└── specs/                     Spec Kit artifacts, if used
```

## Conventions

* TypeScript strict mode everywhere.
* Money is `bigint` in shannons in all code. Conversion to hex for Fiber happens only in `apps/api/src/fiber`. Conversion to display currency happens only in `apps/web/lib/money.ts` and receipts.
* The `fiber` module exports the gateway interface in `docs/5. solution/05-data-model-and-api.md` and nothing else. Lint or review rejects Fiber RPC calls anywhere else.
* Names follow `docs/5. solution/00-glossary.md` (tutor, student, session, tick, deposit, cap, receipt).
* Errors shown to users come from one copy table that matches `docs/6. features/03-screens-and-copy.md`.
* Tests live next to the code they test or in `apps/api/test`.

## Scripts in `package.json`

| Script | Does |
|---|---|
| `pnpm dev` | Runs web and API locally against a fiber-forge network |
| `pnpm test` | Unit tests |
| `pnpm test:fiber` | Integration tests against a local fiber-forge network |
| `pnpm smoke` | Smoke test against the hosted stack |
| `pnpm db:migrate` | Apply migrations |
