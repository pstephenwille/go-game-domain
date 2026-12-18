const ENTRY = /^\*\*(.+)\*\*:\n.+(?:\n_Avoid_: (.+))?$/gm;
const EXPLANATION_IN_PARENTHESES = /\s*\(.*?\)/g;

export interface GlossaryTerm {
  name: string;
  wordsToAvoid: string[];
}

function parseWordsToAvoid(avoidLine = "") {
  return avoidLine
    .replace(EXPLANATION_IN_PARENTHESES, "")
    .split(",")
    .map((word) => word.trim())
    .filter((word) => word !== "");
}

export function parseGlossaryTerms(glossary: string): GlossaryTerm[] {
  return [...glossary.matchAll(ENTRY)].map(([, name, avoidLine]) => ({
    name,
    wordsToAvoid: parseWordsToAvoid(avoidLine),
  }));
}
