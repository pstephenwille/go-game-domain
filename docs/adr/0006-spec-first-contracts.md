# Spec-first contracts

Contracts are hand-written OpenAPI 3.1 and AsyncAPI 3.0 YAML, with shared JSON Schemas, in `go-game-domain`. They are the source; any code, types or validators are generated from them by the repo that needs them.

Two things decided it. Events sent over API Gateway WebSockets need AsyncAPI, which is written directly this way. And the contracts stay neutral between TypeScript and the Rust engine, which checks the same Game Record fixtures against the same schema. JSON Schema is also what LinkML generates, so the contracts can later be compared with the formal models.

## Considered Options

- **Zod-first, generating the YAML**: rejected. It would make TypeScript code the contract, and generating AsyncAPI from Zod needs glue we would own. Services may still generate Zod from the contracts to validate requests.

## Consequences

- YAML has no compiler, so CI validates every contract and fixture.
- Each consumer picks its own generator.
- A generic context with no domain language keeps its contract in its own repo (ADR 0019).
