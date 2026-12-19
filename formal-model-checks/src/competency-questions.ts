import type { Term } from "oxigraph";
import { loadTurtle, readDomainFile } from "./formal-model.ts";

export type Answer = Record<string, string>;

function readAnswer(solution: Map<string, Term>): Answer {
  return Object.fromEntries(
    [...solution].map(([variable, term]) => [variable, term.value]),
  );
}

export function answerQuestion(query: string, exampleData: string): Answer[] {
  const store = loadTurtle(
    readDomainFile("contexts/players/model.ttl"),
    readDomainFile("contexts/gameplay/model.ttl"),
    exampleData,
  );
  const solutions = store.query(query) as Map<string, Term>[];
  return solutions.map(readAnswer);
}
