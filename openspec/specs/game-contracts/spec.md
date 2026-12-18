# game-contracts Specification

## Purpose

Defines the requests and events that take two Players from a Challenge to one stone seen by both, so each service and the frontend can be built and tested separately.

## Requirements

### Requirement: Create a Challenge
The Players contract SHALL let a signed-in Player create a Challenge on the Board Size they choose, 9, 13 or 19, and receive its id.

#### Scenario: Challenge created
- **WHEN** a signed-in Player creates a Challenge on Board Size 19
- **THEN** the response contains the Challenge's id, a status of pending, Board Size 19 and the time it was created

#### Scenario: Unsupported Board Size
- **WHEN** a Player creates a Challenge on a Board Size other than 9, 13 or 19, or gives none
- **THEN** the request is rejected as invalid

#### Scenario: Not signed in
- **WHEN** the request carries no valid identity token
- **THEN** it is rejected as unauthenticated

### Requirement: Accept a Challenge
The Players contract SHALL let a signed-in Player accept another Player's pending Challenge, which assigns colors and starts a game.

#### Scenario: Challenge accepted
- **WHEN** a second Player accepts a pending Challenge
- **THEN** the response contains the game's id and the color assigned to that Player

#### Scenario: Challenge already accepted
- **WHEN** a Player accepts a Challenge that a different Player already accepted
- **THEN** the request is rejected as a conflict

#### Scenario: Repeated acceptance
- **WHEN** the Player who accepted the Challenge accepts it again
- **THEN** the response is the same game and color as before

#### Scenario: Own Challenge
- **WHEN** a Player accepts their own Challenge
- **THEN** the request is rejected as a conflict

#### Scenario: Unknown Challenge
- **WHEN** the Challenge does not exist
- **THEN** the request is rejected as not found

### Requirement: Read a Challenge
The Players contract SHALL let any signed-in Player read a pending Challenge, with its Board Size, the Player who created it and when, and only the two Players of an accepted Challenge read it, with the game's id and their own color.

#### Scenario: Friend checks a pending Challenge
- **WHEN** a Player who did not create a pending Challenge reads it before accepting
- **THEN** the response contains a status of pending, the Challenge's Board Size, the Player who created it and the time it was created

#### Scenario: Stranger reads an accepted Challenge
- **WHEN** a Player who is neither of an accepted Challenge's two Players reads it
- **THEN** the request is rejected as forbidden

#### Scenario: Creator checks an accepted Challenge
- **WHEN** the Player who created a Challenge reads it after it has been accepted
- **THEN** the response contains a status of accepted, the Board Size, the game's id and that Player's color

### Requirement: Choose and read a Player Name
The Players contract SHALL let a signed-in Player choose their own Player Name and read any Player's, and SHALL NOT carry any Player's email.

#### Scenario: Name chosen
- **WHEN** a Player chooses a usable Player Name
- **THEN** any Player who reads that Player receives it

#### Scenario: Unusable name
- **WHEN** a Player chooses a name that does not follow the rules for one
- **THEN** the request is rejected as invalid

#### Scenario: No name chosen
- **WHEN** a Player reads a Player who has chosen no name
- **THEN** the response has no name

### Requirement: Announce game-start
The Players contract SHALL define a game-start event carrying the game's id, the id of the Player for each color, and the Board Size chosen for the Challenge.

#### Scenario: Gameplay receives game-start
- **WHEN** a Challenge is accepted
- **THEN** the event alone gives Gameplay everything it needs to create the game without calling Players

#### Scenario: Larger Board
- **WHEN** a Challenge on Board Size 13 is accepted
- **THEN** the event carries Board Size 13

#### Scenario: Event delivered twice
- **WHEN** the same game-start event arrives again
- **THEN** its game id lets the receiver recognize it and create no second game

### Requirement: Read a game
The Gameplay contract SHALL let either Player of a game read its Game Record.

#### Scenario: Player opens the game
- **WHEN** a Player of the game reads it
- **THEN** the response is its Game Record

