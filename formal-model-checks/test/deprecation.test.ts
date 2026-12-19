import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { findDeprecatedTermsDueForDeletion } from "../src/deprecation.ts";
import { readPublishedModulesWithCore } from "../src/version-iris.ts";

const deprecatedInPatchRelease = `
  @prefix dcterms: <http://purl.org/dc/terms/> .
  @prefix gameplay: <https://go.swille.site/domain/gameplay#> .
  @prefix governance: <https://go.swille.site/domain/governance#> .
  @prefix owl: <http://www.w3.org/2002/07/owl#> .
  @prefix players: <https://go.swille.site/domain/players#> .

  players:startsGame a owl:ObjectProperty ;
    owl:deprecated true ;
    dcterms:isReplacedBy gameplay:startedBy ;
    governance:deprecatedIn "0.17.3" .
`;

describe("A term deprecated in a release of the package", () => {
  describe("staying in the formal model", () => {
    it("can last through later patch releases of the same minor version", () => {
      assert.deepEqual(
        findDeprecatedTermsDueForDeletion("0.17.4", [deprecatedInPatchRelease]),
        [],
      );
    });

    it("can't last into the next minor release, where it is deleted", () => {
      assert.deepEqual(
        findDeprecatedTermsDueForDeletion("0.18.0", [deprecatedInPatchRelease]),
        [
          {
            term: "https://go.swille.site/domain/players#startsGame",
            deprecatedIn: "0.17.3",
          },
        ],
      );
    });
  });
});

describe("The published modules and core of the formal model", () => {
  it("hold no deprecated term that is due for deletion", () => {
    const { packageVersion, modules } = readPublishedModulesWithCore();

    assert.deepEqual(
      findDeprecatedTermsDueForDeletion(packageVersion, modules),
      [],
    );
  });
});
