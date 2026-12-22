# Each context ships its mapping into the formal model, as JavaScript

The knowledge graph is built from finished Game Records read from Gameplay's stored Games (ADR 0014), and has to state each one in the formal model's terms. That translation, from a Gameplay contract into Gameplay's module of the formal model, is Gameplay's knowledge, and both of its ends live in this package. So the mapping lives here too, under the context that owns the record: `contexts/gameplay/mappings/game-record.ts`, named after the schema it maps.

It is written and tested in TypeScript in this repo. The formal-model checks keep testing it against every fixture, its expected Turtle and the SHACL rules, so a change to the contract, the model or the mapping fails here before it ships. Publishing compiles it to `game-record.js` and `game-record.d.ts`, which the package ships, because Node runs no TypeScript from inside `node_modules`. The compiled files are build output, never committed.

The org's package layout, which allowed only data, gains a row for these mappings (go-game-org-ai).

## Considered Options

- **The knowledge graph owns its own copy of the mapping**: rejected. Two copies drift apart, and the graph would be defining what Gameplay's records mean.
- **The Gameplay service writes Turtle itself**: rejected. Formal-model work would sit in the service that runs Games, and its tests would not see the model's rules.
- **A second package for mappings, from this repo**: rejected. Two versions to keep in step, for one small module.
- **Ship the TypeScript source and let consumers compile it**: rejected. Every consumer would have to set its tooling to compile code inside `node_modules`, which test runners don't do by default.

## Consequences

- The package ships code for the first time, with a build step in the publish workflow. A mapping's public names are part of the package's contract, and a breaking change to them raises the minor version.
- A mapping writes only what its record records. Derived facts, such as Turns, Captures and Strings, stay the engine's.
- Each mapping is named after a schema in its context's contracts, which `validate-domain` checks.
