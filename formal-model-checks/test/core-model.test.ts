import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  findAlignmentsToUnknownClasses,
  readCoreAlignments,
} from "../src/core-model.ts";

const PREFIXES = `
  @prefix gist: <https://w3id.org/semanticarts/ns/ontology/gist/> .
  @prefix owl: <http://www.w3.org/2002/07/owl#> .
  @prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .
  @prefix players: <https://go.swille.site/domain/players#> .
`;

const PLAYERS_MODULE = `${PREFIXES} players:Player a owl:Class .`;
const UPPER_ONTOLOGY = `${PREFIXES} gist:Person a owl:Class .`;

describe("An alignment in the core of the formal model", () => {
  describe("the module class it places under an upper ontology class", () => {
    it("can be a class a module defines, under a class gist defines", () => {
      const core = `${PREFIXES} players:Player rdfs:subClassOf gist:Person .`;

      assert.deepEqual(
        findAlignmentsToUnknownClasses(core, [PLAYERS_MODULE, UPPER_ONTOLOGY]),
        [],
      );
    });

    it("can't be a class no module defines", () => {
      const core = `${PREFIXES} players:Gamer rdfs:subClassOf gist:Person .`;

      assert.deepEqual(
        findAlignmentsToUnknownClasses(core, [PLAYERS_MODULE, UPPER_ONTOLOGY]),
        ["https://go.swille.site/domain/players#Gamer"],
      );
    });

    it("can't be under a class gist doesn't define", () => {
      const core = `${PREFIXES} players:Player rdfs:subClassOf gist:Human .`;

      assert.deepEqual(
        findAlignmentsToUnknownClasses(core, [PLAYERS_MODULE, UPPER_ONTOLOGY]),
        ["https://w3id.org/semanticarts/ns/ontology/gist/Human"],
      );
    });
  });
});

describe("The published core of the formal model", () => {
  it("names only classes the modules and the vendored gist define", () => {
    assert.deepEqual(findAlignmentsToUnknownClasses(), []);
  });

  it("places a Player under gist's Person and a Game under gist's Event", () => {
    assert.deepEqual(readCoreAlignments(), [
      {
        moduleClass: "https://go.swille.site/domain/gameplay#Game",
        upperClass: "https://w3id.org/semanticarts/ns/ontology/gist/Event",
      },
      {
        moduleClass: "https://go.swille.site/domain/players#Player",
        upperClass: "https://w3id.org/semanticarts/ns/ontology/gist/Person",
      },
    ]);
  });
});
