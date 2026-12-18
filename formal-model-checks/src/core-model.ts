import {
  loadTurtle,
  readContextModules,
  readDomainFile,
} from "./formal-model.ts";

const VENDORED_GIST = "vendor/gist/14.1.0/gistCore14.1.0.ttl";

const ALIGNMENTS = `
  PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
  SELECT ?moduleClass ?upperClass
  WHERE { ?moduleClass rdfs:subClassOf ?upperClass }
  ORDER BY ?moduleClass
`;

const DECLARED_CLASSES = `
  PREFIX owl: <http://www.w3.org/2002/07/owl#>
  SELECT ?class WHERE { ?class a owl:Class }
`;

interface Binding {
  get(variable: string): { value: string };
}

export interface CoreAlignment {
  moduleClass: string;
  upperClass: string;
}

function readPublishedCore() {
  return readDomainFile("core-model.ttl");
}

function readPublishedClassSources() {
  return [
    ...readContextModules().map((contextModule) => contextModule.turtle),
    readDomainFile(VENDORED_GIST),
  ];
}

export function readCoreAlignments(
  core = readPublishedCore(),
): CoreAlignment[] {
  const bindings = loadTurtle(core).query(ALIGNMENTS) as Binding[];
  return bindings.map((binding) => ({
    moduleClass: binding.get("moduleClass").value,
    upperClass: binding.get("upperClass").value,
  }));
}

function readDeclaredClasses(classSources: string[]) {
  const bindings = loadTurtle(...classSources).query(
    DECLARED_CLASSES,
  ) as Binding[];
  return new Set(bindings.map((binding) => binding.get("class").value));
}

export function findAlignmentsToUnknownClasses(
  core = readPublishedCore(),
  classSources = readPublishedClassSources(),
) {
  const declaredClasses = readDeclaredClasses(classSources);
  const namedClasses = readCoreAlignments(core).flatMap((alignment) => [
    alignment.moduleClass,
    alignment.upperClass,
  ]);
  return [...new Set(namedClasses)].filter(
    (namedClass) => !declaredClasses.has(namedClass),
  );
}
