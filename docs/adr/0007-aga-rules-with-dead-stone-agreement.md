# AGA rules, with dead-stone agreement

Superseded by [ADR 0008](./0008-aga-dead-stone-marking-by-both-players.md).

Games are played under the AGA rules with Area Scoring, including the agreement on dead stones in AGA Rules 9 and 10. Once both Players have passed consecutively, with White passing last, Black makes a Dead Stone Proposal identifying the White Stones they believe are dead. White answers with an Acceptance, which removes those Stones and ends the Game, or a Dispute, which continues the Game with Black's turn. After a Dispute there is no second proposal: as Rule 10 says, the Game ends when both Players pass consecutively again, and every Stone still on the Board counts.

The proposal and its answer are Moves in the Game Record, so the score is still computed from the Game Record alone (ADR 0003), and each step gets the turn order, stale-request check, Notification and Replay that every Move has.

This supersedes ADR 0001.

## Considered Options

- **Keep no dead-stone agreement (ADR 0001)**: rejected; players who know the AGA rules expect to agree on dead stones rather than capture them all before passing.
- **Both Players mark Stones on a shared Board until both accept**: rejected; it needs both Players present at once, while the site is played turn by turn with Notifications between Moves.
- **Either Player may propose first**: rejected; the Game would have no defined turn while it waits, and two proposals could cross. White passes last, so it is always Black's turn after the two Passes.
- **Record the agreement in a separate field of the Game Record**: rejected; turn order, stale-request protection and Replay would each need a second mechanism, and a disputed proposal would leave no trace.
- **Let a proposal identify Black's own Stones**: rejected; Rule 10's recommended procedure has a player touch only "strings of opposing stones".
- **Let White add Stones to the proposal, as Rule 10's procedure allows**: rejected; White disputes instead and captures them in the resumed Game, where Rule 10's commentary already places the burden.

## Consequences

- Two consecutive Passes no longer end a Game, except after a Dispute. This changes legality and scoring for stored Game Records (ADR 0003); with no real users yet, stored Games are purged rather than migrated.
- A dead Black Stone cannot be proposed. It counts for Black, so White disputes and captures it.
- AGA pass stones are still not modeled; under Area Scoring they never change the result.
- AGA handicap compensation is out of scope until handicap games are.
