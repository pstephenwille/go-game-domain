import { loadTurtle } from "./formal-model.ts";

const MODULE_IMPORTS = `
  PREFIX owl: <http://www.w3.org/2002/07/owl#>
  SELECT ?module ?versionIri ?imported WHERE {
    ?module a owl:Ontology .
    OPTIONAL { ?module owl:versionIRI ?versionIri }
    OPTIONAL { ?module owl:imports ?imported }
  }
`;

interface Binding {
  get(variable: string): { value: string } | undefined;
}

interface ModuleDeclaration {
  module: string;
  versionIri: string;
  importedVersionIris: string[];
}

function readModuleDeclaration(moduleTurtle: string): ModuleDeclaration {
  const bindings = loadTurtle(moduleTurtle).query(MODULE_IMPORTS) as Binding[];
  return {
    module: bindings[0]?.get("module")?.value ?? "",
    versionIri: bindings[0]?.get("versionIri")?.value ?? "",
    importedVersionIris: bindings.flatMap(
      (binding) => binding.get("imported")?.value ?? [],
    ),
  };
}

function readDependencies(modules: string[]) {
  const declarations = modules.map(readModuleDeclaration);
  const moduleByVersionIri = new Map(
    declarations.map((declaration) => [
      declaration.versionIri,
      declaration.module,
    ]),
  );
  return new Map(
    declarations.map((declaration) => [
      declaration.module,
      declaration.importedVersionIris.flatMap(
        (versionIri) => moduleByVersionIri.get(versionIri) ?? [],
      ),
    ]),
  );
}

function findCycleBackTo(
  start: string,
  dependencies: Map<string, string[]>,
  path: string[],
): string[] | undefined {
  for (const dependency of dependencies.get(path.at(-1) ?? "") ?? []) {
    if (dependency === start) return [...path, start];
    if (path.includes(dependency)) continue;
    const cycle = findCycleBackTo(start, dependencies, [...path, dependency]);
    if (cycle) return cycle;
  }
  return undefined;
}

function isFirstAlphabetically(module: string, cycle: string[]) {
  return cycle.every((member) => module <= member);
}

export function findImportCycles(modules: string[]) {
  const dependencies = readDependencies(modules);
  return [...dependencies.keys()]
    .sort()
    .map((module) => findCycleBackTo(module, dependencies, [module]))
    .filter((cycle) => cycle !== undefined)
    .filter((cycle) => isFirstAlphabetically(cycle[0], cycle));
}
