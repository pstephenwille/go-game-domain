import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { answerQuestion } from "../src/competency-questions.ts";

const PREFIXES = `
  PREFIX gist: <https://w3id.org/semanticarts/ns/ontology/gist/>
  PREFIX gameplay: <https://go.swille.site/domain/gameplay#>
  PREFIX players: <https://go.swille.site/domain/players#>
  PREFIX example: <https://example.com/gameplay#>
  PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>
`;

const DATA_PREFIXES = `
  @prefix gist: <https://w3id.org/semanticarts/ns/ontology/gist/> .
  @prefix gameplay: <https://go.swille.site/domain/gameplay#> .
  @prefix players: <https://go.swille.site/domain/players#> .
  @prefix point: <https://go.swille.site/data/gameplay/point/> .
  @prefix example: <https://example.com/gameplay#> .
  @prefix xsd: <http://www.w3.org/2001/XMLSchema#> .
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

describe("A competency question asked over example data", () => {
  describe("the terms the example data uses", () => {
    it("can't include one the formal model doesn't define", () => {
      const dataWithAnUndefinedTerm = exampleData(
        "example:stone a gameplay:Pebble .",
      );

      assert.throws(
        () =>
          answerQuestion(
            question("SELECT ?stone WHERE { ?stone a gameplay:Pebble }"),
            dataWithAnUndefinedTerm,
          ),
        {
          message:
            "The example data uses terms the formal model doesn't define: https://go.swille.site/domain/gameplay#Pebble",
        },
      );
    });
  });
});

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

describe("Questions the formal model answers about Rematches of a Game that ended", () => {
  const rematchesOfOneGame = exampleData(`
    example:endedGame a gameplay:Game ;
      gameplay:blackPlayer example:ada ;
      gameplay:whitePlayer example:grace .
    example:declinedRematch a players:Rematch ;
      gameplay:rematchOf example:endedGame ;
      players:createdBy example:ada ;
      players:offeredTo example:grace .
    example:decline a players:Decline ;
      players:declines example:declinedRematch ;
      players:declinedBy example:grace .
    example:acceptedRematch a players:Rematch ;
      gameplay:rematchOf example:endedGame ;
      players:createdBy example:grace ;
      players:offeredTo example:ada ;
      players:acceptedBy example:ada .
    example:nextGame a gameplay:Game ;
      gameplay:startedBy example:acceptedRematch .
    example:waitingRematch a players:Rematch, players:PendingChallenge ;
      gameplay:rematchOf example:endedGame ;
      players:createdBy example:ada ;
      players:offeredTo example:grace .`);

  function ask(sparql: string) {
    return answerQuestion(question(sparql), rematchesOfOneGame);
  }

  it("Which Rematches are waiting for a Player's answer?", () => {
    assert.deepEqual(
      ask(`
        SELECT ?rematch WHERE {
          ?rematch a players:PendingChallenge ;
            players:offeredTo example:grace .
        }`),
      [{ rematch: example("waitingRematch") }],
    );
  });

  it("Who declined a Rematch?", () => {
    assert.deepEqual(
      ask(`
        SELECT ?player WHERE {
          ?decline players:declines example:declinedRematch ;
            players:declinedBy ?player .
        }`),
      [{ player: example("grace") }],
    );
  });

  it("Which Games started as a Rematch of this one?", () => {
    assert.deepEqual(
      ask(`
        SELECT ?game WHERE {
          ?game gameplay:startedBy/gameplay:rematchOf example:endedGame .
        }`),
      [{ game: example("nextGame") }],
    );
  });
});

describe("Questions the formal model answers about what Players did with their Challenges", () => {
  const challengesAndTheirGames = exampleData(`
    example:creator a players:Player ; players:playerName "Ada" .
    example:friend a players:Player ; players:playerName "Grace" .
    example:newcomer a players:Player ; players:playerName "Alan" .
    example:olderPendingChallenge a players:PendingChallenge ;
      players:createdBy example:creator ;
      players:boardSizeChosen 13 ;
      players:createdAt "2026-12-14T08:00:00Z"^^xsd:dateTime .
    example:newerPendingChallenge a players:PendingChallenge ;
      players:createdBy example:creator ;
      players:boardSizeChosen 9 ;
      players:createdAt "2026-12-16T08:00:00Z"^^xsd:dateTime .
    example:canceledChallenge a players:Challenge ;
      players:createdBy example:creator ;
      players:createdAt "2026-12-15T08:00:00Z"^^xsd:dateTime .
    example:cancellation a players:Cancellation ;
      players:cancels example:canceledChallenge ;
      players:canceledBy example:creator .
    example:acceptedChallenge a players:Challenge ;
      players:createdBy example:creator ;
      players:acceptedBy example:friend .
    example:challengeTheFriendShared a players:Challenge ;
      players:createdBy example:friend ;
      players:acceptedBy example:creator .
    example:failedStart a players:FailedStart ;
      players:createdBy example:friend ;
      players:acceptedBy example:newcomer .
    example:gameWithTheFriend a gameplay:Game ;
      gameplay:startedBy example:acceptedChallenge ;
      gameplay:startedAt "2026-12-15T10:00:00Z"^^xsd:dateTime ;
      gameplay:blackPlayer example:friend ;
      gameplay:whitePlayer example:creator ;
      gameplay:winner example:creator .
    example:returnGame a gameplay:Game ;
      gameplay:startedBy example:challengeTheFriendShared ;
      gameplay:blackPlayer example:creator ;
      gameplay:whitePlayer example:friend ;
      gameplay:winner example:friend .`);

  function ask(sparql: string) {
    return answerQuestion(question(sparql), challengesAndTheirGames);
  }

  it("Which of a Player's Pending Challenges are there, newest first?", () => {
    assert.deepEqual(
      ask(`
        SELECT ?challenge WHERE {
          ?challenge a players:PendingChallenge ;
            players:createdBy example:creator ;
            players:createdAt ?created .
        }
        ORDER BY DESC(?created)`),
      [
        { challenge: example("newerPendingChallenge") },
        { challenge: example("olderPendingChallenge") },
      ],
    );
  });

  it("Which Board Size did the creator choose for a Challenge?", () => {
    assert.deepEqual(
      ask(`
        SELECT ?lineCount WHERE {
          example:olderPendingChallenge players:boardSizeChosen ?lineCount .
        }`),
      [{ lineCount: "13" }],
    );
  });

  it("Who canceled a Challenge, and when was it created?", () => {
    assert.deepEqual(
      ask(`
        SELECT ?canceler ?created WHERE {
          ?cancellation players:cancels example:canceledChallenge ;
            players:canceledBy ?canceler .
          example:canceledChallenge players:createdAt ?created .
        }`),
      [{ canceler: example("creator"), created: "2026-12-15T08:00:00Z" }],
    );
  });

  it("Which Challenges did a Player accept?", () => {
    assert.deepEqual(
      ask(`
        SELECT ?challenge WHERE {
          ?challenge players:acceptedBy example:friend .
        }`),
      [{ challenge: example("acceptedChallenge") }],
    );
  });

  it("Which accepted Challenges never became a Game?", () => {
    assert.deepEqual(
      ask(`
        SELECT ?challenge WHERE {
          ?challenge a players:FailedStart .
        }`),
      [{ challenge: example("failedStart") }],
    );
  });

  it("When was a Challenge accepted, which is when its Game started?", () => {
    assert.deepEqual(
      ask(`
        SELECT ?accepted WHERE {
          ?game gameplay:startedBy example:acceptedChallenge ;
            gameplay:startedAt ?accepted .
        }`),
      [{ accepted: "2026-12-15T10:00:00Z" }],
    );
  });

  it("Which Games came from Challenges a Player created?", () => {
    assert.deepEqual(
      ask(`
        SELECT ?game WHERE {
          ?game gameplay:startedBy/players:createdBy example:creator .
        }`),
      [{ game: example("gameWithTheFriend") }],
    );
  });

  it("Whom has a Player played against, and by what Player Name?", () => {
    assert.deepEqual(
      ask(`
        SELECT DISTINCT ?opponent ?name WHERE {
          {
            ?game gameplay:blackPlayer example:creator ;
              gameplay:whitePlayer ?opponent .
          } UNION {
            ?game gameplay:whitePlayer example:creator ;
              gameplay:blackPlayer ?opponent .
          }
          ?opponent players:playerName ?name .
        }`),
      [{ opponent: example("friend"), name: "Grace" }],
    );
  });

  it("How many Games has each Player won?", () => {
    assert.deepEqual(
      ask(`
        SELECT ?player (COUNT(?game) AS ?gamesWon) WHERE {
          ?game gameplay:winner ?player .
        }
        GROUP BY ?player
        ORDER BY ?player`),
      [
        { player: example("creator"), gamesWon: "1" },
        { player: example("friend"), gamesWon: "1" },
      ],
    );
  });

  it("Which Players have never played a Game?", () => {
    assert.deepEqual(
      ask(`
        SELECT ?player WHERE {
          ?player a players:Player .
          FILTER NOT EXISTS {
            { ?game gameplay:blackPlayer ?player }
            UNION
            { ?game gameplay:whitePlayer ?player }
          }
        }`),
      [{ player: example("newcomer") }],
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

describe("Questions the formal model answers about how a Game is scored", () => {
  it("What is the Komi under the AGA rules?", () => {
    assert.deepEqual(
      answerQuestion(
        question(
          "SELECT ?komi WHERE { gameplay:AGARuleset gameplay:komi ?komi }",
        ),
        exampleData(""),
      ),
      [{ komi: "7.5" }],
    );
  });

  it("Which Scoring Method do the AGA rules use?", () => {
    assert.deepEqual(
      answerQuestion(
        question(`
          SELECT ?scoringMethod WHERE {
            gameplay:AGARuleset gameplay:scoringMethod ?scoringMethod .
          }`),
        exampleData(""),
      ),
      [{ scoringMethod: "https://go.swille.site/domain/gameplay#AreaScoring" }],
    );
  });
});

describe("Questions the formal model answers about the candidates for Dead Stones", () => {
  const whiteIdentifiesDeadBlackStones = exampleData(`
    example:blacksProposal a gameplay:DeadStoneProposal ;
      gameplay:color gameplay:Black ;
      gameplay:identifiesCandidate point:4-5 .
    example:whitesAcceptance a gameplay:Acceptance ;
      gameplay:color gameplay:White ;
      gameplay:follows example:blacksProposal ;
      gameplay:identifiesCandidate point:1-1, point:1-2 .
    example:blacksAcceptance a gameplay:Acceptance ;
      gameplay:color gameplay:Black ;
      gameplay:follows example:whitesAcceptance .`);

  it("Which Points did White's Acceptance identify as candidates?", () => {
    assert.deepEqual(
      answerQuestion(
        question(`
          SELECT ?point WHERE {
            example:whitesAcceptance gameplay:identifiesCandidate ?point .
          }
          ORDER BY ?point`),
        whiteIdentifiesDeadBlackStones,
      ),
      [
        { point: "https://go.swille.site/data/gameplay/point/1-1" },
        { point: "https://go.swille.site/data/gameplay/point/1-2" },
      ],
    );
  });

  it("Which Moves identified a given Point as a candidate?", () => {
    assert.deepEqual(
      answerQuestion(
        question(`
          SELECT ?move WHERE {
            ?move gameplay:identifiesCandidate <https://go.swille.site/data/gameplay/point/4-5> .
          }`),
        whiteIdentifiesDeadBlackStones,
      ),
      [{ move: example("blacksProposal") }],
    );
  });
});

describe("Questions the formal model answers about Dead Stones", () => {
  it("Which Stones were removed as dead before scoring?", () => {
    const gameEndedWithDeadStones = exampleData(`
      example:whiteStone a gameplay:Stone .
      example:deadWhiteStone a gameplay:DeadStone .
      example:deadBlackStone a gameplay:DeadStone .`);

    assert.deepEqual(
      answerQuestion(
        question(`
          SELECT ?stone WHERE { ?stone a gameplay:DeadStone }
          ORDER BY ?stone`),
        gameEndedWithDeadStones,
      ),
      [
        { stone: example("deadBlackStone") },
        { stone: example("deadWhiteStone") },
      ],
    );
  });
});

describe("Questions the formal model answers about who won a Game", () => {
  it("Who won the Game?", () => {
    const gameWhiteWon = exampleData(`
      example:game a gameplay:Game ;
        gameplay:blackPlayer example:blackPlayer ;
        gameplay:whitePlayer example:whitePlayer ;
        gameplay:winner example:whitePlayer .`);

    assert.deepEqual(
      answerQuestion(
        question(
          "SELECT ?player WHERE { example:game gameplay:winner ?player }",
        ),
        gameWhiteWon,
      ),
      [{ player: example("whitePlayer") }],
    );
  });
});

describe("Questions the formal model answers about the Scores at Game End", () => {
  const scoredGameWhiteWon = exampleData(`
    example:game a gameplay:Game ;
      gameplay:blackPlayer example:blackPlayer ;
      gameplay:whitePlayer example:whitePlayer ;
      gameplay:winner example:whitePlayer .
    example:blacksScore a gameplay:Score ;
      gameplay:scoreOf example:game ;
      gameplay:scoreFor example:blackPlayer ;
      gist:numericValue 40.0 .
    example:whitesScore a gameplay:Score ;
      gameplay:scoreOf example:game ;
      gameplay:scoreFor example:whitePlayer ;
      gist:numericValue 48.5 .`);

  it("What was each Player's Score at Game End?", () => {
    assert.deepEqual(
      answerQuestion(
        question(`
          SELECT ?player ?score WHERE {
            ?gamesScore gameplay:scoreOf example:game ;
              gameplay:scoreFor ?player ;
              gist:numericValue ?score .
          }
          ORDER BY ?player`),
        scoredGameWhiteWon,
      ),
      [
        { player: example("blackPlayer"), score: "40" },
        { player: example("whitePlayer"), score: "48.5" },
      ],
    );
  });

  it("By how much did the Winner win?", () => {
    assert.deepEqual(
      answerQuestion(
        question(`
          SELECT ?winner ?margin WHERE {
            example:game gameplay:winner ?winner .
            ?winnersScore gameplay:scoreOf example:game ;
              gameplay:scoreFor ?winner ;
              gist:numericValue ?winningScore .
            ?otherScore gameplay:scoreOf example:game ;
              gameplay:scoreFor ?otherPlayer ;
              gist:numericValue ?losingScore .
            FILTER (?otherPlayer != ?winner)
            BIND (?winningScore - ?losingScore AS ?margin)
          }`),
        scoredGameWhiteWon,
      ),
      [{ winner: example("whitePlayer"), margin: "8.5" }],
    );
  });
});

describe("Questions the formal model answers about which Placements are legal", () => {
  it("Which Rules do the AGA rules include?", () => {
    assert.deepEqual(
      answerQuestion(
        question(
          "SELECT ?rule WHERE { gameplay:AGARuleset gameplay:hasRule ?rule }",
        ),
        exampleData(""),
      ),
      [{ rule: "https://go.swille.site/domain/gameplay#SituationalSuperko" }],
    );
  });

  it("Which term in the formal model names a Capture?", () => {
    assert.deepEqual(
      answerQuestion(
        question(`
          PREFIX skos: <http://www.w3.org/2004/02/skos/core#>
          SELECT ?term WHERE { ?term skos:prefLabel "Capture" }`),
        exampleData(""),
      ),
      [{ term: "https://go.swille.site/domain/gameplay#capturedBy" }],
    );
  });

  it("Which kinds of Placement does the formal model define?", () => {
    assert.deepEqual(
      answerQuestion(
        question(`
          PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
          SELECT ?kindOfPlacement WHERE {
            ?kindOfPlacement rdfs:subClassOf gameplay:Placement .
          }`),
        exampleData(""),
      ),
      [
        {
          kindOfPlacement: "https://go.swille.site/domain/gameplay#SelfCapture",
        },
      ],
    );
  });
});

describe("Questions the formal model answers about Notifications and Replays", () => {
  it("Which Player was a Notification sent to, and about which Game?", () => {
    const notificationSent = exampleData(`
      example:game a gameplay:Game ;
        gameplay:blackPlayer example:creator ;
        gameplay:whitePlayer example:friend .
      example:yourTurn a gameplay:Notification ;
        gameplay:notifies example:friend ;
        gameplay:aboutGame example:game .`);

    assert.deepEqual(
      answerQuestion(
        question(`
          SELECT ?player ?game WHERE {
            example:yourTurn gameplay:notifies ?player ;
              gameplay:aboutGame ?game .
          }`),
        notificationSent,
      ),
      [{ player: example("friend"), game: example("game") }],
    );
  });

  it("Which Rematch was a Notification about, and which Game had ended?", () => {
    const rematchNotificationSent = exampleData(`
      example:game a gameplay:Game ;
        gameplay:blackPlayer example:creator ;
        gameplay:whitePlayer example:friend .
      example:rematch a players:Rematch ;
        players:createdBy example:creator .
      example:rematchOffered a gameplay:Notification ;
        gameplay:notifies example:friend ;
        gameplay:aboutGame example:game ;
        gameplay:aboutRematch example:rematch .`);

    assert.deepEqual(
      answerQuestion(
        question(`
          SELECT ?rematch ?endedGame WHERE {
            example:rematchOffered gameplay:aboutRematch ?rematch ;
              gameplay:aboutGame ?endedGame .
          }`),
        rematchNotificationSent,
      ),
      [{ rematch: example("rematch"), endedGame: example("game") }],
    );
  });

  it("What does a Replay step through?", () => {
    assert.deepEqual(
      answerQuestion(
        question(`
          PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
          SELECT ?steppedThrough WHERE {
            gameplay:replays rdfs:range ?steppedThrough .
          }`),
        exampleData(""),
      ),
      [{ steppedThrough: "https://go.swille.site/domain/gameplay#GameRecord" }],
    );
  });
});

describe("Questions the formal model answers about a Player's Game History", () => {
  it("Which Games has this Player finished, and who won each?", () => {
    const twoGamesOneStillInProgress = exampleData(`
      example:endedGame a gameplay:Game ;
        gameplay:blackPlayer example:ana ;
        gameplay:whitePlayer example:ben ;
        gameplay:endedBy example:benResigns ;
        gameplay:winner example:ana .
      example:benResigns a gameplay:Resignation .
      example:gameInProgress a gameplay:Game ;
        gameplay:blackPlayer example:ben ;
        gameplay:whitePlayer example:ana .
      example:anasGameHistory a gameplay:GameHistory ;
        gameplay:gameHistoryOf example:ana ;
        gameplay:hasEndedGame example:endedGame .`);

    assert.deepEqual(
      answerQuestion(
        question(`
          SELECT ?game ?winner WHERE {
            ?gameHistory gameplay:gameHistoryOf example:ana ;
              gameplay:hasEndedGame ?game .
            ?game gameplay:winner ?winner .
          }`),
        twoGamesOneStillInProgress,
      ),
      [{ game: example("endedGame"), winner: example("ana") }],
    );
  });
});

describe("Questions the formal model answers about when things happen", () => {
  const twoGamesFromChallenges = exampleData(`
    example:challenge a players:Challenge ;
      players:createdBy example:creator ;
      players:acceptedBy example:friend ;
      players:createdAt "2026-12-15T09:00:00Z"^^xsd:dateTime .
    example:game a gameplay:Game ;
      gameplay:startedBy example:challenge ;
      gameplay:startedAt "2026-12-15T09:30:00Z"^^xsd:dateTime ;
      gameplay:endedBy example:whiteResigns .
    example:blackPlaces a gameplay:Placement ;
      gameplay:moveOfGame example:game ;
      gameplay:madeAt "2026-12-15T09:31:00Z"^^xsd:dateTime .
    example:whiteResigns a gameplay:Resignation ;
      gameplay:moveOfGame example:game ;
      gameplay:follows example:blackPlaces ;
      gameplay:madeAt "2026-12-16T18:00:00Z"^^xsd:dateTime .
    example:gameNotYetMovedIn a gameplay:Game ;
      gameplay:startedAt "2026-12-08T12:00:00Z"^^xsd:dateTime .`);

  it("When was this Challenge created?", () => {
    assert.deepEqual(
      answerQuestion(
        question(`
          SELECT ?created WHERE {
            example:challenge players:createdAt ?created .
          }`),
        twoGamesFromChallenges,
      ),
      [{ created: "2026-12-15T09:00:00Z" }],
    );
  });

  it("When did this Game start, which is when its Challenge was accepted?", () => {
    assert.deepEqual(
      answerQuestion(
        question(`
          SELECT ?started WHERE {
            example:game gameplay:startedAt ?started .
          }`),
        twoGamesFromChallenges,
      ),
      [{ started: "2026-12-15T09:30:00Z" }],
    );
  });

  it("When was each Move made?", () => {
    assert.deepEqual(
      answerQuestion(
        question(`
          SELECT ?move ?made WHERE {
            ?move gameplay:moveOfGame example:game ;
              gameplay:madeAt ?made .
          }
          ORDER BY ?made`),
        twoGamesFromChallenges,
      ),
      [
        { move: example("blackPlaces"), made: "2026-12-15T09:31:00Z" },
        { move: example("whiteResigns"), made: "2026-12-16T18:00:00Z" },
      ],
    );
  });

  it("When did this Game end, which is when the Move that ended it was made?", () => {
    assert.deepEqual(
      answerQuestion(
        question(`
          SELECT ?ended WHERE {
            example:game gameplay:endedBy/gameplay:madeAt ?ended .
          }`),
        twoGamesFromChallenges,
      ),
      [{ ended: "2026-12-16T18:00:00Z" }],
    );
  });

  const LAST_PLAYED = `
    SELECT ?game (COALESCE(MAX(?made), SAMPLE(?started)) AS ?lastPlayed) WHERE {
      ?game a gameplay:Game ;
        gameplay:startedAt ?started .
      OPTIONAL {
        ?move gameplay:moveOfGame ?game ;
          gameplay:madeAt ?made .
      }
    }
    GROUP BY ?game`;

  it("When was each Game last played: its latest Move, or its start if no Move has been made?", () => {
    assert.deepEqual(
      answerQuestion(
        question(`${LAST_PLAYED} ORDER BY ?game`),
        twoGamesFromChallenges,
      ),
      [
        { game: example("game"), lastPlayed: "2026-12-16T18:00:00Z" },
        {
          game: example("gameNotYetMovedIn"),
          lastPlayed: "2026-12-08T12:00:00Z",
        },
      ],
    );
  });

  it("Which Games were played in the week starting Monday, December 14, 2026?", () => {
    assert.deepEqual(
      answerQuestion(
        question(`
          SELECT ?game WHERE {
            { ${LAST_PLAYED} }
            FILTER (?lastPlayed >= "2026-12-14T00:00:00Z"^^xsd:dateTime &&
              ?lastPlayed < "2026-12-21T00:00:00Z"^^xsd:dateTime)
          }`),
        twoGamesFromChallenges,
      ),
      [{ game: example("game") }],
    );
  });
});
