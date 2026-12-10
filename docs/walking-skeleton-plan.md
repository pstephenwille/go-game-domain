# Walking Skeleton Plan

The skeleton is one path through every repo. An Invite is accepted, the game starts, Black places one stone, and White sees it live. It runs in the shared `dev` stage. It is done when the two-player Playwright test in `go-game-fe` passes against `dev`.

Each slice from 2 onward starts as an OpenSpec change in the repo that owns the work, written just before the slice is built. The change is archived once the slice is deployed. Backend specs cover only what happens inside a service; at its boundaries they refer to a pinned contract version from `go-game-domain`. Slice 1 is small enough to build without a spec.

Each slice below ends in something deployed or published that the next slice builds on. Every repo it touches gets the following in that same slice:

- a thin CLAUDE.md (commands, bounded context and boundary rule, domain context);
- its own static analysis;
- CI.

## 0. Setup done by a person

- Create the GitHub repos: `go-game-domain`, `go-game-org-ai`, `go-game-engine` and `go-game-players`. Rename `go-game-be` to `go-game-gameplay`.
- Create an AWS role that GitHub Actions assumes through OIDC to deploy the `dev` stage.
- Create a GitHub App that can run workflows in `go-game-fe`, and store its credentials as secrets in both backend repos.
- Give CI a token that can publish to GitHub Packages.

## 1. Org plugin with rules only

`go-game-org-ai` becomes a marketplace with one plugin, `plugins/core`. That plugin has a SessionStart hook that prints the org rules file. The coding-style rules move from the personal global CLAUDE.md into that rules file.

Install `core` in `go-game-domain`.

**Proves:** the hook's rules appear in a new session, in a repo other than `go-game-org-ai`.

## 2. Domain package v0.1

In `go-game-domain`:

- Write a `domain.json` manifest.
- Write the contracts for the skeleton path only:
  - create and accept an Invite;
  - the game-start event;
  - place a stone;
  - the stone-placed event.
- Write a Game Record fixture containing one Placement.
- Choose between Zod-first and spec-first contracts here (Q20).

In `go-game-org-ai`:

- Write the first version of the domain-package layout spec.
- Write the layout validator and breaking-change diff as reusable workflows.

Publish the package to GitHub Packages.

**Proves:** CI validates the layout, blocks a breaking change, and publishes a version that another repo can install.

## 3. Domain MCP server, term lookup

Add a read-only MCP server to `core` with two lookups: term lookup and the _Avoid_-word check. It reads the domain packages installed in the current repo.

**Proves:** an agent in a consumer repo gets a glossary definition from the installed version.

## 4. Engine: one legal Placement

In `go-game-engine`, a Rust crate built with wasm-pack checks one thing: a Placement on a 9×9 board is on the board and on an empty point. It runs the Game Record fixture from slice 2 and is published to GitHub Packages.

**Proves:** the same fixture passes in Rust and through the WASM build.

## 5. Players: Invite to game start

`go-game-players` uses SST, Hono and DynamoDB. It:

- creates and accepts an Invite behind Cognito;
- assigns colors;
- emits game-start.

**Proves:** the REST JWT authorizer, and an event that Gameplay can consume.

## 6. Gameplay: one stone, pushed live

`go-game-gameplay` uses SST, Hono and DynamoDB. It:

- consumes game-start;
- accepts a Placement and checks it with the WASM engine;
- appends the Placement to the Game Record;
- pushes stone-placed over the WebSocket API, which uses a Lambda authorizer on `$connect`.

**Measures:** WASM cold start, and a small moves-per-second load test.

**Proves:** the engine in Lambda, and live updates.

## 7. Frontend: the journey, and the done test

`go-game-fe` uses Amplify auth. It shows the Invite, the Board, the Placement validated in the browser by the engine, and the stone arriving for White.

The Playwright test uses two browser contexts, one per player. It runs:

- daily;
- on every `go-game-fe` deploy;
- whenever a backend deploy triggers it through `workflow_dispatch`.

**Proves:** the skeleton is done.

## Decisions to make inside the slices

- **The event transport between Players and Gameplay**, needed in slice 5. Proposed: EventBridge.
- **Which repo owns the Cognito user pool**, needed in slice 5. Proposed: `go-game-players`, publishing the pool ids for Gameplay and the frontend to read.
- **Zod-first versus spec-first contracts**, decided in slice 2 (Q20).
