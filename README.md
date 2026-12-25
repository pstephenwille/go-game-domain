# go-game-domain

The shared language, decisions and contracts for a website where people play Go, published as `@pstephenwille/go-game-domain` on GitHub Packages.

The website is also a proving ground for building software with AI agents across several repos. **[How this is built](HOW-THIS-IS-BUILT.md)** shows the whole system and how a shared semantic layer keeps the agents consistent. You can play at [go.swille.site](https://go.swille.site).

## Install

GitHub Packages needs a token even for public packages. In the consuming repo, add this to `.npmrc`:

```
@pstephenwille:registry=https://npm.pkg.github.com
```

Then provide a token that can read packages:

- **On your machine:** `npm login --scope=@pstephenwille --registry=https://npm.pkg.github.com`, using a classic token with `read:packages` as the password.
- **In GitHub Actions:** `actions/setup-node` with `registry-url: https://npm.pkg.github.com`, the job permission `packages: read`, and `NODE_AUTH_TOKEN: ${{ secrets.GITHUB_TOKEN }}` on the install step.

## Contents

| Path | Content |
|---|---|
| `domain.json` | The manifest: contexts and layout version |
| `GLOSSARY-MAP.md`, `contexts/*/GLOSSARY.md` | Terms, as natural-language definitions |
| `contexts/*/model.ttl`, `core-model.ttl` | The formal model: each context's module, and their alignment to gist (ADR 0009) |
| `contexts/*/shapes.ttl` | Each context's domain rules, in SHACL |
| `contexts/*/mappings/` | Code that states a context's records in its module of the formal model, shipped as JavaScript (ADR 0015). A planned knowledge graph will import `@pstephenwille/go-game-domain/contexts/gameplay/mappings/game-record.js`. |
| `governance-shapes.ttl` | The rules every module of the formal model follows |
| `vendor/gist/` | The pinned release of gist, the upper ontology |
| `contracts/` | OpenAPI and AsyncAPI contracts, and their JSON Schemas |
| `fixtures/` | Example records |
| `docs/adr/` | Decisions |
