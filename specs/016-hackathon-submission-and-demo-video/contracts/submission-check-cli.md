# Contract: `server/scripts/submission-check.sh`

A read only check of the submission package. It never changes files and never calls Fiber.

## Usage

```bash
cd server
./scripts/submission-check.sh [--root <repo root>] [--offline]
```

| Option | Default | Meaning |
|---|---|---|
| `--root` | `..` (the repository root from `server/`) | Where to find `README.md` and `docs/8. submission/` |
| `--offline` | off | Skip link checks (used by the test and on planes) |

## Checks, in order

| Id | Check | Fails when |
|---|---|---|
| C1 | Placeholder tokens | Any of `{TO FILL`, `TODO`, `TBD`, `coming soon` (case insensitive) appears in `README.md` or `docs/8. submission/submission/*.md` |
| C2 | Screenshot size | Any file in `docs/8. submission/submission/screenshots/` with an image extension is 81,920 bytes or larger, or its copy in `client/public/submission/screenshots/` is missing or differs |
| C3 | Screenshot width | A desktop file (names 01, 04, 06 to 10) is narrower than 1,200 px. Width is read with `sips -g pixelWidth` on macOS or `file` on Linux |
| C4 | Alt text | A screenshot file has no row in `screenshots/README.md`, or its alt text is longer than 125 characters |
| C5 | Evidence block rows | `README.md` lacks the `## Evidence for judges` heading or any of the 15 row labels in `contracts/readme-evidence-block.md` |
| C6 | Reference format | A value in the `payment_refs` or `hub_channels` rows is not `0x` plus 64 lowercase hex characters |
| C7 | Links | Unless `--offline`, any `https://` link in the evidence block outside `github.com` does not return HTTP 200 within 10 seconds (`curl -sSL -o /dev/null -w '%{http_code}'`). Links into the private repository (PD-02) are listed as `SKIP` for a signed in reviewer |

## Output and exit codes

* One line per check, `PASS C1 placeholders` or `FAIL C2 screenshots/04-live-session-tutor.jpg 93,114 bytes`.
* Exit `0` when every check passes, `1` when any check fails, `2` on bad arguments or a missing root.

## Test

`server/test/submission-check.test.ts` builds two package trees in a temporary folder at test time, one that passes and one that fails, so no large fixture is committed. It runs the script with `--offline` against each and expects exit 0 for the passing tree, and exit 1 with `FAIL` lines for C1, C2, C4 and C6 for the failing tree (the oversized image is 82,000 bytes of generated data with a `.jpg` name).
