# Game Record as source of truth, one engine in browser and backend

Partly superseded by [ADR 0014](./0014-the-game-record-records-its-result-and-times.md): the result is now recorded at Game End.

Each game is stored as its Game Record: the ordered list of moves and how the game ended. Board positions, captures and scores are derived by replaying the record through the rules engine, never stored as primary data. The same engine runs in both the browser and the backend. The browser uses it for instant Replay and to check moves locally before sending them. The backend uses it to decide whether a move is legal and what the final result is, and its decision is final. A client never has the last word on legality or score.

This is a single event-sourced model. CQRS read models, such as game history and player profiles, are added in the history slice and built from Game Records. They are not introduced before a slice needs them.

## Considered Options

- **Backend-only engine with a thin browser client**: rejected. Every Replay step and illegal-move warning would need a round trip, and the browser would have to repeat parts of the rules anyway to show captures.
- **Clients validate each other, backend only relays and stores**: rejected. The backend still needs the engine to compute the score at Game End, to decide between clients that disagree about the record, and to decide abandoned games. Once the engine is on the backend for scoring, validating each move costs under a millisecond and means a stored record can never break the rules, so disputes cannot arise. Recording a result only when both clients agree would work for friend games, but a losing player could refuse to agree once ratings exist.
- **Storing board snapshots instead of the move list**: rejected. Snapshots cannot enforce Situational Superko without the full position history, cannot show a Replay of how the game unfolded, and repeat facts the move list already holds.
- **Full CQRS from day one**: rejected. Separate read models have no consumer until the history slice, and building them early goes against thin vertical slices.

## Consequences

- The engine must be deterministic and give identical results in both runtimes, so contract tests run the same Game Record fixtures against the browser and backend builds.
- Engine changes that alter legality or scoring are breaking changes to stored records and need a versioning decision when they arise.
