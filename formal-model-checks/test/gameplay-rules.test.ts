import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type {
  GameRecord,
  RecordedMove,
} from "../../contexts/gameplay/mappings/game-record.ts";
import {
  findPartsOfGameBreakingGameplayRules,
  findStatementsBreakingGameplayRules,
  readPublishedGameRecords,
} from "../src/gameplay-rules.ts";

const ONLY_WHITE_MAY_ANSWER = "Only White may answer a Dead Stone Proposal";
const ONE_MOVE_PER_TURN = "A Turn holds exactly one Move";
const PLAYERS_ALTERNATE =
  "The Players alternate Moves, except that Black moves again after Black's Dispute";
const ROUND_STARTS_WITH_BLACK =
  "A Round starts with Black's Turn and has at most one Turn for White";
const ROUND_ENDS_AT_BLACKS_TURN =
  "A Round ends at Black's Turn when Black resigns or answers White's candidates";
const MOVE_NUMBERS_RUN_IN_ORDER =
  "Move numbers in a Game run 1, 2, 3 and so on, without gaps or repeats";
const TWO_DIFFERENT_PLAYERS = "A Game is played by two different Players";
const ENDED_BY_A_KIND_THAT_CAN_END_IT =
  "A Game ends only with a Resignation, an Acceptance or a Pass";
const ENDED_BY_WHITES_PASS_AFTER_BLACKS =
  "A Game ended by a Pass ends with White's Pass, right after Black's";
const ENDED_BY_A_PASS_ONLY_AFTER_A_DISPUTE =
  "A Game ends with a Pass only after a Dispute";
const NO_MOVE_AFTER_GAME_END =
  "No Move comes after the Move that ended its Game";
const PLAYERS_MATCH_COLOR_ASSIGNMENT =
  "A Game's Players have the Colors its Challenge's Color Assignment gave them";

const ONE_STONE_PER_PLACEMENT = "A Placement places exactly one Stone";
const PLACED_ON_AN_EMPTY_POINT =
  "A Placement places its Stone on an empty Point";

const STONE_WITHIN_BOARD_SIZE =
  "A Stone lies on a Point within its Game's Board Size";

const CAPTURED_BY_A_LATER_PLACEMENT =
  "A Stone can be captured only by a later Placement";
const CAPTURED_WHEN_ITS_LAST_LIBERTY_IS_TAKEN =
  "A Stone is captured only when a Placement takes its String's last Liberty";
const CAPTURES_ONLY_THE_OTHER_PLAYERS_STONES =
  "A Placement captures only the Opponent's Stones";
const CAPTURES_THE_WHOLE_STRING =
  "A Placement that captures a Stone captures every Stone in its String";

const STAR_POINT_WITHIN_BOARD_SIZE =
  "A Board Size's Star Points lie within its lines";

const BOARD_SIZE_MATCHES_CHALLENGE =
  "A Game's Board has the Board Size its Challenge chose";

const STRING_OF_ONE_COLOR = "A String's Stones all have the same Color";
const STRING_HAS_A_LIBERTY = "A String has at least one Liberty";
const LIBERTIES_NEXT_TO_STONES = "A String's Liberties are next to its Stones";
const LIBERTIES_EMPTY_AFTER_MOVE =
  "A String's Liberties are empty Points after its Move";

const MOVE_OF_THE_GAME_ITS_ROUND_IS_IN =
  "A Move is a Move of the Game its Turn's Round is part of";

const DEAD_STONES_ONLY_AFTER_ACCEPTANCE =
  "Only a Game ended by an Acceptance has Dead Stones";
const DEAD_STONE_NEVER_CAPTURED = "A Dead Stone was never captured";

const ONLY_PROPOSAL_OR_WHITES_ACCEPTANCE_IDENTIFIES =
  "Only a Dead Stone Proposal, or White's Acceptance of one, identifies candidates";
const CANDIDATE_WITHIN_BOARD_SIZE =
  "A candidate lies on a Point within its Game's Board Size";

const NO_SELF_CAPTURE = "A Game holds no Self-Capture, which is illegal";

const WINNER_PLAYS_IN_THE_GAME = "A Game's Winner is one of its two Players";
const ONE_WINNER = "A Game has at most one Winner";
const WINNER_ONLY_AFTER_GAME_END = "Only a Game that has ended has a Winner";
const RESIGNING_PLAYER_LOSES =
  "When a Player resigns, the Winner is their Opponent";
const SCORE_FOR_A_PLAYER_OF_THE_GAME =
  "A Score is for one of its Game's two Players";
const ONE_SCORE_PER_PLAYER = "Each Player has at most one Score in a Game";
const ENDED_GAME_HAS_A_WINNER = "A Game that has ended has a Winner";
const SCORED_UNLESS_RESIGNED =
  "A Game that didn't end with a Resignation has a Score for each Player";
const NO_SCORES_AFTER_RESIGNATION =
  "A Game that ended with a Resignation has no Scores";
const WINNER_HAS_THE_HIGHER_SCORE = "The Winner has the higher Score";

const MOVE_MADE_AT_ONE_TIME = "A Move was made at one time";
const GAME_STARTED_AT_ONE_TIME = "A Game started at one time";
const NO_MOVE_BEFORE_GAME_START = "No Move is made before its Game started";
const NO_MOVE_BEFORE_THE_MOVE_IT_FOLLOWS =
  "No Move is made before the Move it follows";
const NO_GAME_BEFORE_ITS_CHALLENGE =
  "No Game starts before its Challenge was created";

const REMATCH_AFTER_GAME_END = "A Rematch is offered only after its Game ended";
const REMATCH_BETWEEN_THE_SAME_PLAYERS =
  "A Rematch is offered by one Player of its Game to the other";
const REMATCH_ON_THE_SAME_BOARD_SIZE =
  "A Rematch has the Board Size of the Game it follows";

const GAME_HISTORY_HOLDS_ENDED_GAMES =
  "A Game History holds only Games that have ended";
const GAME_HISTORY_HOLDS_ITS_PLAYERS_GAMES =
  "A Game History holds only Games its Player played";

const BLACK_PLAYER_ID = "a3e5b8d2-41c7-4f0a-8b6e-7d9c2e1f4b02";
const WHITE_PLAYER_ID = "c9f2d6a4-7b38-4e15-a2d0-1e8b5c3f6a03";
const GAME_STARTED_AT = "2026-12-20T15:00:00Z";
const SECONDS_BETWEEN_MOVES = 30;

function madeAt(moveNumber: number) {
  const millisecondsSinceGameStart = moveNumber * SECONDS_BETWEEN_MOVES * 1000;
  return new Date(
    Date.parse(GAME_STARTED_AT) + millisecondsSinceGameStart,
  ).toISOString();
}

function move(
  moveNumber: number,
  color: RecordedMove["color"],
  type: RecordedMove["type"],
): RecordedMove {
  return { moveNumber, color, type, madeAt: madeAt(moveNumber) };
}

function placement(
  moveNumber: number,
  color: RecordedMove["color"],
  column: number,
  row: number,
): RecordedMove {
  return { ...move(moveNumber, color, "placement"), point: { column, row } };
}

const blackPlaces = placement(1, "black", 5, 5);
const whitePlaces = placement(2, "white", 4, 5);
const blackPasses = move(3, "black", "pass");
const whitePasses = move(4, "white", "pass");
const blacksProposal = move(5, "black", "dead-stone-proposal");

