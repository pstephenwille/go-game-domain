# How this is built

This is a website for playing Go, and a proving ground for building software with AI agents across several repos. Go suits that because its rules are few and strict: when an agent misunderstands the domain, a test can prove it.

What keeps the agents consistent is the shared semantic layer. Glossaries give each term of the ubiquitous language a natural-language definition, an ontology states those same terms as a formal model, and SHACL enforces the domain's rules in CI. Agents are instructed to look up a term through an MCP server before naming a domain concept, and a pull request fails if the glossaries and ontology disagree.

**Watch it happen, in 2½ minutes:** how one feature, Rematch, went from an idea to the live site.

[![Watch the video on YouTube: how one feature was built, from idea to live site](https://img.youtube.com/vi/Q804ks46sr4/maxresdefault.jpg)](https://youtu.be/Q804ks46sr4)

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
```

## The repos

| Repo | What it does | How it connects | Built with |
|---|---|---|---|
| [`go-game-org-ai`](https://github.com/pstephenwille/go-game-org-ai) | Gives agents in every repo the same rules and the MCP server | Installed as a Claude Code plugin | TypeScript, MCP, GitHub Actions |
| [`go-game-domain`](https://github.com/pstephenwille/go-game-domain) | Holds the semantic layer, contracts and decisions | Installed by every repo below | OWL, SHACL, OpenAPI, AsyncAPI |
| [`go-game-engine`](https://github.com/pstephenwille/go-game-engine) | Checks the rules of Go | Runs in both the browser and Gameplay, so they apply the same rules | Rust, WebAssembly |
| [`go-game-players`](https://github.com/pstephenwille/go-game-players) | Handles Players, Challenges and Rematches | Announces each new Game to Gameplay as an event | TypeScript, Hono, DynamoDB, AWS |
| [`go-game-gameplay`](https://github.com/pstephenwille/go-game-gameplay) | Runs each Game and has the final say on every Move | Sends each Move to both Players live, and never calls the Players service during a Game | TypeScript, Hono, DynamoDB, AWS |
| [`go-game-fe`](https://github.com/pstephenwille/go-game-fe) | The website, at [go.swille.site](https://go.swille.site) | Calls the Players, Gameplay and Help Bot services | React, TanStack, HeroUI, AWS |
| [`go-game-help-bot`](https://github.com/pstephenwille/go-game-help-bot) | Answers questions about the site and the rules | Uses only the website's tests and the glossaries as its knowledge base | TypeScript, Hono, Claude Haiku 5.5, AWS |

**The Help Bot has no documentation of its own.** It answers questions from two sources that already exist: the website's tests, which say what a person can do on each page, and the glossaries, which define the terms and rules of the game. Both change with the software, so nobody maintains a separate set of help pages. The knowledge base automatically expands as features are delivered with their tests.

**The repos keep themselves up to date.** Publishing a shared package starts an upgrade in every repo that uses it, and each repo merges the upgrade only if its own checks pass. If they fail, an AI agent tries to repair the code. Its fix is merged only if those checks pass, and if it can't fix it, it opens the decision to a person.