#### Scenario: Game not created yet
- **WHEN** the game-start event has not been processed
- **THEN** the request is rejected as not found, and the client may retry

#### Scenario: Not a Player of this game
- **WHEN** anyone else reads the game
- **THEN** the request is rejected as forbidden

### Requirement: Read a Player's games
The Gameplay contract SHALL let a Player read every game they play, with when each was last played.

#### Scenario: Player with games
- **WHEN** a Player reads their games
- **THEN** the response holds the Game Record of each, and the time of its latest move, or of its start

#### Scenario: Player without games
- **WHEN** a Player who plays no games reads them
- **THEN** the response is an empty list

### Requirement: Turn Notifications on and off
The Gameplay contract SHALL let a Player turn their Notifications on and off in one browser, and SHALL define the Notification that the browser is sent.

#### Scenario: Turned on
- **WHEN** a Player turns Notifications on in a browser
- **THEN** that browser is sent Notifications naming the game, and whether it is the Player's turn or the game has ended

#### Scenario: Turned off twice
- **WHEN** a Player turns Notifications off in a browser where they are already off
- **THEN** the request succeeds

### Requirement: Place a stone
The Gameplay contract SHALL let a Player of a game submit a Placement by giving its Point and the move number they believe comes next.

#### Scenario: Placement accepted
- **WHEN** Black places a stone on an empty Point as move 1
- **THEN** the response contains the recorded Placement

#### Scenario: Illegal Placement
- **WHEN** the Point is off the board or already occupied
- **THEN** the request is rejected as illegal, with a reason the client can act on

#### Scenario: Not this Player's turn
- **WHEN** a Player submits a Placement on the other Player's turn
- **THEN** the request is rejected as a conflict

#### Scenario: Stale move number
- **WHEN** the move number is not the next one
- **THEN** the request is rejected as a conflict and nothing is recorded

#### Scenario: Dead Stone Proposal due
- **WHEN** Black places a stone after both Players have just passed in the same Round
- **THEN** the request is rejected as illegal (dead-stone-proposal-due)

### Requirement: Announce a placed stone
The Gameplay contract SHALL define a stone-placed event, sent to both Players connected to the game, carrying the game's id, the move number, the color and the Point.

#### Scenario: Opponent sees the stone
- **WHEN** a Placement is recorded
- **THEN** the connected opponent receives an event sufficient to draw the stone without another request

### Requirement: Propose Dead Stones
The Gameplay contract SHALL let Black submit a Dead Stone Proposal, giving the Points of the White Stones they believe are dead, its candidates, and the move number they believe comes next, when both Players have just passed in the same Round and no Dispute has been made in the Game.

#### Scenario: Proposal recorded
- **WHEN** Black, after White's Pass follows Black's Pass, identifies one Point holding a White Stone
- **THEN** the response contains the recorded Dead Stone Proposal with that Point as its candidate

#### Scenario: No candidates
- **WHEN** Black identifies no Points
- **THEN** the Dead Stone Proposal is recorded with no candidates

#### Scenario: Proposal before both Players pass
- **WHEN** Black proposes Dead Stones while no Dead Stone Proposal is due
- **THEN** the request is rejected as illegal (no-dead-stone-proposal-due)

#### Scenario: Proposal after a Dispute
- **WHEN** both Players pass in the same Round after a Dispute
- **THEN** the Game has ended and a Dead Stone Proposal is rejected as a conflict (game-ended)

#### Scenario: Empty Point identified
- **WHEN** a Dead Stone Proposal identifies a Point that holds no Stone
- **THEN** the request is rejected as illegal (point-empty)

#### Scenario: Point off the Board identified
- **WHEN** a Dead Stone Proposal identifies a Point outside the Board
- **THEN** the request is rejected as illegal (point-off-board)

#### Scenario: Own Stone identified
- **WHEN** a Dead Stone Proposal identifies a Point holding a Black Stone
- **THEN** the request is rejected as illegal (own-stone)