function game(...moves: RecordedMove[]): GameRecord {
  return {
    gameId: "8b2e4f6a-1c3d-4e5f-9a7b-0d1c2e3f4a05",
    blackPlayerId: BLACK_PLAYER_ID,
    whitePlayerId: WHITE_PLAYER_ID,
    boardSize: 9,
    startedAt: GAME_STARTED_AT,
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
  @prefix gist: <https://w3id.org/semanticarts/ns/ontology/gist/> .
  @prefix gameplay: <https://go.swille.site/domain/gameplay#> .
  @prefix players: <https://go.swille.site/domain/players#> .
  @prefix example: <https://example.com/gameplay#> .
  @prefix xsd: <http://www.w3.org/2001/XMLSchema#> .
`;

function statements(turtle: string) {
  return `${STATEMENT_PREFIXES}${turtle}`;
}

const PLAYERS_OF_THE_GAME = `example:game gameplay:blackPlayer example:blackPlayer ;
  gameplay:whitePlayer example:whitePlayer .`;

const WHITE_WINS_ON_SCORE = `${PLAYERS_OF_THE_GAME}
  example:game gameplay:winner example:whitePlayer .
  example:blacksScore a gameplay:Score ;
    gameplay:scoreOf example:game ;
    gameplay:scoreFor example:blackPlayer ;
    gist:numericValue 40.0 .
  example:whitesScore a gameplay:Score ;
    gameplay:scoreOf example:game ;
    gameplay:scoreFor example:whitePlayer ;
    gist:numericValue 48.5 .`;

function winsAfterTheOtherResigned(winner: "blackPlayer" | "whitePlayer") {
  return `${PLAYERS_OF_THE_GAME}
    example:game gameplay:winner example:${winner} .`;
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
        [
          { part: "move 6", rule: ONLY_WHITE_MAY_ANSWER },
          { part: "move 6", rule: PLAYERS_ALTERNATE },
        ],
      );
    });

    it("can't be a Dispute", async () => {
      const blacksDispute = move(6, "black", "dispute");

      assert.deepEqual(
        await findPartsOfGameBreakingGameplayRules(
          gameEndingWith(blacksDispute),
        ),
        [
          { part: "move 6", rule: ONLY_WHITE_MAY_ANSWER },
          { part: "move 6", rule: PLAYERS_ALTERNATE },
        ],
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
      const blackPlacesSkippingANumber = placement(4, "black", 3, 3);

      assert.deepEqual(
        await findPartsOfGameBreakingGameplayRules(
          game(blackPlaces, whitePlaces, blackPlacesSkippingANumber),
        ),
        [{ part: "move 3", rule: MOVE_NUMBERS_RUN_IN_ORDER }],
      );
    });

    it("can't repeat a number", async () => {
      const blackPlacesAgain = placement(3, "black", 3, 3);
      const whitePlacesRepeatingANumber = placement(3, "white", 7, 7);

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
      const blackPlacesFirstAsTwo = placement(2, "black", 5, 5);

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

describe("The Moves of a Game, in the order its Game Record holds them", () => {
  describe("the Move after Black places a Stone", () => {
    it("can be White's, which follows the rules", async () => {
      assert.deepEqual(
        await findPartsOfGameBreakingGameplayRules(
          game(blackPlaces, whitePlaces),
        ),
        [],
      );
    });

    it("can't be Black's again", async () => {
      const blackPlacesAgain = placement(2, "black", 3, 3);

      assert.deepEqual(
        await findPartsOfGameBreakingGameplayRules(
          game(blackPlaces, blackPlacesAgain),
        ),
        [{ part: "move 2", rule: PLAYERS_ALTERNATE }],
      );
    });
  });

  describe("the Move after Black disputes White's candidates", () => {
    const whitesAcceptance = move(6, "white", "acceptance");
    const blacksDispute = move(7, "black", "dispute");

    it("can be Black's, since the Game continues with Black's Turn", async () => {
      const blackPlacesAfterTheDispute = placement(8, "black", 3, 3);

      assert.deepEqual(
        await findPartsOfGameBreakingGameplayRules(
          gameEndingWith(
            whitesAcceptance,
            blacksDispute,
            blackPlacesAfterTheDispute,
          ),
        ),
        [],
      );
    });

    it("can't be White's", async () => {
      const whitePlacesAfterTheDispute = placement(8, "white", 3, 3);

      assert.deepEqual(
        await findPartsOfGameBreakingGameplayRules(
          gameEndingWith(
            whitesAcceptance,
            blacksDispute,
            whitePlacesAfterTheDispute,
          ),
        ),
        [{ part: "move 8", rule: PLAYERS_ALTERNATE }],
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
        example:blackStone a gameplay:Stone ; gameplay:placedBy example:blackPlaces .
        example:blackPlacesAgain a gameplay:Placement ; gameplay:madeInTurn example:turn .
        example:secondBlackStone a gameplay:Stone ; gameplay:placedBy example:blackPlacesAgain .`);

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
    const stonePlaced =
      kind === "Placement"
        ? `example:${name}Stone a gameplay:Stone ; gameplay:placedBy example:${name} .`
        : "";
    return `
      example:${name}Turn a gameplay:Turn ; gameplay:turnOfRound example:round .
      example:${name} a gameplay:${kind} ;
        gameplay:color gameplay:${color} ;
        gameplay:madeInTurn example:${name}Turn .
      ${stonePlaced}`;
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
          {
            focus: "https://example.com/gameplay#whitePlacesAgain",
            rule: PLAYERS_ALTERNATE,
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

describe("A Pass made in a Turn of a Round of a Game", () => {
  function passRecordedAsAMoveOf(game: string) {
    return statements(`
      example:game a gameplay:Game .
      example:otherGame a gameplay:Game .
      example:round a gameplay:Round ; gameplay:roundOfGame example:game .
      example:turn a gameplay:Turn ; gameplay:turnOfRound example:round .
      example:blackPasses a gameplay:Pass ;
        gameplay:color gameplay:Black ;
        gameplay:madeInTurn example:turn ;
        gameplay:moveOfGame ${game} .`);
  }

  describe("the Game it's a Move of", () => {
    it("can be the Game the Round is part of, which follows the rules", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          passRecordedAsAMoveOf("example:game"),
        ),
        [],
      );
    });

    it("can't be another Game", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          passRecordedAsAMoveOf("example:otherGame"),
        ),
        [
          {
            focus: "https://example.com/gameplay#blackPasses",
            rule: MOVE_OF_THE_GAME_ITS_ROUND_IS_IN,
          },
        ],
      );
    });
  });
});

describe("A Placement in a Game", () => {
  describe("the Stones it places", () => {
    it("can be one, which follows the rules", async () => {
      const placementWithOneStone = statements(`
        example:blackPlaces a gameplay:Placement .
        example:blackStone a gameplay:Stone ; gameplay:placedBy example:blackPlaces .`);

      assert.deepEqual(
        await findStatementsBreakingGameplayRules(placementWithOneStone),
        [],
      );
    });

    it("can't be two", async () => {
      const placementWithTwoStones = statements(`
        example:blackPlaces a gameplay:Placement .
        example:blackStone a gameplay:Stone ; gameplay:placedBy example:blackPlaces .
        example:secondBlackStone a gameplay:Stone ; gameplay:placedBy example:blackPlaces .`);

      assert.deepEqual(
        await findStatementsBreakingGameplayRules(placementWithTwoStones),
        [
          {
            focus: "https://example.com/gameplay#blackPlaces",
            rule: ONE_STONE_PER_PLACEMENT,
          },
        ],
      );
    });

    it("can't be none", async () => {
      const placementWithNoStone = statements(
        "example:blackPlaces a gameplay:Placement .",
      );

      assert.deepEqual(
        await findStatementsBreakingGameplayRules(placementWithNoStone),
        [
          {
            focus: "https://example.com/gameplay#blackPlaces",
            rule: ONE_STONE_PER_PLACEMENT,
          },
        ],
      );
    });
  });
});

