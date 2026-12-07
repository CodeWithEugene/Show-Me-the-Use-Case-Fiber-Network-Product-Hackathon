# Instructions for AI agents

Dakika pays tutors per minute over the Fiber Network. `client/` is the Next.js web app, `server/` is the API, session engine and Fiber gateway.

* **Deploying, restarting or checking anything live:** read [docs/deployment.md](docs/deployment.md) first and follow its rules. In short, push to `main` deploys the web app, the backend runs on the AWS server under systemd, and Fiber RPC, `.fiber/` and `server/.env` are never exposed or committed.
* **What was built and why:** [docs/7. build-steps/10-build-log.md](docs/7.%20build-steps/10-build-log.md) and the decision log in [docs/7. build-steps/04-spikes-and-decisions.md](docs/7.%20build-steps/04-spikes-and-decisions.md).
* **Before saying a change works:** run the checks in "Verify after any change" in docs/deployment.md.
* **Next.js:** read `client/AGENTS.md` before editing the web app.
