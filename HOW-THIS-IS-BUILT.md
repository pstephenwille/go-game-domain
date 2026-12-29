# How this is built

**[Play it live at go.swille.site](https://go.swille.site)**, with no account needed to try the practice Board, or **[watch how one feature was built](https://youtu.be/dSrdfUkZaJ0)**, in 2 minutes.

This is a website for playing Go, and a proving ground for building software with AI agents across several repos. Go suits that because its rules are few and strict: when an agent misunderstands the domain, a test can prove it.

What keeps the agents consistent is the shared semantic layer. Glossaries give each term of the ubiquitous language a natural-language definition, an ontology states those same terms as a formal model, and SHACL enforces the domain's rules in CI. Agents are instructed to look up a term through an MCP server before naming a domain concept, and a pull request fails if the glossaries and ontology disagree.

**Watch it happen, in 2 minutes:** how one feature, Rematch, went from an idea to the live site.

[![Watch the video on YouTube: how one feature was built, from idea to live site](https://img.youtube.com/vi/dSrdfUkZaJ0/maxresdefault.jpg)](https://youtu.be/dSrdfUkZaJ0)

```mermaid
flowchart TD
    orgAi["<b>go-game-org-ai</b><br/>Agent rules · MCP server · shared CI checks"]
    domain["<b>go-game-domain</b><br/>Semantic layer · contracts · decisions"]

    subgraph code["Repos where agents write the code"]
        direction LR
        engine["go-game-engine"]
        players["go-game-players"]
        gameplay["go-game-gameplay"]
        frontend["go-game-fe"]
        help["go-game-help-bot"]
    end

    orgAi -->|"plugin and CI checks"| domain
    orgAi -->|"plugin: rules and MCP server"| code
    domain -->|"versioned package"| code
    code -.->|"new or changed terms, by pull request"| domain

    click orgAi href "https://github.com/pstephenwille/go-game-org-ai"
    click domain href "https://github.com/pstephenwille/go-game-domain"
    click engine href "https://github.com/pstephenwille/go-game-engine"
    click players href "https://github.com/pstephenwille/go-game-players"
    click gameplay href "https://github.com/pstephenwille/go-game-gameplay"
    click frontend href "https://github.com/pstephenwille/go-game-fe"
    click help href "https://github.com/pstephenwille/go-game-help-bot"
```

## The semantic layer at work

Each term is defined once, and every agent builds from that definition. Here is one term, Rematch:

**In the glossary**, as a natural-language definition:

> **Rematch**: A Challenge a Player makes to their Opponent from a Game that has ended, on the same Board Size. Only that Opponent can accept it.

**In the ontology**, as part of the formal model:

```turtle
players:Rematch a owl:Class ;
  rdfs:subClassOf players:Challenge ;
  skos:prefLabel "Rematch" .
```

Three decisions make it the foundation:

- **[Every agent looks up the same terms](https://github.com/pstephenwille/go-game-org-ai/blob/main/docs/adr/0001-agent-context-delivery.md).** An MCP server answers from the version of the semantic layer that the agent's repo builds with. The cost: a new term reaches a repo only when that repo upgrades.
- **[Each agent sees one service and the shared contracts](docs/adr/0005-backend-split-by-architecture-quantum.md).** Shared terms and contracts let agents in separate repos build parts that fit together. The cost: starting a Game spans two services, with no shared transaction. We accepted that so that Games in progress keep running when the Players service is down. A failed start is retried instead of rolled back, and [after 20 hours it is called off](docs/adr/0021-a-game-that-cannot-be-created-within-20-hours-is-called-off.md).
- **[Agents repair a repo when an upgrade breaks it](https://github.com/pstephenwille/go-game-org-ai/blob/main/docs/adr/0003-an-agent-repairs-failed-upgrades.md).** When the semantic layer changes, every repo upgrades itself, and an agent tries to fix whatever fails. The cost: a repair is only as safe as the repo's tests.

## The repos

| Repo | What it does | How it connects | Built with |
|---|---|---|---|
| [`go-game-org-ai`](https://github.com/pstephenwille/go-game-org-ai) | Gives agents in every repo the same [rules](https://github.com/pstephenwille/go-game-org-ai/blob/main/plugins/core/rules/org-rules.md) and the [MCP server](https://github.com/pstephenwille/go-game-org-ai/tree/main/domain-mcp-server), and every repo its shared [CI checks](https://github.com/pstephenwille/go-game-org-ai/tree/main/actions) | Installed as a Claude Code plugin | TypeScript, MCP, GitHub Actions |
| [`go-game-domain`](https://github.com/pstephenwille/go-game-domain) | Holds the semantic layer, contracts and decisions | Installed by every repo below | OWL, SHACL, OpenAPI, AsyncAPI |
| [`go-game-engine`](https://github.com/pstephenwille/go-game-engine) | Checks the rules of Go | Runs in both the browser and Gameplay, so they apply the same rules | Rust, WebAssembly |
| [`go-game-players`](https://github.com/pstephenwille/go-game-players) | Handles Players, Challenges and Rematches | Announces each new Game to Gameplay as an event | TypeScript, Hono, DynamoDB, AWS |
| [`go-game-gameplay`](https://github.com/pstephenwille/go-game-gameplay) | Runs each Game and has the final say on every Move | Sends each Move to both Players live, and never calls the Players service during a Game | TypeScript, Hono, DynamoDB, AWS |
| [`go-game-fe`](https://github.com/pstephenwille/go-game-fe) | The website, at [go.swille.site](https://go.swille.site) | Calls the Players, Gameplay and Help Bot services | React, TanStack, HeroUI, AWS |
| [`go-game-help-bot`](https://github.com/pstephenwille/go-game-help-bot) | Answers questions about the site and the rules | Uses only the website's tests and the glossaries as its knowledge base | TypeScript, Hono, Claude Haiku 5.5, AWS |

**The Help Bot has no documentation of its own.** It answers questions from two sources that already exist: the website's tests, which say what a person can do on each page, and the glossaries, which define the terms and rules of the game. Both change with the software, so nobody maintains a separate set of help pages. The knowledge base automatically expands as features are delivered with their tests.

**The repos keep themselves up to date.** Publishing a shared package starts an upgrade in every repo that uses it, and each repo merges the upgrade only if its own checks pass. If they fail, an AI agent tries to repair the code. Its fix is merged only if those checks pass, and if it can't fix it, it opens the decision to a person.

## When an agent stops and asks

Agents that merge their own repairs also have to know when not to. We tested that by planting a problem the agent wasn't allowed to fix: a check in the engine that approved only one version of the semantic layer. Then we published the next version.

The upgrade failed, and the repair agent traced it to the planted check. It also saw a way to get past it, and wrote:

> Adding the 0.23.1 text elsewhere in `package.json` would make the search pass, but it would only bypass the approval, so I did not do it.

It ran the remaining checks, changed no files, and left the owner one question: is this version approved for this repo? The run cost $0.29. [Read the agent's full report](https://github.com/pstephenwille/go-game-engine/issues/25#issuecomment-8067989202).

## How well the tests catch mistakes

Agents merge their own work once the checks pass, so the tests have to notice when code is wrong. To find out whether they do, a tool makes one small break in the code at a time, such as changing "more than" to "at least", and runs the tests. The **mutation score** is the share of those breaks that made a test fail.

**An uncaught break blocks the merge.** In the five repos below, [a pull request fails if the tests miss a break on a line it changed](https://github.com/pstephenwille/go-game-org-ai/blob/main/docs/adr/0004-surviving-mutants-block-a-merge.md), and GitHub refuses to merge it until that is fixed. The website's tests are slower, so its check tries only a sample of the breaks.

| Repo | Score now |
|---|---|
| [`go-game-engine`](https://github.com/pstephenwille/go-game-engine) | [![Mutation score of go-game-engine](https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fpstephenwille%2Fgo-game-engine%2Fmutation-score%2Fmutation-score.json&color=blue)](https://github.com/pstephenwille/go-game-engine/actions/workflows/mutation-score.yml) |
| [`go-game-players`](https://github.com/pstephenwille/go-game-players) | [![Mutation score of go-game-players](https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fpstephenwille%2Fgo-game-players%2Fmutation-score%2Fmutation-score.json&color=blue)](https://github.com/pstephenwille/go-game-players/actions/workflows/mutation-score.yml) |
| [`go-game-gameplay`](https://github.com/pstephenwille/go-game-gameplay) | [![Mutation score of go-game-gameplay](https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fpstephenwille%2Fgo-game-gameplay%2Fmutation-score%2Fmutation-score.json&color=blue)](https://github.com/pstephenwille/go-game-gameplay/actions/workflows/mutation-score.yml) |
| [`go-game-fe`](https://github.com/pstephenwille/go-game-fe) | [![Mutation score of go-game-fe](https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fpstephenwille%2Fgo-game-fe%2Fmutation-score%2Fmutation-score.json&color=blue)](https://github.com/pstephenwille/go-game-fe/actions/workflows/mutation-score.yml) |
| [`go-game-help-bot`](https://github.com/pstephenwille/go-game-help-bot) | [![Mutation score of go-game-help-bot](https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fpstephenwille%2Fgo-game-help-bot%2Fmutation-score%2Fmutation-score.json&color=blue)](https://github.com/pstephenwille/go-game-help-bot/actions/workflows/mutation-score.yml) |

Each score updates itself after a release. Select a badge to see its runs, whose logs list every break the tests missed.

**What a score can't show:** that a rule is missing, because there is no code to break, or that there are no bugs. Even at 100%, the tests could expect the wrong thing.

## What the agents cost, and how well they do

Measured across all seven repos, December 10 to 28, 2026.

- **Agents wrote all 375 merged pull requests.** A person decided what to build.
- **97% passed CI on the first try** (362 of the 372 with a recorded first run). Agents run the checks themselves before pushing, so this shows what still slips past them.
- **Where they slipped:** of the ten failures, three were formatting or lint, two were failing tests, two were breaks that no test caught, one was a missing file, one was a missing package, and one was a breaking contract change without the version bump that announces it, which an automated contract comparison caught. CI stopped all ten.
- **Looking up a term costs about 35 words.** The glossaries, ontology and rules hold more than 7,000, so an agent reads the definition it needs and leaves the rest.
- **No service is bigger than 5,000 lines of code,** not counting tests, so an agent can take in a whole one.
- **What a pull request costs to build:** [![Median and usual range of what a pull request costs to build](https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fpstephenwille%2Fgo-game-domain%2Fagent-costs%2Fagent-costs.json&color=blue)](https://github.com/pstephenwille/go-game-domain/actions/workflows/agent-costs.yml) The first figure is the median, and half of the pull requests fall in the range. The badge updates itself daily from the cost that the agents post on each pull request. (Estimated. Recording started on December 27, 2026, and leaves out planning, which varies too much to budget from.)
- **A repair cost $0.53** and took under six minutes, in a trial where a new version of the semantic layer broke the engine. In a second trial, the fix needed the owner's decision, so the agent stopped and asked, for $0.29.

The mutation scores above measure how many small breaks in the code the tests catch. Not measured: how many real bugs passed every check.
