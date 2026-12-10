# go-game-domain

The shared language, decisions and (from slice 2) published contracts for the Go game. Every other repo depends on this one; it contains no service code.

## Setup

Once per clone: `claude plugin install core@go-game-org-ai --scope project`

## Where things are

- Before naming a domain concept, read `GLOSSARY-MAP.md` and the owning context's glossary. Use the defined term and none listed under _Avoid_.
- Before proposing a design, read `docs/adr/`. Those decisions are settled; say so explicitly if you think one should be reopened.
- For what to build next, read `docs/walking-skeleton-plan.md`.

## Boundaries

- Glossaries hold definitions only. Decisions go in ADRs, and plans in `docs/`.
- Gameplay never calls Players during play (ADR 0005). Keep the contracts consistent with that.
