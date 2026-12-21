# A formal model beside the glossaries

The domain keeps a formal model, the machine-readable counterpart of the glossaries' natural-language definitions, built the way an enterprise
semantic layer is built. The aim is hands-on experience with that practice, so its upkeep is accepted as part of the point. This reverses the outcome
of the study in issue #93, which weighed the model's upkeep against its benefit for a project this size and did not adopt it.

The model is written in Turtle, with OWL for classes and their relations, SKOS for labels and SHACL for rules. It is split into a module per context
(`contexts/<context>/model.ttl`) and a shared core (`core-model.ttl`). Each term is defined once, in the module of the context whose glossary owns it,
and other modules reuse it by its IRI. The core holds only the alignments of the modules' terms to gist, the upper ontology from Semantic Arts,
vendored at a pinned release under `vendor/gist/`. Identifiers take the form `https://go.swille.site/domain/<module>#<Term>`, and each module carries
a version IRI for every release of the package.

The glossaries remain the home of every definition. The model holds structure, and each class names its glossary term. Both are written by hand, and
the pull request checks fail when they disagree. Two sets of SHACL rules run on every pull request: governance rules that every module must follow
(`governance-shapes.ttl`), and each context's domain rules (`contexts/<context>/shapes.ttl`), checked against its fixtures.

## Considered Options

- **Not adopting a formal model (issue #93)**: reversed; the study judged it by cost against benefit, but the goal is now experience with the
  enterprise practice, which a study branch cannot give.
- **A separate repo for the model**: rejected; this repo is the root for every subdomain, so the model would have to be kept in step across two repos
  on every term change.
- **One file for the whole model**: rejected; linking terms across contexts is what makes a model an enterprise one, and modules show where each term
  is owned.
- **Shared terms in the core, or each context with its own copy declared equivalent**: rejected; the first splits a term from its glossary, and the
  second invents duplicates only to map them.
- **The model as the source, with glossaries generated from it, or the reverse**: rejected; generation would reword definitions without review, and
  enterprises usually keep a business glossary and an ontology linked and checked rather than derived.
- **schema.org, BFO or home-made broad classes instead of gist**: rejected; schema.org is built for marking up web pages, BFO's categories suit
  science better than a business domain, and home-made classes skip the alignment work an enterprise does.
- **Loading gist from its publisher at check time**: rejected; checks would depend on another site and could change with no pull request.
- **A knowledge graph from the start**: deferred; nothing in the model depends on it, and it needs a service fed by the Players and Gameplay events.

## Consequences

- A glossary change that adds, renames or removes a term needs a matching change to the model in the same pull request.
- Until the model covers every glossary term, the check that each term has a class is skipped. Once it covers them all, the check runs, and a term
  left out on purpose has to be marked as such.
- Upgrading gist is a reviewed change that replaces the vendored copy.
- The domain rules restate some of the engine's rules declaratively. The engine stays the authority on legality (ADR 0003).
