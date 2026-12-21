import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import {
  clearWorkingFolder,
  readImportCatalogEntries,
  readReasonerVerdict,
  writeImportCatalog,
  writeStatementsImportingTheModel,
} from "../src/reasoning.ts";

const REASONER_LOG_PREFIX =
  "2026-12-20 05:44:09,904 ERROR org.obolibrary.robot.ReasonerHelper -";

describe("What ROBOT reports after reasoning over the formal model", () => {
  describe("its verdict", () => {
    it("is consistent when ROBOT finishes without an error", () => {
      assert.deepEqual(readReasonerVerdict("", 0), {
        verdict: "consistent",
        unsatisfiableClasses: [],
      });
    });

    it("is inconsistent when ROBOT says the statements contradict each other", () => {
      const output = `${REASONER_LOG_PREFIX} The ontology is inconsistent. TIP: use a tool like Protege to find explanations`;

      assert.deepEqual(readReasonerVerdict(output, 1), {
        verdict: "inconsistent",
        unsatisfiableClasses: [],
      });
    });

    it("names the unsatisfiable classes when ROBOT finds classes that can have no members", () => {
      const output = [
        `${REASONER_LOG_PREFIX} There are 2 unsatisfiable classes in the ontology.`,
        `${REASONER_LOG_PREFIX}     unsatisfiable: https://w3id.org/semanticarts/ns/ontology/gist/GeoRoute`,
        `${REASONER_LOG_PREFIX}     unsatisfiable: https://w3id.org/semanticarts/ns/ontology/gist/UnitGroup`,
      ].join("\n");

      assert.deepEqual(readReasonerVerdict(output, 1), {
        verdict: "unsatisfiable",
        unsatisfiableClasses: [
          "https://w3id.org/semanticarts/ns/ontology/gist/GeoRoute",
          "https://w3id.org/semanticarts/ns/ontology/gist/UnitGroup",
        ],
      });
    });

    it("can't be read from any other failure, which stops the check with ROBOT's own message", () => {
      const output =
        "INVALID FORMAT ERROR unknown format: txt\nFor details see: http://robot.obolibrary.org/errors#invalid-format-error";

      assert.throws(() => readReasonerVerdict(output, 1), {
        message: `ROBOT failed without a reasoning verdict:\n${output}`,
      });
    });
  });
});

describe("The catalog that tells ROBOT where each imported ontology is", () => {
  it("maps the IRI and the version IRI each ontology file declares to that file", () => {
    const playersModule = {
      path: "contexts/players/model.ttl",
      turtle: `
        @prefix owl: <http://www.w3.org/2002/07/owl#> .
        <https://go.swille.site/domain/players> a owl:Ontology ;
          owl:versionIRI <https://go.swille.site/domain/0.17.2/players> .`,
    };

    assert.deepEqual(readImportCatalogEntries([playersModule]), [
      {
        ontologyIri: "https://go.swille.site/domain/players",
        path: "contexts/players/model.ttl",
      },
      {
        ontologyIri: "https://go.swille.site/domain/0.17.2/players",
        path: "contexts/players/model.ttl",
      },
    ]);
  });

  it("can't map an ontology file that declares no version IRI, which nothing could import", () => {
    const moduleWithoutVersion = {
      path: "contexts/players/model.ttl",
      turtle: `
        @prefix owl: <http://www.w3.org/2002/07/owl#> .
        <https://go.swille.site/domain/players> a owl:Ontology .`,
    };

    assert.throws(() => readImportCatalogEntries([moduleWithoutVersion]), {
      message:
        "contexts/players/model.ttl declares no owl:versionIRI, so ROBOT can't resolve imports of it",
    });
  });

  it("is written as an XML catalog of paths inside ROBOT's container", () => {
    const catalog = writeImportCatalog(
      [
        {
          ontologyIri: "https://go.swille.site/domain/0.17.2/players",
          path: "contexts/players/model.ttl",
        },
      ],
      "/repo",
    );

    assert.equal(
      catalog,
      `<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<catalog prefer="public" xmlns="urn:oasis:names:tc:entity:xmlns:xml:catalog">
  <uri name="https://go.swille.site/domain/0.17.2/players" uri="/repo/contexts/players/model.ttl"/>
</catalog>
`,
    );
  });
});

describe("Statements checked against the formal model by the reasoner", () => {
  it("are put in an ontology that imports the core of the formal model, so ROBOT knows each property's kind", () => {
    const statements = `@prefix gameplay: <https://go.swille.site/domain/gameplay#> .
<https://example.com/gameplay#blackPlaces> gameplay:color gameplay:Black .`;

    assert.equal(
      writeStatementsImportingTheModel(
        "https://example.com/checked/a-move",
        statements,
      ),
      `<https://example.com/checked/a-move> a <http://www.w3.org/2002/07/owl#Ontology> ;
  <http://www.w3.org/2002/07/owl#imports> <https://go.swille.site/domain/core> .
${statements}`,
    );
  });
});

describe("The working folder the reasoner writes its files to", () => {
  function workingFolderFromAnEarlierRun() {
    const workingFolder = join(
      mkdtempSync(join(tmpdir(), "reasoning-")),
      ".reasoning",
    );
    mkdirSync(join(workingFolder, "checked"), { recursive: true });
    writeFileSync(
      join(workingFolder, "explanation-of-a-fixed-failure.ttl.md"),
      "",
    );
    writeFileSync(
      join(workingFolder, "checked", "a-deleted-contradiction.ttl"),
      "",
    );
    return workingFolder;
  }

  it("starts each run empty, so no explanation of an earlier failure is left to mislead", () => {
    const workingFolder = workingFolderFromAnEarlierRun();

    clearWorkingFolder(workingFolder);

    assert.deepEqual(readdirSync(workingFolder), []);
  });

  it("is created when no earlier run left one", () => {
    const workingFolder = join(
      mkdtempSync(join(tmpdir(), "reasoning-")),
      ".reasoning",
    );

    clearWorkingFolder(workingFolder);

    assert.deepEqual(readdirSync(workingFolder), []);
  });
});
