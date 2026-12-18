import { readdirSync } from "node:fs";
import { loadTurtle, readDomainFile } from "./formal-model.ts";
import { type GameRecord, writeGameRecordAsTurtle } from "./game-record.ts";
import { findRuleViolations } from "./shacl.ts";

const GAME_RECORD_FIXTURES = "fixtures/game-record";
const MOVE_NUMBER_IN_IDENTIFIER = /#move-(\d+)$/;

function moveNumberIn(moveIdentifier: string) {
  const match = MOVE_NUMBER_IN_IDENTIFIER.exec(moveIdentifier);
  if (!match) throw new Error(`Not a Move in a Game Record: ${moveIdentifier}`);
  return Number(match[1]);
}

export function readPublishedGameRecords() {
  const fixturesFolder = new URL(
    `../../${GAME_RECORD_FIXTURES}`,
    import.meta.url,
  );
  return readdirSync(fixturesFolder)
    .filter((fileName) => fileName.endsWith(".json"))
    .map((fileName) => ({
      name: fileName.replace(".json", ""),
      gameRecord: JSON.parse(
        readDomainFile(`${GAME_RECORD_FIXTURES}/${fileName}`),
      ) as GameRecord,
    }));
}

export async function findMovesBreakingGameplayRules(gameRecord: GameRecord) {
  const violations = await findRuleViolations(
    loadTurtle(readDomainFile("contexts/gameplay/shapes.ttl")),
    loadTurtle(
      readDomainFile("contexts/gameplay/model.ttl"),
      writeGameRecordAsTurtle(gameRecord),
    ),
  );
  return violations.map((violation) => ({
    moveNumber: moveNumberIn(violation.focus),
    rule: violation.rule,
  }));
}
