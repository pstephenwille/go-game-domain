import { loadTurtle, readDomainFile } from "./formal-model.ts";
import { findRuleViolations } from "./shacl.ts";

export function findGovernanceViolations(moduleTurtle: string) {
  return findRuleViolations(
    loadTurtle(readDomainFile("governance-shapes.ttl")),
    loadTurtle(moduleTurtle),
  );
}
