import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { findStatementsBreakingPlayersRules } from "../src/players-rules.ts";

const PREFIXES = `
  @prefix players: <https://go.swille.site/domain/players#> .
  @prefix example: <https://example.com/players#> .
  @prefix xsd: <http://www.w3.org/2001/XMLSchema#> .
`;

const CHALLENGE = "https://example.com/players#challenge";
const CANCELLATION = "https://example.com/players#cancellation";
const COLOR_ASSIGNMENT = "https://example.com/players#colorAssignment";
const GIVES_COLORS_TO_BOTH_PLAYERS =
  "A Color Assignment gives Black and White to the Challenge's creator and the Player who accepted it";

const NOT_PENDING_ONCE_ANSWERED_OR_CANCELED =
  "A Pending Challenge has not been accepted, declined or canceled";
const REMATCH = "https://example.com/players#rematch";
const DECLINE = "https://example.com/players#decline";

const challengeSharedByCreator = `
  example:challenge a players:Challenge ; players:createdBy example:creator .
  example:creator a players:Player .
  example:friend a players:Player .
  example:stranger a players:Player .
`;

function players(statements: string) {
  return `${PREFIXES}${challengeSharedByCreator}${statements}`;
}

describe("A Challenge its creator has shared", () => {
  describe("calling it a Pending Challenge", () => {
    it("can be right while no one has accepted or canceled it", async () => {
      const pending = players("example:challenge a players:PendingChallenge .");

      assert.deepEqual(await findStatementsBreakingPlayersRules(pending), []);
    });

    it("can't be right once a friend has accepted it", async () => {
      const acceptedButPending = players(`
        example:challenge a players:PendingChallenge ;
          players:acceptedBy example:friend .`);

      assert.deepEqual(
        await findStatementsBreakingPlayersRules(acceptedButPending),
        [
          {
            focus: CHALLENGE,
            rule: NOT_PENDING_ONCE_ANSWERED_OR_CANCELED,
          },
        ],
      );
    });

    it("can't be right once its creator has canceled it", async () => {
      const canceledButPending = players(`
        example:challenge a players:PendingChallenge .
        example:cancellation a players:Cancellation ;
          players:cancels example:challenge ;
          players:canceledBy example:creator .`);

      assert.deepEqual(
        await findStatementsBreakingPlayersRules(canceledButPending),
        [
          {
            focus: CHALLENGE,
            rule: NOT_PENDING_ONCE_ANSWERED_OR_CANCELED,
          },
        ],
      );
    });
  });
});

describe("A Challenge its creator has shared, and the Player who accepts it", () => {
  it("can be a friend, which follows the rules", async () => {
    const acceptedByFriend = players(
      "example:challenge players:acceptedBy example:friend .",
    );

    assert.deepEqual(
      await findStatementsBreakingPlayersRules(acceptedByFriend),
      [],
    );
  });

  it("can't be its creator, since a Challenge is for another Player", async () => {
    const acceptedByCreator = players(
      "example:challenge players:acceptedBy example:creator .",
    );

    assert.deepEqual(
      await findStatementsBreakingPlayersRules(acceptedByCreator),
      [
        {
          focus: CHALLENGE,
          rule: "Only a Player other than its creator can accept a Challenge",
        },
      ],
    );
  });
});

describe("A Challenge its creator has shared, and when it was created", () => {
  it("can be one time, which follows the rules", async () => {
    const createdOnce = players(
      'example:challenge players:createdAt "2026-12-15T09:00:00Z"^^xsd:dateTime .',
    );

    assert.deepEqual(await findStatementsBreakingPlayersRules(createdOnce), []);
  });

  it("can't be two different times", async () => {
    const createdTwice = players(`
      example:challenge players:createdAt
        "2026-12-15T09:00:00Z"^^xsd:dateTime,
        "2026-12-15T09:05:00Z"^^xsd:dateTime .`);

    assert.deepEqual(await findStatementsBreakingPlayersRules(createdTwice), [
      { focus: CHALLENGE, rule: "A Challenge was created at one time" },
    ]);
  });
});

