import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { answerQuestion } from "../src/competency-questions.ts";

const PREFIXES = `
  PREFIX gameplay: <https://go.swille.site/domain/gameplay#>
  PREFIX players: <https://go.swille.site/domain/players#>
  PREFIX example: <https://example.com/gameplay#>
`;

const DATA_PREFIXES = `
  @prefix gameplay: <https://go.swille.site/domain/gameplay#> .
  @prefix players: <https://go.swille.site/domain/players#> .
  @prefix point: <https://go.swille.site/data/gameplay/point/> .
  @prefix example: <https://example.com/gameplay#> .
`;

function question(sparql: string) {
  return `${PREFIXES}${sparql}`;
}

function exampleData(turtle: string) {
  return `${DATA_PREFIXES}${turtle}`;
}

function example(name: string) {
  return `https://example.com/gameplay#${name}`;
}

describe("Questions the formal model answers about Players and their Challenges", () => {
  it("Which of a Player's Challenges are still pending?", () => {
    const challengesShared = exampleData(`
      example:pendingChallenge a players:PendingChallenge ;
        players:createdBy example:creator .
      example:acceptedChallenge a players:Challenge ;
        players:createdBy example:creator ;
        players:acceptedBy example:friend .`);

    assert.deepEqual(
      answerQuestion(
        question(`
          SELECT ?challenge WHERE {
            ?challenge a players:PendingChallenge ;
              players:createdBy example:creator .
          }`),
        challengesShared,
      ),
      [{ challenge: example("pendingChallenge") }],
    );
  });

  it("Who plays Black in the Game a Challenge started?", () => {
    const gameStarted = exampleData(`
      example:challenge a players:Challenge ;
        players:createdBy example:creator ;
        players:acceptedBy example:friend .
      example:game a gameplay:Game ;
        gameplay:startedBy example:challenge ;
        gameplay:blackPlayer example:friend ;
        gameplay:whitePlayer example:creator .`);

    assert.deepEqual(
      answerQuestion(
        question(`
          SELECT ?player WHERE {
            ?game gameplay:startedBy example:challenge ;
              gameplay:blackPlayer ?player .
          }`),
        gameStarted,
      ),
      [{ player: example("friend") }],
    );
  });
});

describe("Questions the formal model answers about how a Game is structured", () => {
  const twoRounds = exampleData(`
    example:firstRound a gameplay:Round ; gameplay:roundOfGame example:game .
    example:secondRound a gameplay:Round ; gameplay:roundOfGame example:game .
    example:blackPlacesTurn gameplay:turnOfRound example:firstRound .
    example:whitePlacesTurn gameplay:turnOfRound example:firstRound .
    example:blackPassesTurn gameplay:turnOfRound example:secondRound .
    example:whiteResignsTurn gameplay:turnOfRound example:secondRound .
    example:blackPlaces a gameplay:Placement ;
      gameplay:color gameplay:Black ;
      gameplay:madeInTurn example:blackPlacesTurn .
    example:whitePlaces a gameplay:Placement ;
      gameplay:color gameplay:White ;
      gameplay:madeInTurn example:whitePlacesTurn .
    example:blackPasses a gameplay:Pass ;
      gameplay:color gameplay:Black ;
      gameplay:madeInTurn example:blackPassesTurn .
    example:whiteResigns a gameplay:Resignation ;
      gameplay:color gameplay:White ;
      gameplay:madeInTurn example:whiteResignsTurn .
    example:game a gameplay:Game ; gameplay:endedBy example:whiteResigns .`);

  it("Which Moves did Black make in the second Round?", () => {
    assert.deepEqual(
      answerQuestion(
        question(`
          SELECT ?move WHERE {
            ?move gameplay:madeInTurn/gameplay:turnOfRound example:secondRound ;
              gameplay:color gameplay:Black .
          }`),
        twoRounds,
      ),
      [{ move: example("blackPasses") }],
    );
  });

  it("Which Move ended the Game, and what kind of Move was it?", () => {
    assert.deepEqual(
      answerQuestion(
        question(`
          SELECT ?move ?kind WHERE {
            example:game gameplay:endedBy ?move .
            ?move a ?kind .
          }`),
        twoRounds,
      ),
      [
        {
          move: example("whiteResigns"),
          kind: "https://go.swille.site/domain/gameplay#Resignation",
        },
      ],
    );
  });
});

describe("Questions the formal model answers about the Board", () => {
  const cornerCapture = exampleData(`
    example:whitePlaces a gameplay:Placement .
    example:whiteCornerStone a gameplay:Stone ;
      gameplay:placedBy example:whitePlaces ;
      gameplay:onPoint point:1-1 ;
      gameplay:capturedBy example:blackCaptures .
    example:blackCaptures a gameplay:Placement ; gameplay:follows example:whitePlaces .
    example:capturingStone a gameplay:Stone ;
      gameplay:placedBy example:blackCaptures ;
      gameplay:onPoint point:2-1 .
    point:1-1 a gameplay:Point ; gameplay:column 1 ; gameplay:row 1 .
    point:2-1 a gameplay:Point ; gameplay:column 2 ; gameplay:row 1 .`);

  it("Which Point was a Stone placed on?", () => {
    assert.deepEqual(
      answerQuestion(
        question(`
          SELECT ?column ?row WHERE {
            example:capturingStone gameplay:onPoint ?point .
            ?point gameplay:column ?column ; gameplay:row ?row .
          }`),
        cornerCapture,
      ),
      [{ column: "2", row: "1" }],
    );
  });

  it("Which Stones did a Placement capture?", () => {
    assert.deepEqual(
      answerQuestion(
        question(`
          SELECT ?stone WHERE {
            ?stone gameplay:capturedBy example:blackCaptures .
          }`),
        cornerCapture,
      ),
      [{ stone: example("whiteCornerStone") }],
    );
  });

  it("What are the Star Points of a 13×13 Board?", () => {
    assert.deepEqual(
      answerQuestion(
        question(`
          SELECT ?column ?row WHERE {
            gameplay:ThirteenByThirteen gameplay:hasStarPoint ?starPoint .
            ?starPoint gameplay:column ?column ; gameplay:row ?row .
          }
          ORDER BY ?row ?column`),
        exampleData(""),
      ),
      [
        { column: "4", row: "4" },
        { column: "10", row: "4" },
        { column: "7", row: "7" },
        { column: "4", row: "10" },
        { column: "10", row: "10" },
      ],
    );
  });
});
