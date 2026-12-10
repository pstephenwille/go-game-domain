# Shared domain repo, published as a versioned package

The per-context glossaries and formal models, the enterprise ontology once one is needed, published contracts and system-wide ADRs live in `go-game-domain`, separate from the backend services and `go-game-fe`, so every consumer share one source of truth for terms and contracts. Code consumes it as a semver-versioned npm package on GitHub Packages; agents will get on-demand access through an MCP server or skill, built as a later slice. This mirrors enterprise-scale contract distribution on purpose: the project exists to prove the AI-factory layers, so the cross-repo friction is part of what is being tested.

## Considered Options

- **Domain files inside `go-game-be`**: rejected; makes the frontend a second-class consumer.
- **A copy in each repo**: rejected; guarantees drift between frontend and backend terms.
- **Git submodule**: rejected; awkward for agents and CI, and not how enterprises distribute contracts.
