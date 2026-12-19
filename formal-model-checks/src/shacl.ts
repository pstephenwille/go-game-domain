import dataModel from "@rdfjs/data-model";
import datasetFactory from "@rdfjs/dataset";
import type { Store } from "oxigraph";
import { Validator } from "shacl-engine";
import { targetResolvers, validations } from "shacl-engine/sparql.js";

export interface RuleViolation {
  focus: string;
  rule: string;
}

function asDataset(store: Store) {
  return datasetFactory.dataset(store.match());
}

function byFocusThenRule(first: RuleViolation, second: RuleViolation) {
  return (
    first.focus.localeCompare(second.focus) ||
    first.rule.localeCompare(second.rule)
  );
}

export async function findRuleViolations(
  rules: Store,
  data: Store,
): Promise<RuleViolation[]> {
  const validator = new Validator(asDataset(rules), {
    factory: dataModel,
    targetResolvers,
    validations,
  });
  const report = await validator.validate({ dataset: asDataset(data) });
  return report.results
    .map((violation) => ({
      focus: violation.focusNode.value,
      rule: violation.message.map((message) => message.value).join(" "),
    }))
    .sort(byFocusThenRule);
}