### Requirement: Answer the other Player's candidates
The Gameplay contract SHALL let White answer a Dead Stone Proposal with an Acceptance or a Dispute, and let White's Acceptance identify the Black Stones White believes are dead, its own candidates, which Black then answers with an Acceptance or a Dispute. Each answer gives the move number the Player believes comes next.

#### Scenario: White's Acceptance with no candidates ends the Game
- **WHEN** White accepts the Dead Stone Proposal and identifies no Black Stones
- **THEN** the response contains the recorded Acceptance, and the Game has ended with the proposal's candidates scored as Dead Stones

#### Scenario: White's Acceptance with candidates waits for Black
- **WHEN** White accepts the Dead Stone Proposal and identifies one Point holding a Black Stone
- **THEN** the response contains the recorded Acceptance with that Point as its candidate, and it is Black's Turn to answer

#### Scenario: Black's Acceptance ends the Game
- **WHEN** Black accepts White's candidates
- **THEN** the response contains the recorded Acceptance, and the Game has ended with both Players' candidates scored as Dead Stones

#### Scenario: White's Dispute continues the Game
- **WHEN** White disputes the Dead Stone Proposal
- **THEN** the response contains the recorded Dispute, no Stones are removed, and it is Black's Turn

#### Scenario: Black's Dispute continues the Game with Black's Turn
- **WHEN** Black disputes White's candidates
- **THEN** the response contains the recorded Dispute, no Stones are removed, including the White Stones White accepted, and it is Black's Turn again

#### Scenario: Black's Acceptance carries candidates
- **WHEN** Black accepts White's candidates and identifies Stones of their own
- **THEN** the request is rejected as illegal (candidates-not-allowed)

#### Scenario: White identifies their own Stone
- **WHEN** White's Acceptance identifies a Point holding a White Stone
- **THEN** the request is rejected as illegal (own-stone)

#### Scenario: White identifies an empty Point or one off the Board
- **WHEN** White's Acceptance identifies a Point that holds no Stone, or one outside the Board
- **THEN** the request is rejected as illegal (point-empty or point-off-board)

#### Scenario: Nothing to answer
- **WHEN** a Player accepts or disputes while no candidates await their answer
- **THEN** the request is rejected as illegal (no-candidates-to-answer)

#### Scenario: Black answers their own proposal
- **WHEN** Black accepts or disputes their own Dead Stone Proposal
- **THEN** the request is rejected as a conflict (not-your-turn)

### Requirement: Refuse other Moves while a Dead Stone Proposal or its answer is due
The Gameplay contract SHALL reject a Placement or Pass made when a Dead Stone Proposal or its answer is due.

#### Scenario: Black passes instead of proposing
- **WHEN** Black passes after both Players have just passed in the same Round
- **THEN** the request is rejected as illegal (dead-stone-proposal-due)

#### Scenario: White places a Stone instead of answering
- **WHEN** White places a Stone while a Dead Stone Proposal awaits an answer
- **THEN** the request is rejected as illegal (answer-due)

#### Scenario: Black passes instead of answering
- **WHEN** Black passes while White's candidates await an answer
- **THEN** the request is rejected as illegal (answer-due)

#### Scenario: Resignation is still allowed
- **WHEN** Black resigns instead of proposing, or either Player resigns instead of answering
- **THEN** the Resignation is recorded and the Game has ended

### Requirement: Announce the Dead Stone agreement
The Gameplay contract SHALL define an event for each recorded Dead Stone Proposal, Acceptance and Dispute. It is sent to both Players connected to the Game and carries the Game's id and the recorded Move.

#### Scenario: White sees the proposal
- **WHEN** a Dead Stone Proposal is recorded
- **THEN** connected White receives an event carrying the candidates, so the Stones can be shown as dead without another request

#### Scenario: Black sees the answer
- **WHEN** an Acceptance or a Dispute is recorded
- **THEN** connected Black receives an event carrying it