describe("A Stone placed on a 9×9 Board", () => {
  function stoneOnPoint(column: number, row: number) {
    return statements(`
      example:game a gameplay:Game ; gameplay:playedOn example:board .
      example:board a gameplay:Board ; gameplay:boardSize gameplay:NineByNine .
      example:blackPlaces a gameplay:Placement ; gameplay:moveOfGame example:game .
      example:blackStone a gameplay:Stone ;
        gameplay:placedBy example:blackPlaces ;
        gameplay:onPoint example:point .
      example:point a gameplay:Point ; gameplay:column ${column} ; gameplay:row ${row} .`);
  }

  const outsideTheBoard = [
    {
      focus: "https://example.com/gameplay#blackStone",
      rule: STONE_WITHIN_BOARD_SIZE,
    },
  ];

  describe("the Point it's on", () => {
    it("can be at the ninth column and row, which follows the rules", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(stoneOnPoint(9, 9)),
        [],
      );
    });

    it("can't be past the ninth column", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(stoneOnPoint(10, 5)),
        outsideTheBoard,
      );
    });

    it("can't be past the ninth row", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(stoneOnPoint(5, 10)),
        outsideTheBoard,
      );
    });

    it("can't be before the first column or row", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(stoneOnPoint(0, 5)),
        outsideTheBoard,
      );
    });
  });
});

describe("Black places a Stone on the Point where White placed one earlier", () => {
  function blackPlacesWhereWhitePlaced(whiteStoneCapture: string) {
    return statements(`
      example:whitePlaces a gameplay:Placement .
      example:whiteStone a gameplay:Stone ;
        gameplay:placedBy example:whitePlaces ;
        gameplay:onPoint example:centerPoint ${whiteStoneCapture} .
      example:blacksCapture a gameplay:Placement ; gameplay:follows example:whitePlaces .
      example:capturingStone a gameplay:Stone ;
        gameplay:placedBy example:blacksCapture ;
        gameplay:onPoint example:pointBesideTheCenter .
      example:whitePlacesElsewhere a gameplay:Placement ; gameplay:follows example:blacksCapture .
      example:secondWhiteStone a gameplay:Stone ;
        gameplay:placedBy example:whitePlacesElsewhere ;
        gameplay:onPoint example:cornerPoint .
      example:blackPlacesOnTheCenter a gameplay:Placement ;
        gameplay:follows example:whitePlacesElsewhere .
      example:blackStone a gameplay:Stone ;
        gameplay:placedBy example:blackPlacesOnTheCenter ;
        gameplay:onPoint example:centerPoint .`);
  }

  describe("the White Stone on that Point", () => {
    it("can have been captured before, which leaves the Point empty", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          blackPlacesWhereWhitePlaced(
            "; gameplay:capturedBy example:blacksCapture",
          ),
        ),
        [],
      );
    });

    it("can't still be on the Board", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          blackPlacesWhereWhitePlaced(""),
        ),
        [
          {
            focus: "https://example.com/gameplay#blackStone",
            rule: PLACED_ON_AN_EMPTY_POINT,
          },
        ],
      );
    });
  });
});

describe("A Black Placement in a Game", () => {
  function blackPlacementOfKind(kind: string) {
    return statements(`
      example:game a gameplay:Game .
      example:blackPlaces a gameplay:${kind} ;
        gameplay:color gameplay:Black ;
        gameplay:moveOfGame example:game .
      example:blackStone a gameplay:Stone ; gameplay:placedBy example:blackPlaces .`);
  }

  describe("its kind of Placement", () => {
    it("can be an ordinary Placement, which follows the rules", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          blackPlacementOfKind("Placement"),
        ),
        [],
      );
    });

    it("can't be a Self-Capture, which would leave one of Black's own Strings with no Liberties", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          blackPlacementOfKind("SelfCapture"),
        ),
        [
          {
            focus: "https://example.com/gameplay#blackPlaces",
            rule: NO_SELF_CAPTURE,
          },
        ],
      );
    });
  });
});

describe("A Black Stone captured after White surrounds it", () => {
  function blackStoneCapturedBy(capturingMove: string) {
    return statements(`
      example:blackPlaces a gameplay:Placement .
      example:firstBlackStone a gameplay:Stone ; gameplay:placedBy example:blackPlaces .
      example:whitePlaces a gameplay:Placement ; gameplay:follows example:blackPlaces .
      example:whiteStone a gameplay:Stone ; gameplay:placedBy example:whitePlaces .
      example:blackPlacesAgain a gameplay:Placement ; gameplay:follows example:whitePlaces .
      example:blackStone a gameplay:Stone ;
        gameplay:placedBy example:blackPlacesAgain ;
        gameplay:capturedBy ${capturingMove} .
      example:whitePasses a gameplay:Pass ; gameplay:follows example:blackPlacesAgain .
      example:blackPasses a gameplay:Pass ; gameplay:follows example:whitePasses .
      example:whitePlacesAgain a gameplay:Placement ; gameplay:follows example:blackPasses .
      example:secondWhiteStone a gameplay:Stone ; gameplay:placedBy example:whitePlacesAgain .`);
  }

  const notCapturedByALaterPlacement = [
    {
      focus: "https://example.com/gameplay#blackStone",
      rule: CAPTURED_BY_A_LATER_PLACEMENT,
    },
  ];

  describe("the Move that captured it", () => {
    it("can be a later Placement, which follows the rules", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          blackStoneCapturedBy("example:whitePlacesAgain"),
        ),
        [],
      );
    });

    it("can't be an earlier Placement", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          blackStoneCapturedBy("example:whitePlaces"),
        ),
        notCapturedByALaterPlacement,
      );
    });

    it("can't be the Placement that placed it", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          blackStoneCapturedBy("example:blackPlacesAgain"),
        ),
        notCapturedByALaterPlacement,
      );
    });

    it("can't be a Pass", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          blackStoneCapturedBy("example:blackPasses"),
        ),
        notCapturedByALaterPlacement,
      );
    });
  });
});

