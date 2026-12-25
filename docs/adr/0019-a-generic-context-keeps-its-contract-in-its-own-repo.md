# A generic context keeps its contract in its own repo

ADR 0006 puts every contract in this package. Help, the generic context that answers questions about the site, keeps its contract in go-game-help-bot instead, which publishes it with its own package for go-game-fe to import. A contract here must belong to a declared context, a declared context must have a glossary, and a glossary must be modeled in the formal model. Help has no domain language of its own, so that chain would make up terms and model them only to publish one request and its schemas.

The exception covers only a generic context with no domain language. A context that names domain concepts in its contract publishes it here, as ADR 0006 says.

## Considered Options

- **A Help glossary and formal-model module, with the contract here**: rejected. Three terms invented and modeled to satisfy the layout, not to define anything the domain uses.
- **Relaxing the org layout and this repo's checks for generic contexts**: rejected. Changes in two repos, and an exception in every check.

## Consequences

- go-game-help-bot's CI runs the org's `check-breaking-changes` action on its own contract, since this package's CI does not see it.
- Help is not listed in `GLOSSARY-MAP.md` or `domain.json`, as Identity is not.
