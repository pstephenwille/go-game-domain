export type MoveType =
  | "placement"
  | "pass"
  | "resignation"
  | "dead-stone-proposal"
  | "acceptance"
  | "dispute";

export type Color = "black" | "white";

export interface RecordedMove {
  type: MoveType;
  moveNumber: number;
  color: Color;
}

export interface GameRecord {
  gameId: string;
  blackPlayerId: string;
  whitePlayerId: string;
  moves: RecordedMove[];
}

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

/**
 * Every Round starts with Black's Turn. After Black resigns or answers White's
 * candidates the Round ends without a Turn for White, so Rounds can't be
 * counted from move numbers.
 */
function roundNumbersOf(moves: RecordedMove[]) {
  let roundNumber = 0;
  return moves.map((recordedMove) => {
    if (recordedMove.color === "black") roundNumber += 1;
    return roundNumber;
  });
}

function writeMove(
  gameId: string,
  recordedMove: RecordedMove,
  position: number,
  roundNumber: number,
) {
  const game = `urn:uuid:${gameId}`;
  const follows =
    position > 1 ? `gameplay:follows <${game}#move-${position - 1}> ;` : "";
  return `
    <${game}#move-${position}> a ${KIND_OF_MOVE[recordedMove.type]} ;
      ${follows}
      gameplay:moveNumber ${recordedMove.moveNumber} ;
      gameplay:color ${COLOR[recordedMove.color]} ;
      gameplay:madeInTurn <${game}#turn-${position}> .
    <${game}#turn-${position}> a gameplay:Turn ;
      gameplay:turnOfRound <${game}#round-${roundNumber}> .
    <${game}#round-${roundNumber}> a gameplay:Round ;
      gameplay:roundOfGame <${game}> .`;
}

export function writeGameRecordAsTurtle(gameRecord: GameRecord) {
  const { gameId, blackPlayerId, whitePlayerId, moves } = gameRecord;
  const game = `urn:uuid:${gameId}`;
  const roundNumbers = roundNumbersOf(moves);
  return [
    "@prefix gameplay: <https://go.swille.site/domain/gameplay#> .",
    "@prefix players: <https://go.swille.site/domain/players#> .",
    `<${game}> a gameplay:Game ;
      gameplay:blackPlayer <urn:uuid:${blackPlayerId}> ;
      gameplay:whitePlayer <urn:uuid:${whitePlayerId}> .`,
    `<urn:uuid:${blackPlayerId}> a players:Player .`,
    `<urn:uuid:${whitePlayerId}> a players:Player .`,
    `<${game}#record> a gameplay:GameRecord ; gameplay:recordOf <${game}> .`,
    ...moves.map((recordedMove, index) =>
      writeMove(gameId, recordedMove, index + 1, roundNumbers[index]),
    ),
  ].join("\n");
}
