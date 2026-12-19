# Every top-level class has a gist parent

Every class that has no parent within its own module of the formal model must be placed under a gist class in the core, and the pull request checks fail when one is not. Classes below a top-level class inherit its gist parent, so only the top of each tree is aligned. Labeled properties may be aligned the same way, such as Player Name under `gist:name`, but are not required to be.

Neither OWL nor any industry standard requires an upper ontology parent: OWL places every class under `owl:Thing`, and requirements of this kind come from communities that choose an upper ontology, such as the OBO Foundry requiring BFO. This is our own governance rule, following the gist methodology adopted in ADR 0009. Alignments pay off only when they are complete: a question asked in gist's terms, such as every `gist:Commitment` across all contexts, silently leaves out any class nobody aligned, and the rule turns that silent gap into a failing check.

## Considered Options

- **Alignment left optional, class by class**: rejected; it fades as contexts grow, and nothing shows which cross-context questions have stopped returning complete answers.
- **Our own broad classes in the core, with gist behind them**: rejected; it adds a layer of classes to maintain, and its main benefit, swapping gist out later, isn't needed.
- **A different prefix, such as `upper:`, for gist's namespace**: rejected; the prefix is only an abbreviation, and gist's own documentation and tooling use `gist:`.

## Consequences

- A new top-level class needs a gist parent in the same pull request, so its author has to decide what kind of thing it is. A class that fits no gist class honestly is a reason to sharpen its glossary definition, or to add an explicit, reviewed exception to the rule.
- Questions asked in gist's terms mix contexts: every `gist:Event` includes Games, Moves, Cancellations and Color Assignments.
