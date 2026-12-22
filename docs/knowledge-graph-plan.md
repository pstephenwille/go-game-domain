# Knowledge graph: plan and progress

Where the knowledge graph stands, so the work can be picked up anywhere. Settled decisions are in ADRs 0014 and 0015; this file holds the plan, what is done, and what comes next.

## Decisions

Grilled with Stephen on 2026-12-22, one question at a time.

1. **Who it is for:** the organization, for analysis. It is not a Player feature.
2. **First question it answers:** how Games end, by Board Size. A Game ends with a Resignation, with an Acceptance that leaves no candidates unanswered, or when both Players pass after a Dispute. Each count comes with the Winner. Cancellation ends only Challenges, never Games.
3. **Where its data comes from:** persisted data, not events. It reads finished Game Records from Gameplay's Games table, read-only and in batches, and only Games with a `winner`. Abandoned Games, which never get a Winner, are left out on purpose (#143). It drops the stored `lastPlayedAt` and validates the rest against the Game Record schema, so a change to how Gameplay stores Games fails loudly. A Game Ended event was built and then removed (#141, #144); see ADR 0014.
4. **Where it is stored:** one Turtle file per Game in S3, checked against the SHACL shapes first, and queried by loading the files into oxigraph and running SPARQL. That starts as a local CLI and may become a Lambda later. The answers are tables, not drawings of nodes. Protégé or a local GraphDB Free can show the graph if that is ever wanted, so no D3 is needed.
5. **Where the code lives:** a new repo, `go-game-knowledge-graph`. The Game Record → Turtle mapping is not its code; the domain package publishes it (ADR 0015).

## Done

| Step | Where |
|---|---|
| The Game Record records `startedAt`, each Move's `madeAt`, and, once the Game has ended, its `winner` and `scores` (ADR 0014). The glossary's Game Record definition was reworded with Stephen's approval. | go-game-domain #140 (0.20.0), #144 (0.21.0) |
| Players stamps `startedAt` on GameStarted, the time of the Acceptance | go-game-players #21 |
| Gameplay stores the times, and the Winner and Scores with the Move that ends the Game | go-game-gameplay #30, #33 |
| The site reads the new fields; it still works out the standing and Score with the engine | go-game-fe #41 |
| Dev Games without times were purged | go-game-gameplay #31 |
| The mapping ships as JavaScript from `contexts/gameplay/mappings/` (ADR 0015) | go-game-domain #146, #148 (0.21.1) |
| The org layout allows mappings, and checks that each is named after a schema | go-game-org-ai #14 (tag `v0.5.0`) |

The knowledge graph imports the mapping like this:

```ts
import { writeGameRecordAsTurtle } from "@pstephenwille/go-game-domain/contexts/gameplay/mappings/game-record.js";
```

## Next: the first slice

1. **Create `go-game-knowledge-graph`**, set up like the other services (SST, pnpm, Biome, the `core@go-game-org-ai` plugin), with its own AWS deploy role and permissions boundary, the way `infra/aws-account/` works in the other repos.
2. **Grant it read access to Gameplay's Games table.** Gameplay publishes the table's ARN in SSM, as it publishes its other values, and allows the knowledge graph's role to scan it.
3. **The batch reader:** scan for Games with a `winner`, drop `lastPlayedAt`, validate against `game-record.schema.json`, map with `writeGameRecordAsTurtle`, check against `contexts/gameplay/shapes.ttl`, and write one Turtle file per Game to S3.
4. **The query:** load the files into oxigraph and run SPARQL that counts Games by how they ended and by Board Size, with the Winner.

## Open questions, to grill one at a time

- Does the batch run on a schedule, or only when someone runs it?
- Does each run rewrite every file, or only add Games it hasn't written yet?
- Is the query a local CLI only, or also a Lambda?
- What does the knowledge graph's deploy role need, and who runs the script that creates it, since it needs admin credentials?

## Also outstanding

- **A deleted Game.** The purge (go-game-gameplay #31) deleted a 19×19 Game, `82410376-becf-45a9-b164-a8058c1d1aa3`, last played at 02:21 UTC on 2026-12-22, which was likely Stephen's own Game on the live site. Its accepted Challenge, `6beb9b2f-4825-48ac-a5d6-8311206a76c5`, went too. The dev stage is the live site at go.swille.site; there is no separate prod. Next step: check, read-only, whether point-in-time recovery is on for `go-game-gameplay-dev-GamesTable-*` and `go-game-players-dev-ChallengesTable-*`. If it is, restore each table to a time before about 03:00 UTC as a new table, and copy those two items back. Ask Stephen before doing anything beyond the read-only check.
- **Future issues, deliberately deferred:** abandoned Games (#143) and a help agent on the site (#142).
