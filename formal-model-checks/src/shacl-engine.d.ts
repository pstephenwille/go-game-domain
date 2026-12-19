declare module "shacl-engine" {
  import type { DataFactory, DatasetCore, Literal } from "@rdfjs/types";

  interface ValidationResult {
    focusNode: { value: string };
    message: Literal[];
  }

  interface ValidationReport {
    results: ValidationResult[];
  }

  export class Validator {
    constructor(
      shapes: DatasetCore,
      options: {
        factory: DataFactory;
        targetResolvers?: unknown;
        validations?: unknown;
      },
    );
    validate(data: { dataset: DatasetCore }): Promise<ValidationReport>;
  }
}

declare module "shacl-engine/sparql.js" {
  export const targetResolvers: unknown;
  export const validations: unknown;
}

declare module "@rdfjs/data-model" {
  import type { DataFactory } from "@rdfjs/types";

  const dataModel: DataFactory;
  export default dataModel;
}
