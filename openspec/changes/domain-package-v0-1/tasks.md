# Tasks

## 1. Shared checks in go-game-org-ai

- [x] 1.1 Write the version 1 layout spec at `docs/domain-package-layout.md`, linked from CLAUDE.md; verify every path in design.md's layout is covered
- [x] 1.2 Build the `validate-domain` action with a sample domain for tests; verify each failing scenario under "Layout is validated" has a passing test
- [x] 1.3 Test `@asyncapi/diff` and `oasdiff` on known breaking and compatible edits; verify the results, and record in design.md which tool is used for events
- [x] 1.4 Build the `check-breaking-changes` action; verify each scenario under "Unversioned breaking changes are blocked" has a passing test
- [x] 1.5 Run the action tests in CI, merge, and tag `v0.2.0`; verify CI passes on the tagged commit

## 2. Domain content

- [x] 2.1 Add Point and Color to the Gameplay glossary; verify each has a definition and an _Avoid_ list
- [x] 2.2 Write ADR 0006, spec-first contracts; verify it lists Zod-first as a considered option
- [x] 2.3 Add `package.json`, `domain.json`, Biome and a README with install steps; verify `pnpm install` and `pnpm check` pass
- [x] 2.4 Write the shared schemas and the one-Placement Game Record fixture; verify the fixture validates, and fails when a required field is removed
- [x] 2.5 Write the Players contracts; verify they lint and cover every Players scenario in the `game-contracts` spec
- [x] 2.6 Write the Gameplay contracts; verify they lint and cover every Gameplay scenario in the `game-contracts` spec

## 3. CI and publishing

- [x] 3.1 Add the pull request workflow using the tagged actions; verify it passes on this change's pull request
- [x] 3.2 Add the publish workflow; verify a dry run packs exactly the intended files
- [x] 3.3 Add commands to CLAUDE.md, and remove the publishing token from the plan and the slice 0 checklist; verify both agree with design.md

## 4. Prove it end to end

- [ ] 4.1 Merge and publish 0.1.0; verify another repo's CI installs it and reads the manifest
- [ ] 4.2 Open a throwaway pull request with a breaking change and only a patch bump; verify CI blocks it, then close it

## Workflow follow-up

- Link this change from go-game-domain issue #2, and close the issue after 4.2.
- Archive the change.
