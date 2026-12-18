import datasetFactory from "@rdfjs/dataset";
import type { Store } from "oxigraph";
import SHACLValidator from "rdf-validate-shacl";

export interface RuleViolation {
  focus: string;
  rule: string;
}

function asDataset(store: Store) {
  return datasetFactory.dataset(store.match());
}

export async function findRuleViolations(
  rules: Store,
  data: Store,
): Promise<RuleViolation[]> {
  const report = await new SHACLValidator(asDataset(rules)).validate(
    asDataset(data),
  );
  return report.results.map((violation) => ({
    focus: violation.focusNode?.value ?? "",
    rule: violation.message.map((message) => message.value).join(" "),
  }));
}
