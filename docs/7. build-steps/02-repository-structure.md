# Repository structure

One repository with two top level code folders. `client/` holds everything that runs in the browser, and `server/` holds everything server side, including Fiber node infrastructure and scripts. Each has its own `package.json`. Keep it flat and boring.

```
.
├── README.md                  evidence first project README
├── LICENSE.md                 MIT
├── client/                    everything that runs in the browser (see client/README.md)
│   ├── app/                   routes: /, /signin, /tutor, /r/[slug], /b/[slug], /wallet, /sessions, /demo-status, /ops
│   ├── components/            counter, receipt ticker, banners, cards, cap dialog
│   ├── lib/                   api client, socket, money formatting, copy
│   ├── tests/
│   └── package.json
├── server/                    everything server side (see server/README.md)
│   ├── src/
│   │   ├── auth/              email codes, sessions
│   │   ├── tutors/            profiles, slugs
│   │   ├── bookings/          bookings, deposits, no-show resolution job
│   │   ├── sessions/          state machine, tick scheduler, presence hub (WebSocket)
│   │   ├── receipts/          receipts, reconciliation job
│   │   ├── wallet/            mock top up, mock withdrawal, treasury transfers
│   │   ├── fiber/             gateway (the only Fiber RPC caller), guards, node provider
│   │   ├── ops/               health and operator endpoints, metrics
│   │   ├── db/                schema and migrations
│   │   └── config.ts          every constant, read from the environment
│   ├── test/                  unit and integration tests
│   ├── infra/                 docker-compose.yml (api, postgres, hub, umami, cloudflared), Fiber config notes
│   ├── scripts/               hub-connect-public.sh, provision-demo.sh, refill-demo-tutors.sh, smoke.sh
│   ├── .env.example           placeholders only
│   └── package.json
├── docs/                      this documentation
└── specs/                     Spec Kit artifacts, if used
```

## Conventions

* TypeScript strict mode everywhere.
* Money is `bigint` in shannons in all code. Conversion to hex for Fiber happens only in `server/src/fiber`. Conversion to display currency happens only in `client/lib/money.ts` and receipts.
* The `fiber` module exports the gateway interface in `docs/5. solution/05-data-model-and-api.md` and nothing else. Lint or review rejects Fiber RPC calls anywhere else.
* Names follow `docs/5. solution/00-glossary.md` (tutor, student, session, tick, deposit, cap, receipt).
* Errors shown to users come from one copy table that matches `docs/6. features/03-screens-and-copy.md`.
* Tests live next to the code they test or in `server/test`.

## Scripts

Each folder has its own scripts. Run them from inside `client/` or `server/`.

| Folder | Script | Does |
|---|---|---|
| client | `pnpm dev` | Web app on a local port, talking to the local server |
| client | `pnpm test`, `pnpm test:e2e` | Unit tests, two browser session test |
| server | `pnpm dev` | API with reload against a fiber-forge network |
| server | `pnpm test` | Unit tests |
| server | `pnpm test:fiber` | Integration tests against a local fiber-forge network |
| server | `pnpm db:migrate` | Apply migrations |
| server | `pnpm smoke` | Smoke test against the hosted stack |
