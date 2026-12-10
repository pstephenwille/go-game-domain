# game-contracts Specification

## Purpose

Defines the requests and events that take two Players from an Invite to one stone seen by both, so each service and the frontend can be built and tested separately.

## Requirements

### Requirement: Create an Invite
The Players contract SHALL let a signed-in Player create an Invite and receive its id.

#### Scenario: Invite created
- **WHEN** a signed-in Player creates an Invite
- **THEN** the response contains the Invite's id and a status of pending

#### Scenario: Not signed in
- **WHEN** the request carries no valid identity token
- **THEN** it is rejected as unauthenticated

### Requirement: Accept an Invite
The Players contract SHALL let a signed-in Player accept another Player's pending Invite, which assigns colors and starts a game.

#### Scenario: Invite accepted
- **WHEN** a second Player accepts a pending Invite
- **THEN** the response contains the game's id and the color assigned to that Player

#### Scenario: Invite already accepted
- **WHEN** a Player accepts an Invite that a different Player already accepted
- **THEN** the request is rejected as a conflict

#### Scenario: Repeated acceptance
- **WHEN** the Player who accepted the Invite accepts it again
- **THEN** the response is the same game and color as before

#### Scenario: Own Invite
- **WHEN** a Player accepts their own Invite
- **THEN** the request is rejected as a conflict

#### Scenario: Unknown Invite
- **WHEN** the Invite does not exist
- **THEN** the request is rejected as not found

### Requirement: Read an Invite
The Players contract SHALL let either Player of an Invite read its status and, once accepted, the game's id and their own color.

#### Scenario: Inviter checks an accepted Invite
- **WHEN** the inviter reads an Invite that has been accepted
- **THEN** the response contains a status of accepted, the game's id and the inviter's color

### Requirement: Announce game-start
The Players contract SHALL define a game-start event carrying the game's id, the id of the Player for each color, and the Board Size.

#### Scenario: Gameplay receives game-start
- **WHEN** an Invite is accepted
- **THEN** the event alone gives Gameplay everything it needs to create the game without calling Players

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

### Requirement: Identify a Point
Every contract SHALL identify a Point by column and row, each counted from 1 starting at the board's top-left corner as both Players see it.

#### Scenario: Top-left corner
- **WHEN** a stone is placed on the top-left Point
- **THEN** the Point is column 1, row 1
