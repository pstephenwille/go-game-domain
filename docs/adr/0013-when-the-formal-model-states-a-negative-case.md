# The formal model states a negative case only when something depends on it

OWL reasons in an open world: what the model doesn't say is unknown, not false, and different names may name the same thing. So nothing is ruled out unless the model rules it out, even what is obvious in the real world, such as a Challenge being a Cancellation. Ruling out everything conceivable would never end, so the formal model states a negative case, as a SHACL rule, a disjointness or an `owl:AllDifferent`, only when one of these holds:

1. **The glossary states it as a rule**, such as "the first other Player to accept it" or "Self-Capture is illegal". These usually become SHACL rules.
2. **A competency question or rule depends on it**, and would give a wrong answer without it. The rule that the Players alternate depends on Black and White being different Colors.
3. **The model itself could infer the wrong positive**, through a domain, a range or a subclass. `gameplay:madeAt` on a Challenge would make that Challenge a Move, so a Challenge is stated never to be a Move.

Negative cases are found by the work, not by listing pairs of classes. A failing competency question or rule test finds the first two kinds, and the reasoner's contradiction tests find the third, as one did for Challenge and Move in #125.

## Considered Options

- **Every pair of classes that can't share members, stated up front**: rejected; the pairs grow with the square of the classes, and most guard against mistakes nothing could make.
- **No negative cases beyond the SHACL rules**: rejected; a reasoner can contradict only what the model says, so it would find almost nothing (ADR 0012).

## Consequences

- This refines ADR 0012's "a new class should come with the classes it can't share members with": a new class comes with them only when one of the three conditions holds.
- A negative case the glossary states needs no OWL counterpart unless the second or third condition also holds. "Only a Player other than its creator can accept a Challenge" is a SHACL rule only.
- A pull request that adds a negative case says which condition it meets.
