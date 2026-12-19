import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readContextModules } from "../src/formal-model.ts";
import { findGovernanceViolations } from "../src/governance-rules.ts";

const PREFIXES = `
  @prefix owl: <http://www.w3.org/2002/07/owl#> .
  @prefix skos: <http://www.w3.org/2004/02/skos/core#> .
  @prefix gameplay: <https://go.swille.site/domain/gameplay#> .
  @prefix players: <https://go.swille.site/domain/players#> .
`;

const NAMES_ITS_GLOSSARY_TERM =
  "Every class names its glossary term with exactly one skos:prefLabel";

describe("A class in a context's module of the formal model", () => {
  describe("its name for the glossary term", () => {
    it("can be a single skos:prefLabel, which follows the governance rules", async () => {
      const module = `${PREFIXES}
        gameplay:Move a owl:Class ; skos:prefLabel "Move" .`;

      assert.deepEqual(await findGovernanceViolations(module), []);
    });

    it("can't be missing, which breaks the governance rules", async () => {
      const module = `${PREFIXES}
        gameplay:Move a owl:Class .`;

      assert.deepEqual(await findGovernanceViolations(module), [
        {
          focus: "https://go.swille.site/domain/gameplay#Move",
          rule: NAMES_ITS_GLOSSARY_TERM,
        },
      ]);
    });

    it("can't be given twice, which breaks the governance rules", async () => {
      const module = `${PREFIXES}
        gameplay:Move a owl:Class ; skos:prefLabel "Move", "Turn" .`;

      assert.deepEqual(await findGovernanceViolations(module), [
        {
          focus: "https://go.swille.site/domain/gameplay#Move",
          rule: NAMES_ITS_GLOSSARY_TERM,
        },
      ]);
    });
  });
});

describe("A property in a context's module of the formal model", () => {
  describe("its name for a glossary term", () => {
    it("can be a single skos:prefLabel, which follows the governance rules", async () => {
      const module = `${PREFIXES}
        players:playerName a owl:DatatypeProperty ; skos:prefLabel "Player Name" .`;

      assert.deepEqual(await findGovernanceViolations(module), []);
    });

    it("can be missing, since a property need not name a glossary term", async () => {
      const module = `${PREFIXES}
        players:createdBy a owl:ObjectProperty .`;

      assert.deepEqual(await findGovernanceViolations(module), []);
    });

    it("can't be given twice, which breaks the governance rules", async () => {
      const module = `${PREFIXES}
        players:playerName a owl:DatatypeProperty ;
          skos:prefLabel "Player Name", "Display Name" .`;

      assert.deepEqual(await findGovernanceViolations(module), [
        {
          focus: "https://go.swille.site/domain/players#playerName",
          rule: "A property names at most one glossary term with skos:prefLabel",
        },
      ]);
    });
  });
});

describe("The published modules of the formal model", () => {
  for (const contextModule of readContextModules()) {
    it(`follow every governance rule: ${contextModule.context}`, async () => {
      assert.deepEqual(
        await findGovernanceViolations(contextModule.turtle),
        [],
      );
    });
  }
});
