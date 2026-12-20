import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  readContextModules,
  readContextNames,
  readDomainFile,
} from "../src/formal-model.ts";
import {
  findModeledTermsDisagreeingWithGlossary,
  findTermsNotModeled,
} from "../src/glossary-agreement.ts";

const CONTEXTS_MODELED_IN_FULL = ["players"];

const GLOSSARY = `# Players

**Player**:
A person with an account on the site.
_Avoid_: User (the identity service's term), member

**Player Name**:
The name a Player chooses for other Players to see.
_Avoid_: Display name, username

**Guest Access**:
The kind of access a visitor without an account has.
_Avoid_: Anonymous
`;

const PREFIXES = `
  @prefix owl: <http://www.w3.org/2002/07/owl#> .
  @prefix skos: <http://www.w3.org/2004/02/skos/core#> .
  @prefix players: <https://go.swille.site/domain/players#> .
`;

describe("A class in a context's module of the formal model", () => {
  describe("the glossary term its skos:prefLabel names", () => {
    it("can be a term in its context's glossary, which agrees with the glossary", () => {
      const module = `${PREFIXES}
        players:Player a owl:Class ; skos:prefLabel "Player" .`;

      assert.deepEqual(
        findModeledTermsDisagreeingWithGlossary(GLOSSARY, module),
        [],
      );
    });

    it("can't be missing from its context's glossary", () => {
      const module = `${PREFIXES}
        players:Friend a owl:Class ; skos:prefLabel "Friend" .`;

      assert.deepEqual(
        findModeledTermsDisagreeingWithGlossary(GLOSSARY, module),
        [{ label: "Friend", problem: "names no term in the glossary" }],
      );
    });

    it("can't be a word the glossary says to avoid", () => {
      const module = `${PREFIXES}
        players:Member a owl:Class ; skos:prefLabel "Member" .`;

      assert.deepEqual(
        findModeledTermsDisagreeingWithGlossary(GLOSSARY, module),
        [
          {
            label: "Member",
            problem: "names a word the glossary says to avoid for Player",
          },
        ],
      );
    });
  });
});

describe("A property in a context's module of the formal model", () => {
  describe("the glossary term its skos:prefLabel names", () => {
    it("can be a term in its context's glossary, which agrees with the glossary", () => {
      const module = `${PREFIXES}
        players:playerName a owl:DatatypeProperty ; skos:prefLabel "Player Name" .`;

      assert.deepEqual(
        findModeledTermsDisagreeingWithGlossary(GLOSSARY, module),
        [],
      );
    });

    it("can't be a word the glossary says to avoid", () => {
      const module = `${PREFIXES}
        players:username a owl:DatatypeProperty ; skos:prefLabel "Username" .`;

      assert.deepEqual(
        findModeledTermsDisagreeingWithGlossary(GLOSSARY, module),
        [
          {
            label: "Username",
            problem: "names a word the glossary says to avoid for Player Name",
          },
        ],
      );
    });

    it("can go without a skos:prefLabel, since it then names no glossary term", () => {
      const module = `${PREFIXES}
        players:createdBy a owl:ObjectProperty .`;

      assert.deepEqual(
        findModeledTermsDisagreeingWithGlossary(GLOSSARY, module),
        [],
      );
    });
  });
});

describe("A named individual in a context's module of the formal model", () => {
  describe("the glossary term its skos:prefLabel names", () => {
    it("can be a term in its context's glossary, which agrees with the glossary", () => {
      const module = `${PREFIXES}
        players:GuestAccess a players:Access ; skos:prefLabel "Guest Access" .`;

      assert.deepEqual(
        findModeledTermsDisagreeingWithGlossary(GLOSSARY, module),
        [],
      );
    });

    it("can't be a word the glossary says to avoid", () => {
      const module = `${PREFIXES}
        players:Anonymous a players:Access ; skos:prefLabel "Anonymous" .`;

      assert.deepEqual(
        findModeledTermsDisagreeingWithGlossary(GLOSSARY, module),
        [
          {
            label: "Anonymous",
            problem: "names a word the glossary says to avoid for Guest Access",
          },
        ],
      );
    });
  });
});

describe("A term in a context's glossary", () => {
  describe("the class, property or named individual that models it", () => {
    it("can be a class, a property or a named individual, which leaves nothing unmodeled", () => {
      const module = `${PREFIXES}
        players:Player a owl:Class ; skos:prefLabel "Player" .
        players:playerName a owl:DatatypeProperty ; skos:prefLabel "Player Name" .
        players:GuestAccess a players:Access ; skos:prefLabel "Guest Access" .`;

      assert.deepEqual(findTermsNotModeled(GLOSSARY, module), []);
    });

    it("can't be missing", () => {
      const module = `${PREFIXES}
        players:Player a owl:Class ; skos:prefLabel "Player" .`;

      assert.deepEqual(findTermsNotModeled(GLOSSARY, module), [
        "Player Name",
        "Guest Access",
      ]);
    });
  });
});

describe("The published formal model", () => {
  it("has a module for every context", () => {
    const modeledContexts = readContextModules().map(
      (contextModule) => contextModule.context,
    );

    assert.deepEqual(modeledContexts, readContextNames());
  });

  for (const contextModule of readContextModules()) {
    const glossary = readDomainFile(
      `contexts/${contextModule.context}/GLOSSARY.md`,
    );
    const isModeledInFull = CONTEXTS_MODELED_IN_FULL.includes(
      contextModule.context,
    );

    it(`names only terms its glossary defines: ${contextModule.context}`, () => {
      assert.deepEqual(
        findModeledTermsDisagreeingWithGlossary(glossary, contextModule.turtle),
        [],
      );
    });

    it(`models every term its glossary defines: ${contextModule.context}`, {
      skip: !isModeledInFull && "the model doesn't cover this context yet",
    }, () => {
      assert.deepEqual(findTermsNotModeled(glossary, contextModule.turtle), []);
    });
  }
});
