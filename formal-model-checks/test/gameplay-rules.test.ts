import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { GameRecord, RecordedMove } from "../src/game-record.ts";
import {
  findPartsOfGameBreakingGameplayRules,
  findStatementsBreakingGameplayRules,
  readPublishedGameRecords,
} from "../src/gameplay-rules.ts";

const ONLY_WHITE_MAY_ANSWER = "Only White may answer a Dead Stone Proposal";
const ONE_MOVE_PER_TURN = "A Turn holds exactly one Move";
const ROUND_STARTS_WITH_BLACK =
  "A Round starts with Black's Turn and has at most one Turn for White";
const ROUND_ENDS_AT_BLACKS_TURN =
  "A Round ends at Black's Turn when Black resigns or answers White's candidates";
const MOVE_NUMBERS_RUN_IN_ORDER =
  "Move numbers in a Game run 1, 2, 3 and so on, without gaps or repeats";
const TWO_DIFFERENT_PLAYERS = "A Game is played by two different Players";
const ENDED_BY_A_KIND_THAT_CAN_END_IT =
  "A Game ends only with a Resignation, an Acceptance or a Pass";
const PLAYERS_MATCH_COLOR_ASSIGNMENT =
  "A Game's Players have the Colors its Challenge's Color Assignment gave them";

const BLACK_PLAYER_ID = "a3e5b8d2-41c7-4f0a-8b6e-7d9c2e1f4b02";
const WHITE_PLAYER_ID = "c9f2d6a4-7b38-4e15-a2d0-1e8b5c3f6a03";

function move(
  moveNumber: number,
  color: RecordedMove["color"],
  type: RecordedMove["type"],
): RecordedMove {
  return { moveNumber, color, type };
}

const blackPlaces = move(1, "black", "placement");
const whitePlaces = move(2, "white", "placement");
const blackPasses = move(3, "black", "pass");
const whitePasses = move(4, "white", "pass");
const blacksProposal = move(5, "black", "dead-stone-proposal");

function game(...moves: RecordedMove[]): GameRecord {
  return {
    gameId: "8b2e4f6a-1c3d-4e5f-9a7b-0d1c2e3f4a05",
    blackPlayerId: BLACK_PLAYER_ID,
    whitePlayerId: WHITE_PLAYER_ID,
    boardSize: 9,
    moves,
  };
}

function gameEndingWith(...answers: RecordedMove[]) {
  return game(
    blackPlaces,
    whitePlaces,
    blackPasses,
    whitePasses,
    blacksProposal,
    ...answers,
  );
}

const STATEMENT_PREFIXES = `
  @prefix gameplay: <https://go.swille.site/domain/gameplay#> .
  @prefix players: <https://go.swille.site/domain/players#> .
  @prefix example: <https://example.com/gameplay#> .
`;

function statements(turtle: string) {
  return `${STATEMENT_PREFIXES}${turtle}`;
}

describe("After both Players pass in the same Round, Black proposes which White Stones are dead", () => {
  describe("White's answer to Black's proposal", () => {
    it("can be an Acceptance, which follows the rules", async () => {
      const whitesAcceptance = move(6, "white", "acceptance");

      assert.deepEqual(
        await findPartsOfGameBreakingGameplayRules(
          gameEndingWith(whitesAcceptance),
        ),
        [],
      );
    });

    it("can be a Dispute, which follows the rules", async () => {
      const whitesDispute = move(6, "white", "dispute");

      assert.deepEqual(
        await findPartsOfGameBreakingGameplayRules(
          gameEndingWith(whitesDispute),
        ),
        [],
      );
    });
  });

  describe("Black's answer to its own proposal", () => {
    it("can't be an Acceptance", async () => {
      const blacksAcceptance = move(6, "black", "acceptance");

      assert.deepEqual(
        await findPartsOfGameBreakingGameplayRules(
          gameEndingWith(blacksAcceptance),
        ),
        [{ part: "move 6", rule: ONLY_WHITE_MAY_ANSWER }],
      );
    });

    it("can't be a Dispute", async () => {
      const blacksDispute = move(6, "black", "dispute");

      assert.deepEqual(
        await findPartsOfGameBreakingGameplayRules(
          gameEndingWith(blacksDispute),
        ),
        [{ part: "move 6", rule: ONLY_WHITE_MAY_ANSWER }],
      );
    });
  });
});

