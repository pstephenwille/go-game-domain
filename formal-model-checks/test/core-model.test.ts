import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  findAlignmentsToUnknownClasses,
  findModulePropertiesEqualToInversesOfGist,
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
  @prefix gameplay: <https://go.swille.site/domain/gameplay#> .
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
  const stringModule = `${PREFIXES}
    gameplay:hasStone a owl:ObjectProperty ;
      rdfs:domain gameplay:String ;
      rdfs:range gameplay:Stone .`;
  const upperOntologyWithMembers = `${PREFIXES}
    gist:isMemberOf a owl:ObjectProperty .`;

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

    it("can be under the inverse of a property gist defines", () => {
      const core = `${PREFIXES}
        gameplay:hasStone rdfs:subPropertyOf [ owl:inverseOf gist:isMemberOf ] .`;

      assert.deepEqual(
        findPropertyAlignmentsToUnknownProperties(core, [
          stringModule,
          upperOntologyWithMembers,
        ]),
        [],
      );
    });

    it("can't be under the inverse of a property gist doesn't define", () => {
      const core = `${PREFIXES}
        gameplay:hasStone rdfs:subPropertyOf [ owl:inverseOf gist:isPieceOf ] .`;

      assert.deepEqual(
        findPropertyAlignmentsToUnknownProperties(core, [
          stringModule,
          upperOntologyWithMembers,
        ]),
        ["https://w3id.org/semanticarts/ns/ontology/gist/isPieceOf"],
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

describe("A module property that relates things the other way round to a gist property", () => {
  describe("its alignment to that gist property", () => {
    it("can be under the gist property's inverse, which keeps the module's domain and range to itself", () => {
      const core = `${PREFIXES}
        gameplay:hasStone rdfs:subPropertyOf [ owl:inverseOf gist:isMemberOf ] .`;

      assert.deepEqual(findModulePropertiesEqualToInversesOfGist(core), []);
    });

    it("can't be the exact inverse, which would make every member of anything in gist a Stone", () => {
      const core = `${PREFIXES} gameplay:hasStone owl:inverseOf gist:isMemberOf .`;

      assert.deepEqual(findModulePropertiesEqualToInversesOfGist(core), [
        "https://go.swille.site/domain/gameplay#hasStone",
      ]);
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
        moduleClass: "https://go.swille.site/domain/gameplay#Board",
        upperClass: "https://w3id.org/semanticarts/ns/ontology/gist/Network",
      },
      {
        moduleClass: "https://go.swille.site/domain/gameplay#BoardSize",
        upperClass: "https://w3id.org/semanticarts/ns/ontology/gist/Category",
      },
      {
        moduleClass: "https://go.swille.site/domain/gameplay#Color",
        upperClass: "https://w3id.org/semanticarts/ns/ontology/gist/Category",
      },
      {
        moduleClass: "https://go.swille.site/domain/gameplay#Game",
        upperClass: "https://w3id.org/semanticarts/ns/ontology/gist/Event",
      },
      {
        moduleClass: "https://go.swille.site/domain/gameplay#GameHistory",
        upperClass: "https://w3id.org/semanticarts/ns/ontology/gist/Collection",
      },
      {
        moduleClass: "https://go.swille.site/domain/gameplay#GameRecord",
        upperClass: "https://w3id.org/semanticarts/ns/ontology/gist/Content",
      },
      {
        moduleClass: "https://go.swille.site/domain/gameplay#Move",
        upperClass: "https://w3id.org/semanticarts/ns/ontology/gist/Event",
      },
      {
        moduleClass: "https://go.swille.site/domain/gameplay#Notification",
        upperClass: "https://w3id.org/semanticarts/ns/ontology/gist/Message",
      },
      {
        moduleClass: "https://go.swille.site/domain/gameplay#Point",
        upperClass:
          "https://w3id.org/semanticarts/ns/ontology/gist/NetworkNode",
      },
      {
        moduleClass: "https://go.swille.site/domain/gameplay#Replay",
        upperClass: "https://w3id.org/semanticarts/ns/ontology/gist/Event",
      },
      {
        moduleClass: "https://go.swille.site/domain/gameplay#Round",
        upperClass: "https://w3id.org/semanticarts/ns/ontology/gist/Event",
      },
      {
        moduleClass: "https://go.swille.site/domain/gameplay#Rule",
        upperClass:
          "https://w3id.org/semanticarts/ns/ontology/gist/Specification",
      },
      {
        moduleClass: "https://go.swille.site/domain/gameplay#Ruleset",
        upperClass:
          "https://w3id.org/semanticarts/ns/ontology/gist/Specification",
      },
      {
        moduleClass: "https://go.swille.site/domain/gameplay#Score",
        upperClass: "https://w3id.org/semanticarts/ns/ontology/gist/Magnitude",
      },
      {
        moduleClass: "https://go.swille.site/domain/gameplay#ScoringMethod",
        upperClass:
          "https://w3id.org/semanticarts/ns/ontology/gist/Specification",
      },
      {
        moduleClass: "https://go.swille.site/domain/gameplay#Stone",
        upperClass:
          "https://w3id.org/semanticarts/ns/ontology/gist/PhysicalIdentifiableItem",
      },
      {
        moduleClass: "https://go.swille.site/domain/gameplay#String",
        upperClass: "https://w3id.org/semanticarts/ns/ontology/gist/Collection",
      },
      {
        moduleClass: "https://go.swille.site/domain/gameplay#Turn",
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
        moduleClass: "https://go.swille.site/domain/players#Decline",
        upperClass: "https://w3id.org/semanticarts/ns/ontology/gist/Event",
      },
      {
        moduleClass: "https://go.swille.site/domain/players#Player",
        upperClass: "https://w3id.org/semanticarts/ns/ontology/gist/Person",
      },
    ]);
  });

  it("makes no module property the exact inverse of a gist property", () => {
    assert.deepEqual(findModulePropertiesEqualToInversesOfGist(), []);
  });

  it("places properties under the gist properties they specialize, or under their inverses", () => {
    assert.deepEqual(readCorePropertyAlignments(), [
      {
        moduleProperty: "https://go.swille.site/domain/gameplay#aboutGame",
        relation: "subPropertyOf",
        upperProperty: "https://w3id.org/semanticarts/ns/ontology/gist/isAbout",
      },
      {
        moduleProperty: "https://go.swille.site/domain/gameplay#aboutRematch",
        relation: "subPropertyOf",
        upperProperty: "https://w3id.org/semanticarts/ns/ontology/gist/isAbout",
      },
      {
        moduleProperty: "https://go.swille.site/domain/gameplay#adjacentTo",
        relation: "subPropertyOf",
        upperProperty:
          "https://w3id.org/semanticarts/ns/ontology/gist/isConnectedTo",
      },
      {
        moduleProperty: "https://go.swille.site/domain/gameplay#blackPlayer",
        relation: "subPropertyOf",
        upperProperty:
          "https://w3id.org/semanticarts/ns/ontology/gist/hasParty",
      },
      {
        moduleProperty: "https://go.swille.site/domain/gameplay#boardSize",
        relation: "subPropertyOf",
        upperProperty:
          "https://w3id.org/semanticarts/ns/ontology/gist/isCategorizedBy",
      },
      {
        moduleProperty: "https://go.swille.site/domain/gameplay#follows",
        relation: "subPropertyOfInverse",
        upperProperty:
          "https://w3id.org/semanticarts/ns/ontology/gist/precedesDirectly",
      },
      {
        moduleProperty: "https://go.swille.site/domain/gameplay#hasEndedGame",
        relation: "subPropertyOfInverse",
        upperProperty:
          "https://w3id.org/semanticarts/ns/ontology/gist/isMemberOf",
      },
      {
        moduleProperty: "https://go.swille.site/domain/gameplay#hasStone",
        relation: "subPropertyOfInverse",
        upperProperty:
          "https://w3id.org/semanticarts/ns/ontology/gist/isMemberOf",
      },
      {
        moduleProperty: "https://go.swille.site/domain/gameplay#madeAt",
        relation: "subPropertyOf",
        upperProperty:
          "https://w3id.org/semanticarts/ns/ontology/gist/actualEndMicrosecond",
      },
      {
        moduleProperty: "https://go.swille.site/domain/gameplay#madeInTurn",
        relation: "subPropertyOf",
        upperProperty:
          "https://w3id.org/semanticarts/ns/ontology/gist/isPartOf",
      },
      {
        moduleProperty: "https://go.swille.site/domain/gameplay#moveNumber",
        relation: "subPropertyOf",
        upperProperty:
          "https://w3id.org/semanticarts/ns/ontology/gist/sequence",
      },
      {
        moduleProperty: "https://go.swille.site/domain/gameplay#moveOfGame",
        relation: "subPropertyOf",
        upperProperty:
          "https://w3id.org/semanticarts/ns/ontology/gist/isPartOf",
      },
      {
        moduleProperty: "https://go.swille.site/domain/gameplay#notifies",
        relation: "subPropertyOf",
        upperProperty:
          "https://w3id.org/semanticarts/ns/ontology/gist/hasRecipient",
      },
      {
        moduleProperty: "https://go.swille.site/domain/gameplay#roundOfGame",
        relation: "subPropertyOf",
        upperProperty:
          "https://w3id.org/semanticarts/ns/ontology/gist/isPartOf",
      },
      {
        moduleProperty: "https://go.swille.site/domain/gameplay#startedAt",
        relation: "subPropertyOf",
        upperProperty:
          "https://w3id.org/semanticarts/ns/ontology/gist/actualStartMicrosecond",
      },
      {
        moduleProperty: "https://go.swille.site/domain/gameplay#turnOfRound",
        relation: "subPropertyOf",
        upperProperty:
          "https://w3id.org/semanticarts/ns/ontology/gist/isPartOf",
      },
      {
        moduleProperty: "https://go.swille.site/domain/gameplay#whitePlayer",
        relation: "subPropertyOf",
        upperProperty:
          "https://w3id.org/semanticarts/ns/ontology/gist/hasParty",
      },
      {
        moduleProperty: "https://go.swille.site/domain/gameplay#winner",
        relation: "subPropertyOf",
        upperProperty:
          "https://w3id.org/semanticarts/ns/ontology/gist/hasParty",
      },
      {
        moduleProperty: "https://go.swille.site/domain/players#createdAt",
        relation: "subPropertyOf",
        upperProperty:
          "https://w3id.org/semanticarts/ns/ontology/gist/actualStartMicrosecond",
      },
      {
        moduleProperty: "https://go.swille.site/domain/players#createdBy",
        relation: "subPropertyOf",
        upperProperty:
          "https://w3id.org/semanticarts/ns/ontology/gist/hasParty",
      },
      {
        moduleProperty: "https://go.swille.site/domain/players#playerName",
        relation: "subPropertyOf",
        upperProperty: "https://w3id.org/semanticarts/ns/ontology/gist/name",
      },
    ]);
  });

  it("names only properties the modules and the vendored gist define", () => {
    assert.deepEqual(findPropertyAlignmentsToUnknownProperties(), []);
  });
});
