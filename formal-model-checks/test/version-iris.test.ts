import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  findModulesWithAnotherVersion,
  readPublishedModulesWithCore,
} from "../src/version-iris.ts";

const PREFIXES = `
  @prefix owl: <http://www.w3.org/2002/07/owl#> .
`;

describe("A module of the formal model released in a version of the package", () => {
  describe("its version IRI", () => {
    it("can name that version, which follows the governance rules", () => {
      const module = `${PREFIXES}
        <https://go.swille.site/domain/players> a owl:Ontology ;
          owl:versionIRI <https://go.swille.site/domain/0.17.2/players> .`;

      assert.deepEqual(findModulesWithAnotherVersion("0.17.2", [module]), []);
    });

    it("can't name an earlier version", () => {
      const module = `${PREFIXES}
        <https://go.swille.site/domain/players> a owl:Ontology ;
          owl:versionIRI <https://go.swille.site/domain/0.17.1/players> .`;

      assert.deepEqual(findModulesWithAnotherVersion("0.17.2", [module]), [
        {
          module: "https://go.swille.site/domain/players",
          versionIri: "https://go.swille.site/domain/0.17.1/players",
        },
      ]);
    });

    it("can't be missing", () => {
      const module = `${PREFIXES}
        <https://go.swille.site/domain/players> a owl:Ontology .`;

      assert.deepEqual(findModulesWithAnotherVersion("0.17.2", [module]), [
        { module: "https://go.swille.site/domain/players", versionIri: "" },
      ]);
    });
  });
});

describe("The published modules and core of the formal model", () => {
  it("name the package's version in their version IRIs", () => {
    const { packageVersion, modules } = readPublishedModulesWithCore();

    assert.deepEqual(
      findModulesWithAnotherVersion(packageVersion, modules),
      [],
    );
  });
});
