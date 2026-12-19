import { loadTurtle, readDomainFile } from "./formal-model.ts";
import { findRuleViolations } from "./shacl.ts";

export function findStatementsBreakingPlayersRules(playersData: string) {
  return findRuleViolations(
    loadTurtle(readDomainFile("contexts/players/shapes.ttl")),
    loadTurtle(readDomainFile("contexts/players/model.ttl"), playersData),
  );
}
