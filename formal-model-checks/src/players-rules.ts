import { loadTurtle, readDomainFile } from "./formal-model.ts";
import { findRuleViolations } from "./shacl.ts";

/**
 * shacl-engine finds the subclasses of a targeted class in the shapes graph,
 * not the data graph as SHACL specifies, so the model is loaded into both.
 */
export function findStatementsBreakingPlayersRules(playersData: string) {
  const model = readDomainFile("contexts/players/model.ttl");
  return findRuleViolations(
    loadTurtle(readDomainFile("contexts/players/shapes.ttl"), model),
    loadTurtle(model, playersData),
  );
}
