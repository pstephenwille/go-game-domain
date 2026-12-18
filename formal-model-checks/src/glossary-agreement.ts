import { loadTurtle } from "./formal-model.ts";
import { type GlossaryTerm, parseGlossaryTerms } from "./glossary.ts";

const CLASS_LABELS = `
  PREFIX owl: <http://www.w3.org/2002/07/owl#>
  PREFIX skos: <http://www.w3.org/2004/02/skos/core#>
  SELECT ?label WHERE { ?class a owl:Class ; skos:prefLabel ?label }
`;

export interface ClassDisagreement {
  label: string;
  problem: string;
}

interface LabelBinding {
  get(variable: "label"): { value: string };
}

function readClassLabels(moduleTurtle: string) {
  const bindings = loadTurtle(moduleTurtle).query(
    CLASS_LABELS,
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
): ClassDisagreement | undefined {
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

export function findClassesDisagreeingWithGlossary(
  glossary: string,
  moduleTurtle: string,
) {
  const terms = parseGlossaryTerms(glossary);
  return readClassLabels(moduleTurtle).flatMap(
    (label) => describeDisagreement(label, terms) ?? [],
  );
}

export function findTermsWithoutAClass(glossary: string, moduleTurtle: string) {
  const classLabels = new Set(readClassLabels(moduleTurtle));
  return parseGlossaryTerms(glossary)
    .map((term) => term.name)
    .filter((name) => !classLabels.has(name));
}
