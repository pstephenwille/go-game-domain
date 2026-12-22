# The Game Record records each Game's result and times

A finished Game Record holds everything that happened in its Game. Gameplay's backend still decides the result with the engine, as ADR 0003 says, but it now does so once, at Game End, and records the Winner and, unless the Game ended with a Resignation, both Scores in the Game Record. The Game Record also records when the Game started and when each Move was made. Players stamps the start, the time the Challenge was accepted, on the GameStarted event, and Gameplay's backend stamps each Move when it records it. Any reader of a finished Game Record, the knowledge graph first, learns who won without running the engine. The knowledge graph reads finished Game Records, those with a Winner, from Gameplay's stored Games in batches, so it is built from persisted data rather than from an event at each Game End.

This supersedes ADR 0003's rule that scores are never stored. Board positions, Captures, Strings and Turns are still derived by replaying the Moves.

## Considered Options

- **Derive the result whenever it's needed (ADR 0003)**: rejected. A result is a fact of record, and replaying old Moves with a later engine or Ruleset could quietly change it. Every reader would also need the engine just to say who won.
- **Record the result as a string, such as "W+3.5" or "B+R"**: rejected. It repeats what the Winner, the Scores and the last Move already say, and so could contradict them.
- **Also record how the Game ended and its Dead Stones**: rejected. The last Move and its candidates already say both, unambiguously.
- **Gameplay stamps the start when GameStarted arrives**: rejected. The time would drift from the Acceptance by however long delivery takes.
- **Publish a Game Ended event carrying the finished Game Record**: rejected in #144, after a first version in #141. The knowledge graph is built from persisted data, can then be rebuilt at any time, and misses nothing while it is down; no other consumer needs the event.
- **Keep the old Game Records, with the new fields optional**: rejected. With no real users, the dev Games are purged instead, so every consumer can rely on the fields.

## Consequences

- The Game Record contract changes in a breaking way: `startedAt` and each Move's `madeAt` are required, and a finished record has `winner` and, unless it ended with a Resignation, `scores`. The formal model checks that an ended Game has a Winner and, unless it ended with a Resignation, a Score for each Player.
- A recorded result can disagree with the Moves only through a bug in the backend, and the formal model's rules on the Winner and Scores catch that in any Game Record they check.
- A change to the engine's scoring no longer changes finished Games. It still changes Games in progress, which #100 covers.