describe("Black captures White's corner Stone by placing a second Stone beside it", () => {
  const cornerCapture = `
    @prefix point: <https://go.swille.site/data/gameplay/point/> .
    example:blackPlaces a gameplay:Placement ; gameplay:color gameplay:Black .
    example:blackStone a gameplay:Stone ;
      gameplay:placedBy example:blackPlaces ;
      gameplay:onPoint point:1-2 .
    example:whitePlaces a gameplay:Placement ;
      gameplay:color gameplay:White ;
      gameplay:follows example:blackPlaces .
    example:whiteCornerStone a gameplay:Stone ;
      gameplay:placedBy example:whitePlaces ;
      gameplay:onPoint point:1-1 ;
      gameplay:capturedBy example:blackCaptures .
    example:blackCaptures a gameplay:Placement ;
      gameplay:color gameplay:Black ;
      gameplay:follows example:whitePlaces .
    example:capturingStone a gameplay:Stone ;
      gameplay:placedBy example:blackCaptures ;
      gameplay:onPoint point:2-1 .
    example:whitePlacesNext a gameplay:Placement ;
      gameplay:color gameplay:White ;
      gameplay:follows example:blackCaptures .
    example:whiteStone a gameplay:Stone ;
      gameplay:placedBy example:whitePlacesNext ;
      gameplay:onPoint point:2-2 .
    point:1-1 a gameplay:Point ; gameplay:column 1 ; gameplay:row 1 .
    point:1-2 a gameplay:Point ; gameplay:column 1 ; gameplay:row 2 .
    point:2-1 a gameplay:Point ; gameplay:column 2 ; gameplay:row 1 .
    point:2-2 a gameplay:Point ; gameplay:column 2 ; gameplay:row 2 .
    point:3-1 a gameplay:Point ; gameplay:column 3 ; gameplay:row 1 .
    point:5-5 a gameplay:Point ; gameplay:column 5 ; gameplay:row 5 .`;

  function stringAfter(move: string, stones: string, liberties: string) {
    const libertyStatement = liberties
      ? `example:string gameplay:hasLiberty ${liberties} .`
      : "";
    return statements(`${cornerCapture}
      example:string a gameplay:String ;
        gameplay:afterMove ${move} ;
        gameplay:hasStone ${stones} .
      ${libertyStatement}`);
  }

  function breaking(rule: string) {
    return [{ focus: "https://example.com/gameplay#string", rule }];
  }

  describe("the String of Black's capturing Stone, after the capture", () => {
    function capturingString(stones: string, liberties: string) {
      return stringAfter("example:blackCaptures", stones, liberties);
    }

    const itsLiberties = "point:1-1, point:3-1, point:2-2";

    it("can hold the capturing Stone alone, with the three Points beside it as Liberties, which follows the rules", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          capturingString("example:capturingStone", itsLiberties),
        ),
        [],
      );
    });

    it("can't hold a White Stone", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          capturingString(
            "example:capturingStone, example:whiteStone",
            itsLiberties,
          ),
        ),
        breaking(STRING_OF_ONE_COLOR),
      );
    });

    it("can have the corner Point the captured Stone left empty as a Liberty", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          capturingString("example:capturingStone", "point:1-1"),
        ),
        [],
      );
    });

    it("can have a Point White places a Stone on only later as a Liberty", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          capturingString("example:capturingStone", "point:2-2"),
        ),
        [],
      );
    });

    it("can't have no Liberties", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          capturingString("example:capturingStone", ""),
        ),
        breaking(STRING_HAS_A_LIBERTY),
      );
    });

    it("can't have a Point none of its Stones is next to as a Liberty", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          capturingString(
            "example:capturingStone",
            `${itsLiberties}, point:5-5`,
          ),
        ),
        breaking(LIBERTIES_NEXT_TO_STONES),
      );
    });
  });

  describe("the String of White's corner Stone, before the capture", () => {
    function cornerString(liberties: string) {
      return stringAfter(
        "example:whitePlaces",
        "example:whiteCornerStone",
        liberties,
      );
    }

    it("can have the Point Black hasn't taken yet as its one Liberty, which follows the rules", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(cornerString("point:2-1")),
        [],
      );
    });

    it("can't have the Point Black's first Stone occupies as a Liberty", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          cornerString("point:2-1, point:1-2"),
        ),
        [
          ...breaking(LIBERTIES_EMPTY_AFTER_MOVE),
          {
            focus: "https://example.com/gameplay#whiteCornerStone",
            rule: CAPTURED_WHEN_ITS_LAST_LIBERTY_IS_TAKEN,
          },
        ],
      );
    });
  });
});

describe("Black captures White's two Stones on the edge by taking their last Liberty", () => {
  interface EdgeCapture {
    blacksSecondPoint?: string;
    capturingPoint?: string;
    liberties?: string;
    blacksFirstStoneCaptured?: boolean;
    whitesEdgeStoneCaptured?: boolean;
  }

  function edgeCapture({
    blacksSecondPoint = "point:2-2",
    capturingPoint = "point:1-3",
    liberties = "point:1-3",
    blacksFirstStoneCaptured = false,
    whitesEdgeStoneCaptured = true,
  }: EdgeCapture) {
    const blacksFirstStoneCapture = blacksFirstStoneCaptured
      ? "example:blacksFirstStone gameplay:capturedBy example:blackCaptures ."
      : "";
    const whitesEdgeStoneCapture = whitesEdgeStoneCaptured
      ? "example:whitesEdgeStone gameplay:capturedBy example:blackCaptures ."
      : "";
    return statements(`
      @prefix point: <https://go.swille.site/data/gameplay/point/> .
      example:blackPlaces a gameplay:Placement ; gameplay:color gameplay:Black .
      example:blacksFirstStone a gameplay:Stone ;
        gameplay:placedBy example:blackPlaces ;
        gameplay:onPoint point:2-1 .
      example:whitePlaces a gameplay:Placement ;
        gameplay:color gameplay:White ;
        gameplay:follows example:blackPlaces .
      example:whitesCornerStone a gameplay:Stone ;
        gameplay:placedBy example:whitePlaces ;
        gameplay:onPoint point:1-1 ;
        gameplay:capturedBy example:blackCaptures .
      example:blackPlacesAgain a gameplay:Placement ;
        gameplay:color gameplay:Black ;
        gameplay:follows example:whitePlaces .
      example:blacksSecondStone a gameplay:Stone ;
        gameplay:placedBy example:blackPlacesAgain ;
        gameplay:onPoint ${blacksSecondPoint} .
      example:whitePlacesAgain a gameplay:Placement ;
        gameplay:color gameplay:White ;
        gameplay:follows example:blackPlacesAgain .
      example:whitesEdgeStone a gameplay:Stone ;
        gameplay:placedBy example:whitePlacesAgain ;
        gameplay:onPoint point:1-2 .
      ${whitesEdgeStoneCapture}
      example:whitesString a gameplay:String ;
        gameplay:afterMove example:whitePlacesAgain ;
        gameplay:hasStone example:whitesCornerStone, example:whitesEdgeStone ;
        gameplay:hasLiberty ${liberties} .
      example:blackCaptures a gameplay:Placement ;
        gameplay:color gameplay:Black ;
        gameplay:follows example:whitePlacesAgain .
      example:capturingStone a gameplay:Stone ;
        gameplay:placedBy example:blackCaptures ;
        gameplay:onPoint ${capturingPoint} .
      ${blacksFirstStoneCapture}
      point:1-1 a gameplay:Point ; gameplay:column 1 ; gameplay:row 1 .
      point:1-2 a gameplay:Point ; gameplay:column 1 ; gameplay:row 2 .
      point:1-3 a gameplay:Point ; gameplay:column 1 ; gameplay:row 3 .
      point:2-1 a gameplay:Point ; gameplay:column 2 ; gameplay:row 1 .
      point:2-2 a gameplay:Point ; gameplay:column 2 ; gameplay:row 2 .
      point:5-5 a gameplay:Point ; gameplay:column 5 ; gameplay:row 5 .`);
  }

  function breakingForBothWhiteStones(rule: string) {
    return [
      { focus: "https://example.com/gameplay#whitesCornerStone", rule },
      { focus: "https://example.com/gameplay#whitesEdgeStone", rule },
    ];
  }

  describe("the Placement that captures them", () => {
    it("can take the one Liberty their String had left, which follows the rules", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(edgeCapture({})),
        [],
      );
    });

    it("can't be on a Point that isn't their String's Liberty", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          edgeCapture({ capturingPoint: "point:5-5" }),
        ),
        breakingForBothWhiteStones(CAPTURED_WHEN_ITS_LAST_LIBERTY_IS_TAKEN),
      );
    });

    it("can't capture them while their String has another Liberty", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          edgeCapture({
            blacksSecondPoint: "point:5-5",
            liberties: "point:1-3, point:2-2",
          }),
        ),
        breakingForBothWhiteStones(CAPTURED_WHEN_ITS_LAST_LIBERTY_IS_TAKEN),
      );
    });

    it("can't capture one of Black's own Stones as well", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          edgeCapture({ blacksFirstStoneCaptured: true }),
        ),
        [
          {
            focus: "https://example.com/gameplay#blacksFirstStone",
            rule: CAPTURES_ONLY_THE_OTHER_PLAYERS_STONES,
          },
        ],
      );
    });

    it("can't capture White's corner Stone and leave the other Stone of its String on the Board", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          edgeCapture({ whitesEdgeStoneCaptured: false }),
        ),
        [
          {
            focus: "https://example.com/gameplay#whitesEdgeStone",
            rule: CAPTURES_THE_WHOLE_STRING,
          },
        ],
      );
    });
  });
});