describe("After White accepts Black's proposal and identifies Black Stones as dead", () => {
  const whitesAcceptance = move(6, "white", "acceptance");

  describe("Black's answer to White's candidates", () => {
    it("can be an Acceptance, which follows the rules", async () => {
      const blacksAcceptance = move(7, "black", "acceptance");

      assert.deepEqual(
        await findPartsOfGameBreakingGameplayRules(
          gameEndingWith(whitesAcceptance, blacksAcceptance),
        ),
        [],
      );
    });

    it("can be a Dispute, which follows the rules", async () => {
      const blacksDispute = move(7, "black", "dispute");

      assert.deepEqual(
        await findPartsOfGameBreakingGameplayRules(
          gameEndingWith(whitesAcceptance, blacksDispute),
        ),
        [],
      );
    });
  });
});

describe("A Game recorded in a Game Record", () => {
  describe("the numbers of its Moves, in the order they were made", () => {
    it("can't skip a number", async () => {
      const blackPlacesSkippingANumber = move(4, "black", "placement");

      assert.deepEqual(
        await findPartsOfGameBreakingGameplayRules(
          game(blackPlaces, whitePlaces, blackPlacesSkippingANumber),
        ),
        [{ part: "move 3", rule: MOVE_NUMBERS_RUN_IN_ORDER }],
      );
    });

    it("can't repeat a number", async () => {
      const blackPlacesAgain = move(3, "black", "placement");
      const whitePlacesRepeatingANumber = move(3, "white", "placement");

      assert.deepEqual(
        await findPartsOfGameBreakingGameplayRules(
          game(
            blackPlaces,
            whitePlaces,
            blackPlacesAgain,
            whitePlacesRepeatingANumber,
          ),
        ),
        [{ part: "move 4", rule: MOVE_NUMBERS_RUN_IN_ORDER }],
      );
    });

    it("can't start after 1", async () => {
      const blackPlacesFirstAsTwo = move(2, "black", "placement");

      assert.deepEqual(
        await findPartsOfGameBreakingGameplayRules(game(blackPlacesFirstAsTwo)),
        [{ part: "move 1", rule: MOVE_NUMBERS_RUN_IN_ORDER }],
      );
    });
  });

  describe("its two Players", () => {
    it("can't be the same Player as both Black and White", async () => {
      const playingThemself = {
        ...game(blackPlaces, whitePlaces),
        whitePlayerId: BLACK_PLAYER_ID,
      };

      assert.deepEqual(
        await findPartsOfGameBreakingGameplayRules(playingThemself),
        [{ part: "game", rule: TWO_DIFFERENT_PLAYERS }],
      );
    });
  });
});

describe("A Turn in a Game", () => {
  describe("the Moves made in it", () => {
    it("can't be two", async () => {
      const turnWithTwoMoves = statements(`
        example:turn a gameplay:Turn .
        example:blackPlaces a gameplay:Placement ; gameplay:madeInTurn example:turn .
        example:blackPlacesAgain a gameplay:Placement ; gameplay:madeInTurn example:turn .`);

      assert.deepEqual(
        await findStatementsBreakingGameplayRules(turnWithTwoMoves),
        [
          {
            focus: "https://example.com/gameplay#turn",
            rule: ONE_MOVE_PER_TURN,
          },
        ],
      );
    });

    it("can't be none", async () => {
      const turnWithNoMove = statements("example:turn a gameplay:Turn .");

      assert.deepEqual(
        await findStatementsBreakingGameplayRules(turnWithNoMove),
        [
          {
            focus: "https://example.com/gameplay#turn",
            rule: ONE_MOVE_PER_TURN,
          },
        ],
      );
    });
  });
});

