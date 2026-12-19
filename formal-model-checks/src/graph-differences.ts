import { loadTurtle } from "./formal-model.ts";

export interface GraphDifferences {
  missing: string[];
  unexpected: string[];
}

function readStatements(turtle: string) {
  return new Set(
    loadTurtle(turtle)
      .dump({ format: "application/n-quads" })
      .split("\n")
      .filter((statement) => statement !== ""),
  );
}

export function findGraphDifferences(
  actualTurtle: string,
  expectedTurtle: string,
): GraphDifferences {
  const actual = readStatements(actualTurtle);
  const expected = readStatements(expectedTurtle);
  return {
    missing: [...expected].filter((statement) => !actual.has(statement)).sort(),
    unexpected: [...actual]
      .filter((statement) => !expected.has(statement))
      .sort(),
  };
}
