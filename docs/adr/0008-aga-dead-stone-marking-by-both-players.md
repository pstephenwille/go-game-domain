# AGA dead-stone marking by both Players

Games follow the procedure recommended under AGA Rule 10, in which each Player in turn identifies the opposing Stones they believe are dead. Once both Players have passed in the same Round, Black makes a Dead Stone Proposal identifying White Stones. White answers with a Dispute, which continues the Game with Black's Turn, or an Acceptance, which may identify Black Stones as its own candidates. An Acceptance with no candidates ends the Game. Otherwise Black answers: an Acceptance removes both Players' candidates as Dead Stones and ends the Game, and a Dispute continues the Game with Black's Turn, with nothing removed.

Each answer agrees or disagrees with the other Player's candidates as a whole. After any Dispute there is no second proposal: as Rule 10 says, the Game ends when both Players pass in the same Round again, and every Stone still on the Board counts.

This supersedes ADR 0007.

## Considered Options

- **Keep Black's proposal as the only one (ADR 0007)**: rejected; after Black has marked, Rule 10's procedure says "the opponent follows the same procedure", so a Player expecting AGA play would look for a way to mark the opposing Player's dead Stones.
- **White's claim as a separate Move after its answer**: rejected; Black's Turn comes between them, and Black would have nothing to do.
- **A new kind of Move for agreeing and identifying at once**: rejected; it adds a seventh kind of Move whose name carries two decisions, while candidates on an Acceptance are only extra data.
- **Let White identify Black Stones alongside a Dispute**: rejected; play resumes whatever Black answers, and with no second proposal those candidates could never take effect.
- **Answer group by group, as Rule 10's procedure allows by touching one string**: rejected; the rule text only says play resumes "if the players disagree", and partial agreement would need a rule for which accepted Stones come off before play resumes, which the AGA text does not give.
- **Alternate Turns strictly, so White moves after Black's Dispute**: rejected; Rule 10 resumes play with the opponent of the last Player to pass, which is always Black, and an extra Move for White changes the score under Area Scoring.

## Consequences

- Acceptance and Dispute are no longer White's only, and an Acceptance can carry candidates. This changes the contracts and the legality of stored Game Records (ADR 0003); with no real users yet, stored Games are purged rather than migrated.
- A scored Game can end on Black's Acceptance, without a Turn for White. Rule 11 still holds, since it counts only stones played or passed.
- After a Dispute by Black, Black has two Turns in a row.
- Stones both Players accepted as dead stay on the Board if either Player disputes, so they must be captured in play.