### Requirement: Represent a Game Record
The Gameplay contract SHALL define the Game Record as the Player for each color, the Board Size, the ordered moves, and how the game ended, which is absent while the game is in progress. A move is a Placement, a Pass, a Resignation, a Dead Stone Proposal, an Acceptance or a Dispute.

#### Scenario: Game in progress
- **WHEN** a game has one Placement
- **THEN** its record holds both Players, Board Size 9, that one move and no ending

#### Scenario: Board Size outside the choices
- **WHEN** a Game Record has a Board Size other than 9, 13 or 19
- **THEN** it does not match its schema

#### Scenario: Agreed Dead Stones
- **WHEN** a Game ended by an Acceptance
- **THEN** its record holds the Dead Stone Proposal whose candidates are the Dead Stones, followed by the Acceptance

#### Scenario: Both Players' Dead Stones
- **WHEN** a Game ended by Black's Acceptance of White's candidates
- **THEN** its record holds the Dead Stone Proposal, White's Acceptance carrying White's candidates, and Black's Acceptance, and both sets of candidates are the Dead Stones

#### Scenario: Black's Acceptance with candidates
- **WHEN** a Game Record holds an Acceptance by Black that carries candidates
- **THEN** it does not match its schema

### Requirement: Identify a Point
Every contract SHALL identify a Point by column and row, each counted from 1 starting at the board's top-left corner as both Players see it.

#### Scenario: Top-left corner
- **WHEN** a stone is placed on the top-left Point
- **THEN** the Point is column 1, row 1

### Requirement: Identify things by UUID
Every contract SHALL use UUIDs for the ids of Players, Challenges and games.

#### Scenario: Id that is not a UUID
- **WHEN** a fixture or message contains an id that is not a UUID
- **THEN** it does not match its schema

### Requirement: List Pending Challenges
The Players contract SHALL let a signed-in Player list the Pending Challenges they created, newest first, each as a pending Challenge reads.

#### Scenario: Own Pending Challenges listed
- **WHEN** a Player who created two Challenges, one an hour after the other, lists their Pending Challenges
- **THEN** the response contains both, the later one first, each with its id, Board Size and the time it was created

#### Scenario: Accepted Challenge left out
- **WHEN** a Player lists their Pending Challenges after one of them was accepted
- **THEN** the accepted Challenge is not in the response

#### Scenario: Other Players' Challenges left out
- **WHEN** a Player lists their Pending Challenges while another Player has a Pending Challenge
- **THEN** the other Player's Challenge is not in the response

#### Scenario: No Pending Challenges
- **WHEN** a Player with no Pending Challenges lists them
- **THEN** the response is an empty list

#### Scenario: Listing when not signed in
- **WHEN** the request carries no valid identity token
- **THEN** it is rejected as unauthenticated

### Requirement: Cancel a Challenge

The Players contract SHALL let the Player who created a Pending Challenge cancel it, which deletes it for good.

#### Scenario: Creator cancels

- **WHEN** the Player who created a Pending Challenge cancels it
- **THEN** the response has status 204 and no body, and the Challenge is no longer among their Pending Challenges

#### Scenario: Canceled Challenge afterwards

- **WHEN** any Player reads, accepts or cancels a Challenge that was canceled
- **THEN** the request is rejected as not found

#### Scenario: Someone else's Challenge

- **WHEN** a Player cancels a Challenge they did not create
- **THEN** the request is rejected as forbidden, with code `not-your-challenge`

#### Scenario: Accepted Challenge

- **WHEN** the creator cancels a Challenge that was already accepted
- **THEN** the request is rejected as a conflict, with code `challenge-already-accepted`

#### Scenario: Unknown Challenge

- **WHEN** a Player cancels a Challenge that does not exist
- **THEN** the request is rejected as not found

#### Scenario: Cancel when not signed in

- **WHEN** the request carries no valid identity token
- **THEN** it is rejected as unauthenticated
