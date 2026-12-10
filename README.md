# go-game-domain

The shared language, decisions and contracts for the Go game, published as `@pstephenwille/go-game-domain` on GitHub Packages.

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
| `GLOSSARY-MAP.md`, `contexts/` | Terms |
| `contracts/` | OpenAPI and AsyncAPI contracts, and their JSON Schemas |
| `fixtures/` | Example records |
| `docs/adr/` | Decisions |
