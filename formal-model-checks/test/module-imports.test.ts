import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { findImportCycles } from "../src/module-imports.ts";
import { readPublishedModulesWithCore } from "../src/version-iris.ts";

const PREFIXES = `
  @prefix owl: <http://www.w3.org/2002/07/owl#> .
`;

const playersImportingNothing = `${PREFIXES}
  <https://go.swille.site/domain/players> a owl:Ontology ;
    owl:versionIRI <https://go.swille.site/domain/0.17.3/players> .`;

const gameplayImportingPlayers = `${PREFIXES}
  <https://go.swille.site/domain/gameplay> a owl:Ontology ;
    owl:versionIRI <https://go.swille.site/domain/0.17.3/gameplay> ;
    owl:imports <https://go.swille.site/domain/0.17.3/players> .`;

describe("A module of the formal model that imports another", () => {
  describe("the modules it depends on through its imports", () => {
    it("can be upstream of it in the context map, which follows the governance rules", () => {
      assert.deepEqual(
        findImportCycles([playersImportingNothing, gameplayImportingPlayers]),
        [],
      );
    });

    it("can't include itself, through a module that imports it back", () => {
      const playersImportingGameplay = `${PREFIXES}
        <https://go.swille.site/domain/players> a owl:Ontology ;
          owl:versionIRI <https://go.swille.site/domain/0.17.3/players> ;
          owl:imports <https://go.swille.site/domain/0.17.3/gameplay> .`;

      assert.deepEqual(
        findImportCycles([playersImportingGameplay, gameplayImportingPlayers]),
        [
          [
            "https://go.swille.site/domain/gameplay",
            "https://go.swille.site/domain/players",
            "https://go.swille.site/domain/gameplay",
          ],
        ],
      );
    });
  });
});

describe("The published modules and core of the formal model", () => {
  it("import one another without a cycle", () => {
    assert.deepEqual(
      findImportCycles(readPublishedModulesWithCore().modules),
      [],
    );
  });
});
