import { loadTurtle } from "./formal-model.ts";

const DEPRECATED_TERMS = `
  PREFIX governance: <https://go.swille.site/domain/governance#>
  PREFIX owl: <http://www.w3.org/2002/07/owl#>
  SELECT ?term ?deprecatedIn WHERE {
    ?term owl:deprecated true ; governance:deprecatedIn ?deprecatedIn .
  }
  ORDER BY ?term
`;

interface Binding {
  get(variable: string): { value: string };
}

export interface DeprecatedTerm {
  term: string;
  deprecatedIn: string;
}

function minorReleaseOf(version: string) {
  const [major, minor] = version.split(".");
  return `${major}.${minor}`;
}

export function findDeprecatedTermsDueForDeletion(
  packageVersion: string,
  modules: string[],
): DeprecatedTerm[] {
  const currentMinorRelease = minorReleaseOf(packageVersion);
  return modules
    .flatMap((moduleTurtle) =>
      (loadTurtle(moduleTurtle).query(DEPRECATED_TERMS) as Binding[]).map(
        (binding) => ({
          term: binding.get("term").value,
          deprecatedIn: binding.get("deprecatedIn").value,
        }),
      ),
    )
    .filter(
      (deprecated) =>
        minorReleaseOf(deprecated.deprecatedIn) !== currentMinorRelease,
    );
}