describe("A White Stone both Players agreed was dead", () => {
  const disputeThenBlackPasses = `
    example:whitesDispute a gameplay:Dispute ;
      gameplay:color gameplay:White ;
      gameplay:follows example:blackPlaces .
    example:blackPasses a gameplay:Pass ;
      gameplay:color gameplay:Black ;
      gameplay:follows example:whitesDispute .`;

  function deadStoneInGameEndedBy(kindOfWhitesLastMove: string, capture = "") {
    const endsWithBothPassing = kindOfWhitesLastMove === "Pass";
    const movesBeforeTheLast = endsWithBothPassing
      ? disputeThenBlackPasses
      : "";
    const moveBeforeTheLast = endsWithBothPassing
      ? "example:blackPasses"
      : "example:blackPlaces";
    return statements(`
      example:game a gameplay:Game ; gameplay:endedBy example:lastMove .
      ${kindOfWhitesLastMove === "Resignation" ? winsAfterTheOtherResigned("blackPlayer") : WHITE_WINS_ON_SCORE}
      example:whitePlaces a gameplay:Placement ; gameplay:moveOfGame example:game .
      example:deadWhiteStone a gameplay:DeadStone ;
        gameplay:placedBy example:whitePlaces ${capture} .
      example:blackPlaces a gameplay:Placement ; gameplay:follows example:whitePlaces .
      example:blackStone a gameplay:Stone ; gameplay:placedBy example:blackPlaces .
      ${movesBeforeTheLast}
      example:lastMove a gameplay:${kindOfWhitesLastMove} ;
        gameplay:color gameplay:White ;
        gameplay:follows ${moveBeforeTheLast} .`);
  }

  function breaking(rule: string) {
    return [{ focus: "https://example.com/gameplay#deadWhiteStone", rule }];
  }

  describe("the Move that ended its Game", () => {
    it("can be an Acceptance, which follows the rules", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          deadStoneInGameEndedBy("Acceptance"),
        ),
        [],
      );
    });

    it("can't be a Resignation, after which nothing is scored", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          deadStoneInGameEndedBy("Resignation"),
        ),
        breaking(DEAD_STONES_ONLY_AFTER_ACCEPTANCE),
      );
    });

    it("can't be a Pass, after which every Stone still on the Board counts", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          deadStoneInGameEndedBy("Pass"),
        ),
        breaking(DEAD_STONES_ONLY_AFTER_ACCEPTANCE),
      );
    });
  });

  describe("its Capture", () => {
    it("can't have happened, since it was still on the Board at Game End", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          deadStoneInGameEndedBy(
            "Acceptance",
            "; gameplay:capturedBy example:blackPlaces",
          ),
        ),
        breaking(DEAD_STONE_NEVER_CAPTURED),
      );
    });
  });
});

describe("After both Players pass in the same Round, the candidates for Dead Stones", () => {
  function answeredProposal(whitesAnswer: string, blacksAnswer: string) {
    const blacksAnswerStatement = blacksAnswer
      ? `example:blacksAnswer a gameplay:${blacksAnswer} ;
          gameplay:color gameplay:Black ;
          gameplay:follows example:whitesAnswer .`
      : "";
    return `
      @prefix point: <https://go.swille.site/data/gameplay/point/> .
      example:blackPlaces a gameplay:Placement ; gameplay:color gameplay:Black .
      example:blackStone a gameplay:Stone ; gameplay:placedBy example:blackPlaces .
      example:whitePlaces a gameplay:Placement ;
        gameplay:color gameplay:White ;
        gameplay:follows example:blackPlaces .
      example:whiteStone a gameplay:Stone ; gameplay:placedBy example:whitePlaces .
      example:blackPasses a gameplay:Pass ;
        gameplay:color gameplay:Black ;
        gameplay:follows example:whitePlaces .
      example:whitePasses a gameplay:Pass ;
        gameplay:color gameplay:White ;
        gameplay:follows example:blackPasses .
      example:blacksProposal a gameplay:DeadStoneProposal ;
        gameplay:color gameplay:Black ;
        gameplay:follows example:whitePasses .
      example:whitesAnswer a gameplay:${whitesAnswer} ;
        gameplay:color gameplay:White ;
        gameplay:follows example:blacksProposal .
      ${blacksAnswerStatement}`;
  }

  function identifiedBy(
    identifyingMove: string,
    whitesAnswer: string,
    blacksAnswer = "",
  ) {
    return statements(`${answeredProposal(whitesAnswer, blacksAnswer)}
      example:${identifyingMove} gameplay:identifiesCandidate point:4-5 .`);
  }

  function breakingFor(identifyingMove: string) {
    return [
      {
        focus: `https://example.com/gameplay#${identifyingMove}`,
        rule: ONLY_PROPOSAL_OR_WHITES_ACCEPTANCE_IDENTIFIES,
      },
    ];
  }

  describe("the Move that identifies them", () => {
    it("can be Black's Dead Stone Proposal, which follows the rules", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          identifiedBy("blacksProposal", "Acceptance", "Acceptance"),
        ),
        [],
      );
    });

    it("can be White's Acceptance of the proposal, which follows the rules", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          identifiedBy("whitesAnswer", "Acceptance", "Acceptance"),
        ),
        [],
      );
    });

    it("can't be White's Dispute of the proposal", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          identifiedBy("whitesAnswer", "Dispute"),
        ),
        breakingFor("whitesAnswer"),
      );
    });

    it("can't be Black's Acceptance of White's candidates", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          identifiedBy("blacksAnswer", "Acceptance", "Acceptance"),
        ),
        breakingFor("blacksAnswer"),
      );
    });

    it("can't be Black's Dispute of White's candidates", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          identifiedBy("blacksAnswer", "Acceptance", "Dispute"),
        ),
        breakingFor("blacksAnswer"),
      );
    });

    it("can't be a Pass", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          identifiedBy("whitePasses", "Acceptance", "Acceptance"),
        ),
        breakingFor("whitePasses"),
      );
    });
  });
});

describe("A Dead Stone Proposal in a Game on a 9×9 Board", () => {
  function proposalIdentifying(column: number, row: number) {
    return statements(`
      @prefix point: <https://go.swille.site/data/gameplay/point/> .
      example:game a gameplay:Game ; gameplay:playedOn example:board .
      example:board a gameplay:Board ; gameplay:boardSize gameplay:NineByNine .
      example:blacksProposal a gameplay:DeadStoneProposal ;
        gameplay:moveOfGame example:game ;
        gameplay:identifiesCandidate example:point .
      example:point a gameplay:Point ; gameplay:column ${column} ; gameplay:row ${row} .`);
  }

  const outsideTheBoard = [
    {
      focus: "https://example.com/gameplay#blacksProposal",
      rule: CANDIDATE_WITHIN_BOARD_SIZE,
    },
  ];

  describe("the Point of a candidate it identifies", () => {
    it("can be at the ninth column and row, which follows the rules", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(proposalIdentifying(9, 9)),
        [],
      );
    });

    it("can't be past the ninth column", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(proposalIdentifying(10, 5)),
        outsideTheBoard,
      );
    });

    it("can't be past the ninth row", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(proposalIdentifying(5, 10)),
        outsideTheBoard,
      );
    });

    it("can't be before the first column or row", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(proposalIdentifying(0, 5)),
        outsideTheBoard,
      );
    });
  });
});

