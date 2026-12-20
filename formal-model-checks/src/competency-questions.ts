import type { Store, Term } from "oxigraph";
import { loadTurtle, readDomainFile } from "./formal-model.ts";

export type Answer = Record<string, string>;

const DOMAIN_NAMESPACE = "https://go.swille.site/domain/";
const RDF_TYPE = "http://www.w3.org/1999/02/22-rdf-syntax-ns#type";

function readModels() {
  return [
    readDomainFile("contexts/players/model.ttl"),
    readDomainFile("contexts/gameplay/model.ttl"),
  ];
}

function readTermsUsed(exampleData: Store) {
  return exampleData
    .match()
    .flatMap((statement) =>
      statement.predicate.value === RDF_TYPE
        ? [statement.predicate, statement.object]
        : [statement.predicate],
    )
    .map((term) => term.value)
    .filter((term) => term.startsWith(DOMAIN_NAMESPACE));
}

function readTermsDefined(models: Store) {
  return new Set(models.match().map((statement) => statement.subject.value));
}

function findTermsNotDefined(exampleData: Store, models: Store) {
  const termsDefined = readTermsDefined(models);
  const termsNotDefined = readTermsUsed(exampleData).filter(
    (term) => !termsDefined.has(term),
  );
  return [...new Set(termsNotDefined)].sort();
}

function readAnswer(solution: Map<string, Term>): Answer {
  return Object.fromEntries(
    [...solution].map(([variable, term]) => [variable, term.value]),
  );
}

/**
 * The question has to be answerable in the formal model's own terms, so
 * example data that leans on terms the model doesn't define is refused rather
 * than answered.
 */
export function answerQuestion(query: string, exampleData: string): Answer[] {
  const models = readModels();
  const termsNotDefined = findTermsNotDefined(
    loadTurtle(exampleData),
    loadTurtle(...models),
  );
  if (termsNotDefined.length > 0) {
    throw new Error(
      `The example data uses terms the formal model doesn't define: ${termsNotDefined.join(", ")}`,
    );
  }
  const solutions = loadTurtle(...models, exampleData).query(query) as Map<
    string,
    Term
  >[];
  return solutions.map(readAnswer);
}