describe("A Cancellation of a Challenge", () => {
  describe("the Player who cancels it", () => {
    it("can be the Challenge's creator, which follows the rules", async () => {
      const canceledByCreator = players(`
        example:cancellation a players:Cancellation ;
          players:cancels example:challenge ;
          players:canceledBy example:creator .`);

      assert.deepEqual(
        await findStatementsBreakingPlayersRules(canceledByCreator),
        [],
      );
    });

    it("can't be anyone else", async () => {
      const canceledByStranger = players(`
        example:cancellation a players:Cancellation ;
          players:cancels example:challenge ;
          players:canceledBy example:stranger .`);

      assert.deepEqual(
        await findStatementsBreakingPlayersRules(canceledByStranger),
        [
          {
            focus: CANCELLATION,
            rule: "Only the Player who created a Challenge can cancel it",
          },
        ],
      );
    });
  });

  describe("the Challenge it cancels", () => {
    it("can't have been accepted already", async () => {
      const canceledAfterAcceptance = players(`
        example:challenge players:acceptedBy example:friend .
        example:cancellation a players:Cancellation ;
          players:cancels example:challenge ;
          players:canceledBy example:creator .`);

      assert.deepEqual(
        await findStatementsBreakingPlayersRules(canceledAfterAcceptance),
        [
          {
            focus: CANCELLATION,
            rule: "Only a Pending Challenge can be canceled",
          },
        ],
      );
    });
  });
});

describe("After a friend accepts a Challenge, Colors are assigned at random", () => {
  const acceptedByFriend =
    "example:challenge players:acceptedBy example:friend .";

  function colorAssignment(black: string, white: string) {
    return players(`${acceptedByFriend}
      example:colorAssignment a players:ColorAssignment ;
        players:assignsColorsFor example:challenge ;
        players:assignsBlackTo ${black} ;
        players:assignsWhiteTo ${white} .`);
  }

  describe("the Players given Black and White", () => {
    it("can be the creator as Black and the friend as White", async () => {
      assert.deepEqual(
        await findStatementsBreakingPlayersRules(
          colorAssignment("example:creator", "example:friend"),
        ),
        [],
      );
    });

    it("can be the friend as Black and the creator as White", async () => {
      assert.deepEqual(
        await findStatementsBreakingPlayersRules(
          colorAssignment("example:friend", "example:creator"),
        ),
        [],
      );
    });

    it("can't include a Player who neither created nor accepted the Challenge", async () => {
      assert.deepEqual(
        await findStatementsBreakingPlayersRules(
          colorAssignment("example:creator", "example:stranger"),
        ),
        [{ focus: COLOR_ASSIGNMENT, rule: GIVES_COLORS_TO_BOTH_PLAYERS }],
      );
    });

    it("can't be the same Player twice", async () => {
      assert.deepEqual(
        await findStatementsBreakingPlayersRules(
          colorAssignment("example:creator", "example:creator"),
        ),
        [{ focus: COLOR_ASSIGNMENT, rule: GIVES_COLORS_TO_BOTH_PLAYERS }],
      );
    });
  });

  describe("the Challenge it assigns Colors for", () => {
    it("can't still be waiting for a friend to accept it", async () => {
      const assignedBeforeAcceptance = players(`
        example:colorAssignment a players:ColorAssignment ;
          players:assignsColorsFor example:challenge ;
          players:assignsBlackTo example:creator ;
          players:assignsWhiteTo example:friend .`);

      assert.deepEqual(
        await findStatementsBreakingPlayersRules(assignedBeforeAcceptance),
        [
          { focus: COLOR_ASSIGNMENT, rule: GIVES_COLORS_TO_BOTH_PLAYERS },
          {
            focus: COLOR_ASSIGNMENT,
            rule: "Colors are assigned only once a Challenge is accepted",
          },
        ],
      );
    });
  });
});

