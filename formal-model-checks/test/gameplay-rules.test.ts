import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { GameRecord, RecordedMove } from "../src/game-record.ts";
import {
  findMovesBreakingGameplayRules,
  readPublishedGameRecords,
} from "../src/gameplay-rules.ts";

const ONLY_WHITE_MAY_ANSWER = "Only White may answer a Dead Stone Proposal";

const blackPlaces: RecordedMove = {
  type: "placement",
  moveNumber: 1,
  color: "black",
};
const whitePlaces: RecordedMove = {
  type: "placement",
  moveNumber: 2,
  color: "white",
};
const blackPasses: RecordedMove = {
  type: "pass",
  moveNumber: 3,
  color: "black",
};
const whitePasses: RecordedMove = {
  type: "pass",
  moveNumber: 4,
  color: "white",
};
const blacksProposal: RecordedMove = {
  type: "dead-stone-proposal",
  moveNumber: 5,
  color: "black",
};

function gameEndingWith(...answers: RecordedMove[]): GameRecord {
  return {
    gameId: "8b2e4f6a-1c3d-4e5f-9a7b-0d1c2e3f4a05",
    moves: [
      blackPlaces,
      whitePlaces,
      blackPasses,
      whitePasses,
      blacksProposal,
      ...answers,
    ],
  };
}

describe("After both Players pass in the same Round, Black proposes which White Stones are dead", () => {
  describe("White's answer to Black's proposal", () => {
    it("can be an Acceptance, which follows the rules", async () => {
      const whitesAcceptance: RecordedMove = {
        type: "acceptance",
        moveNumber: 6,
        color: "white",
      };

      assert.deepEqual(
        await findMovesBreakingGameplayRules(gameEndingWith(whitesAcceptance)),
        [],
      );
    });

    it("can be a Dispute, which follows the rules", async () => {
      const whitesDispute: RecordedMove = {
        type: "dispute",
        moveNumber: 6,
        color: "white",
      };

      assert.deepEqual(
        await findMovesBreakingGameplayRules(gameEndingWith(whitesDispute)),
        [],
      );
    });
  });

  describe("Black's answer to its own proposal", () => {
    it("can't be an Acceptance", async () => {
      const blacksAcceptance: RecordedMove = {
        type: "acceptance",
        moveNumber: 6,
        color: "black",
      };

      assert.deepEqual(
        await findMovesBreakingGameplayRules(gameEndingWith(blacksAcceptance)),
        [{ moveNumber: 6, rule: ONLY_WHITE_MAY_ANSWER }],
      );
    });

    it("can't be a Dispute", async () => {
      const blacksDispute: RecordedMove = {
        type: "dispute",
        moveNumber: 6,
        color: "black",
      };

      assert.deepEqual(
        await findMovesBreakingGameplayRules(gameEndingWith(blacksDispute)),
        [{ moveNumber: 6, rule: ONLY_WHITE_MAY_ANSWER }],
      );
    });
  });
});

describe("After White accepts Black's proposal and identifies Black Stones as dead", () => {
  const whitesAcceptance: RecordedMove = {
    type: "acceptance",
    moveNumber: 6,
    color: "white",
  };

  describe("Black's answer to White's candidates", () => {
    it("can be an Acceptance, which follows the rules", async () => {
      const blacksAcceptance: RecordedMove = {
        type: "acceptance",
        moveNumber: 7,
        color: "black",
      };

      assert.deepEqual(
        await findMovesBreakingGameplayRules(
          gameEndingWith(whitesAcceptance, blacksAcceptance),
        ),
        [],
      );
    });

    it("can be a Dispute, which follows the rules", async () => {
      const blacksDispute: RecordedMove = {
        type: "dispute",
        moveNumber: 7,
        color: "black",
      };

      assert.deepEqual(
        await findMovesBreakingGameplayRules(
          gameEndingWith(whitesAcceptance, blacksDispute),
        ),
        [],
      );
    });
  });
});

describe("The published Game Record fixtures", () => {
  for (const { name, gameRecord } of readPublishedGameRecords()) {
    it(`follow every Gameplay rule: ${name}`, async () => {
      assert.deepEqual(await findMovesBreakingGameplayRules(gameRecord), []);
    });
  }
});
