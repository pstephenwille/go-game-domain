# game-contracts Specification

## Purpose

Defines the requests and events that take two Players from a Challenge to one stone seen by both, so each service and the frontend can be built and tested separately.

## Requirements

### Requirement: Create a Challenge
The Players contract SHALL let a signed-in Player create a Challenge on the Board Size they choose, 9, 13 or 19, and receive its id.

#### Scenario: Challenge created
- **WHEN** a signed-in Player creates a Challenge on Board Size 19
- **THEN** the response contains the Challenge's id, a status of pending and Board Size 19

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
The Players contract SHALL let any signed-in Player read a pending Challenge, with its Board Size and the Player who created it, and only the two Players of an accepted Challenge read it, with the game's id and their own color.

#### Scenario: Friend checks a pending Challenge
- **WHEN** a Player who did not create a pending Challenge reads it before accepting
- **THEN** the response contains a status of pending, the Challenge's Board Size and the Player who created it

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

### Requirement: Announce a placed stone
The Gameplay contract SHALL define a stone-placed event, sent to both Players connected to the game, carrying the game's id, the move number, the color and the Point.

#### Scenario: Opponent sees the stone
- **WHEN** a Placement is recorded
- **THEN** the connected opponent receives an event sufficient to draw the stone without another request

### Requirement: Represent a Game Record
The Gameplay contract SHALL define the Game Record as the Player for each color, the Board Size, the ordered moves, and how the game ended, which is absent while the game is in progress.

#### Scenario: Game in progress
- **WHEN** a game has one Placement
- **THEN** its record holds both Players, Board Size 9, that one move and no ending

#### Scenario: Board Size outside the choices
- **WHEN** a Game Record has a Board Size other than 9, 13 or 19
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
