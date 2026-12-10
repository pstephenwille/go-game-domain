# Proposal

## Why

Every other repo in the walking skeleton builds against the domain's terms and contracts, but `go-game-domain` publishes nothing they can install. This change publishes the first version, so the engine, Players, Gameplay and frontend slices can start against a pinned package.

## What Changes

- Add a `domain.json` manifest that names the domain, its contexts and the layout version it follows.
- Add OpenAPI contracts for Players and Gameplay, and AsyncAPI contracts for game-start and stone-placed, covering only the skeleton path.
- Add two reads the skeleton path needs but the plan did not list: an Invite's status, so the inviter learns the game has started, and a game's Game Record, so each player can open the board.
- Add a Game Record fixture containing one Placement.
- Define two terms the contracts need: **Point** and **Color**.
- Choose spec-first contracts over Zod-first (Q20), recorded as ADR 0006.
- Publish the package to GitHub Packages, with CI that validates the layout and blocks breaking changes that are not versioned as such.
- In `go-game-org-ai`: the domain-package layout spec, and the layout validator and breaking-change check as shared CI that any domain repo can call.

## Capabilities

### New Capabilities

- `domain-package`: what a domain package contains, how it is validated, versioned and published.
- `game-contracts`: the requests and events that carry a friend game from Invite to a visible stone, and the recorded game they produce.

### Modified Capabilities

None.

## Impact

- `go-game-domain`: new manifest, contracts, fixtures, package files, CI, glossary terms and ADR 0006.
- `go-game-org-ai`: new layout spec and shared CI, released under a version tag.
- GitHub Packages: first publish of `@pstephenwille/go-game-domain`. GitHub requires the package scope to match the owning account.
- Slices 3 to 7 depend on the published package.