describe("A Round in a Game", () => {
  function round(...movesInIt: string[]) {
    return statements(`
      example:round a gameplay:Round .
      ${movesInIt.join("\n")}`);
  }

  function moveInRound(name: string, kind: string, color: string) {
    return `
      example:${name}Turn a gameplay:Turn ; gameplay:turnOfRound example:round .
      example:${name} a gameplay:${kind} ;
        gameplay:color gameplay:${color} ;
        gameplay:madeInTurn example:${name}Turn .`;
  }

  describe("the Turns in it", () => {
    it("can be Black's followed by White's, which follows the rules", async () => {
      const blackThenWhite = round(
        moveInRound("blackPlaces", "Placement", "Black"),
        moveInRound("whitePlaces", "Placement", "White"),
        "example:whitePlaces gameplay:follows example:blackPlaces .",
      );

      assert.deepEqual(
        await findStatementsBreakingGameplayRules(blackThenWhite),
        [],
      );
    });

    it("can't start with White's", async () => {
      const whiteOnly = round(moveInRound("whitePlaces", "Placement", "White"));

      assert.deepEqual(await findStatementsBreakingGameplayRules(whiteOnly), [
        {
          focus: "https://example.com/gameplay#round",
          rule: ROUND_STARTS_WITH_BLACK,
        },
      ]);
    });

    it("can't hold two Turns for White", async () => {
      const blackThenWhiteTwice = round(
        moveInRound("blackPlaces", "Placement", "Black"),
        moveInRound("whitePlaces", "Placement", "White"),
        moveInRound("whitePlacesAgain", "Placement", "White"),
        "example:whitePlaces gameplay:follows example:blackPlaces .",
        "example:whitePlacesAgain gameplay:follows example:whitePlaces .",
      );

      assert.deepEqual(
        await findStatementsBreakingGameplayRules(blackThenWhiteTwice),
        [
          {
            focus: "https://example.com/gameplay#round",
            rule: ROUND_STARTS_WITH_BLACK,
          },
        ],
      );
    });
  });

  describe("a Turn for White after Black's", () => {
    it("can't follow Black's Resignation", async () => {
      const whiteAfterResignation = round(
        moveInRound("blackResigns", "Resignation", "Black"),
        moveInRound("whitePlaces", "Placement", "White"),
        "example:whitePlaces gameplay:follows example:blackResigns .",
      );

      assert.deepEqual(
        await findStatementsBreakingGameplayRules(whiteAfterResignation),
        [
          {
            focus: "https://example.com/gameplay#round",
            rule: ROUND_ENDS_AT_BLACKS_TURN,
          },
        ],
      );
    });

    it("can't follow Black's answer to White's candidates", async () => {
      const whiteAfterBlacksAnswer = round(
        moveInRound("blacksAcceptance", "Acceptance", "Black"),
        moveInRound("whitePlaces", "Placement", "White"),
        "example:whitesAcceptance a gameplay:Acceptance .",
        "example:blacksAcceptance gameplay:follows example:whitesAcceptance .",
        "example:whitePlaces gameplay:follows example:blacksAcceptance .",
      );

      assert.deepEqual(
        await findStatementsBreakingGameplayRules(whiteAfterBlacksAnswer),
        [
          {
            focus: "https://example.com/gameplay#round",
            rule: ROUND_ENDS_AT_BLACKS_TURN,
          },
        ],
      );
    });
  });
});

describe("The end of a Game", () => {
  describe("the Move that ended it", () => {
    it("can be a Resignation, which follows the rules", async () => {
      const endedByResignation = statements(`
        example:game a gameplay:Game ; gameplay:endedBy example:resignation .
        example:resignation a gameplay:Resignation .`);

      assert.deepEqual(
        await findStatementsBreakingGameplayRules(endedByResignation),
        [],
      );
    });

    it("can't be a Placement", async () => {
      const endedByPlacement = statements(`
        example:game a gameplay:Game ; gameplay:endedBy example:placement .
        example:placement a gameplay:Placement .`);

      assert.deepEqual(
        await findStatementsBreakingGameplayRules(endedByPlacement),
        [
          {
            focus: "https://example.com/gameplay#game",
            rule: ENDED_BY_A_KIND_THAT_CAN_END_IT,
          },
        ],
      );
    });
  });
});

describe("A Game started by accepting a Challenge, after Colors are assigned at random", () => {
  function gameAfterColorAssignment(black: string, white: string) {
    return statements(`
      example:challenge a players:Challenge ;
        players:createdBy example:creator ;
        players:acceptedBy example:friend .
      example:colorAssignment a players:ColorAssignment ;
        players:assignsColorsFor example:challenge ;
        players:assignsBlackTo example:creator ;
        players:assignsWhiteTo example:friend .
      example:game a gameplay:Game ;
        gameplay:startedBy example:challenge ;
        gameplay:blackPlayer ${black} ;
        gameplay:whitePlayer ${white} .`);
  }

  describe("the Players of Black and White in the Game", () => {
    it("can be the ones the Color Assignment gave Black and White", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          gameAfterColorAssignment("example:creator", "example:friend"),
        ),
        [],
      );
    });

    it("can't be swapped", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          gameAfterColorAssignment("example:friend", "example:creator"),
        ),
        [
          {
            focus: "https://example.com/gameplay#game",
            rule: PLAYERS_MATCH_COLOR_ASSIGNMENT,
          },
        ],
      );
    });
  });
});

describe("The published Game Record fixtures", () => {
  for (const { name, gameRecord } of readPublishedGameRecords()) {
    it(`follow every Gameplay rule: ${name}`, async () => {
      assert.deepEqual(
        await findPartsOfGameBreakingGameplayRules(gameRecord),
        [],
      );
    });
  }
});
