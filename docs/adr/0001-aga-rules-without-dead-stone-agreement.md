# AGA rules, without dead-stone agreement

Superseded by [ADR 0007](./0007-aga-rules-with-dead-stone-agreement.md).

Games are played under the AGA rules, the tournament rules of North America, with area counting: Self-Capture is illegal, repetition is governed by situational superko, and the game ends after two consecutive passes provided White passed last. The one departure is that there is no dead-stone agreement. Every stone on the board at Game End counts as alive, so every outcome is computable from the moves alone, which lets tests prove the AI-built rules engine correct.

AGA pass stones are not modeled. They exist so that territory counting and area counting agree, and under area counting they never change the result.

## Considered Options

- **Chinese-style rules, formally Tromp-Taylor**: rejected; AGA is the ruleset North American tournament players know, and the engine was already close to it.
- **Pure Tromp-Taylor**: rejected; it allows Self-Capture and uses positional rather than situational superko, so players would see moves accepted that their ruleset forbids.
- **Japanese territory scoring**: rejected; seki and dead-stone disputes resist automation.
- **Full AGA rules with dead-stone agreement**: deferred; adds a negotiation state to the model. Can be layered on later as its own slice.
- **Players choose a Ruleset per game**: deferred as a future feature. Every game uses one Ruleset until then; offering a choice later means the Game Record must name its Ruleset, and the engine needs a rule set and fixtures for each option.

## Consequences

- Players must capture dead stones before passing, or those stones count at Game End. This is a known difference from AGA tournament play, and the game screen must say so, since the AGA label leads players to expect an agreement phase.
- Because White must pass last, a Black pass that follows a White pass does not end the game: White moves again.
- AGA handicap compensation is out of scope until handicap games are.
