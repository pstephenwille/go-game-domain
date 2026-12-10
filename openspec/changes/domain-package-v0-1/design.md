# Design

## Context

See proposal.md for motivation. The repo holds Markdown only today: no package, CI or contracts. Settled constraints: OpenAPI for requests and AsyncAPI for events (ADR 0002 and Q20), one npm package on GitHub Packages, the org owns the layout and its checks (`go-game-org-ai` ADR 0001), and Gameplay never calls Players during play (ADR 0005). Formal models (LinkML) come later, so the layout treats them as optional.

## Goals / Non-Goals

**Goals:**

- One schema definition per concept, shared by the contracts and the fixture checks.
- Checks written once in `go-game-org-ai`, usable by any future domain repo.

**Non-Goals:**

- Generated clients, server stubs or types. Each consumer generates what it needs.
- Choosing the Players-to-Gameplay transport, or how the WebSocket token is checked. Those belong to slices 5 and 6; the contracts stay transport-neutral where they can.
- Passing, resigning, captures, scoring, Replay.

## Decisions

### Spec-first contracts (Q20, to become ADR 0006)

Write OpenAPI 3.1 and AsyncAPI 3.0 YAML by hand. Q20 gave two criteria:

| Criterion | Spec-first | Zod-first |
|---|---|---|
| AsyncAPI over WebSockets | Native | OpenAPI generators are established; AsyncAPI needs our own glue |
| Aligning with LinkML terms | Both use JSON Schema, so schemas can be generated or compared | Terms must be mirrored in TypeScript |

Spec-first also keeps the source neutral for the Rust engine, which reads the same fixture schema. Services may still generate Zod from the contracts for validation inside Hono. Alternative rejected: Zod as the source with generated YAML, which makes TypeScript code the contract.

### Layout, version 1

```
domain.json
GLOSSARY-MAP.md
contexts/<context>/GLOSSARY.md
contexts/<context>/model.yaml            optional
contracts/<context>/openapi.yaml         optional
contracts/<context>/asyncapi.yaml        optional
contracts/<context>/schemas/*.schema.json
fixtures/<schema-name>/*.json            validated against that schema
docs/adr/NNNN-title.md
```

Contracts sit under their context, refining the flat `contracts/` sketched earlier, because each has exactly one owning service. Schemas are shared JSON Schema files, so one definition of a Game Record serves the API and the fixtures.

### Shared checks as composite actions in `go-game-org-ai`

Each check is a composite action, pinned by tag: `validate-domain` and `check-breaking-changes`. This replaces the "reusable workflows" wording in the plan. A reusable workflow would need a second checkout of `go-game-org-ai` to reach its scripts, while a composite action arrives with its files. Consumers see the same thing: one `uses:` line pinned by version.

- **Validate:** a Node script checks paths and `domain.json`; Redocly CLI lints OpenAPI; the AsyncAPI parser checks AsyncAPI; Ajv checks fixtures.
- **Breaking changes:** `oasdiff` for both, comparing with the latest published package. `@asyncapi/diff` was tried and rejected: it leaves every payload change unclassified and calls a bare version change breaking. Events are converted to OpenAPI instead, where an event a service sends follows the rules for a response. Removing an optional response field counts as breaking, which `oasdiff` does not assume by default.

### Contract shape

| Contract | Operation | Success | Rejections |
|---|---|---|---|
| Players | `POST /invites` | 201 | 401 |
| Players | `GET /invites/{inviteId}` | 200 | 401, 403, 404 |
| Players | `POST /invites/{inviteId}/acceptance` | 200 | 401, 404, 409 |
| Players event | `GameStarted` | | |
| Gameplay | `GET /games/{gameId}` | 200 | 401, 403, 404 |
| Gameplay | `POST /games/{gameId}/placements` | 201 | 400, 401, 403, 404, 409, 422 |
| Gameplay event | `StonePlaced` | | |

- Players creates the game id, so the accepting Player gets it at once. Gameplay creates the game when the event arrives, so a brief 404 is expected.
- The inviter polls `GET /invites/{inviteId}`. A push to the inviter would need a WebSocket in Players, which nothing else there needs.
- The move number makes a repeated Placement harmless: the second attempt gets a 409.
- Errors use `application/problem+json` with a stable `code`.

### Publishing

A workflow on `main` publishes with the repo's own `GITHUB_TOKEN`, so publishing needs no personal token. That removes one item from the slice 0 checklist. The package name is `@pstephenwille/go-game-domain`.

## Risks / Trade-offs

- [The first publish may be private by default] → A task checks it from another repo. If it is private, the owner changes the visibility once in GitHub's settings.
- [GitHub Packages requires a token even for public npm packages] → CI in other repos uses its own `GITHUB_TOKEN`; local installs need a `read:packages` token, documented in the README.
- [Polling for acceptance is crude] → Acceptable for the skeleton; a later slice can push.

## Migration Plan

1. Merge and tag the actions in `go-game-org-ai` first, because the domain CI refers to the tag.
2. Merge `go-game-domain`, which publishes 0.1.0.

Published versions are never replaced. To roll back, publish a higher version.