describe("A Board Size", () => {
  describe("the Star Points it has", () => {
    it("can be the ones the formal model states for 9×9, 13×13 and 19×19, which follow the rules", async () => {
      assert.deepEqual(await findStatementsBreakingGameplayRules(""), []);
    });

    it("can't lie past its lines", async () => {
      const starPointPastTheNinthLine = statements(`
        @prefix point: <https://go.swille.site/data/gameplay/point/> .
        gameplay:NineByNine gameplay:hasStarPoint point:10-10 .
        point:10-10 a gameplay:Point ; gameplay:column 10 ; gameplay:row 10 .`);

      assert.deepEqual(
        await findStatementsBreakingGameplayRules(starPointPastTheNinthLine),
        [
          {
            focus: "https://go.swille.site/domain/gameplay#NineByNine",
            rule: STAR_POINT_WITHIN_BOARD_SIZE,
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
        ${winsAfterTheOtherResigned("whitePlayer")}
        example:resignation a gameplay:Resignation .`);

      assert.deepEqual(
        await findStatementsBreakingGameplayRules(endedByResignation),
        [],
      );
    });

    it("can't be a Placement", async () => {
      const endedByPlacement = statements(`
        example:game a gameplay:Game ; gameplay:endedBy example:placement .
        ${WHITE_WINS_ON_SCORE}
        example:placement a gameplay:Placement .
        example:stone a gameplay:Stone ; gameplay:placedBy example:placement .`);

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

describe("A Challenge a friend has accepted, and the Game it starts", () => {
  function gameStartedBy(challenge: string) {
    return statements(`
      ${challenge}
      example:game a gameplay:Game ;
        gameplay:startedBy example:challenge .`);
  }

  it("can be created, which follows the rules", async () => {
    assert.deepEqual(
      await findStatementsBreakingGameplayRules(
        gameStartedBy(`
          example:challenge a players:Challenge ;
            players:acceptedBy example:friend .`),
      ),
      [],
    );
  });

  it("can't be created any more once the Challenge is a Failed Start", async () => {
    assert.deepEqual(
      await findStatementsBreakingGameplayRules(
        gameStartedBy(`
          example:challenge a players:FailedStart ;
            players:acceptedBy example:friend .`),
      ),
      [
        {
          focus: "https://example.com/gameplay#game",
          rule: "A Failed Start never becomes a Game",
        },
      ],
    );
  });
});

describe("A Game started by accepting a Challenge for a 13×13 Board", () => {
  function gameOnBoardOfSize(boardSize: string) {
    return statements(`
      example:challenge a players:Challenge ; players:boardSizeChosen 13 .
      example:game a gameplay:Game ;
        gameplay:startedBy example:challenge ;
        gameplay:playedOn example:board .
      example:board a gameplay:Board ; gameplay:boardSize ${boardSize} .`);
  }

  describe("the Board Size of its Board", () => {
    it("can be 13×13, which follows the rules", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          gameOnBoardOfSize("gameplay:ThirteenByThirteen"),
        ),
        [],
      );
    });

    it("can't be 9×9", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          gameOnBoardOfSize("gameplay:NineByNine"),
        ),
        [
          {
            focus: "https://example.com/gameplay#game",
            rule: BOARD_SIZE_MATCHES_CHALLENGE,
          },
        ],
      );
    });
  });
});

describe("After a Game on a 13×13 Board, one of its Players offers a Rematch", () => {
  const gameEndedByResignation = `
    example:resignation a gameplay:Resignation ;
      gameplay:color gameplay:White .
    example:game gameplay:endedBy example:resignation ;
      gameplay:winner example:blackPlayer .`;

  function rematchOf({
    gameEnd = gameEndedByResignation,
    creator = "example:whitePlayer",
    opponent = "example:blackPlayer",
    lineCount = 13,
  }) {
    return statements(`
      ${PLAYERS_OF_THE_GAME}
      example:game a gameplay:Game ; gameplay:playedOn example:board .
      example:board a gameplay:Board ;
        gameplay:boardSize gameplay:ThirteenByThirteen .
      ${gameEnd}
      example:rematch a players:Rematch ;
        gameplay:rematchOf example:game ;
        players:createdBy ${creator} ;
        players:offeredTo ${opponent} ;
        players:boardSizeChosen ${lineCount} .`);
  }

  function breaking(rule: string) {
    return [{ focus: "https://example.com/gameplay#rematch", rule }];
  }

  describe("the Game it follows", () => {
    it("can have ended with a Resignation", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(rematchOf({})),
        [],
      );
    });

    it("can't still be in progress", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(rematchOf({ gameEnd: "" })),
        breaking(REMATCH_AFTER_GAME_END),
      );
    });
  });

  describe("the Players it is between", () => {
    it("can be the Game's two Players, whichever of them offers it", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          rematchOf({
            creator: "example:blackPlayer",
            opponent: "example:whitePlayer",
          }),
        ),
        [],
      );
    });

    it("can't include a Player who didn't play in the Game", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          rematchOf({ opponent: "example:stranger" }),
        ),
        breaking(REMATCH_BETWEEN_THE_SAME_PLAYERS),
      );
    });

    it("can't be the same Player twice", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          rematchOf({ opponent: "example:whitePlayer" }),
        ),
        breaking(REMATCH_BETWEEN_THE_SAME_PLAYERS),
      );
    });
  });

  describe("its Board Size", () => {
    it("can't differ from the Game's", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(rematchOf({ lineCount: 9 })),
        breaking(REMATCH_ON_THE_SAME_BOARD_SIZE),
      );
    });
  });
});

describe("A Game that ended with a Pass", () => {
  const passesThenWhitesDispute = `
    example:blackPasses a gameplay:Pass ; gameplay:color gameplay:Black .
    example:whitePasses a gameplay:Pass ;
      gameplay:color gameplay:White ;
      gameplay:follows example:blackPasses .
    example:blacksProposal a gameplay:DeadStoneProposal ;
      gameplay:color gameplay:Black ;
      gameplay:follows example:whitePasses .
    example:whitesDispute a gameplay:Dispute ;
      gameplay:color gameplay:White ;
      gameplay:follows example:blacksProposal .`;

  function gameEndedBy(lastMove: string, moves: string) {
    return statements(`
      example:game a gameplay:Game ; gameplay:endedBy example:${lastMove} .
      ${WHITE_WINS_ON_SCORE}
      ${moves}`);
  }

  function breaking(rule: string) {
    return [{ focus: "https://example.com/gameplay#game", rule }];
  }

  describe("its last Move", () => {
    it("can be White's Pass right after Black's, after a Dispute, which follows the rules", async () => {
      const bothPassAfterTheDispute = `${passesThenWhitesDispute}
        example:blackPassesAgain a gameplay:Pass ;
          gameplay:color gameplay:Black ;
          gameplay:follows example:whitesDispute .
        example:whitePassesAgain a gameplay:Pass ;
          gameplay:color gameplay:White ;
          gameplay:follows example:blackPassesAgain .`;

      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          gameEndedBy("whitePassesAgain", bothPassAfterTheDispute),
        ),
        [],
      );
    });

    it("can't be Black's Pass, since White must be the last to pass", async () => {
      const blackPassesAfterTheDispute = `${passesThenWhitesDispute}
        example:blackPassesAgain a gameplay:Pass ;
          gameplay:color gameplay:Black ;
          gameplay:follows example:whitesDispute .`;

      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          gameEndedBy("blackPassesAgain", blackPassesAfterTheDispute),
        ),
        breaking(ENDED_BY_WHITES_PASS_AFTER_BLACKS),
      );
    });

    it("can't be White's Pass after Black places a Stone", async () => {
      const whitePassesAfterBlackPlaces = `${passesThenWhitesDispute}
        example:blackPlaces a gameplay:Placement ;
          gameplay:color gameplay:Black ;
          gameplay:follows example:whitesDispute .
        example:blackStone a gameplay:Stone ; gameplay:placedBy example:blackPlaces .
        example:whitePassesAgain a gameplay:Pass ;
          gameplay:color gameplay:White ;
          gameplay:follows example:blackPlaces .`;

      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          gameEndedBy("whitePassesAgain", whitePassesAfterBlackPlaces),
        ),
        breaking(ENDED_BY_WHITES_PASS_AFTER_BLACKS),
      );
    });

    it("can't come before any Dispute, since Black must then propose Dead Stones", async () => {
      const bothPassBeforeAnyDispute = `
        example:blackPasses a gameplay:Pass ; gameplay:color gameplay:Black .
        example:whitePasses a gameplay:Pass ;
          gameplay:color gameplay:White ;
          gameplay:follows example:blackPasses .`;

      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          gameEndedBy("whitePasses", bothPassBeforeAnyDispute),
        ),
        breaking(ENDED_BY_A_PASS_ONLY_AFTER_A_DISPUTE),
      );
    });
  });
});

describe("A Game that ended when Black resigned", () => {
  function gameWithMovesAfterTheResignation(movesAfter: string) {
    return statements(`
      example:game a gameplay:Game ; gameplay:endedBy example:blacksResignation .
      ${winsAfterTheOtherResigned("whitePlayer")}
      example:blackPlaces a gameplay:Placement ;
        gameplay:color gameplay:Black ;
        gameplay:moveOfGame example:game .
      example:blackStone a gameplay:Stone ; gameplay:placedBy example:blackPlaces .
      example:whitePlaces a gameplay:Placement ;
        gameplay:color gameplay:White ;
        gameplay:moveOfGame example:game ;
        gameplay:follows example:blackPlaces .
      example:whiteStone a gameplay:Stone ; gameplay:placedBy example:whitePlaces .
      example:blacksResignation a gameplay:Resignation ;
        gameplay:color gameplay:Black ;
        gameplay:moveOfGame example:game ;
        gameplay:follows example:whitePlaces .
      ${movesAfter}`);
  }

  describe("the Moves after Black's Resignation", () => {
    it("can be none, which follows the rules", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          gameWithMovesAfterTheResignation(""),
        ),
        [],
      );
    });

    it("can't include a White Placement, since the Game is over", async () => {
      const whitePlacesAfterTheResignation = `
        example:whitePlacesAgain a gameplay:Placement ;
          gameplay:color gameplay:White ;
          gameplay:moveOfGame example:game ;
          gameplay:follows example:blacksResignation .
        example:secondWhiteStone a gameplay:Stone ;
          gameplay:placedBy example:whitePlacesAgain .`;

      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          gameWithMovesAfterTheResignation(whitePlacesAfterTheResignation),
        ),
        [
          {
            focus: "https://example.com/gameplay#whitePlacesAgain",
            rule: NO_MOVE_AFTER_GAME_END,
          },
        ],
      );
    });
  });
});

describe("The published Game Record fixtures", () => {
  for (const { name, gameRecord } of readPublishedGameRecords()) {
    it(`agree with every rule on the facts a Game Record records: ${name}`, async () => {
      assert.deepEqual(
        await findPartsOfGameBreakingGameplayRules(gameRecord),
        [],
      );
    });
  }
});

describe("At Game End, the engine works out who won a Game between two Players", () => {
  /**
   * The Resignation names no Color, so that the rules on who may win after a
   * Resignation, and on Scores, leave the Winner to the rules tested here.
   */
  function gameWon(
    winners: string,
    gameEnd = "gameplay:endedBy example:resignation ;",
  ) {
    return statements(`
      example:game a gameplay:Game ;
        ${gameEnd}
        gameplay:blackPlayer example:blackPlayer ;
        gameplay:whitePlayer example:whitePlayer ;
        gameplay:winner ${winners} .
      example:resignation a gameplay:Resignation ;
        gameplay:moveOfGame example:game .`);
  }

  function breaking(rule: string) {
    return [{ focus: "https://example.com/gameplay#game", rule }];
  }

  describe("its Winner", () => {
    it("can be the White Player, which follows the rules", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          gameWon("example:whitePlayer"),
        ),
        [],
      );
    });

    it("can be the Black Player, which follows the rules", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          gameWon("example:blackPlayer"),
        ),
        [],
      );
    });

    it("can't be a Player who didn't play in the Game", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(gameWon("example:onlooker")),
        breaking(WINNER_PLAYS_IN_THE_GAME),
      );
    });

    it("can't be both Players, since there is always exactly one", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          gameWon("example:blackPlayer, example:whitePlayer"),
        ),
        breaking(ONE_WINNER),
      );
    });

    it("can't be decided before Game End", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          gameWon("example:whitePlayer", ""),
        ),
        breaking(WINNER_ONLY_AFTER_GAME_END),
      );
    });

    it("can't be missing once the Game has ended", async () => {
      const gameWithoutAWinner = statements(`
        example:game a gameplay:Game ;
          gameplay:endedBy example:blacksResignation ;
          gameplay:blackPlayer example:blackPlayer ;
          gameplay:whitePlayer example:whitePlayer .
        example:blacksResignation a gameplay:Resignation ;
          gameplay:color gameplay:Black ;
          gameplay:moveOfGame example:game .`);

      assert.deepEqual(
        await findStatementsBreakingGameplayRules(gameWithoutAWinner),
        breaking(ENDED_GAME_HAS_A_WINNER),
      );
    });
  });
});

describe("A Game that ended when a Player resigned", () => {
  function gameResignedBy(resigningColor: string, winner: string) {
    return statements(`
      example:game a gameplay:Game ;
        gameplay:endedBy example:resignation ;
        gameplay:blackPlayer example:blackPlayer ;
        gameplay:whitePlayer example:whitePlayer ;
        gameplay:winner ${winner} .
      example:resignation a gameplay:Resignation ;
        gameplay:color gameplay:${resigningColor} ;
        gameplay:moveOfGame example:game .`);
  }

  const breakingWinnerIsTheOtherPlayer = [
    {
      focus: "https://example.com/gameplay#game",
      rule: RESIGNING_PLAYER_LOSES,
    },
  ];

  describe("its Winner, after Black resigned", () => {
    it("can be the White Player, which follows the rules", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          gameResignedBy("Black", "example:whitePlayer"),
        ),
        [],
      );
    });

    it("can't be the Black Player, who forfeited the Game", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          gameResignedBy("Black", "example:blackPlayer"),
        ),
        breakingWinnerIsTheOtherPlayer,
      );
    });
  });

  describe("its Winner, after White resigned", () => {
    it("can be the Black Player, which follows the rules", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          gameResignedBy("White", "example:blackPlayer"),
        ),
        [],
      );
    });

    it("can't be the White Player, who forfeited the Game", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          gameResignedBy("White", "example:whitePlayer"),
        ),
        breakingWinnerIsTheOtherPlayer,
      );
    });
  });
});

describe("At Game End, the engine scores a Game that White won after both Players agreed on the Dead Stones", () => {
  function score(name: string, player: string, value: number) {
    return `example:${name} a gameplay:Score ;
      gameplay:scoreOf example:game ;
      gameplay:scoreFor example:${player} ;
      gist:numericValue ${value.toFixed(1)} .`;
  }

  function scoredGame(...scores: string[]) {
    return statements(`
      example:game a gameplay:Game ;
        gameplay:endedBy example:whitesAcceptance ;
        gameplay:blackPlayer example:blackPlayer ;
        gameplay:whitePlayer example:whitePlayer ;
        gameplay:winner example:whitePlayer .
      example:whitesAcceptance a gameplay:Acceptance ;
        gameplay:color gameplay:White ;
        gameplay:moveOfGame example:game .
      ${scores.join("\n")}`);
  }

  const blacksScore = score("blacksScore", "blackPlayer", 40);
  const whitesScore = score("whitesScore", "whitePlayer", 48.5);

  describe("the Players its Scores are for", () => {
    it("can be Black and White, one Score each, which follows the rules", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          scoredGame(blacksScore, whitesScore),
        ),
        [],
      );
    });

    it("can't include a Player who didn't play in the Game", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          scoredGame(
            blacksScore,
            whitesScore,
            score("onlookersScore", "onlooker", 3),
          ),
        ),
        [
          {
            focus: "https://example.com/gameplay#onlookersScore",
            rule: SCORE_FOR_A_PLAYER_OF_THE_GAME,
          },
        ],
      );
    });

    it("can't include Black twice", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          scoredGame(
            blacksScore,
            score("secondBlackScore", "blackPlayer", 41),
            whitesScore,
          ),
        ),
        [
          {
            focus: "https://example.com/gameplay#game",
            rule: ONE_SCORE_PER_PLAYER,
          },
        ],
      );
    });

    it("can't leave out Black, since the Game didn't end with a Resignation", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(scoredGame(whitesScore)),
        [
          {
            focus: "https://example.com/gameplay#game",
            rule: SCORED_UNLESS_RESIGNED,
          },
        ],
      );
    });

    it("can't be none, since the Game didn't end with a Resignation", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(scoredGame()),
        [
          {
            focus: "https://example.com/gameplay#game",
            rule: SCORED_UNLESS_RESIGNED,
          },
        ],
      );
    });
  });

  describe("the Winner's Score", () => {
    it("can't be lower than the Opponent's", async () => {
      const blacksHigherScore = score("blacksScore", "blackPlayer", 50);

      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          scoredGame(blacksHigherScore, whitesScore),
        ),
        [
          {
            focus: "https://example.com/gameplay#game",
            rule: WINNER_HAS_THE_HIGHER_SCORE,
          },
        ],
      );
    });
  });
});

describe("A Game that ended when Black resigned, before any scoring", () => {
  function resignedGame(scores: string) {
    return statements(`
      example:game a gameplay:Game ;
        gameplay:endedBy example:blacksResignation ;
        gameplay:blackPlayer example:blackPlayer ;
        gameplay:whitePlayer example:whitePlayer ;
        gameplay:winner example:whitePlayer .
      example:blacksResignation a gameplay:Resignation ;
        gameplay:color gameplay:Black ;
        gameplay:moveOfGame example:game .
      ${scores}`);
  }

  describe("its Scores", () => {
    it("can be none, which follows the rules", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(resignedGame("")),
        [],
      );
    });

    it("can't include one, since a Resignation ends the Game unscored", async () => {
      const whitesScore = `example:whitesScore a gameplay:Score ;
        gameplay:scoreOf example:game ;
        gameplay:scoreFor example:whitePlayer ;
        gist:numericValue 48.5 .`;

      assert.deepEqual(
        await findStatementsBreakingGameplayRules(resignedGame(whitesScore)),
        [
          {
            focus: "https://example.com/gameplay#game",
            rule: NO_SCORES_AFTER_RESIGNATION,
          },
        ],
      );
    });
  });
});

describe("A Game started by accepting a Challenge, in which both Players pass", () => {
  interface Times {
    challengeCreated?: string[];
    gameStarted?: string[];
    blackPassed?: string[];
    whitePassed?: string[];
  }

  function dateTimes(times: string[]) {
    return times.map((time) => `"${time}"^^xsd:dateTime`).join(", ");
  }

  function gameWithTimes({
    challengeCreated = ["2026-12-15T09:00:00Z"],
    gameStarted = ["2026-12-15T09:30:00Z"],
    blackPassed = ["2026-12-15T09:31:00Z"],
    whitePassed = ["2026-12-15T09:32:00Z"],
  }: Times) {
    return statements(`
      example:challenge a players:Challenge ;
        players:createdAt ${dateTimes(challengeCreated)} .
      example:game a gameplay:Game ;
        gameplay:startedBy example:challenge ;
        gameplay:startedAt ${dateTimes(gameStarted)} .
      example:blackPasses a gameplay:Pass ;
        gameplay:color gameplay:Black ;
        gameplay:moveOfGame example:game ;
        gameplay:madeAt ${dateTimes(blackPassed)} .
      example:whitePasses a gameplay:Pass ;
        gameplay:color gameplay:White ;
        gameplay:moveOfGame example:game ;
        gameplay:follows example:blackPasses ;
        gameplay:madeAt ${dateTimes(whitePassed)} .`);
  }

  describe("the time each Move was made", () => {
    it("can be after the Game started and after the Move it follows, which follows the rules", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(gameWithTimes({})),
        [],
      );
    });

    it("can be the same as the Move it follows, since both may fall in the same microsecond", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          gameWithTimes({ whitePassed: ["2026-12-15T09:31:00Z"] }),
        ),
        [],
      );
    });

    it("can't be before the Game started", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          gameWithTimes({ blackPassed: ["2026-12-15T09:29:00Z"] }),
        ),
        [
          {
            focus: "https://example.com/gameplay#blackPasses",
            rule: NO_MOVE_BEFORE_GAME_START,
          },
        ],
      );
    });

    it("can't be before the Move it follows", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          gameWithTimes({ whitePassed: ["2026-12-15T09:30:30Z"] }),
        ),
        [
          {
            focus: "https://example.com/gameplay#whitePasses",
            rule: NO_MOVE_BEFORE_THE_MOVE_IT_FOLLOWS,
          },
        ],
      );
    });

    it("can't be two different times", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          gameWithTimes({
            blackPassed: ["2026-12-15T09:31:00Z", "2026-12-15T09:31:30Z"],
          }),
        ),
        [
          {
            focus: "https://example.com/gameplay#blackPasses",
            rule: MOVE_MADE_AT_ONE_TIME,
          },
        ],
      );
    });
  });

  describe("the time the Game started", () => {
    it("can't be before its Challenge was created", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          gameWithTimes({ challengeCreated: ["2026-12-15T09:45:00Z"] }),
        ),
        [
          {
            focus: "https://example.com/gameplay#game",
            rule: NO_GAME_BEFORE_ITS_CHALLENGE,
          },
        ],
      );
    });

    it("can't be two different times", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          gameWithTimes({
            gameStarted: ["2026-12-15T09:30:00Z", "2026-12-15T09:20:00Z"],
          }),
        ),
        [
          {
            focus: "https://example.com/gameplay#game",
            rule: GAME_STARTED_AT_ONE_TIME,
          },
        ],
      );
    });
  });
});

describe("A Player's Game History", () => {
  const gameBlackResigned = `${winsAfterTheOtherResigned("whitePlayer")}
    example:blackResigns a gameplay:Resignation ;
      gameplay:moveOfGame example:game ;
      gameplay:color gameplay:Black .
    example:game a gameplay:Game ;
      gameplay:endedBy example:blackResigns .`;
  const gameInProgress = `${PLAYERS_OF_THE_GAME}
    example:game a gameplay:Game .`;

  function gameHistoryOf(player: string, playedGame: string) {
    return statements(`${playedGame}
      example:gameHistory a gameplay:GameHistory ;
        gameplay:gameHistoryOf example:${player} ;
        gameplay:hasEndedGame example:game .`);
  }

  function breaking(rule: string) {
    return [{ focus: "https://example.com/gameplay#gameHistory", rule }];
  }

  describe("a Game in it", () => {
    it("can be one the Player lost", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          gameHistoryOf("blackPlayer", gameBlackResigned),
        ),
        [],
      );
    });

    it("can be one the Player won", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          gameHistoryOf("whitePlayer", gameBlackResigned),
        ),
        [],
      );
    });

    it("can't still be in progress", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          gameHistoryOf("blackPlayer", gameInProgress),
        ),
        breaking(GAME_HISTORY_HOLDS_ENDED_GAMES),
      );
    });

    it("can't be one between two other Players", async () => {
      assert.deepEqual(
        await findStatementsBreakingGameplayRules(
          gameHistoryOf("someoneElse", gameBlackResigned),
        ),
        breaking(GAME_HISTORY_HOLDS_ITS_PLAYERS_GAMES),
      );
    });
  });
});
