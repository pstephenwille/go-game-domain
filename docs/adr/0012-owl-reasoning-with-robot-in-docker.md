# The formal model is checked by an OWL reasoner, run with ROBOT in Docker

The SHACL rules check data against the domain's rules, but nothing checked that the formal model is logically consistent. So `pnpm reason` runs ROBOT with the HermiT reasoner, from the pinned `obolibrary/robot` Docker image, and the pull request checks run it on every change. It checks that the formal model stays within OWL 2 DL, that the model and gist are consistent with no unsatisfiable classes, that each Game Record fixture agrees with the model, and that the model rejects each contradiction in `formal-model-checks/contradictions/`. Every contradiction is named for what it breaks, and fails the checks if the reasoner accepts it, just as every SHACL rule has an example it must reject.

The model states which of its classes can't share members, such as the kinds of Move, and which of its named individuals are different, such as Black and White, since OWL assumes neither. A reasoner can contradict only what the model says, so a model with no disjointness could hardly be inconsistent.

A module property that relates things the other way round to a gist property sits under that property's inverse (`rdfs:subPropertyOf [ owl:inverseOf gist:isMemberOf ]`), never as its exact inverse. The first run of the reasoner found that `gameplay:hasStone`, declared as exactly the inverse of `gist:isMemberOf`, gave every member of anything in gist the range Stone, which made three gist classes unsatisfiable. A check in `pnpm test` now refuses exact inverses.

## Considered Options

- **ROBOT with a local Java install**: rejected; it would add Java to every machine that works on the model, where Docker is already there.
- **An OWL 2 RL rule engine in Node, such as EYE-js, or reasonable in Rust**: rejected; it runs in-process, but OWL 2 RL can't find unsatisfiable classes, and it isn't what an enterprise ontology team would use.
- **Konclude compiled to WebAssembly (`rdf-reasoner-konclude`), or a reasoner in plain JavaScript**: rejected for now; Konclude is a complete OWL 2 DL reasoner, but its Node wrapper is new and unproven.
- **Running the reasoner inside `pnpm test`**: rejected; it would make the fast tests depend on Docker and take about 25 seconds.

## Consequences

- Running `pnpm reason` locally needs Docker running. CI's Ubuntu runners have Docker.
- ROBOT parses each file on its own, so each fixture and contradiction is checked as an ontology that imports the core model; otherwise its object properties would read as annotations, which a reasoner can't contradict.
- The modules import each other by version IRIs that aren't served on the web, so the runner writes an XML catalog from the modules' IRIs before each run.
- A new class should come with the classes it can't share members with, and a contradiction showing that the model rejects the overlap. ADR 0013 narrows this to the cases where something depends on it.
