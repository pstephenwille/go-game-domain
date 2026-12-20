import { loadTurtle } from "./formal-model.ts";
import { type GlossaryTerm, parseGlossaryTerms } from "./glossary.ts";

/**
 * Classes, properties and named individuals can all model a glossary term, so
 * every skos:prefLabel in a module names one.
 */
const MODELED_TERM_LABELS = `
  PREFIX skos: <http://www.w3.org/2004/02/skos/core#>
  SELECT ?label WHERE { ?modeledTerm skos:prefLabel ?label }
`;

export interface ModeledTermDisagreement {
  label: string;
  problem: string;
}

interface LabelBinding {
  get(variable: "label"): { value: string };
}

function readModeledTermLabels(moduleTurtle: string) {
  const bindings = loadTurtle(moduleTurtle).query(
    MODELED_TERM_LABELS,
  ) as LabelBinding[];
  return bindings.map((binding) => binding.get("label").value);
}

function isAvoidedFor(label: string) {
  return (term: GlossaryTerm) =>
    term.wordsToAvoid.some(
      (word) => word.toLowerCase() === label.toLowerCase(),
    );
}

function describeDisagreement(
  label: string,
  terms: GlossaryTerm[],
): ModeledTermDisagreement | undefined {
  const avoidedTerm = terms.find(isAvoidedFor(label));
  if (avoidedTerm) {
    return {
      label,
      problem: `names a word the glossary says to avoid for ${avoidedTerm.name}`,
    };
  }
  const isGlossaryTerm = terms.some((term) => term.name === label);
  if (isGlossaryTerm) return undefined;
  return { label, problem: "names no term in the glossary" };
}

export function findModeledTermsDisagreeingWithGlossary(
  glossary: string,
  moduleTurtle: string,
) {
  const terms = parseGlossaryTerms(glossary);
  return readModeledTermLabels(moduleTurtle).flatMap(
    (label) => describeDisagreement(label, terms) ?? [],
  );
}

export function findTermsNotModeled(glossary: string, moduleTurtle: string) {
  const modeledTermLabels = new Set(readModeledTermLabels(moduleTurtle));
  return parseGlossaryTerms(glossary)
    .map((term) => term.name)
    .filter((name) => !modeledTermLabels.has(name));
}
