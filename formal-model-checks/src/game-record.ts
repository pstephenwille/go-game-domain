export type MoveType =
  | "placement"
  | "pass"
  | "resignation"
  | "dead-stone-proposal"
  | "acceptance"
  | "dispute";

export type Color = "black" | "white";

export type BoardSize = 9 | 13 | 19;

export interface RecordedPoint {
  column: number;
  row: number;
}

export interface RecordedMove {
  type: MoveType;
  moveNumber: number;
  color: Color;
  point?: RecordedPoint;
  candidates?: RecordedPoint[];
}

export interface GameRecord {
  gameId: string;
  blackPlayerId: string;
  whitePlayerId: string;
  boardSize: BoardSize;
  moves: RecordedMove[];
}

const POINT_NAMESPACE = "https://go.swille.site/data/gameplay/point/";

const KIND_OF_MOVE: Record<MoveType, string> = {
  placement: "gameplay:Placement",
  pass: "gameplay:Pass",
  resignation: "gameplay:Resignation",
  "dead-stone-proposal": "gameplay:DeadStoneProposal",
  acceptance: "gameplay:Acceptance",
  dispute: "gameplay:Dispute",
};

const COLOR: Record<Color, string> = {
  black: "gameplay:Black",
  white: "gameplay:White",
};

const BOARD_SIZE: Record<BoardSize, string> = {
  9: "gameplay:NineByNine",
  13: "gameplay:ThirteenByThirteen",
  19: "gameplay:NineteenByNineteen",
};

function pointIdentifier({ column, row }: RecordedPoint) {
  return `${POINT_NAMESPACE}${column}-${row}`;
}

function writePoint(point: RecordedPoint) {
  return `<${pointIdentifier(point)}> a gameplay:Point ;
      gameplay:column ${point.column} ;
      gameplay:row ${point.row} .`;
}

function writeStonePlaced(
  game: string,
  point: RecordedPoint,
  position: number,
) {
  return `
    <${game}#stone-${position}> a gameplay:Stone ;
      gameplay:placedBy <${game}#move-${position}> ;
      gameplay:onPoint <${pointIdentifier(point)}> .
    ${writePoint(point)}`;
}

function writeCandidatesIdentified(
  game: string,
  candidates: RecordedPoint[],
  position: number,
) {
  return candidates
    .map(
      (candidate) => `
    <${game}#move-${position}> gameplay:identifiesCandidate <${pointIdentifier(candidate)}> .
    ${writePoint(candidate)}`,
    )
    .join("\n");
}

function writeMove(game: string, recordedMove: RecordedMove, position: number) {
  const follows =
    position > 1 ? `gameplay:follows <${game}#move-${position - 1}> ;` : "";
  const stonePlaced = recordedMove.point
    ? writeStonePlaced(game, recordedMove.point, position)
    : "";
  const candidatesIdentified = writeCandidatesIdentified(
    game,
    recordedMove.candidates ?? [],
    position,
  );
  return `
    <${game}#move-${position}> a ${KIND_OF_MOVE[recordedMove.type]} ;
      gameplay:moveOfGame <${game}> ;
      ${follows}
      gameplay:moveNumber ${recordedMove.moveNumber} ;
      gameplay:color ${COLOR[recordedMove.color]} .
    ${stonePlaced}
    ${candidatesIdentified}`;
}

/**
 * Writes only what the Game Record records. Turns, Rounds, Captures, Strings
 * and Liberties follow from the rules of Go, which the engine applies, so they
 * aren't derived here.
 */
export function writeGameRecordAsTurtle(gameRecord: GameRecord) {
  const { gameId, blackPlayerId, whitePlayerId, boardSize, moves } = gameRecord;
  const game = `urn:uuid:${gameId}`;
  return [
    "@prefix gameplay: <https://go.swille.site/domain/gameplay#> .",
    "@prefix players: <https://go.swille.site/domain/players#> .",
    `<${game}> a gameplay:Game ;
      gameplay:blackPlayer <urn:uuid:${blackPlayerId}> ;
      gameplay:whitePlayer <urn:uuid:${whitePlayerId}> ;
      gameplay:playedOn <${game}#board> .`,
    `<urn:uuid:${blackPlayerId}> a players:Player .`,
    `<urn:uuid:${whitePlayerId}> a players:Player .`,
    `<${game}#board> a gameplay:Board ;
      gameplay:boardSize ${BOARD_SIZE[boardSize]} .`,
    `<${game}#record> a gameplay:GameRecord ; gameplay:recordOf <${game}> .`,
    ...moves.map((recordedMove, index) =>
      writeMove(game, recordedMove, index + 1),
    ),
  ].join("\n");
}
