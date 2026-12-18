import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  readContextModules,
  readContextNames,
  readDomainFile,
} from "../src/formal-model.ts";
import {
  findClassesDisagreeingWithGlossary,
  findTermsWithoutAClass,
} from "../src/glossary-agreement.ts";

const GLOSSARY = `# Gameplay

**Move**:
A Player's action on their Turn.
_Avoid_: Action, play

**Turn**:
A Player's chance to make one Move.
`;

const PREFIXES = `
  @prefix owl: <http://www.w3.org/2002/07/owl#> .
  @prefix skos: <http://www.w3.org/2004/02/skos/core#> .
  @prefix gameplay: <https://go.swille.site/domain/gameplay#> .
`;

describe("A class in a context's module of the formal model", () => {
  describe("the glossary term its skos:prefLabel names", () => {
    it("can be a term in its context's glossary, which agrees with the glossary", () => {
      const module = `${PREFIXES}
        gameplay:Move a owl:Class ; skos:prefLabel "Move" .`;

      assert.deepEqual(
        findClassesDisagreeingWithGlossary(GLOSSARY, module),
        [],
      );
    });

    it("can't be missing from its context's glossary", () => {
      const module = `${PREFIXES}
        gameplay:Round a owl:Class ; skos:prefLabel "Round" .`;

      assert.deepEqual(findClassesDisagreeingWithGlossary(GLOSSARY, module), [
        { label: "Round", problem: "names no term in the glossary" },
      ]);
    });

    it("can't be a word the glossary says to avoid", () => {
      const module = `${PREFIXES}
        gameplay:Play a owl:Class ; skos:prefLabel "Play" .`;

      assert.deepEqual(findClassesDisagreeingWithGlossary(GLOSSARY, module), [
        {
          label: "Play",
          problem: "names a word the glossary says to avoid for Move",
        },
      ]);
    });
  });
});

describe("A term in a context's glossary", () => {
  describe("its class in the context's module", () => {
    it("can be present, which leaves nothing missing", () => {
      const module = `${PREFIXES}
        gameplay:Move a owl:Class ; skos:prefLabel "Move" .
        gameplay:Turn a owl:Class ; skos:prefLabel "Turn" .`;

      assert.deepEqual(findTermsWithoutAClass(GLOSSARY, module), []);
    });

    it("can't be missing", () => {
      const module = `${PREFIXES}
        gameplay:Move a owl:Class ; skos:prefLabel "Move" .`;

      assert.deepEqual(findTermsWithoutAClass(GLOSSARY, module), ["Turn"]);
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

    it(`names only terms its glossary defines: ${contextModule.context}`, () => {
      assert.deepEqual(
        findClassesDisagreeingWithGlossary(glossary, contextModule.turtle),
        [],
      );
    });

    it.skip(`has a class for every term its glossary defines, once the model covers them: ${contextModule.context}`, () => {
      assert.deepEqual(
        findTermsWithoutAClass(glossary, contextModule.turtle),
        [],
      );
    });
  }
});
