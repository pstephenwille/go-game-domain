# go-game-domain

The shared language, decisions and contracts for the Go game, published as `@pstephenwille/go-game-domain`. Every other repo depends on it; it contains no service code.

## Setup

Once per clone: `claude plugin install core@go-game-org-ai --scope project`

## Commands

- Lint: `pnpm check`
- Test: `pnpm test`. Check the formal model with an OWL reasoner: `pnpm reason`, which needs Docker running (ADR 0012).
- Validate the package: in a `go-game-org-ai` clone with `npm ci` run in `domain-checks`, `node domain-checks/src/validate-domain-cli.ts <path to this repo>`. CI runs the same check.
- Merging: GitHub refuses to merge or push to `main` until `check` has passed on that commit.

## Where things are

- Before naming a domain concept, read `GLOSSARY-MAP.md` and the owning context's glossary. Use the defined term and none listed under _Avoid_.
- Before proposing a design, read `docs/adr/`. Those decisions are settled; say so explicitly if you think one should be reopened.
- For what to build next, read this repo's open GitHub issues (`gh issue list`). Those labeled `future` are deliberately deferred.

## Boundaries

- Glossaries hold definitions only. Decisions go in ADRs, and plans in `docs/`.
- A contract change needs a new `version` in `package.json`, because a merge to `main` publishes only new versions. A breaking change raises the minor version until 1.0.0; CI enforces this.
- A glossary change needs a new `version` too, or Help (`go-game-help-bot`) never learns it; CI enforces this. Publishing starts an upgrade in every repo that installs this package, with the secret `GO_GAME_CI_ACTIONS` (go-game-org-ai ADR 0002).
- Contracts are hand-written OpenAPI and AsyncAPI (ADR 0006), laid out as `go-game-org-ai/docs/domain-package-layout.md` requires.
- Gameplay never calls Players during play (ADR 0005). Keep the contracts consistent with that.
