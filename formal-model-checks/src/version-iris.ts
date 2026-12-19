import {
  loadTurtle,
  readContextModules,
  readDomainFile,
} from "./formal-model.ts";

const MODULE_BASE = "https://go.swille.site/domain/";

const MODULES_AND_VERSIONS = `
  PREFIX owl: <http://www.w3.org/2002/07/owl#>
  SELECT ?module ?versionIri WHERE {
    ?module a owl:Ontology .
    OPTIONAL { ?module owl:versionIRI ?versionIri }
  }
`;

interface Binding {
  get(variable: string): { value: string } | undefined;
}

export interface ModuleWithAnotherVersion {
  module: string;
  versionIri: string;
}

function expectedVersionIri(module: string, packageVersion: string) {
  const moduleName = module.replace(MODULE_BASE, "");
  return `${MODULE_BASE}${packageVersion}/${moduleName}`;
}

export function findModulesWithAnotherVersion(
  packageVersion: string,
  modules: string[],
): ModuleWithAnotherVersion[] {
  return modules.flatMap((moduleTurtle) => {
    const bindings = loadTurtle(moduleTurtle).query(
      MODULES_AND_VERSIONS,
    ) as Binding[];
    return bindings
      .map((binding) => ({
        module: binding.get("module")?.value ?? "",
        versionIri: binding.get("versionIri")?.value ?? "",
      }))
      .filter(
        ({ module, versionIri }) =>
          versionIri !== expectedVersionIri(module, packageVersion),
      );
  });
}

export function readPublishedModulesWithCore() {
  const packageVersion: string = JSON.parse(
    readDomainFile("package.json"),
  ).version;
  return {
    packageVersion,
    modules: [
      readDomainFile("core-model.ttl"),
      ...readContextModules().map((contextModule) => contextModule.turtle),
    ],
  };
}