describe("After a Game ends, one of its Players offers their Opponent a Rematch", () => {
  const declinedByOpponent = `
    example:decline a players:Decline ;
      players:declines example:rematch ;
      players:declinedBy example:opponent .`;

  function rematchOffered(whatFollowed: string) {
    return `${PREFIXES}
      example:rematch a players:Rematch ;
        players:createdBy example:creator ;
        players:offeredTo example:opponent .
      example:creator a players:Player .
      example:opponent a players:Player .
      example:stranger a players:Player .
      ${whatFollowed}`;
  }

  describe("the Player who accepts it", () => {
    it("can be the Opponent it was offered to", async () => {
      const acceptedByOpponent = rematchOffered(
        "example:rematch players:acceptedBy example:opponent .",
      );

      assert.deepEqual(
        await findStatementsBreakingPlayersRules(acceptedByOpponent),
        [],
      );
    });

    it("can't be any other Player", async () => {
      const acceptedByStranger = rematchOffered(
        "example:rematch players:acceptedBy example:stranger .",
      );

      assert.deepEqual(
        await findStatementsBreakingPlayersRules(acceptedByStranger),
        [
          {
            focus: REMATCH,
            rule: "Only the Opponent a Rematch is offered to can accept it",
          },
        ],
      );
    });
  });

  describe("the Player who declines it", () => {
    it("can be the Opponent it was offered to", async () => {
      assert.deepEqual(
        await findStatementsBreakingPlayersRules(
          rematchOffered(declinedByOpponent),
        ),
        [],
      );
    });

    it("can't be the Player who offered it, who can cancel it instead", async () => {
      const declinedByCreator = rematchOffered(`
        example:decline a players:Decline ;
          players:declines example:rematch ;
          players:declinedBy example:creator .`);

      assert.deepEqual(
        await findStatementsBreakingPlayersRules(declinedByCreator),
        [
          {
            focus: DECLINE,
            rule: "Only the Opponent a Rematch is offered to can decline it",
          },
        ],
      );
    });
  });

  describe("the Player who offered it", () => {
    it("can cancel it while the Opponent hasn't answered", async () => {
      const canceledByCreator = rematchOffered(`
        example:cancellation a players:Cancellation ;
          players:cancels example:rematch ;
          players:canceledBy example:creator .`);

      assert.deepEqual(
        await findStatementsBreakingPlayersRules(canceledByCreator),
        [],
      );
    });
  });

  describe("once the Opponent has declined it", () => {
    it("can't still be a Pending Challenge", async () => {
      const declinedButPending = rematchOffered(`${declinedByOpponent}
        example:rematch a players:PendingChallenge .`);

      assert.deepEqual(
        await findStatementsBreakingPlayersRules(declinedButPending),
        [{ focus: REMATCH, rule: NOT_PENDING_ONCE_ANSWERED_OR_CANCELED }],
      );
    });

    it("can't be accepted", async () => {
      const declinedAndAccepted = rematchOffered(`${declinedByOpponent}
        example:rematch players:acceptedBy example:opponent .`);

      assert.deepEqual(
        await findStatementsBreakingPlayersRules(declinedAndAccepted),
        [{ focus: DECLINE, rule: "A declined Rematch is never accepted" }],
      );
    });

    it("can't be canceled", async () => {
      const declinedThenCanceled = rematchOffered(`${declinedByOpponent}
        example:cancellation a players:Cancellation ;
          players:cancels example:rematch ;
          players:canceledBy example:creator .`);

      assert.deepEqual(
        await findStatementsBreakingPlayersRules(declinedThenCanceled),
        [
          {
            focus: CANCELLATION,
            rule: "Only a Pending Challenge can be canceled",
          },
        ],
      );
    });
  });
});

describe("After a friend accepts a Challenge, the site can't create the Game within 20 hours", () => {
  describe("calling it a Failed Start", () => {
    it("can be right, since the Challenge was accepted", async () => {
      const acceptedWithoutAGame = players(`
        example:challenge a players:FailedStart ;
          players:acceptedBy example:friend .`);

      assert.deepEqual(
        await findStatementsBreakingPlayersRules(acceptedWithoutAGame),
        [],
      );
    });

    it("can't be right for a Challenge no one accepted, which has no Game to create", async () => {
      const neverAccepted = players(
        "example:challenge a players:FailedStart .",
      );

      assert.deepEqual(
        await findStatementsBreakingPlayersRules(neverAccepted),
        [
          {
            focus: CHALLENGE,
            rule: "Only an accepted Challenge can be a Failed Start",
          },
        ],
      );
    });
  });
});
