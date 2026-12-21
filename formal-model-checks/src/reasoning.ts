import { mkdirSync, rmSync } from "node:fs";
import { loadTurtle } from "./formal-model.ts";

const INCONSISTENT = "The ontology is inconsistent";
const UNSATISFIABLE_CLASS = /unsatisfiable: (\S+)/g;

const ONTOLOGY_AND_VERSION_IRIS = `
  PREFIX owl: <http://www.w3.org/2002/07/owl#>
  SELECT ?ontology ?versionIri WHERE { ?ontology a owl:Ontology ; owl:versionIRI ?versionIri }
`;

export interface ReasonerVerdict {
  verdict: "consistent" | "inconsistent" | "unsatisfiable";
  unsatisfiableClasses: string[];
}

export interface OntologyFile {
  path: string;
  turtle: string;
}

export interface ImportCatalogEntry {
  ontologyIri: string;
  path: string;
}

interface Binding {
  get(variable: "ontology" | "versionIri"): { value: string };
}

export function readReasonerVerdict(
  output: string,
  exitCode: number,
): ReasonerVerdict {
  if (exitCode === 0) {
    return { verdict: "consistent", unsatisfiableClasses: [] };
  }
  if (output.includes(INCONSISTENT)) {
    return { verdict: "inconsistent", unsatisfiableClasses: [] };
  }
  const unsatisfiableClasses = [...output.matchAll(UNSATISFIABLE_CLASS)].map(
    ([, unsatisfiableClass]) => unsatisfiableClass,
  );
  if (unsatisfiableClasses.length > 0) {
    return { verdict: "unsatisfiable", unsatisfiableClasses };
  }
  throw new Error(`ROBOT failed without a reasoning verdict:\n${output}`);
}

function readOntologyIris({ path, turtle }: OntologyFile) {
  const [binding] = loadTurtle(turtle).query(
    ONTOLOGY_AND_VERSION_IRIS,
  ) as Binding[];
  if (!binding) {
    throw new Error(
      `${path} declares no owl:versionIRI, so ROBOT can't resolve imports of it`,
    );
  }
  return [binding.get("ontology").value, binding.get("versionIri").value];
}

export function readImportCatalogEntries(
  ontologyFiles: OntologyFile[],
): ImportCatalogEntry[] {
  return ontologyFiles.flatMap((ontologyFile) =>
    readOntologyIris(ontologyFile).map((ontologyIri) => ({
      ontologyIri,
      path: ontologyFile.path,
    })),
  );
}

/**
 * The modules import each other by version IRI, which isn't served on the
 * web, so ROBOT needs a catalog pointing each IRI at its file.
 */
export function writeImportCatalog(
  entries: ImportCatalogEntry[],
  repoFolder: string,
) {
  const uris = entries.map(
    ({ ontologyIri, path }) =>
      `  <uri name="${ontologyIri}" uri="${repoFolder}/${path}"/>\n`,
  );
  return `<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<catalog prefer="public" xmlns="urn:oasis:names:tc:entity:xmlns:xml:catalog">
${uris.join("")}</catalog>
`;
}

const CORE_MODEL_IRI = "https://go.swille.site/domain/core";

/**
 * ROBOT parses each file on its own, so statements that don't import the
 * formal model would read its object properties as annotations, which carry
 * no meaning a reasoner could contradict.
 */
export function writeStatementsImportingTheModel(
  ontologyIri: string,
  statements: string,
) {
  return `<${ontologyIri}> a <http://www.w3.org/2002/07/owl#Ontology> ;
  <http://www.w3.org/2002/07/owl#imports> <${CORE_MODEL_IRI}> .
${statements}`;
}

/**
 * ROBOT writes an explanation only when a check fails, so a file left from an
 * earlier run would look like a current failure.
 */
export function clearWorkingFolder(workingFolder: string) {
  rmSync(workingFolder, { recursive: true, force: true });
  mkdirSync(workingFolder, { recursive: true });
}
