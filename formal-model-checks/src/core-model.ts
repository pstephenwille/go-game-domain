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

const PROPERTY_ALIGNMENTS = `
  PREFIX owl: <http://www.w3.org/2002/07/owl#>
  PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
  SELECT ?moduleProperty ?relation ?upperProperty WHERE {
    {
      ?moduleProperty rdfs:subPropertyOf ?upperProperty .
      BIND ("subPropertyOf" AS ?relation)
    } UNION {
      ?moduleProperty rdfs:subPropertyOf [ owl:inverseOf ?upperProperty ] .
      BIND ("subPropertyOfInverse" AS ?relation)
    }
    FILTER (isIRI(?upperProperty))
  }
  ORDER BY ?moduleProperty
`;

const EXACT_INVERSES = `
  PREFIX owl: <http://www.w3.org/2002/07/owl#>
  SELECT ?moduleProperty WHERE {
    ?moduleProperty owl:inverseOf ?upperProperty .
    FILTER (isIRI(?moduleProperty))
  }
  ORDER BY ?moduleProperty
`;

const DECLARED_PROPERTIES = `
  PREFIX owl: <http://www.w3.org/2002/07/owl#>
  SELECT ?property WHERE {
    VALUES ?kind { owl:ObjectProperty owl:DatatypeProperty }
    ?property a ?kind
  }
`;

const TOP_LEVEL_CLASSES = `
  PREFIX owl: <http://www.w3.org/2002/07/owl#>
  PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
  SELECT ?class WHERE {
    ?class a owl:Class .
    FILTER NOT EXISTS { ?class rdfs:subClassOf ?parent }
  }
  ORDER BY ?class
`;

interface Binding {
  get(variable: string): { value: string };
}

export interface CoreAlignment {
  moduleClass: string;
  upperClass: string;
}

export interface CorePropertyAlignment {
  moduleProperty: string;
  relation: "subPropertyOf" | "subPropertyOfInverse";
  upperProperty: string;
}

function readPublishedCore() {
  return readDomainFile("core-model.ttl");
}

function readPublishedTermSources() {
  return [...readPublishedModules(), readDomainFile(VENDORED_GIST)];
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
  classSources = readPublishedTermSources(),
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

function readPublishedModules() {
  return readContextModules().map((contextModule) => contextModule.turtle);
}

function readTopLevelClasses(moduleTurtle: string) {
  const bindings = loadTurtle(moduleTurtle).query(
    TOP_LEVEL_CLASSES,
  ) as Binding[];
  return bindings.map((binding) => binding.get("class").value);
}

export function findTopLevelClassesWithoutUpperClass(
  core = readPublishedCore(),
  modules = readPublishedModules(),
) {
  const alignedClasses = new Set(
    readCoreAlignments(core).map((alignment) => alignment.moduleClass),
  );
  return modules
    .flatMap(readTopLevelClasses)
    .filter((topLevelClass) => !alignedClasses.has(topLevelClass));
}

export function readCorePropertyAlignments(
  core = readPublishedCore(),
): CorePropertyAlignment[] {
  const bindings = loadTurtle(core).query(PROPERTY_ALIGNMENTS) as Binding[];
  return bindings.map((binding) => ({
    moduleProperty: binding.get("moduleProperty").value,
    relation: binding.get("relation")
      .value as CorePropertyAlignment["relation"],
    upperProperty: binding.get("upperProperty").value,
  }));
}

function readDeclaredProperties(propertySources: string[]) {
  const bindings = loadTurtle(...propertySources).query(
    DECLARED_PROPERTIES,
  ) as Binding[];
  return new Set(bindings.map((binding) => binding.get("property").value));
}

export function findPropertyAlignmentsToUnknownProperties(
  core = readPublishedCore(),
  propertySources = readPublishedTermSources(),
) {
  const declaredProperties = readDeclaredProperties(propertySources);
  const namedProperties = readCorePropertyAlignments(core).flatMap(
    (alignment) => [alignment.moduleProperty, alignment.upperProperty],
  );
  return [...new Set(namedProperties)].filter(
    (namedProperty) => !declaredProperties.has(namedProperty),
  );
}

/**
 * A module property declared as exactly the inverse of a gist property
 * passes its own domain and range on to every use of the gist property,
 * which HermiT found made three gist classes unsatisfiable.
 */
export function findModulePropertiesEqualToInversesOfGist(
  core = readPublishedCore(),
) {
  const bindings = loadTurtle(core).query(EXACT_INVERSES) as Binding[];
  return bindings.map((binding) => binding.get("moduleProperty").value);
}
