# Module imports follow the context map, and deprecated terms last one minor release

A module of the formal model imports only the modules of contexts upstream of its own in the context map, and the pull request checks fail on any cycle of imports. Players is upstream of Gameplay: it publishes `GameStarted`, and Gameplay takes the Players' ids from it (ADR 0005). So Gameplay imports Players and reuses `players:Player` and `players:Challenge` by their IRIs, and Players imports nothing. A link between the two contexts belongs to the downstream one, which is why a Game is `gameplay:startedBy` its Challenge, matching Gameplay's own definition of a Game.

A published term is retired by deprecation, not deletion. It keeps its IRI, is marked `owl:deprecated true`, names its successor with `dcterms:isReplacedBy`, and records the release that deprecated it with `governance:deprecatedIn`. It is deleted in the next minor release, which is where breaking changes go before 1.0.0, and the checks fail if it is still there by then. `players:startsGame`, deprecated in 0.17.3 for `gameplay:startedBy`, is the first.

## Considered Options

- **Each module importing the other**: rejected; OWL allows it, but neither module could be loaded or understood without the other, and the model's dependencies would contradict the services' real ones.
- **Links between contexts in the core**: rejected; the core would hold domain facts rather than only alignments to gist (ADR 0009).
- **Deprecated terms kept forever, as the OBO Foundry and FIBO do**: rejected in favor of a bounded lifetime, since this package has no consumers storing old IRIs and a release-bound rule keeps the model from filling with retired terms.
- **Deleting a published term at once**: rejected; a published IRI is part of the package's interface, and a release of warning is what lets anyone using it move to the replacement.
- **Deleting after a fixed number of releases**: rejected; it needs bookkeeping no consumer needs, while the minor release already marks breaking changes.

## Consequences

- A new link between contexts needs a decision about which context is downstream, and that context's module owns it.
- Before a minor release, every term deprecated in the previous minor release has to be deleted, or the checks fail.
- A term deleted without having been deprecated in the published version fails the checks too, whatever the new version number. A renamed term counts as deleted.
- Gameplay's rules can check that a Game agrees with Players' data, such as its Players matching the Color Assignment, without Players knowing about Games.
