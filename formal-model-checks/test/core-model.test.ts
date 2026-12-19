import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  findAlignmentsToUnknownClasses,
  findPropertyAlignmentsToUnknownProperties,
  findTopLevelClassesWithoutUpperClass,
  readCoreAlignments,
  readCorePropertyAlignments,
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

describe("A property alignment in the core of the formal model", () => {
  const playersModule = `${PREFIXES}
    players:playerName a owl:DatatypeProperty .`;
  const upperOntology = `${PREFIXES}
    gist:name a owl:DatatypeProperty .`;

  describe("the module property it places under an upper ontology property", () => {
    it("can be a property a module defines, under a property gist defines", () => {
      const core = `${PREFIXES} players:playerName rdfs:subPropertyOf gist:name .`;

      assert.deepEqual(
        findPropertyAlignmentsToUnknownProperties(core, [
          playersModule,
          upperOntology,
        ]),
        [],
      );
    });

    it("can't be under a property gist doesn't define", () => {
      const core = `${PREFIXES} players:playerName rdfs:subPropertyOf gist:nickname .`;

      assert.deepEqual(
        findPropertyAlignmentsToUnknownProperties(core, [
          playersModule,
          upperOntology,
        ]),
        ["https://w3id.org/semanticarts/ns/ontology/gist/nickname"],
      );
    });
  });
});

describe("A top-level class, which has no parent in its own module", () => {
  const playersModule = `${PREFIXES}
    players:Player a owl:Class .
    players:Challenge a owl:Class .
    players:PendingChallenge a owl:Class ; rdfs:subClassOf players:Challenge .`;

  describe("its parent in the upper ontology", () => {
    it("can be a gist class the core aligns it under, which follows the governance rules", () => {
      const core = `${PREFIXES}
        players:Player rdfs:subClassOf gist:Person .
        players:Challenge rdfs:subClassOf gist:Commitment .`;

      assert.deepEqual(
        findTopLevelClassesWithoutUpperClass(core, [playersModule]),
        [],
      );
    });

    it("can't be missing, which breaks the governance rules", () => {
      const core = `${PREFIXES} players:Player rdfs:subClassOf gist:Person .`;

      assert.deepEqual(
        findTopLevelClassesWithoutUpperClass(core, [playersModule]),
        ["https://go.swille.site/domain/players#Challenge"],
      );
    });
  });
});

describe("The published core of the formal model", () => {
  it("gives every top-level class a parent in gist", () => {
    assert.deepEqual(findTopLevelClassesWithoutUpperClass(), []);
  });

  it("names only classes the modules and the vendored gist define", () => {
    assert.deepEqual(findAlignmentsToUnknownClasses(), []);
  });

  it("places each top-level class under the gist class for its kind of thing", () => {
    assert.deepEqual(readCoreAlignments(), [
      {
        moduleClass: "https://go.swille.site/domain/gameplay#Color",
        upperClass: "https://w3id.org/semanticarts/ns/ontology/gist/Category",
      },
      {
        moduleClass: "https://go.swille.site/domain/gameplay#Game",
        upperClass: "https://w3id.org/semanticarts/ns/ontology/gist/Event",
      },
      {
        moduleClass: "https://go.swille.site/domain/gameplay#Move",
        upperClass: "https://w3id.org/semanticarts/ns/ontology/gist/Event",
      },
      {
        moduleClass: "https://go.swille.site/domain/players#Cancellation",
        upperClass: "https://w3id.org/semanticarts/ns/ontology/gist/Event",
      },
      {
        moduleClass: "https://go.swille.site/domain/players#Challenge",
        upperClass: "https://w3id.org/semanticarts/ns/ontology/gist/Commitment",
      },
      {
        moduleClass: "https://go.swille.site/domain/players#ColorAssignment",
        upperClass: "https://w3id.org/semanticarts/ns/ontology/gist/Event",
      },
      {
        moduleClass: "https://go.swille.site/domain/players#Player",
        upperClass: "https://w3id.org/semanticarts/ns/ontology/gist/Person",
      },
    ]);
  });

  it("places Player Name under gist's name", () => {
    assert.deepEqual(readCorePropertyAlignments(), [
      {
        moduleProperty: "https://go.swille.site/domain/players#playerName",
        upperProperty: "https://w3id.org/semanticarts/ns/ontology/gist/name",
      },
    ]);
  });

  it("names only properties the modules and the vendored gist define", () => {
    assert.deepEqual(findPropertyAlignmentsToUnknownProperties(), []);
  });
});
