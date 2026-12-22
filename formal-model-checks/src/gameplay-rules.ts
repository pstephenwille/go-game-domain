import { readdirSync } from "node:fs";
import {
  type GameRecord,
  writeGameRecordAsTurtle,
} from "../../contexts/gameplay/mappings/game-record.ts";
import { loadTurtle, readDomainFile } from "./formal-model.ts";
import { findRuleViolations } from "./shacl.ts";

const GAME_RECORD_FIXTURES = "fixtures/game-record";
const PART_OF_GAME = /#(\w+)-(\d+)$/;

function namePartOfGame(identifier: string) {
  const match = PART_OF_GAME.exec(identifier);
  if (!match) return "game";
  const [, kindOfPart, position] = match;
  return `${kindOfPart} ${position}`;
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

/**
 * shacl-engine finds the subclasses of a targeted class in the shapes graph,
 * not the data graph as SHACL specifies, so the models are loaded into both.
 */
export function findStatementsBreakingGameplayRules(gameplayData: string) {
  const models = [
    readDomainFile("contexts/players/model.ttl"),
    readDomainFile("contexts/gameplay/model.ttl"),
  ];
  return findRuleViolations(
    loadTurtle(readDomainFile("contexts/gameplay/shapes.ttl"), ...models),
    loadTurtle(...models, gameplayData),
  );
}

export async function findPartsOfGameBreakingGameplayRules(
  gameRecord: GameRecord,
) {
  const violations = await findStatementsBreakingGameplayRules(
    writeGameRecordAsTurtle(gameRecord),
  );
  return violations.map((violation) => ({
    part: namePartOfGame(violation.focus),
    rule: violation.rule,
  }));
}
