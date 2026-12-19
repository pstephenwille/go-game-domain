import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readDomainFile } from "../src/formal-model.ts";
import { writeGameRecordAsTurtle } from "../src/game-record.ts";
import { readPublishedGameRecords } from "../src/gameplay-rules.ts";
import { findGraphDifferences } from "../src/graph-differences.ts";

const EXPECTED_MAPPINGS = "formal-model-checks/test/expected-mappings";

describe("A published Game Record fixture mapped into the formal model", () => {
  describe("the statements the mapping writes", () => {
    for (const { name, gameRecord } of readPublishedGameRecords()) {
      it(`are exactly the facts the Game Record records: ${name}`, () => {
        assert.deepEqual(
          findGraphDifferences(
            writeGameRecordAsTurtle(gameRecord),
            readDomainFile(`${EXPECTED_MAPPINGS}/${name}.ttl`),
          ),
          { missing: [], unexpected: [] },
        );
      });
    }
  });
});
