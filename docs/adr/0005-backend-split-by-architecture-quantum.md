# Backend split into one service per architecture quantum

The backend is two services, each its own repo and deploy: `go-game-gameplay` for the Gameplay context (core) and `go-game-players` for the Players context (supporting). Identity is a generic subdomain served by a bought-in identity service, not a service of ours. Each service is one architecture quantum, in the sense of *Software Architecture: The Hard Parts*: independently deployable, functionally cohesive, owning its own data, and not synchronously coupled to the other at run time.

The rule that keeps them separate quanta: Gameplay never calls Players while a game is being played. Gameplay receives the two player ids once, when the game starts, and checks every Move against its own copy. A synchronous call per Move would fuse the services into one quantum for the length of the call and make every Move depend on Players being up.

The repo boundary is chosen over modules in one repo because it also bounds an agent's context: an agent working on one service sees that service's code and the published contracts from `go-game-domain`, and nothing else. Proving that agents build correctly from contracts alone is part of what this project tests.

## Granularity forces

| Force | Gameplay vs Players | Pull |
|---|---|---|
| Scope and function | Rules versus people; separate glossaries | Split |
| Code volatility | Gameplay changes with every rules slice; Players is mostly static until history | Split |
| Throughput | Moves are the hot path; Challenges are rare | Split |
| Fault tolerance | Games in progress should survive Players being down | Split |
| Transactions | Accepting a Challenge and starting the game happen together | Mild integrate; handled by one start-game command or event |
| Shared data | None beyond two opaque player ids | Split |
| Shared code | Only published contracts and the engine package | Split |

## Considered Options

- **One Lambda for the whole backend (lambdalith)**: rejected; every agent task loads unrelated code, and nothing stops one context from reaching into another's tables.
- **Modular monolith, one module per context in one repo**: rejected; lint rules can enforce module boundaries, but an agent can still read across them, so the context window is not bounded.
- **Split by technical layer**: rejected; every change crosses every layer, and context boundaries are invisible in the code.
- **A distributed transaction across both services**: rejected. Accepting a Challenge would fail whenever Gameplay is down, or hold locks until it returns. Saving the acceptance and retrying lets an outage pass without the Players doing anything.

## Consequences

- `go-game-be` becomes `go-game-gameplay`, keeping DynamoDB and GitHub Actions and moving its infrastructure from Serverless to SST while it still has no real code; `go-game-players` is a new repo built the same way.
- Two pipelines and two deploys; the services meet only through contracts published from `go-game-domain` and versioned with it.
- Starting a game spans both services without a shared transaction, so a failed start must be retried or reported rather than rolled back.
