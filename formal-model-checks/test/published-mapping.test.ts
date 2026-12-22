import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import { pathToFileURL } from "node:url";
import { writeGameRecordAsTurtle } from "../../contexts/gameplay/mappings/game-record.ts";
import { readPublishedGameRecords } from "../src/gameplay-rules.ts";
import { findGraphDifferences } from "../src/graph-differences.ts";

const REPO_FOLDER = new URL("../../", import.meta.url).pathname;
const COMPILED_MAPPING = "contexts/gameplay/mappings/game-record";

/** Compiles into a temporary folder, so the test never leaves build output in the repo. */
function compileMappings(outputFolder: string) {
  const compilation = spawnSync(
    join(REPO_FOLDER, "node_modules/.bin/tsc"),
    ["-p", "tsconfig.mappings.json", "--outDir", outputFolder],
    { cwd: REPO_FOLDER, encoding: "utf8" },
  );
  assert.equal(compilation.status, 0, compilation.stdout + compilation.stderr);
}

describe("The Game Record mapping, compiled to the JavaScript the package ships", () => {
  let outputFolder: string;
  let compiledMapping: typeof import("../../contexts/gameplay/mappings/game-record.ts");

  before(async () => {
    outputFolder = mkdtempSync(join(tmpdir(), "compiled-mappings-"));
    compileMappings(outputFolder);
    compiledMapping = await import(
      pathToFileURL(join(outputFolder, `${COMPILED_MAPPING}.js`)).href
    );
  });

  after(() => rmSync(outputFolder, { recursive: true, force: true }));

  it("comes with its types", () => {
    assert.ok(existsSync(join(outputFolder, `${COMPILED_MAPPING}.d.ts`)));
  });

  for (const { name, gameRecord } of readPublishedGameRecords()) {
    it(`writes the same statements as its TypeScript source: ${name}`, () => {
      assert.deepEqual(
        findGraphDifferences(
          compiledMapping.writeGameRecordAsTurtle(gameRecord),
          writeGameRecordAsTurtle(gameRecord),
        ),
        { missing: [], unexpected: [] },
      );
    });
  }
});
